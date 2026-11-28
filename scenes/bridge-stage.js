'use strict';

function createBridgeStage(T,renderer,art,world,images,cues){
  const {scene,group,box,cyl,orb,rod,ring,surface,mat,keep}=world;
  const survey=group(scene),draft=group(scene);
  const overlay=new T.Scene(),paperCam=art.camera(),press=group(overlay);
  const cam=new T.PerspectiveCamera(35,16/9,.08,120),eye=new T.Vector3(),at=new T.Vector3();
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function line3(g,pts,color,opacity=1){
    const geo=keep(new T.BufferGeometry().setFromPoints(pts)),material=keep(new T.LineBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false}));
    const line=new T.Line(geo,material);g.add(line);return line;
  }
  function label(g,width,height,draw){
    const map=keep(art.texture(768,Math.round(768*height/width),draw));
    return world.mesh(g,keep(new T.PlaneGeometry(width,height)),keep(new T.MeshBasicMaterial({map,side:T.DoubleSide})));
  }
  function table(g,r){
    cyl(g,0,-1.67,0,r,r,.14,mat.ink,72);cyl(g,0,-1.55,0,r*.997,r*.987,.12,mat.wood,72);
    cyl(g,0,-1.46,0,r*.985,r*.985,.08,mat.sea,72);
    const dial=label(g,r*2,r*2,(c,w,h)=>{
      c.clearRect(0,0,w,h);c.translate(w/2,h/2);
      for(const rad of [.398,.432,.473])art.circle(c,0,0,w*rad,null,'#d8d0a0',1.6);
      for(let j=0;j<96;j++){
        const a=j*Math.PI/48,R=w*.473,d=j%8?5:15;
        art.line(c,[[R*Math.cos(a),R*Math.sin(a)],[(R-d)*Math.cos(a),(R-d)*Math.sin(a)]],'#dfc990',j%8?1.5:3);
      }
    });dial.material.transparent=true;dial.material.alphaTest=.04;dial.position.y=-1.414;dial.rotation.x=-Math.PI/2;
  }
  table(survey,4.36);table(draft,4.04);
  const bulbs=[],signals=[],shutters=[];
  const beamInk=[0xffbc61,0x78d4d3].map(color=>keep(new T.MeshBasicMaterial({color,transparent:true,opacity:.72,depthWrite:false})));
  const sampleInk=[0xffe1a1,0xb8f1df].map(color=>keep(new T.MeshBasicMaterial({color})));
  for(const [i,a] of [-1.25,.97,2.66,-2.48].entries()){
    const x=3.58*Math.sin(a),z=3.35*Math.cos(a),camera=group(survey,x,.46+.44*(i%2),z);
    camera.lookAt(.48,2.245,.64);
    box(camera,0,0,0,.70,.53,.53,mat.ink);box(camera,0,.03,-.22,.75,.58,.12,mat.wood);
    box(camera,0,.046,.255,.62,.43,.06,mat.sea);
    box(camera,0,.03,-.292,.56,.36,.048,mat.ink);
    const monitor=world.mesh(camera,keep(new T.PlaneGeometry(.48,.29)),keep(new T.ShaderMaterial({
      uniforms:{photo:{value:images.views[[8,2,4,6][i]].texture}},
      vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 p;uniform sampler2D photo;void main(){vec4 s=texture2D(photo,p);gl_FragColor=vec4(s.rgb*.72+vec3(.29,.50,.48)*(1.-s.a),1.);}'
    })),0,.035,-.319);monitor.rotation.y=Math.PI;
    const shutter=box(camera,.21,.28,-.067,.11,.085,.09,mat.ochre);shutters.push(shutter);
    for(let j=0;j<4;j++){const lens=cyl(camera,0,.026,.32+j*.072,.223-j*.017,.216-j*.017,.082,j%2?mat.wood:mat.ink,24);lens.rotation.x=Math.PI/2;}
    const glass=orb(camera,0,.026,.595,.14,.14,.031,mat.mint);orb(camera,-.04,.079,.62,.040,.032,.009,mat.paper);
    box(camera,-.18,.347,0,.21,.139,.16,mat.ink);orb(camera,.22,.30,.08,.066,.031,.066,mat.ochre);
    cyl(survey,x,-.14,z,.075,.065,1.04+camera.position.y,mat.dark,10);
    for(let k=0;k<3;k++){const ang=k*2.094+a;rod(survey,[x,-.35,z],[x+.43*Math.cos(ang),-1.41,z+.43*Math.sin(ang)],.044,mat.wood);}
    const start=glass.getWorldPosition(v(0,0,0)),end=v(.48,2.245,.64);
    const ray=group(survey);
    rod(ray,start.toArray(),end.toArray(),.013,beamInk[i%2],6);
    for(const [dx,dy] of [[-.41,-.37],[.33,.28]])line3(ray,[start,end.clone().add(v(dx,dy,-.03))],i%2?0x6ac5cb:0xffbb65,.56);
    const focus=end.clone().sub(start).multiplyScalar(.35).add(start);
    const dir=end.clone().sub(start).normalize(),side=v(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side);
    const gateCorners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>focus.clone().addScaledVector(side,.255*x).addScaledVector(up,.165*y));
    line3(ray,[...gateCorners,gateCorners[0]],i%2?0x73bebc:0xe9bb69,.76);
    for(const corner of gateCorners)line3(ray,[start,corner],0x679b9a,.64);
    signals.push({ray,start});
    for(let k=0;k<6;k++){const b=orb(survey,0,0,0,.052,.052,.052,sampleInk[i%2]);bulbs.push({b,start,end,offset:k/6+i*.11,i});}
  }
  const images3D=[],pins=[],landmarks=[],vanes=[];
  // Calibrate two cameras against the same still rotor. The recovered points
  // below depend only on their measured image coordinates and camera matrices.
  world.pose(.44);world.island.updateWorldMatrix(true,true);
  const hub=world.rotor.localToWorld(v(0,0,.09)),points=[hub];
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2,local=(x,y)=>world.rotor.localToWorld(v(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),.04));
    points.push(local(0,.29),local(.17,.35),local(.34,1.39),local(0,1.43));
  }
  const cameras=[v(-3.95,2.45,3.72),v(4.18,2.83,3.56)],saved=renderer.getRenderTarget();
  survey.visible=draft.visible=world.distance.visible=world.sky.visible=false;
  const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();renderer.setClearColor(0xa3c7bc,1);
  try{for(const [j,pos] of cameras.entries()){
    const src=new T.PerspectiveCamera(54,1.44,.08,40);src.position.copy(pos);src.lookAt(.24,1.18,0);src.updateMatrixWorld();
    const rt=keep(new T.WebGLRenderTarget(576,400,{samples:2}));renderer.setRenderTarget(rt);renderer.render(scene,src);
    const dist=1.61,h=2*dist*Math.tan(54*Math.PI/360),w=h*src.aspect,film=group(draft);
    film.position.copy(pos).addScaledVector(src.getWorldDirection(v(0,0,0)),dist);film.quaternion.copy(src.quaternion);
    box(film,0,0,-.048,w+.13,h+.17,.075,mat.cream);
    world.mesh(film,keep(new T.PlaneGeometry(w,h)),keep(new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide})),0,.0,.0);
    for(const side of [-1,1]){box(film,side*(w*.5+.037),0,.021,.049,h+.16,.047,mat.wood);}
    const marks=points.map(p=>{const q=p.clone().project(src);return film.localToWorld(v(q.x*w/2,q.y*h/2,0));});
    const platePins=[0,4,8,12,16].map(i=>{
      const q=points[i].clone().project(src);
      return ring(film,q.x*w/2,q.y*h/2,.022,i===0?.063:.046,.009,j?mat.sea:mat.brick);
    });
    pins.push(platePins);
    const rail=film.getWorldPosition(v(0,0,0));rod(draft,[rail.x,-1.41,rail.z],[rail.x,rail.y-.42,rail.z],.038,mat.dark);
    images3D.push(marks);
  }}finally{renderer.setRenderTarget(saved);renderer.setClearColor(clear,alpha);}
  function intersect(a,b){
    const d=a.clone().sub(cameras[0]).normalize(),e=b.clone().sub(cameras[1]).normalize(),r=a.clone().sub(b);
    const dot=d.dot(e),t=(dot*e.dot(r)-d.dot(r))/(1-dot*dot);
    return a.clone().addScaledVector(d,t);
  }
  const recovered=points.map((_,i)=>intersect(images3D[0][i],images3D[1][i]));
  const tracers=[];
  for(const i of [0,4,8,12,16]){
    for(let j=0;j<2;j++){
      const p=images3D[j][i],end=recovered[i],r=rod(draft,p.toArray(),end.toArray(),i===0?.014:.009,j?mat.sea:mat.brick,6);
      const bead=orb(draft,p.x,p.y,p.z,.035,.035,.035,j?mat.mint:mat.ochre);
      tracers.push({r,p,end,bead,mark:pins[j][i/4],index:i/4});
    }
    const p=recovered[i],peg=orb(draft,p.x,p.y,p.z,.052,.052,.052,mat.ochre);
    const halo=ring(draft,p.x,p.y,p.z+.036,.089,.010,mat.sea);landmarks.push({peg,halo});
  }
  for(let j=0;j<4;j++){
    const frame=group(draft,...hub.toArray()),p=recovered.slice(1+4*j,5+4*j).map(q=>q.clone().sub(hub));
    surface(frame,p.flatMap(v=>v.toArray()),[0,1,2,0,2,3],mat.cream);line3(frame,[...p,p[0]],0x346b77);
    rod(frame,[0,0,0],p[3].toArray(),.025,mat.wood);
    for(const s of [.18,.40,.62,.84]){
      const a=p[0].clone().lerp(p[3],s),b=p[1].clone().lerp(p[2],s);a.z+=.008;b.z+=.008;
      rod(frame,a.toArray(),b.toArray(),.010,mat.sea,5);
    }
    // Tension wires join opposite corners of the recovered sail quadrilateral.
    line3(frame,[p[0],p[2]],0xb36549,.90);
    line3(frame,[p[1],p[3]],0xb36549,.90);
    vanes.push(frame);
  }
  orb(draft,hub.x,hub.y,hub.z,.139,.139,.139,mat.ochre);
  for(const [y,r] of [[.13,.70],[1.14,.86],[2.18,.64],[2.60,.39]]){
    const hoop=ring(draft,.48,y,-.26,r,.018,mat.sea);hoop.rotation.x=Math.PI/2;
  }
  for(let j=0;j<8;j++){const a=j*Math.PI/4;line3(draft,[v(.48+.70*Math.cos(a),.13,-.26+.70*Math.sin(a)),v(.48+.49*Math.cos(a),2.23,-.26+.49*Math.sin(a)),v(.48,2.93,-.26)],0x456f77,.80);}
  cyl(draft,.48,-.67,-.26,.27,.16,1.5,mat.wood,16);

  // Letterpress sorts physically descend onto a proof. Each word also opens
  // the associated landscape layer at its own vocal onset.
  const words=['云海','花坡','风'],sorts=[];
  art.cel(press,559,239,(c,w,h)=>{
    art.path(c,'M17 76 L518 41 552 60 549 153 40 219 9 192Z','#42646c','#2d5059',4);
    art.path(c,'M21 79 L517 49 539 62 47 103Z','#e1aa6c','#4c6364',3);
    for(const x of [32,515]){
      art.path(c,'M'+(x-13)+' 119 v-89 q13 -24 27 -2 v90Z','#bc9766','#425b60',3);
      art.circle(c,x,31,11,'#657e7b','#304f5d',3);art.circle(c,x,31,4,'#f0cf91');
    }
    art.line(c,[[32,31],[515,5]],'#445e65',9);art.line(c,[[32,28],[515,2]],'#e9c38a',3);
  },320,251,-1,true);
  art.cel(press,548,220,(c,w,h)=>{
    art.path(c,'M7 44 L506 13 541 39 528 180 43 212 7 190Z','#506e71','#35545f',3);
    art.path(c,'M12 36 L507 8 536 31 35 62Z','#e0bd88','#5b6e67',3);
    art.path(c,'M19 70 L529 40 522 165 37 197Z','#f9e7c5','#ae9d80',3);
    for(let j=0;j<13;j++){const x=39+j*37;art.circle(c,x,84-(x-39)*.058,3,'#b7a288');}
    art.line(c,[[43,178],[503,151]],'#ab9c76',2);
  },316,275,0,true);
  words.forEach((word,j)=>{
    const stamp=art.cel(press,135,100,c=>{
      art.path(c,'M4 21 L112 8 130 20 127 80 18 91 4 78Z','#a56e52','#4a5a59',3);
      art.path(c,'M5 18 L114 6 125 16 16 31Z','#deb37a','#655d50',2);
      art.path(c,'M16 31 L128 18 124 76 19 89Z','#3c6870','#395761',3);
      art.type(c,word,word.length===1?51:30,68,37,'#fff1cb',700,'serif');
    },170+j*144,248-j*8,4,true);
    const impression=art.cel(press,130,67,c=>art.type(c,word,word.length===1?44:17,51,42,'#486e70',700,'serif'),176+j*144,294-j*8,2,true);
    sorts.push({stamp,impression});
  });
  press.rotation.z=.035;
  const flight=createBridgeFlight(T,world,cues);
  const closePoint=new T.Vector2(.5,.5);
  let splats;
  function draw(r,i,t,w,h){
    const c=cues[i],beat=(a,b)=>art.ease(art.phase(t,c.hits[a][1],c.hits[b][1])),p=art.phase(t,c.start,c.end);
    world.island.visible=![2,5].includes(i);world.sky.visible=true;world.distance.visible=i===3||i>=6;
    survey.visible=i===0;draft.visible=i===5;flight.select(i);
    if(splats)splats.mesh.visible=false;press.visible=i===6;
    world.pose(.44);cam.fov=35;
    if(i===0){
      const push=beat(3,8);eye.set(5.5-2.4*push,5.15-.80*push,9.15-.20*push);at.set(.08-.38*push,.86+.25*push,0);
      signals.forEach(({ray,start},j)=>{
        const age=t-c.hits[2+j][1],reach=art.ease(art.phase(age,0,.23));
        ray.visible=reach>0;ray.scale.setScalar(reach);ray.position.copy(start).multiplyScalar(1-reach);
        shutters[j].position.y=.28-.058*Math.exp(-age*age/.010);
      });
      bulbs.forEach(({b,start,end,offset,i})=>{
        const age=t-c.hits[2+i][1],v=(Math.max(0,age)*.88+offset)%1;b.position.copy(start).lerp(end,v);
        b.visible=age>0&&v<art.ease(art.phase(age,0,.23));b.scale.setScalar(.035+.025*Math.sin(v*Math.PI));
      });
    }else if(i===2){
      if(!splats){world.island.visible=true;world.pose(.44);splats=createBridgeSplats(T,world);world.island.visible=false;}
      const assemble=beat(2,11),pull=beat(0,9);eye.set(-4.8+5.9*pull,3.70+.59*pull,10.25-.60*pull);at.set(-.45,1.38-.13*pull,0);
      cam.position.copy(eye);cam.lookAt(at);cam.updateProjectionMatrix();splats.update(cam,assemble,1.55-.50*assemble,w,h);
    }else if(i===3){
      const glide=art.ease(p);eye.set(1.10+3.94*glide,4.29-1.94*glide,9.65-2.74*glide);at.set(-.45+.65*glide,1.25+.46*glide,0);
      world.pose(.44+1.02*glide);
      flight.drawDart(p);
    }else if(i===5){
      const orbit=beat(0,9);eye.set(-2.05+3.25*orbit,3.20+.57*orbit,10.36-.45*orbit);at.set(-.11,1.08+.23*orbit,0);
      const hits=[2,4,6,5,7].map(k=>c.hits[k][1]);
      tracers.forEach(({r,p,end,bead,mark,index})=>{
        const age=t-hits[index],fraction=art.ease(art.phase(age,0,.43));
        r.visible=fraction>.002;r.position.copy(p).lerp(end,.5*fraction);r.scale.y=p.distanceTo(end)*fraction;
        bead.position.copy(p).lerp(end,fraction);bead.visible=age>=0&&age<.43;
        mark.visible=age>-.10;mark.scale.setScalar(1+.45*Math.exp(-(age*age)/.013));
      });
      landmarks.forEach(({peg,halo},j)=>{
        const age=t-hits[j]-.43,appear=art.ease(art.phase(age,-.08,.10));
        peg.visible=appear>0;peg.scale.setScalar(.052*appear);
        halo.visible=age>=0&&age<.26;halo.scale.setScalar(1+1.3*art.ease(art.phase(age,0,.26)));
        if(j>0){const growth=art.ease(art.phase(age,0,.29));vanes[j-1].visible=growth>0;vanes[j-1].scale.setScalar(growth);}
      });
    }else if(i===6){
      const fog=beat(3,6),flowers=beat(5,8),wind=beat(8,10);
      world.pose(flight.rotorAngle(t),flowers,.08+.92*fog,t-c.hits[8][1]);world.distance.position.y=-2.6*(1-fog);
      const enter=beat(0,4);
      eye.set(1.20,3.77,9.91).lerp(v(2.9-1.87*p,2.72+.29*p,7.77+.35*p),enter);
      at.set(-.11,1.31,0).lerp(v(-1.16+.17*p,1.54,0),enter);
      sorts.forEach(({stamp,impression},j)=>{
        const hit=c.hits[[3,5,8][j]][1],age=t-hit;
        const down=art.ease(art.phase(t,hit-.14,hit+.025))*(1-art.ease(art.phase(t,hit+.04,hit+.25)));
        art.place(stamp,164+j*144,191-j*8+78*down,4);stamp.rotation.z=.051-.045*down;
        impression.visible=age>.015;impression.material.opacity=art.ease(art.phase(age,.015,.08));
      });press.position.x=12-626*(1-enter)-690*wind*art.ease(art.phase(t,c.hits[10][1],c.end));
      flight.drawSeed(t,.83*wind);
    }else{
      const chase=beat(4,11),follow=art.ease(art.phase(t,c.start,flight.release+.44));world.pose(flight.rotorAngle(t),1,1,t-cues[6].hits[8][1]);
      flight.drawSeed(t,.83+chase*.20);
      const seed=flight.seed.position;
      eye.set(1.03,3.01,8.12).lerp(seed.clone().add(v(.63,.40,3.26)),follow);
      at.set(-.99,1.54,0).lerp(seed.clone().add(v(.12,.14,0)),follow);cam.fov=35-3.5*chase;
    }
    if(i!==6)world.distance.position.y=0;
    cam.position.copy(eye);cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    world.sky.position.copy(eye);
    if(i===7){const pt=flight.seed.position.clone().project(cam);closePoint.set(.5+.5*pt.x,.5+.5*pt.y);}
    r.shadowMap.needsUpdate=i!==2;r.render(scene,cam);
    if(i===6){const auto=r.autoClear;r.autoClear=false;try{r.clearDepth();r.render(overlay,paperCam);}finally{r.autoClear=auto;}}
  }
  return {draw,closePoint,dispose(){splats?.dispose();for(const root of [survey,draft,overlay])root.traverse(o=>{
    if(o.geometry)keep(o.geometry);if(o.material){keep(o.material);if(o.material.map)keep(o.material.map);}});}};
}
