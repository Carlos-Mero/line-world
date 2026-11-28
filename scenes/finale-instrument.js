'use strict';

function createFinaleKit(T){
  const scene=new T.Scene();scene.background=new T.Color(0);
  const owned=new Set(),keep=o=>(owned.add(o),o),v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const sphere=keep(new T.SphereGeometry(1,36,22)),cylinder=keep(new T.CylinderGeometry(1,1,1,64));
  const basic=color=>keep(new T.MeshBasicMaterial({color}));
  const coat=(color,metalness=.16)=>keep(new T.MeshStandardMaterial({color,metalness,roughness:.52}));
  const mat={gold:coat(0xe8ab5c,.35),brass:coat(0x9f6542),ivory:coat(0xffe7ad),blue:coat(0x345570),ink:coat(0x20354d),jade:coat(0x369c9c),red:coat(0xc85a57),
    lamp:basic(0xffe9a6),sun:basic(0xffca77),ice:basic(0x8be3e1),lilac:basic(0xbc9ccd)};
  function group(parent=scene){const o=new T.Group();parent.add(o);return o;}
  function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);return o;}
  function ball(g,m,x,y,z,r){const o=mesh(g,sphere,m,x,y,z);o.scale.setScalar(r);return o;}
  function disc(g,m,x,y,z,r,h){const o=mesh(g,cylinder,m,x,y,z);o.scale.set(r,h,r);return o;}
  function bar(g,m,a,b,r){const d=b.clone().sub(a),c=a.clone().lerp(b,.5),o=disc(g,m,c.x,c.y,c.z,r,d.length());o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o;}
  function ring(g,r,width,m,y=0){const o=mesh(g,keep(new T.TorusGeometry(r,width,6,144)),m,0,y,0);o.rotation.x=Math.PI/2;return o;}
  function lines(g,vertices,color,segments=true){
    const geo=keep(new T.BufferGeometry().setFromPoints(vertices)),m=keep(new T.LineBasicMaterial({color}));
    const o=segments?new T.LineSegments(geo,m):new T.Line(geo,m);g.add(o);return o;
  }
  scene.add(new T.HemisphereLight(0xffefd5,0xa8b5e0,1.55));
  for(const [p,c,i] of [[[-4,7,6],0xffdfa6,2.1],[[3,4,-6],0x88dcca,2.3]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l);}
  return {scene,keep,mat,v,group,mesh,ball,disc,bar,ring,lines,
    dispose(){scene.traverse(o=>{if(o.geometry)owned.add(o.geometry);});owned.forEach(o=>o.dispose());}};
}

function createFinaleInstrument(T,k){
  const {v,group,mesh,mat,ball,bar,ring,disc,lines,keep}=k,TAU=Math.PI*2;
  const pot=group(),geo=keep(new VerseTeapotGeometry(.94,22)),tip=v();
  const pos=geo.attributes.position;
  let maxX=-Infinity;
  for(let i=0;i<pos.count;i++)maxX=Math.max(maxX,pos.getX(i));
  let n=0;
  for(let i=0;i<pos.count;i++)if(pos.getX(i)>maxX-.056){tip.add(v().fromBufferAttribute(pos,i));n++;}
  tip.divideScalar(n);
  const glaze=keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tilt:{value:0}},
    vertexShader:`varying vec3 p,N,V;void main(){p=position;N=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);V=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader:`varying vec3 p,N,V;uniform float tilt;
      float pen(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
      void main(){vec3 n=normalize(N),v=normalize(V);float y=p.y/.94,a=atan(p.x,p.z);
        vec3 cream=vec3(.83,.78,.57),jade=vec3(.018,.22,.25),gold=vec3(.96,.53,.18);vec3 c=cream;
        float belt=abs(y+.23);c=mix(c,jade,1.-smoothstep(.24,.25,belt));
        c=mix(c,gold,1.-smoothstep(.008,.017,abs(belt-.218)));
        float wave=abs(y+.23-.082*sin(10.*a));c=mix(c,vec3(.22,.69,.65),1.-smoothstep(.010,.021,wave));
        vec2 motif=vec2((fract(a*1.91+.25)-.5)*1.45,(y+.23)*2.2);
        c=mix(c,gold,1.-smoothstep(.063,.077,abs(motif.x)+abs(motif.y)));
        // A gilt Cetus on the enamel anticipates the last constellation.
        vec2 uv=vec2(a-.07,(y+.23)*1.35);
        float cartouche=smoothstep(.0,.10,.75-abs(uv.x))*(1.-smoothstep(.246,.279,abs(uv.y)));
        vec2 tail=vec2(-.40,.025),back=vec2(-.03,.131),eye=vec2(.37,.079),bow=vec2(.56,.024),chin=vec2(.30,-.108),fin=vec2(-.02,-.178);
        float ink=min(min(pen(uv,tail,back),pen(uv,back,eye)),min(pen(uv,eye,bow),pen(uv,bow,chin)));
        ink=min(ink,min(pen(uv,chin,fin),pen(uv,fin,vec2(.091,-.066))));
        ink=min(ink,min(pen(uv,vec2(.091,-.066),tail),pen(uv,tail,vec2(-.57,.15))));
        ink=min(ink,min(pen(uv,tail,vec2(-.59,-.071)),pen(uv,back,chin)));
        float stars=min(min(length(uv-back),length(uv-eye)),min(length(uv-chin),length(uv-tail)));
        vec3 inlay=mix(jade,vec3(.73,.70,.39),1.-smoothstep(.004,.014,ink));
        inlay=mix(inlay,vec3(1.,.85,.48),1.-smoothstep(.014,.026,stars));
        inlay+=vec3(.50,.34,.13)*(1.-smoothstep(.006,.035,ink))*exp(-abs(uv.x-mix(-.7,.66,tilt))*9.)*tilt;
        c=mix(c,inlay,cartouche);
        // The ceramicist's folded dart survives on the opposite shoulder.
        vec2 maker=vec2(fract(a*1.27324+.42)-.5,(y-.16)*1.12);
        float seal=min(pen(maker,vec2(-.19,.09),vec2(.19,.064)),pen(maker,vec2(.19,.064),vec2(-.09,-.12)));
        seal=min(seal,min(pen(maker,vec2(-.09,-.12),vec2(-.19,.09)),pen(maker,vec2(-.13,-.008),vec2(.19,.064))));
        c=mix(c,jade,.84*(1.-smoothstep(.005,.014,seal)));
        c=mix(c,jade,1.-smoothstep(.008,.020,abs(y-.53)));
        float ribbon=abs(y-.31-.020*cos(12.*a));c=mix(c,vec3(.26,.45,.44),.63*(1.-smoothstep(.003,.009,ribbon)));
        vec2 fleck=vec2((fract(a*2.55+.18)-.5)*1.30,(y-.33)*1.8);
        c=mix(c,gold,1.-smoothstep(.027,.038,abs(fleck.x)+abs(fleck.y)));
        c=mix(c,gold,1.-smoothstep(.005,.015,abs(y-.58)));
        float light=dot(n,normalize(vec3(-.48,.72,.54)));c*=.39+.32*smoothstep(-.26,-.22,light)+.29*smoothstep(.36,.40,light);
        c+=vec3(.82,.59,.25)*pow(1.-max(0.,dot(v,n)),3.)*.48;
        c+=vec3(.61,.55,.33)*smoothstep(.964,.977,dot(n,normalize(v+normalize(vec3(-.6,.7,.6)))));
        gl_FragColor=vec4(c,1.);}`}));
  mesh(pot,geo,glaze);
  const stream=group(),strands=[];
  const ribbon=keep(new T.BufferGeometry()),vertices=new T.BufferAttribute(new Float32Array(97*6),3).setUsage(T.DynamicDrawUsage),ix=[];
  for(let i=0;i<96;i++){const j=2*i;ix.push(j,j+1,j+2,j+1,j+3,j+2);}
  ribbon.setAttribute('position',vertices);ribbon.setIndex(ix);
  const flow=mesh(stream,ribbon,keep(new T.MeshBasicMaterial({color:0x86d7d1,side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false})));flow.frustumCulled=false;
  for(let j=0;j<4;j++){
    const g=keep(new T.BufferGeometry()),a=new T.BufferAttribute(new Float32Array(97*3),3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',a);
    const o=new T.Line(g,keep(new T.LineBasicMaterial({color:[0xffefbb,0x59d5cf,0xffae72,0xf5cf88][j]})));
    o.frustumCulled=false;stream.add(o);strands.push({g,a});
  }
  const grains=new T.InstancedMesh(keep(new T.OctahedronGeometry(1)),mat.lamp,66);
  grains.frustumCulled=false;grains.instanceMatrix.setUsage(T.DynamicDrawUsage);stream.add(grains);
  const dummy=new T.Object3D(),start=v(),sample=v();
  const head=ball(stream,mat.lamp,0,0,0,.055);
  function pour(t,tilt,reach,empty,landing){
    glaze.uniforms.tilt.value=tilt;
    pot.position.set(-3.72-2.70*empty,2.24+.82*empty,-1.04*empty);pot.rotation.set(.08,-.11,.09-.62*tilt);
    pot.visible=empty<1;pot.updateWorldMatrix(true,false);
    stream.visible=reach>.001&&empty<1;if(!stream.visible)return;
    start.copy(tip).applyMatrix4(pot.matrixWorld);start.x+=2.70*empty;start.y-=.82*empty;start.z+=1.04*empty;
    function point(u,strand,out){
      const a=u*7.8-t*2.9+strand*1.57,spread=Math.sin(Math.PI*u)*(.025+.10*u);
      out.set(start.x*(1-u)+landing.x*u+.27*Math.sin(Math.PI*u), start.y*(1-u*u)+landing.y*u*u,
        start.z*(1-u)+landing.z*u);out.x+=Math.sin(a)*spread;out.y+=.38*Math.cos(a)*spread;out.z+=Math.cos(a)*spread;
    }
    point(reach,0,head.position);head.scale.setScalar(.057*(1-empty));
    const first=Math.floor(96*empty),last=Math.floor(96*reach);
    for(let i=0;i<97;i++){const u=i/96,r=.010+.013*Math.sin(Math.PI*u);point(u,0,sample);
      vertices.setXYZ(i*2,sample.x-r*u,sample.y-r,sample.z);vertices.setXYZ(i*2+1,sample.x+r*u,sample.y+r,sample.z);}
    vertices.needsUpdate=true;ribbon.setDrawRange(first*6,Math.max(0,last-first)*6);
    strands.forEach(({g,a},j)=>{for(let i=0;i<97;i++){point(i/96,j,sample);a.setXYZ(i,sample.x,sample.y,sample.z);}a.needsUpdate=true;g.setDrawRange(first,Math.max(0,last-first+1));});
    for(let i=0;i<grains.count;i++){
      const u=(t*.69+i*.618034)%1;point(u,i%4,dummy.position);
      const s=u<=reach&&u>=empty?.012+.029*(.5+.5*Math.cos(i*33)):0;
      dummy.scale.set(s,s*1.35,s);dummy.rotation.z=u*4+i;dummy.updateMatrix();grains.setMatrixAt(i,dummy.matrix);
    }grains.instanceMatrix.needsUpdate=true;
  }

  const frame=group(),tracks=group(frame),mechanism=group(frame),gears=[];
  function wheel(x,z,teeth,thick,offset,drive){
    const r=teeth*.057,outline=new T.Shape(),inner=new T.Path();
    for(let j=0;j<teeth;j++)for(const [p,delta] of [[0,-.041],[.16,-.041],[.28,.044],[.65,.044],[.78,-.041]]){
      const a=(j+p)*TAU/teeth,rad=r+delta,X=rad*Math.cos(a),Y=-rad*Math.sin(a);
      if(j===0&&p===0)outline.moveTo(X,Y);else outline.lineTo(X,Y);
    }
    outline.closePath();inner.absarc(0,0,r*.77,0,TAU,false);outline.holes.push(inner);
    const g=group(mechanism);g.position.set(x,0,z);
    const rim=mesh(g,keep(new T.ExtrudeGeometry(outline,{depth:thick,bevelEnabled:false,curveSegments:44})),mat.gold);rim.rotation.x=-Math.PI/2;
    disc(g,mat.brass,0,thick*.5,0,r*.20,thick*1.8);disc(g,mat.jade,0,thick+.035,0,r*.12,.045);
    for(let j=0;j<6;j++){const a=j*TAU/6;bar(g,mat.gold,v(0,thick*.6,0),v(r*.83*Math.cos(a),thick*.6,r*.83*Math.sin(a)),.043);
      disc(g,mat.brass,r*.89*Math.cos(a),thick+.008,r*.89*Math.sin(a),.039,.019);}
    const spokes=[];for(let j=0;j<teeth;j++){const a=j*TAU/teeth;spokes.push(v(r*.91*Math.cos(a),thick+.008,r*.91*Math.sin(a)),v(r*.96*Math.cos(a),thick+.008,r*.96*Math.sin(a)));}
    lines(g,spokes,0x946c44);ring(g,r*.78,.021,mat.brass,thick);
    // An asymmetric enamel hand and its counterweight make counter-rotation
    // legible even in the wide shot, where individual teeth are only a few pixels.
    const hand=new T.Shape();hand.moveTo(0,r*.14);hand.lineTo(r*.91,0);hand.lineTo(0,-r*.14);hand.lineTo(-r*.37,0);hand.closePath();
    const needle=group(g);needle.rotation.y=drive>0?-1.68:0;
    const pointer=mesh(needle,keep(new T.ShapeGeometry(hand)),drive>0?mat.jade:mat.red,0,thick+.075,0);pointer.rotation.x=-Math.PI/2;
    bar(needle,mat.ivory,v(.12*r,thick+.079,0),v(.84*r,thick+.079,0),.018);
    disc(needle,mat.lamp,-r*.27,thick+.082,0,.045,.018);disc(needle,mat.gold,0,thick+.085,0,.073,.038);
    ring(g,r*.84,.012,mat.lamp,thick+.006);batchLabGeometry(T,g);gears.push({g,drive,offset});
  }
  wheel(0,0,34,.12,0,1);wheel(2.85,0,16,.12,Math.PI/16,-34/16);
  wheel(-2.964,0,18,.12,Math.PI/18,-34/18);
  disc(mechanism,mat.ink,0,-.21,0,2.08,.22);disc(mechanism,mat.brass,0,-.34,0,1.8,.09);
  ring(mechanism,2.08,.028,mat.gold,-.19);ring(mechanism,1.39,.009,mat.ice,-.091);
  const rose=[];for(let j=0;j<16;j++){const a=j*TAU/16,l=j%2?.90:1.28;
    rose.push(v(.24*Math.cos(a-.13),-.092,.24*Math.sin(a-.13)),v(l*Math.cos(a),-.092,l*Math.sin(a)),
      v(l*Math.cos(a),-.092,l*Math.sin(a)),v(.24*Math.cos(a+.13),-.092,.24*Math.sin(a+.13)));}
  lines(mechanism,rose,0xcb9d67);
  disc(frame,mat.brass,0,.55,0,.115,1.05);disc(frame,mat.jade,0,.95,0,.23,.065);
  const yoke=group(frame);yoke.rotation.set(0,-.33,.13);
  const arc=[];for(let j=0;j<=60;j++){const a=Math.PI*j/60;arc.push(v(1.92*Math.cos(a),2.57-1.92*Math.sin(a),0));}
  mesh(yoke,keep(new T.TubeGeometry(new T.CatmullRomCurve3(arc),72,.052,7,false)),mat.gold);
  for(const side of [-1,1]){
    const hub=ball(yoke,mat.brass,side*1.92,2.57,0,.154);hub.scale.z*=.82;
    ball(yoke,mat.ice,side*1.92,2.57,.097,.055);bar(yoke,mat.jade,v(side*1.91,2.57,0),v(side*1.48,2.57,0),.028);
  }
  const meridian=group(yoke);meridian.position.y=2.57;meridian.rotation.x=.88;
  ring(meridian,1.79,.020,mat.gold);ring(meridian,1.84,.007,mat.lamp);
  const degree=[];for(let j=0;j<120;j++){const a=j*TAU/120,r=j%10?1.75:1.70;
    degree.push(v(r*Math.cos(a),0,r*Math.sin(a)),v(1.79*Math.cos(a),0,1.79*Math.sin(a)));}
  lines(meridian,degree,0xe6b776);batchLabGeometry(T,yoke);
  const ignition=group(frame),chargeMat=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{travel:{value:0}},vertexShader:`varying float s;void main(){s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float s;uniform float travel;void main(){float d=travel-s;
      float stripe=smoothstep(-.035,0.,d)*(1.-smoothstep(.018,.24,d));
      gl_FragColor=vec4(mix(vec3(.18,.75,.80),vec3(1.,.92,.58),1.-smoothstep(0.,.09,d)),stripe);}`}));
  for(const side of [-1,1]){
    const path=[];
    for(let i=0;i<=32;i++){const a=i*Math.PI/64;
      path.push(v(side*1.92*Math.cos(a),2.57-1.92*Math.sin(a),.009).applyEuler(yoke.rotation));}
    path.push(v(0,.52,.014),v(0,.14,.014));
    mesh(ignition,keep(new T.TubeGeometry(new T.CatmullRomCurve3(path),64,.066,8,false)),chargeMat);
  }
  const satellites=[];
  for(const [j,r] of [2.40,3.22,4.10].entries()){
    const orbit=group(tracks);orbit.rotation.set(.06+j*.10,0,[-.16,.12,-.08][j]);orbit.position.y=.50+j*.19;
    const eccentric=[.12,.18,.09][j],semiMinor=r*Math.sqrt(1-eccentric*eccentric),curve=[];
    for(let i=0;i<=240;i++){const a=i/240*TAU;curve.push(v(r*(Math.cos(a)-eccentric),0,semiMinor*Math.sin(a)));}
    lines(orbit,curve,j===1?0x88bdbc:0xc49961,false);
    const body=group(orbit),radius=[.14,.27,.18][j];
    ball(body,[mat.red,mat.jade,mat.ivory][j],0,0,0,radius);
    if(j===1){const belt=group(body);belt.rotation.z=.37;ring(belt,.43,.029,mat.gold);ring(belt,.49,.008,mat.lamp);}
    // A tapered swath marks only the arc this satellite has already swept.
    const n=48,strip=[],indices=[];
    for(let i=0;i<=n;i++){strip.push(i/n,-1,0,i/n,1,0);if(i<n){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}}
    const path=keep(new T.BufferGeometry());path.setAttribute('position',new T.Float32BufferAttribute(strip,3));path.setIndex(indices);
    const sweep={angle:{value:0},span:{value:0},ellipse:{value:v(r,semiMinor,eccentric)},tint:{value:new T.Color([0xf8a880,0x72dede,0xffde9e][j])}};
    const wake=mesh(orbit,path,keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:sweep,transparent:true,depthWrite:false,
      vertexShader:`uniform float angle,span;uniform vec3 ellipse;varying float fade,edge;
        void main(){float f=position.x,a=angle-span*f,w=(1.-f)*.044;vec2 dir=vec2(cos(a),sin(a));
          vec2 p=ellipse.xy*dir-vec2(ellipse.x*ellipse.z,0.)+dir*w*position.y;
          fade=1.-f;edge=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,.012,p.y,1.);}`,
      fragmentShader:`varying float fade,edge;uniform vec3 tint;void main(){
        gl_FragColor=vec4(tint,fade*.90*(1.-smoothstep(.50,1.,abs(edge))));}` })));wake.frustumCulled=false;
    // Two equal-time sectors show the areal law swept from the occupied focus.
    const fans=[];
    if(j===1)for(let f=0;f<2;f++){
      const geom=keep(new T.BufferGeometry()),coords=new T.BufferAttribute(new Float32Array(26*3),3);
      coords.setUsage(T.DynamicDrawUsage);geom.setAttribute('position',coords);
      const faces=[];for(let i=1;i<25;i++)faces.push(0,i,i+1);
      geom.setIndex(faces);
      const pigment=keep(new T.MeshBasicMaterial({color:f?0x76d2cb:0xffbe74,side:T.DoubleSide,transparent:true,depthWrite:false}));
      const fan=mesh(orbit,geom,pigment);fan.frustumCulled=false;fans.push({coords,pigment});
    }
    satellites.push({body,r,semiMinor,eccentric,sweep,fans});
  }
  const dial=group(frame);dial.position.y=-.20;ring(dial,4.48,.043,mat.gold);ring(dial,4.60,.013,mat.ice);
  const ticks=[];
  for(let i=0;i<144;i++){const a=i/144*TAU,r=4.45-(i%12===0?.25:i%3===0?.13:.057);
    ticks.push(v(r*Math.cos(a),0,r*Math.sin(a)),v(4.49*Math.cos(a),0,4.49*Math.sin(a)));
    if(i%12===0)ball(dial,mat.lamp,4.56*Math.cos(a),.025,4.56*Math.sin(a),.042);}
  lines(dial,ticks,0xe2b879);batchLabGeometry(T,dial);
  function orbit(t,rise,drive,charge){
    frame.visible=rise>.001;if(!frame.visible)return;
    frame.position.y=-2.66-1.68*(1-rise);frame.scale.setScalar(.04+.96*rise);
    ignition.visible=charge>0&&charge<1;chargeMat.uniforms.travel.value=1.26*charge;
    gears.forEach(({g,offset,drive:ratio})=>g.rotation.y=offset+drive*ratio);
    satellites.forEach(({body,r,semiMinor,eccentric,sweep,fans},j)=>{
      const start=[.33,2.86,4.15][j],speed=4.8/Math.pow(r/2,1.5);
      function eccentricAnomaly(mean){
        let e=mean;for(let i=0;i<5;i++)e-=(e-eccentric*Math.sin(e)-mean)/(1-eccentric*Math.cos(e));return e;
      }
      const e=eccentricAnomaly(start+drive*speed);
      fans.forEach(({coords,pigment},i)=>{
        const head=start+drive*speed-i*1.25,span=Math.min(drive*speed,.43);
        for(let j=0;j<=24;j++){
          const q=eccentricAnomaly(head-span*j/24);
          coords.setXYZ(j+1,r*(Math.cos(q)-eccentric),.007,semiMinor*Math.sin(q));
        }
        coords.needsUpdate=true;pigment.opacity=.29*T.MathUtils.smoothstep(drive,0,.32);
      });
      sweep.angle.value=e;sweep.span.value=e-eccentricAnomaly(start+Math.max(0,drive-.49)*speed);
      body.position.set(r*(Math.cos(e)-eccentric),0,semiMinor*Math.sin(e));body.rotation.y=t*.34;
    });
  }
  return {pour,orbit,beacon:satellites[2].body};
}
