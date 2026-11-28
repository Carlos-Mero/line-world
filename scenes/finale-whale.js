'use strict';

// Cross-sections run from the tail stock to the rounded bow of a humpback.
// The chart, the inked jaw and the skin share both the surface and its motion.
function createFinaleWhales(T,k,beats){
  const {v,group,mesh,keep,mat,ball,disc,ring,bar}=k,TAU=Math.PI*2;
  const sections=[
    [-2.63,.18,.038,.052],[-2.37,.11,.13,.15],[-2.04,.11,.19,.24],[-1.65,.16,.30,.35],[-1.15,.18,.48,.49],
    [-.51,.18,.65,.64],[.13,.14,.76,.76],[.83,.10,.75,.82],[1.39,.09,.64,.75],[1.84,.10,.49,.63],
    [2.14,.12,.32,.43],[2.30,.13,.15,.22],[2.36,.13,.023,.032]];
  function cross(u){
    const q=Math.max(0,Math.min(1,u))*(sections.length-1),i=Math.min(sections.length-2,Math.floor(q)),a=q-i;
    const prev=sections[Math.max(0,i-1)],start=sections[i],end=sections[i+1],next=sections[Math.min(i+2,sections.length-1)];
    return start.map((x,j)=>(.5*((2*x)+(-prev[j]+end[j])*a+(2*prev[j]-5*x+4*end[j]-next[j])*a*a+(-prev[j]+3*x-3*end[j]+next[j])*a*a*a)));
  }
  function skinPoint(u,a,lift=1){
    const [x,y,ry,rz]=cross(u);return v(x,y+lift*ry*Math.sin(a),lift*rz*Math.cos(a));
  }
  function grid(rows,cols,point){
    const ps=[],index=[];
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      ps.push(...point(i/rows,j/cols).toArray());
      if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;index.push(a,b,a+1,a+1,b,b+1);}
    }
    const g=keep(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(index);g.computeVertexNormals();return g;
  }
  const body=grid(62,48,(u,w)=>skinPoint(u,w*TAU)),fins=[],flukes=[];
  function finPoint(side,u,w){
    const span=Math.sin(Math.PI*u)**.67,angle=w*TAU,rim=Math.cos(angle);
    const scallop=.07*span*Math.max(0,rim)**3*(.5+.5*Math.cos(u*TAU*5));
    return v(.48-1.69*u+.06*Math.sin(Math.PI*u)+.45*span*rim+scallop,
      -.12-.95*u+.20*u*u+span*(.086*Math.sin(angle)-.11*rim),
      side*(.57+1.17*u+.10*span*rim));
  }
  function flukePoint(side,u,w){
    const span=Math.sin(Math.PI*u)**.72,angle=w*TAU;
    return v(-2.47-.88*u+span*(.48*Math.cos(angle)-.09),.13+(.28+.48*side)*u-.14*span+.071*span*Math.sin(angle),
      side*(.04+1.46*u));
  }
  for(const side of [-1,1]){fins.push(grid(36,18,(u,w)=>finPoint(side,u,w)));flukes.push(grid(30,16,(u,w)=>flukePoint(side,u,w)));}
  const dorsal=grid(14,10,(u,w)=>v(-.79-.52*u+.46*(w-.52)*(1-u),.44+.47*u-.09*u*u,.10*Math.sin(w*Math.PI)*(1-u)));
  // The wake uses this exact deformation at its emission time, so both
  // ribbons originate on the moving flukes even after a backward seek.
  const flex=`vec3 bend(vec3 p,float t,float kick){float tail=smoothstep(.65,2.80,-p.x);
    p.y+=tail*(.36*sin(t*2.3+p.x*.9)+.105*sin(t*4.1+p.x)+kick*.65);
    p.y+=smoothstep(.76,1.70,abs(p.z))*(.28*sin(2.3*t+.8*p.x)+.16*sign(p.z)*kick);
    p.z+=.16*tail*cos(t*1.9+p.x);return p;}`;
  const deform=flex+`uniform float clock,form,kick;vec3 flex(vec3 p){return bend(p,clock,kick);}`;
  const skins=[],whales=[];
  function whale(isHero){
    const root=group(),decor=group(root),uniforms={clock:{value:0},form:{value:0},kick:{value:0}};
    function paint(fin){
      return keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,fin:{value:fin}},
        vertexShader:deform+`varying vec3 p,wp,vn;void main(){p=position;vec4 w=modelMatrix*vec4(flex(p),1.);wp=w.xyz;vn=mat3(modelMatrix)*normal;
          gl_Position=projectionMatrix*viewMatrix*w;}`,
        fragmentShader:`uniform float form,fin;varying vec3 p,wp,vn;
          float speck(vec2 uv){vec2 id=floor(uv);float h=fract(sin(dot(id,vec2(61.73,24.17)))*17631.8);
            vec2 off=.22+.55*vec2(h,fract(h*14.76));return (1.-smoothstep(.052,.11,length(fract(uv)-off)))*step(.77,h);}
          void main(){float grain=.09*sin(p.x*4.0+p.y*5.1+1.9*cos(p.z*5.))+.055*cos(p.y*9.-p.z*6.2+p.x);
            float arrival=clamp(.13+.67*(2.37-p.x)/5.87+grain,.025,.965),wet=form-arrival;if(wet<0.)discard;
            vec3 n=normalize(vn),V=normalize(cameraPosition-wp);float side=max(abs(p.z),.01);
            float throat=smoothstep(.095,.16,-p.y+.08*p.x-.031*p.x*p.x);
            float lat=atan(p.y-.13,side),flow=lat-.18*sin(2.22*p.x)-.12*cos(3.47*p.x+.4);
            vec3 teal=mix(vec3(.016,.105,.19),vec3(.024,.405,.45),smoothstep(-.35,.52,lat));
            teal=mix(teal,vec3(.025,.19,.34),.78*smoothstep(.60,1.28,lat));
            float back=smoothstep(.05,.39,lat)*(1.-smoothstep(1.05,1.52,lat));
            float taper=smoothstep(-2.31,-1.44,p.x)*(1.-smoothstep(1.16,2.25,p.x));
            float current=.5+.5*cos(flow*18.+1.4*sin(p.x*3.2));
            teal+=vec3(.035,.095,.070)*back*taper*smoothstep(.29,.89,current);
            float filament=abs(sin(flow*12.+.63*sin(3.9*p.x)));
            teal+=vec3(.115,.195,.145)*back*taper*(1.-smoothstep(.018,.082,filament));
            vec3 belly=vec3(.71,.78,.66);float pleat=abs(sin(35.*(p.y+.025*p.x*p.x-.077*p.x)+p.z*2.));
            belly=mix(vec3(.26,.48,.50),belly,smoothstep(.09,.31,pleat));
            vec3 c=mix(teal,belly,throat*smoothstep(-1.55,-.42,p.x));
            if(fin>.5)c=mix(vec3(.025,.17,.26),vec3(.29,.62,.59),smoothstep(.52,1.43,abs(p.z)+.13*p.x));
            if(fin>.5){
              float tips=smoothstep(1.02,1.72,abs(p.z)+.11*sin(p.x*6.));
              c=mix(c,vec3(.53,.75,.68),.80*tips);
              c+=vec3(.084,.12,.091)*smoothstep(.7,.94,sin(11.*p.z+4.*p.x));
            }
            float fres=pow(1.-abs(dot(n,V)),3.);
            c*=.54+.24*smoothstep(-.30,-.22,dot(n,normalize(vec3(-.4,.8,.65))))+.22*smoothstep(.32,.39,dot(n,normalize(vec3(-.4,.8,.65))));
            c+=vec3(.12,.35,.39)*fres+vec3(.66,.67,.36)*speck(p.xy*6.+vec2(side*1.5,0.))*smoothstep(-.04,.32,p.y);
            if(form<.99)c+=vec3(.85,.59,.28)*(1.-smoothstep(0.,.027,wet));
            gl_FragColor=vec4(c,1.);}`}));
    }
    const hide=paint(0),membrane=paint(1);mesh(root,body,hide);mesh(root,dorsal,hide);for(const g of [...fins,...flukes])mesh(root,g,membrane);
    const jaw=[],chart=[],stars=[];
    for(const side of [1,-1]){
      for(let j=0;j<30;j++){const u=.59+.388*j/29,a=-.19+.18*Math.cos(Math.PI*j/29);
        const p=skinPoint(u,side>0?a:Math.PI-a,1.018);if(j)jaw.push(jaw.at(-1).clone(),p);else jaw.push(p,p);}
      const eye=skinPoint(.648,side>0?.19:Math.PI-.19,1.024);
      const lid=ball(decor,mat.brass,eye.x,eye.y,eye.z,.084);lid.scale.set(.090,.080,.029);
      const bead=ball(decor,mat.ink,eye.x,eye.y,eye.z+side*.014,.078);bead.scale.z*=.43;
      ball(decor,mat.lamp,eye.x+.018,eye.y+.021,eye.z+side*.044,.018);
      for(let j=0;j<5;j++){
        const p=skinPoint(.75+.045*j,side>0?.56:Math.PI-.56,1.008);
        const knob=ball(decor,mat.jade,p.x,p.y,p.z,.041-.004*j);knob.scale.y*=.68;
      }
      const nodes=[[.10,.45],[.24,.16],[.36,.48],[.46,.28],[.54,.66],[.66,.51],[.74,.82],[.88,.34]];
      const p=nodes.map(([u,a])=>skinPoint(u,side>0?a:Math.PI-a,1.031));stars.push(...p);
      for(const [i,j] of [[0,1],[1,2],[2,3],[2,4],[3,4],[4,5],[5,6],[6,7]]){
        let prev=p[i];for(let n=1;n<=8;n++){const f=n/8,u=T.MathUtils.lerp(nodes[i][0],nodes[j][0],f),a=T.MathUtils.lerp(nodes[i][1],nodes[j][1],f);
          const next=skinPoint(u,side>0?a:Math.PI-a,1.031);chart.push(prev,next);prev=next;}
      }
      for(const [u,a] of [[.05,.25],[.19,.42],[.33,.74],[.52,1.24],[.72,1.19],[.94,.39]])stars.push(skinPoint(u,side>0?a:Math.PI-a,1.035));
      for(const sample of [finPoint,flukePoint]){
        const path=[0,.28,.60,.93].map(u=>sample(side,u,.25));stars.push(...path);
        for(let j=1;j<path.length;j++)chart.push(path[j-1],path[j]);
      }
    }
    function threads(points,color,chartLine){
      const o=k.lines(root,points,color);o.material=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,
        uniforms,vertexShader:deform+`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(flex(position),1.);}`,
        fragmentShader:`uniform float form;void main(){gl_FragColor=vec4(${color===0xffd683?'vec3(.95,.68,.31)':'vec3(.022,.083,.12)'},${chartLine?'mix(1.,.68,form)':'smoothstep(.45,.87,form)'});}`}));
      return o;
    }
    threads(jaw,0x163948,false);threads(chart,0xffd683,true);
    const g=keep(new T.BufferGeometry().setFromPoints(stars)),starU={...uniforms,h:{value:720}};
    const dots=new T.Points(g,keep(new T.ShaderMaterial({uniforms:starU,transparent:true,depthWrite:false,
      vertexShader:deform+`uniform float h;void main(){vec4 p=modelViewMatrix*vec4(flex(position),1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(h*.052/max(1.,-p.z),2.,12.);}`,
      fragmentShader:`void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.63,.22),vec3(1.,.95,.72),1.-smoothstep(.20,.69,d)),1.-smoothstep(.60,1.,d));}` })));
    root.add(dots);
    let deck;
    if(isHero){
      // A brass-domed observatory riding the whale gives the last wide shot scale.
      deck=group(decor);deck.position.set(-.26,.79,0);
      disc(deck,mat.brass,0,0,0,.39,.09);disc(deck,mat.ivory,0,.12,0,.265,.22);
      mesh(deck,keep(new T.SphereGeometry(.29,30,14,0,TAU,0,Math.PI/2)),mat.jade,0,.23,0);
      for(let i=0;i<8;i++){
        const a=TAU*i/8;const win=ball(deck,mat.lamp,.265*Math.cos(a),.15,.265*Math.sin(a),.046);win.scale.y*=1.36;
        const ps=[];for(let j=0;j<=10;j++){const b=j*Math.PI/20;ps.push(v(.294*Math.cos(b)*Math.cos(a),.23+.294*Math.sin(b),.294*Math.cos(b)*Math.sin(a)));}
        k.lines(deck,ps,0xf7cc89,false);
      }
      ring(deck,.29,.021,mat.gold,.23);bar(deck,mat.gold,v(0,.49,0),v(0,.82,0),.013);ball(deck,mat.lamp,0,.80,0,.036);
      const pole=v(-.28,.04,.16),tube=v(-.53,.32,.23);
      bar(deck,mat.brass,pole,tube,.032);bar(deck,mat.ivory,v(-.61,.28,.22),v(-.34,.42,.22),.053);
      for(let j=0;j<14;j++){const a=j*TAU/14;bar(deck,mat.brass,v(.376*Math.cos(a),.02,.376*Math.sin(a)),v(.376*Math.cos(a),.13,.376*Math.sin(a)),.007);}
      ring(deck,.376,.009,mat.gold,.13);
      batchLabGeometry(T,deck);
    }
    skins.push({root,decor,deck,uniforms,starU});whales.push(root);return root;
  }
  whale(true);whale(false);whale(false);
  // Light travels from the observatory to each calf's chart. Only after the
  // moving tip reaches its destination does that outline acquire a skin.
  const links=[1,2].map(j=>{
    const geometry=keep(new T.BufferGeometry()),coords=new T.BufferAttribute(new Float32Array(65*3),3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',coords);
    const m=keep(new T.LineDashedMaterial({color:j===1?0xffe1a2:0x94dce0,dashSize:.08,gapSize:.048,transparent:true,depthWrite:false}));
    const distances=new T.BufferAttribute(new Float32Array(65),1).setUsage(T.DynamicDrawUsage);geometry.setAttribute('lineDistance',distances);
    const line=new T.Line(geometry,m);line.frustumCulled=false;k.scene.add(line);
    const light=ball(k.scene,j===1?mat.lamp:mat.ice,0,0,0,.042);return {line,geometry,coords,distances,m,light};
  });
  const calls=[];
  const ringGeometry=keep(new T.TorusGeometry(1,.023,6,76));
  for(let i=0;i<4;i++){
    const m=keep(new T.MeshBasicMaterial({color:i<2?0xffce85:0x86e0df,transparent:true,depthWrite:false}));
    calls.push(mesh(k.scene,ringGeometry,m));
  }
  const beacon=ball(k.scene,mat.lamp,0,0,0,.034);
  const smooth=T.MathUtils.smoothstep;
  function poseAt(t,j,obj){
    const sail=smooth(t,beats.mind,beats.end-.35);
    const bow=smooth(t,beats.expand+.12,beats.dream-.08),lift=smooth(t,beats.dream-.08,beats.end-.54);
    const downbeat=beats.dream+.26+j*.20,phase=t-downbeat;
    const kick=Math.exp(-Math.pow((phase+.30)/.31,2))-1.16*Math.exp(-Math.pow((phase-.13)/.30,2));
    const bank=bow-lift;
    const x=1.26+2.10*sail+1.03*lift,y=2.06+1.18*sail+.34*lift,z=.10+.36*bank-.64*lift;
    if(!j){
      obj.position.set(x,y-.26*bank+.09*Math.sin(t*1.65),z);
      obj.rotation.set(-.10+.43*bank-.24*lift,-.20-.18*bank+.31*lift,.10-.24*bank+.18*lift);
    }else{
      const swim=smooth(t,beats.calls[j-1],beats.end-.4),arc=Math.sin(Math.PI*swim),sign=j===1?1:-1;
      obj.position.set(x+(j===1?2.04:-2.83)+sign*.75*arc,
        y+(j===1?1.81:1.29)+.27*arc+.15*Math.sin(t*2+j),z+(j===1?-4.45:-3.06)-sign*.56*arc);
      obj.rotation.set(-.23+sign*(.38*arc-.17*swim),-.2+sign*(.42*arc-.31),.17+sign*.20*Math.cos(Math.PI*swim));
    }
    // Continue the very same pose (including past wake samples) into deep space.
    const from=beats.dream+.93+j*.085,dt=Math.max(0,t-from);
    const flight=dt-.68*(1-Math.exp(-dt/.68)),turn=smooth(t,from,beats.end+1.22);
    const later=Math.max(0,t-beats.end-1.02),depart=later-.45*(1-Math.exp(-later/.45));
    obj.position.x+=1.29*flight+.64*(1-Math.exp(-flight))+3.58*depart;
    obj.position.y+=.48*flight+.59*depart;
    obj.position.z-=3.12*flight+1.28*depart;
    obj.rotation.y+=1.13*turn-.33*smooth(t,beats.end+.94,beats.end+2.85);
    obj.rotation.x-=.18*Math.sin(Math.PI*turn);
    return kick;
  }
  // A short exposure of both wing tips in world space. Older samples drift
  // through the star field independently of the present camera and whale.
  const wakeRows=68,life=1.52,history=keep(new T.BufferGeometry()),strip=[],indices=[];
  const poses=new T.BufferAttribute(new Float32Array((wakeRows+1)*4*3),3).setUsage(T.DynamicDrawUsage);
  const quats=new T.BufferAttribute(new Float32Array((wakeRows+1)*4*4),4).setUsage(T.DynamicDrawUsage);
  const clocks=new T.BufferAttribute(new Float32Array((wakeRows+1)*4*2),2).setUsage(T.DynamicDrawUsage);
  for(let row=0;row<=wakeRows;row++)for(let lane=0;lane<2;lane++){
    const a=row*4+lane*2;strip.push(row/wakeRows,-1,lane*2-1,row/wakeRows,1,lane*2-1);
    if(row<wakeRows)indices.push(a,a+1,a+4,a+1,a+5,a+4);
  }
  history.setIndex(indices);history.setAttribute('position',new T.Float32BufferAttribute(strip,3));
  history.setAttribute('centre',poses);history.setAttribute('rotor',quats);history.setAttribute('emitted',clocks);
  const wakeUniforms={age:{value:0},release:{value:beats.world+.20},leave:{value:beats.end+1.14},nearTip:{value:flukePoint(1,1,.5)},farTip:{value:flukePoint(-1,1,.5)}};
  const wake=mesh(k.scene,history,keep(new T.ShaderMaterial({uniforms:wakeUniforms,side:T.DoubleSide,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:flex+`attribute vec3 centre;attribute vec4 rotor;attribute vec2 emitted;uniform float age,release,leave;uniform vec3 nearTip,farTip;varying vec4 brush;
      vec3 spin(vec3 p){return p+2.*cross(rotor.xyz,cross(rotor.xyz,p)+rotor.w*p);}
      void main(){float f=position.x,edge=position.y,side=position.z;
        vec3 tip=mix(farTip,nearTip,step(0.,side));
        vec3 p=centre+spin(bend(tip,emitted.x,emitted.y)*1.02);
        float lag=age-emitted.x;
        p+=vec3(-2.25*lag, .10*lag+.095*sin(4.*lag+side)*lag,.23*side*lag);
        float width=(.021+.13*sin(f*3.14159)+.055*f)*edge;
        p+=spin(vec3(0.,width,width*side*.42));
        brush=vec4(f,edge,side,smoothstep(release,release+.37,emitted.x)*(1.-smoothstep(leave,leave+.95,emitted.x)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec4 brush;void main(){float f=brush.x,s=brush.y;vec3 color=mix(vec3(.16,.84,.84),vec3(1.,.65,.30),step(0.,brush.z));
        float silk=.23*exp(-s*s*2.7)+.73*exp(-abs(s-.47)*12.)+.53*exp(-abs(s+.51)*16.);
        gl_FragColor=vec4(color,silk*(1.-smoothstep(.05,1.,f))*brush.w);}` })));
  wake.frustumCulled=false;
  const historicalPose=new T.Object3D();
  function update(t,rise,form,h){
    const pulses=beats.calls.map(time=>t-time);
    skins.forEach(({root,decor,deck,uniforms,starU},j)=>{
      const age=j?pulses[j-1]:0,birth=j?smooth(age,.48,.94):smooth(rise,0,.62);
      root.visible=birth>.001;
      const s=[1.02,.46,.34][j];root.scale.setScalar(s*(.11+.89*birth));
      const shape=j?smooth(age,.76,1.28):form;
      uniforms.kick.value=poseAt(t,j,root);
      uniforms.clock.value=t+j;uniforms.form.value=shape;starU.h.value=h;decor.visible=shape>.72;
      if(deck)deck.scale.setScalar(smooth(shape,.72,.98));
    });
    wake.visible=t>beats.world+.20&&t<beats.end+2.09+life;wakeUniforms.age.value=t;
    if(wake.visible){
      for(let row=0;row<=wakeRows;row++){
        const time=t-life*row/wakeRows,kick=poseAt(time,0,historicalPose);
        const p=historicalPose.position,q=historicalPose.quaternion;
        for(let col=0;col<4;col++){const i=row*4+col;poses.setXYZ(i,p.x,p.y,p.z);quats.setXYZW(i,q.x,q.y,q.z,q.w);clocks.setXY(i,time,kick);}
      }
      poses.needsUpdate=quats.needsUpdate=clocks.needsUpdate=true;
    }
    const origin=whales[0].localToWorld(v(-.26,1.59,0));beacon.position.copy(origin);
    const flash=Math.max(...pulses.map(age=>Math.exp(-((age-.14)**2)/.030)));
    beacon.visible=form>.70;beacon.scale.setScalar(.034+.072*flash);
    // The observatory sends two expanding wavefronts in the direction of each reply.
    calls.forEach((ring,i)=>{
      const j=Math.floor(i/2),age=pulses[j]-.18*(i%2);
      ring.visible=age>=0&&age<.88;if(!ring.visible)return;
      const calf=whales[j+1].localToWorld(v(1.17,.29,.33));
      const f=smooth(age,0,.88);ring.position.copy(origin).lerp(calf,f*.54);
      ring.position.y+=.18*Math.sin(Math.PI*f);ring.lookAt(calf);
      ring.scale.setScalar(.065+.58*f);ring.material.opacity=.76*(1-f)*smooth(age,0,.07);
    });
    links.forEach(({line,geometry,coords,distances,m,light},j)=>{
      const age=pulses[j];line.visible=light.visible=age>0&&age<1.49;if(!line.visible)return;
      const target=whales[j+1].localToWorld(v(1.17,.29,.33)),via=origin.clone().lerp(target,.55);
      via.y+=.39;const curve=new T.QuadraticBezierCurve3(origin,via,target);
      const head=T.MathUtils.smoothstep(age,0,.60),tail=T.MathUtils.smoothstep(age,.61,1.49),p=v(),previous=v();let length=0;
      for(let i=0;i<65;i++){curve.getPoint(i/64,p);coords.setXYZ(i,p.x,p.y,p.z);if(i)length+=p.distanceTo(previous);distances.setX(i,length);previous.copy(p);}
      const a=Math.floor(64*tail),b=Math.ceil(64*head);geometry.setDrawRange(a,Math.max(0,b-a+1));m.opacity=.78*(1-tail);
      coords.needsUpdate=distances.needsUpdate=true;curve.getPoint(head,light.position);light.scale.setScalar(.051*(1-tail));
    });
  }
  return {update,hero:whales[0]};
}
