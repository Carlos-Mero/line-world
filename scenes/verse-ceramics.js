'use strict';

function createCeramicShots(a,cues){
  const {T,cel,place,phase,ease,between,path,line,circle,type}=a;
  function workshop(parent) {
    cel(parent,1600,900,(c,w,h)=>{
      c.fillStyle='#bdd8cc';c.fillRect(0,0,w,h);
      path(c,'M0 0 H930 L276 587 H0Z','#dfe9cd');
      path(c,'M963 0 H1156 L506 587 H315Z','#dfe9cd');
      // A shelf seen through the same studio window as the light source.
      path(c,'M0 0 H136 V552 L0 619Z','#6a9ca6');
      for(const [x,y,s,colour] of [[30,220,1,'#f4deaf'],[92,237,.75,'#d18877'],[1500,245,.77,'#8db5af'],[1552,246,1,'#f5d89c']]){
        c.save();c.translate(x,y);c.scale(s,s);
        path(c,'M-18 -32 Q-18 -13 -30 2 Q-42 18 -32 45 Q-24 62 15 59 Q47 55 46 29 Q44 4 27 -7 L23 -33Z',colour,'#668489',2);
        c.restore();
      }
      path(c,'M0 277 H173 V291 H0Z','#658591');path(c,'M1416 281 H1600 V297 H1416Z','#638592');
      path(c,'M0 578 L1600 480 V900 H0Z','#ecbc91');
      path(c,'M0 591 L1600 492 V508 L0 609Z','#c99882');
      for(let i=0;i<20;i++){const x=(i*161)%1600,y=620+(i*47)%296;line(c,[[x,y],[x+82,y-5],[x+109,y-8]],'#d39f84',1.8);}
      path(c,'M-50 586 L584 544 L758 900 H94Z','#72abae');
      for(let i=0;i<9;i++)line(c,[[i*70-40,584-i*4],[i*70+117,900]],'#90bab3',3);
      // Brushes and glaze swatches on the worktable locate the finished
      // ceramic in an illustrator's studio, with the left lower field clear.
      c.save();c.translate(171,531);
      for(const [x,y,dx] of [[-24,-80,-42],[2,-90,8],[22,-74,49]]){
        line(c,[[x,14],[dx,y]],'#9f715d',7);line(c,[[dx,y],[dx+(dx-x)*.12,y-13]],'#e4c28f',8);
        path(c,`M${dx-4} ${y-12}q-4 -13 3 -27q8 12 6 26Z`,'#536b76');
      }
      path(c,'M-43 -25 Q-6 -33 44 -25 L38 42 Q4 53 -33 44Z','#a0c8bb','#547b84',3);
      path(c,'M-39 -8 Q1 1 42 -10 L40 2 Q-1 13 -37 3Z','#57899a');c.restore();
      path(c,'M177 612 L310 585 365 607 231 636Z','#ffedc9','#bf9882',2);
      for(const [i,col] of ['#4c8597','#8bc4b6','#ea9375'].entries()){
        path(c,`M${204+i*38} ${614-i*8}l22 -5 9 4 -21 6Z`,col);
      }
      // A single demitasse gives the classic teapot a scale.
      c.save();c.translate(1419,605);
      c.fillStyle='#ba9985';c.beginPath();c.ellipse(10,9,74,13,0,0,Math.PI*2);c.fill();
      c.fillStyle='#f9dcad';c.beginPath();c.ellipse(0,1,77,14,0,0,Math.PI*2);c.fill();
      path(c,'M40 -41 Q74 -57 73 -32 Q70 -13 44 -13',null,'#557e89',10);
      path(c,'M-54 -52 Q-49 -10 -24 -3 Q6 8 32 -5 Q48 -16 49 -50Z','#f8e8c8','#617a82',2);
      path(c,'M-47 -35 Q0 -18 46 -36 L44 -30 Q2 -12 -45 -29Z','#628e9c');
      c.fillStyle='#527485';c.beginPath();c.ellipse(-2,-52,52,10,0,0,Math.PI*2);c.fill();
      c.fillStyle='#b87959';c.beginPath();c.ellipse(-2,-50,44,6,0,0,Math.PI*2);c.fill();c.restore();
    },800,450,-325);
  }
  function plinth(parent,x,y,r){
    // Cylinders use the same tilted display axis as the model to place its base on the wheel.
    const shadow=new T.Mesh(new T.CircleGeometry(1,72),new T.MeshBasicMaterial({color:0xaa9384,transparent:true,opacity:.48,depthWrite:false}));
    parent.add(shadow);place(shadow,x+20,y+21,-38);shadow.scale.set(r*1.07,r*.19,1);
    const group=new T.Group();parent.add(group);place(group,x,y,0);group.rotation.x=.19;
    for(const [height,radius,offset,color] of [[22,r,-12,'#506c79'],[11,r+2,3,'#98b9ac'],[6,r-3,12,'#f1daab']]){
      const m=new T.Mesh(new T.CylinderGeometry(radius,radius,height,96),new T.MeshBasicMaterial({color}));group.add(m);m.position.y=offset;
    }
    const ring=new T.Mesh(new T.TorusGeometry(r*.83,1.4,6,90),new T.MeshBasicMaterial({color:0xb09d81}));
    group.add(ring);ring.rotation.x=Math.PI/2;ring.position.y=16;return group;
  }
  const studio=new T.Group();
  workshop(studio);
  plinth(studio,238,594,154);
  plinth(studio,1070,599,292);
  const labels=cel(studio,1600,900,(c)=>{
    type(c,'GOURAUD',141,258,22,'#426577',700);type(c,'PHONG',1036,174,22,'#426577',700);
    path(c,'M186 271 H225 L238 294',null,'#698a8c',2);path(c,'M1080 187 H1138 L1161 211',null,'#698a8c',2);
  },800,450,-120,true);
  const light={value:new T.Vector3()};
  const litFn=`uniform vec3 source;
    vec2 illumination(vec3 n){
      n=normalize(n);vec3 l=normalize(source);
      return vec2(max(0.,dot(n,l)),pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),72.));
    }
    vec3 jadeColour(vec2 lit,vec3 n){
      vec3 jade=mix(vec3(.06,.22,.27),vec3(.43,.77,.62),lit.x);
      jade=mix(jade,vec3(.66,.88,.69),smoothstep(.78,.95,lit.x)*.54);
      return mix(vec3(.065,.18,.23),jade+vec3(1.,.91,.63)*lit.y,smoothstep(.025,.15,n.z));
    }`;
  const gouraud=new T.Mesh(new T.IcosahedronGeometry(135,2),new T.ShaderMaterial({
    uniforms:{source:light},
    vertexShader:`varying vec3 vn;varying vec2 lit;
      ${litFn}
      void main(){vn=normalize(normalMatrix*normal);lit=illumination(vn);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vn;varying vec2 lit;
      ${litFn}
      void main(){gl_FragColor=vec4(jadeColour(lit,normalize(vn)),1.);
        #include <colorspace_fragment>
      }`}));
  studio.add(gouraud);place(gouraud,238,438,40);

  // The Utah model has 32 bicubic patches. Lay its rotational patches along
  // latitude bands with common seam vertices. The spout and handle start
  // inside the sphere and emerge from its sides as the clay opens out.
  const segments=20,radius=181;
  const geometry=new VerseTeapotGeometry(radius,segments);
  const position=geometry.attributes.position,uv=geometry.attributes.uv;
  const orb=new Float32Array(position.count*3);
  const latitude=[[42,54],[54,96],[96,147],null,null,[0,16],[16,42],[180,147]];
  const v=new T.Vector3();
  for(let i=0;i<position.count;i++){
    const patch=Math.floor(i/((segments+1)**2));
    const band=latitude[Math.floor(patch/4)];
    v.fromBufferAttribute(position,i);
    if(band){
      const phi=T.MathUtils.degToRad(between(band[0],band[1],1-uv.getY(i)));
      const azimuth=Math.atan2(v.z,v.x);
      v.set(Math.sin(phi)*Math.cos(azimuth),Math.cos(phi),Math.sin(phi)*Math.sin(azimuth));
      v.multiplyScalar(radius);
    }else{
      v.normalize().multiplyScalar(radius*.68);
    }
    v.toArray(orb,i*3);
  }
  geometry.setAttribute('orbPosition',new T.BufferAttribute(orb,3));
  const form={value:0},glaze={source:light,form,reveal:{value:0},meshInk:{value:0},sunMatch:{value:0}};
  const deform=`attribute vec3 orbPosition;uniform float form;
    vec3 clay(){return mix(orbPosition,position,form);}
    vec3 clayNormal(){return normalize(mix(normalize(orbPosition),normal,form));}`;
  const china=new T.ShaderMaterial({uniforms:glaze,side:T.DoubleSide,
    vertexShader:`varying vec3 vn,modelPoint,radial;varying vec2 patchUV;
      ${deform}
      void main(){vn=normalMatrix*clayNormal();modelPoint=position/181.;radial=normalize(orbPosition);patchUV=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(clay(),1.);}`,
    fragmentShader:`varying vec3 vn,modelPoint,radial;varying vec2 patchUV;
      uniform float reveal,meshInk,sunMatch,form;
      ${litFn}
      float sideOf(vec2 a,vec2 b,vec2 p){return (p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x);}
      float triangle(vec2 p,vec2 a,vec2 b,vec2 c){vec3 v=vec3(sideOf(a,b,p),sideOf(b,c,p),sideOf(c,a,p));
        return step(0.,min(min(v.x,v.y),v.z))+step(max(max(v.x,v.y),v.z),0.);}
      void main(){
        vec3 n=normalize(vn);if(!gl_FrontFacing)n=-n;
        float sun=dot(n,normalize(source));
        vec3 cobalt=vec3(.041,.20,.29), coral=vec3(.85,.265,.15),ivory=vec3(.96,.87,.68);
        float y=modelPoint.y, lon=atan(modelPoint.x,modelPoint.z);
        vec3 paint=ivory;
        float wave=-.40+.037*sin(lon*12.);
        float band=1.-smoothstep(.033,.042,abs(y-wave));
        paint=mix(paint,cobalt,max(band,1.-smoothstep(.014,.021,abs(y+.52))));
        paint=mix(paint,coral,1.-smoothstep(.012,.019,abs(y+.57)));
        // A band of kiln-stamped lozenges wraps around the belly in model space.
        vec2 stamp=vec2(fract(lon*6.366+.5)-.5,(y+.26)*8.);
        float diamond=abs(stamp.x)+abs(stamp.y);
        paint=mix(paint,cobalt,.78*(1.-smoothstep(.034,.077,abs(diamond-.26))));
        paint=mix(paint,cobalt,step(.72,y)*.89);
        paint=mix(paint,ivory,step(.84,y));paint=mix(paint,cobalt,step(.91,y));
        // Folded-paper maker's mark fired into the glaze, repeated by longitude.
        vec2 decal=vec2(fract(lon*1.44+.5)-.5,(y-.015)*.95);
        float wing=triangle(decal,vec2(-.32,.16),vec2(.32,.12),vec2(-.14,-.16));
        float fold=triangle(decal,vec2(-.32,.16),vec2(.32,.12),vec2(-.08,-.012));
        paint=mix(paint,cobalt,wing);paint=mix(paint,coral,fold);
        vec3 colour=paint*mix(vec3(.42,.58,.72),vec3(1.03,1.,.94),.45*smoothstep(-.22,-.17,sun)+.55*smoothstep(.45,.50,sun));
        float spec=dot(n,normalize(normalize(source)+vec3(0.,0.,1.)));colour+=vec3(.23,.24,.18)*smoothstep(.95,.965,spec);
        colour=mix(vec3(.047,.14,.19),colour,smoothstep(.016,.11,abs(n.z)));
        vec2 cell=abs(fract(patchUV*5.+.5)-.5)/max(fwidth(patchUV)*5.,vec2(.0001));
        float wire=1.-smoothstep(.58,1.55,min(cell.x,cell.y));
        vec3 ray=normalize(radial);
        vec2 latlon=vec2(atan(ray.z,ray.x)/6.283185+.5,acos(clamp(ray.y,-1.,1.))/3.141593)*vec2(28.,14.);
        vec2 dist=abs(fract(latlon+.5)-.5)/max(fwidth(latlon),vec2(.0001));
        float orbWire=1.-smoothstep(.5,1.5,min(dist.x,dist.y));
        vec3 glazedLight=jadeColour(illumination(n),n);
        vec3 net=mix(glazedLight,vec3(.064,.22,.26)+glazedLight*.20,meshInk*.86);
        net=mix(net,vec3(.69,.91,.73),meshInk*mix(orbWire,wire,form));
        float coat=1.-smoothstep(reveal-.085,reveal+.085,modelPoint.x);
        gl_FragColor=vec4(mix(mix(net,colour,coat),vec3(1.,.79,.43),sunMatch),1.);
        #include <colorspace_fragment>
      }`});
  const pot=new T.Mesh(geometry,china);studio.add(pot);place(pot,1070,395,40);
  const contour=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:{form},side:T.BackSide,
    vertexShader:`${deform}
      void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(clay()+clayNormal()*2.2*form,1.);}`,
    fragmentShader:`void main(){gl_FragColor=vec4(.061,.15,.20,1.);
      #include <colorspace_fragment>
    }`}));
  pot.add(contour);
  // Visible vertex samples on the lit hemisphere show where Gouraud evaluates light.
  const sampleGeo=new T.BufferGeometry(),samplePoints=[];
  const ico=new T.IcosahedronGeometry(136,2),unique=new Set();
  const p=new T.Vector3();
  for(let i=0;i<ico.attributes.position.count;i++){
    p.fromBufferAttribute(ico.attributes.position,i);
    const key=p.toArray().map(Math.round).join(',');
    if(p.z>45&&!unique.has(key)){samplePoints.push(...p.toArray());unique.add(key);}
  }
  ico.dispose();sampleGeo.setAttribute('position',new T.Float32BufferAttribute(samplePoints,3));
  const samples=new T.Points(sampleGeo,new T.PointsMaterial({color:0xffdc97,size:4.8,transparent:true,depthWrite:false}));
  gouraud.add(samples);
  const normals=new T.Group();studio.add(normals);
  for(const angle of [-1.65,-1.30,-.95,-.60,-.25]){
    const x=1070+181*Math.cos(angle),y=395+181*Math.sin(angle);
    const arrow=cel(normals,60,12,c=>path(c,'M1 6 H50 M46 2 L54 6 46 10',null,'#db765e',2.7),
      x+24*Math.cos(angle),y+24*Math.sin(angle),240,true);
    arrow.rotation.z=-angle;
  }
  const study=cues[6],tea=cues[7];
  function updateStudio(t){
    const sweep=ease(phase(t,study.start,tea.start+.12));
    const potLight=ease(phase(t,tea.start,tea.hits[7][1]));
    light.value.set(between(between(-.88,.51,sweep),-.54,potLight),between(.4,.75,potLight),.88);
    gouraud.rotation.y=.30+.30*sweep;
    const annotated=ease(phase(t,study.hits[5][1],study.hits[6][1]));
    const isolate=ease(phase(t,study.hits[8][1],tea.hits[4][1]+.14));
    samples.material.opacity=(.35+.55*sweep)*(1-isolate);
    labels.material.opacity=1-isolate;
    for(const arrow of normals.children)arrow.material.opacity=annotated*(1-isolate);
    normals.visible=annotated>0&&isolate<1;
    const zoom=1+.34*isolate;
    studio.scale.set(zoom,zoom,1);
    studio.position.set((105-270*zoom)*isolate,(15-55*zoom)*isolate,0);
    form.value=ease(phase(t,tea.start,tea.hits[6][1]+.02));
    glaze.meshInk.value=ease(phase(t,study.hits.at(-1)[1],tea.hits[1][1]+.10));
    glaze.sunMatch.value=1-ease(phase(t,study.start,study.hits[1][1]+.10));
    glaze.reveal.value=between(-2.4,2.5,ease(phase(t,tea.hits[3][1]+.12,tea.hits[8][1]+.13)));
    contour.visible=form.value>.04;
    pot.rotation.set(.19,-.52+.81*ease(phase(t,tea.start-.46,tea.end)),0);
  }
  return [{group:studio,update:updateStudio},{group:studio,update:updateStudio}];
}
