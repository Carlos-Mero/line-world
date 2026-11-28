'use strict';

function createVerseWorkshop(T,art,cues) {
  const {ease,phase}=art, pi=Math.PI;
  const paint={ink:'#344558',deep:'#2d5a67',jade:'#599e9b',mint:'#99d4b9',cream:'#ffedc4',ochre:'#efba68',red:'#de7564',rose:'#f8ad90',blue:'#7eaec1',white:'#fff7dc',metal:'#b7c7bd'};
  const resources=new Set(),save=o=>(resources.add(o),o);
  const cube=save(new T.BoxGeometry()),sphere=save(new T.SphereGeometry(1,36,24)),disk=save(new T.CylinderGeometry(1,1,1,32));
  const colors=new Map();
  function colour(code){
    code=paint[code]||code;
    if(!colors.has(code))colors.set(code,save(new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(code)}},
      vertexShader:`varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`uniform vec3 tint;varying vec3 n,v;void main(){vec3 N=normalize(n);float lit=dot(N,normalize(mat3(viewMatrix)*vec3(-.41,.89,.34)));
      float level=.61+.23*smoothstep(-.22,-.15,lit)+.23*smoothstep(.44,.51,lit);
      float rim=1.-smoothstep(.075,.14,max(0.,dot(N,normalize(v))));
      gl_FragColor=vec4(mix(tint*level+vec3(.008,.012,.020)*(1.-max(lit,0.)),tint*.46+vec3(.018,.028,.04),rim*.66),1.);}` })));
    return colors.get(code);
  }
  function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function mesh(p,geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,typeof mat==='string'?colour(mat):mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m;}
  const box=(p,x,y,z,w,h,d,c)=>mesh(p,cube,c,x,y,z,w,h,d);
  const orb=(p,x,y,z,w,h,d,c)=>mesh(p,sphere,c,x,y,z,w,h,d);
  const cyl=(p,x,y,z,r,h,c)=>mesh(p,disk,c,x,y,z,r,h,r);
  function coin(p,x,y,z,r,depth,c){const m=cyl(p,x,y,z,r,depth,c);m.rotation.x=pi/2;return m;}
  function profile(points,depth,bevel=.012) {
    const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
    return save(new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1}));
  }
  function roundRect(w,h,d,r){
    const s=new T.Shape(),x=-w/2,y=-h/2;
    s.moveTo(x+r,y);s.lineTo(-x-r,y);s.quadraticCurveTo(-x,y,-x,y+r);s.lineTo(-x,-y-r);s.quadraticCurveTo(-x,-y,-x-r,-y);
    s.lineTo(x+r,-y);s.quadraticCurveTo(x,-y,x,-y-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
    return save(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSegments:3,bevelSize:r*.18,bevelThickness:r*.20,curveSegments:8}));
  }
  const starShape=profile(Array.from({length:10},(_,j)=>{const a=pi*.5+j*pi/5,r=j%2?.43:1;return [r*Math.cos(a),r*Math.sin(a)];}),.08,.018);
  function badge(p,x,y,z,r){
    coin(p,x,y,z,r,.11,'ink');coin(p,x,y,z+.064,r*.91,.060,'ochre');coin(p,x,y,z+.101,r*.74,.036,'red');
    return mesh(p,starShape,'cream',x,y,z+.127,r*.60,r*.60,r*.56);
  }
  function texture(w,h,draw){return save(art.texture(w,h,draw));}
  const panelGeo=save(new T.PlaneGeometry());
  function panel(p,x,y,z,w,h,map){return mesh(p,panelGeo,save(new T.MeshBasicMaterial({map})),x,y,z,w,h,1);}
  function boardLabel(word,sub,bg='#345963',fg='#fff1c7'){
    return texture(768,168,c=>{
      c.fillStyle=bg;c.fillRect(0,0,768,168);c.strokeStyle=fg;c.lineWidth=2;c.strokeRect(9,9,750,150);
      for(const x of [23,745])for(const y of [24,144])art.circle(c,x,y,3,fg);
      c.textAlign='center';art.type(c,word,384,105,91,fg,650,'Trebuchet MS, sans-serif');
      art.type(c,sub,384,142,22,fg,600);
    });
  }
  function wedge(r0,r1,a,b){
    const pts=[];
    for(let i=0;i<=6;i++){const t=a+(b-a)*i/6;pts.push([r1*Math.cos(t),r1*Math.sin(t)]);}
    for(let i=6;i>=0;i--){const t=a+(b-a)*i/6;pts.push([r0*Math.cos(t),r0*Math.sin(t)]);}
    return profile(pts,.54,.008);
  }
  const gate=new T.Scene();gate.background=texture(8,256,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#86bed0');sky.addColorStop(.52,'#c6e1dc');sky.addColorStop(1,'#ffebc9');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
  });
  const gameCam=new T.PerspectiveCamera(46,16/9,.03,100);
  // A sunlit basilica of portals. A recurring keystone keeps the vanishing point legible at speed.
  const archParts=Array.from({length:11},(_,j)=>wedge(2.60,3.18,j*pi/11+.004,(j+1)*pi/11-.004));
  function arcade(z,n){
    const g=group(gate,0,0,z);
    for(const side of [-1,1]){
      const x=side*2.91;
      box(g,x,.19,0,.96,.38,.95,'deep');box(g,x,.50,0,.83,.25,.83,'ochre');
      box(g,x,1.68,0,.65,2.13,.65,n?'blue':'cream');
      box(g,x,1.72,.339,.21,1.80,.035,n?'jade':'rose');
      box(g,x,2.78,0,.86,.24,.84,'ochre');box(g,x,2.98,0,.97,.18,.95,'cream');
    }
    for(let j=0;j<11;j++)mesh(g,archParts[j],j===5?'ochre':(n%2?'mint':'cream'),0,3.0,-.25);
  }
  for(let i=0;i<5;i++)arcade(-i*5,i);
  const floor=texture(384,384,c=>{
    c.fillStyle='#b9c8b1';c.fillRect(0,0,384,384);
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle=['#e1d5b3','#eedfc0','#d6d2b3'][(x+y*2)%3];c.fillRect(x*96+1,y*96+1,94,94);}
    for(const [x,y] of [[19,11],[191,172],[269,286]])art.line(c,[[x,y],[x+14,y+7],[x+26,y+4]],'#c5bca4',1.5);
  });floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(3,10);
  // Only the paving receives this pass. Its light-space depth comes from the
  // arcade geometry, including the doors at their current opening angle.
  const sunCam=new T.OrthographicCamera(-13,13,21,-21,.1,60);
  sunCam.position.set(-8.2,18,-2.2);sunCam.up.set(0,0,-1);sunCam.lookAt(0,0,-9);sunCam.updateMatrixWorld();
  const sunVP=new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
  const sunMap=save(new T.WebGLRenderTarget(1024,1536,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
  const depthInk=save(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,blending:T.NoBlending}));
  const paving=save(new T.ShaderMaterial({uniforms:{tiles:{value:floor},sunDepth:{value:sunMap.texture},sunVP:{value:sunVP}},
    vertexShader:`uniform mat4 sunVP;varying vec2 tileUV;varying vec3 sunUV;
      void main(){vec4 world=modelMatrix*vec4(position,1.);tileUV=uv*vec2(3.,10.);
      sunUV=(sunVP*world).xyz*.5+.5;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`#include <packing>
      varying vec2 tileUV;varying vec3 sunUV;uniform sampler2D tiles,sunDepth;
      void main(){float lit=0.;
        for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
          float z=unpackRGBAToDepth(texture2D(sunDepth,sunUV.xy+vec2(j,k)/vec2(1024.,1536.)));
          lit+=step(sunUV.z-.0012,z)/9.;}
        vec3 tile=texture2D(tiles,tileUV).rgb;
        gl_FragColor=vec4(mix(tile*vec3(.61,.72,.83)+vec3(.017,.017,.022),tile,lit),1.);}`}));
  const road=mesh(gate,panelGeo,paving,0,-.022,-9,12,40);road.rotation.x=-pi/2;
  let lastDoor=-1;
  function shadePaving(renderer,door){
    if(door===lastDoor)return;
    const target=renderer.getRenderTarget(),sky=gate.background;
    const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
    gate.background=null;gate.overrideMaterial=depthInk;road.visible=false;
    try{
      renderer.setRenderTarget(sunMap);renderer.setClearColor(0xffffff,1);renderer.render(gate,sunCam);lastDoor=door;
    }finally{
      gate.overrideMaterial=null;road.visible=true;gate.background=sky;
      renderer.setClearColor(clear,alpha);renderer.setRenderTarget(target);
    }
  }
  for(const side of [-1,1]){
    box(gate,side*3.70,.21,-10,.89,.43,37,'jade');box(gate,side*3.70,.466,-10,.96,.10,37,'cream');
    box(gate,side*2.04,.003,-9,.043,.009,35,'ochre');
    for(let i=0;i<10;i++){
      const z=3-i*3.2,x=side*(4.9+(i%3)*.7),h=2+(i*7%5)*.73;
      box(gate,x,h*.5,z,1.6,h,1.8,i%2?'jade':'blue');box(gate,x,h+.12,z,1.85,.24,2.06,'cream');
      box(gate,x,h*.64,z+.92,.42,.74,.05,'deep');
      if(i%2){
        box(gate,side*3.65,1.28,z,.16,1.60,.16,'deep');
        orb(gate,side*3.65,2.15,z,.23,.36,.23,'ochre');cyl(gate,side*3.65,2.52,z,.19,.09,'cream');
      }
    }
    for(let k=0;k<5;k++)orb(gate,side*(6+k*2.8),5+k%3,-23-k*.7,3, .70+k%3*.18,1.3,'white');
  }
  // A raised gallery crosses the second room. The camera runs under it into
  // a vaulted last room; the two spaces have different floor heights in view.
  const flags=[];
  const pennant=profile([[-.32,.52],[.32,.52],[.32,-.29],[0,-.53],[-.32,-.29]],.028,0);
  for(const side of [-1,1]){
    for(let k=0;k<5;k++){
      const z=-2.4-k*4.3,x=side*(3.02+(k%2)*.10);
      box(gate,x,1.35,z,.33,2.25,1.65,k%2?'jade':'blue');
      for(let f=0;f<3;f++)box(gate,x-side*.038,2.57,z-.63+f*.62,.38,.31,.27,'cream');
      if(k%2===0){
        const flag=group(gate,x-side*.23,2.81,z+.83);
        flags.push(flag);
        mesh(flag,pennant,'red',0,-.36,0);mesh(flag,starShape,'ochre',0,-.37,.044,.17,.17,.08);
        box(flag,0,.16,0,.77,.065,.072,'ochre');
      }
    }
    for(let f=0;f<4;f++){
      box(gate,side*(2.24+f*.28),.10+f*.105,-9.0,.29,.22+f*.21,3.75,'blue');
      box(gate,side*(2.24+f*.28),.228+f*.212,-9.0,.30,.045,3.76,'cream');
    }
    for(const z of [-4.7,-12.8]) {
      const x=side*(z<-10?2.12:2.38);
      cyl(gate,x,.52,z,.32,1.04,'red');
      for(const y of [.09,.54,.96])cyl(gate,x,y,z,.335,.069,'deep');
      cyl(gate,x,1.053,z,.275,.026,'ochre');
    }
  }
  box(gate,0,3.68,-8.4,7.3,.41,1.48,'deep');box(gate,0,3.94,-8.4,7.4,.13,1.55,'ochre');
  for(const z of [-7.8,-9.0]){
    box(gate,0,4.60,z,7.3,.092,.088,'cream');
    for(let i=-4;i<=4;i++)box(gate,i*.82,4.27,z,.082,.65,.082,'jade');
  }
  const levelPlaque=boardLabel('E1M1','SECTOR  01','#874e43');
  panel(gate,-1.76,3.65,-7.63,1.41,.34,levelPlaque);
  for(let k=0;k<6;k++){
    const z=-13.5-k*1.36;
    // Silhouetted ribs and angled clerestory slats break up the open sky.
    for(const side of [-1,1]){
      const rib=box(gate,side*1.63,4.27,z,3.96,.24,.30,k%2?'deep':'jade');
      rib.rotation.z=-side*.44;
      box(gate,side*3.35,2.1,z,.40,4.2,.47,'blue');
    }
    box(gate,0,5.08,z,.47,.23,.43,'ochre');
  }
  const portalSign=boardLabel('OpenGL','GRAPHICS LIBRARY');
  panel(gate,0,5.93,.43,3.01,.66,portalSign);
  const gatePanels=[];
  for(const side of [-1,1]){
    const leaf=group(gate,0,0,.10);gatePanels.push(leaf);
    box(leaf,side*1.27,1.71,0,2.53,3.42,.16,'deep');
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const x=side*(.02+i*.83),y=.04+j*.83;
      const a=profile([[0,0],[side*.78,0],[side*.78,.78]],.016,0),b=profile([[0,.04],[side*.74,.78],[0,.78]],.016,0);
      mesh(leaf,a,['blue','jade','mint'][(i+j)%3],x,y,.097);mesh(leaf,b,['mint','blue','jade'][(i*2+j)%3],x,y,.098);
    }
    box(leaf,side*.10,1.72,.16,.08,.71,.10,'ochre');
  }
  const gameCue=cues[5];
  const quake=gameCue.hits.find(([at])=>at===gameCue.text.indexOf('Quake'))[1];
  const pickups=[];
  const pickupShape=new T.Shape();
  for(let j=0;j<10;j++){
    const a=Math.PI*.5+j*Math.PI/5,r=j%2?.46:1;
    if(j)pickupShape.lineTo(r*Math.cos(a),r*Math.sin(a));else pickupShape.moveTo(0,1);
  }
  pickupShape.closePath();
  const cutout=save(new T.ShapeGeometry(pickupShape));
  for(const [j,z] of [-3.3,-10.8,-17.2].entries()){
    const g=group(gate,j%2?-.98:1.03,1.62,z);
    const flat=mesh(g,cutout,'ochre',0,0,.06,.28,.28,1);
    const solid=mesh(g,starShape,'ochre',0,0,0,.28,.28,1.65);
    pickups.push({g,flat,solid,z});
  }
  const endGate=group(gate,0,0,-23);
  box(endGate,0,1.8,0,5.8,3.6,.42,'deep');box(endGate,0,3.68,0,6,.16,.6,'ochre');
  for(const side of [-1,1])for(let j=0;j<3;j++){
    box(endGate,side*(1.20+j*.41),1.82,.225,.10,2.68-j*.38,.10,'jade');
    coin(endGate,side*(1.20+j*.41),1.82,.315,.11,.035,'ochre');
  }
  badge(endGate,0,1.91,.29,.86);
  const toy=new T.Scene();toy.background=new T.Color('#e7d3aa');
  const toyCam=new T.PerspectiveCamera(36,16/9,.025,60);
  const wallpaper=texture(512,512,c=>{
    c.fillStyle='#a5cfbf';c.fillRect(0,0,512,512);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const x=32+i*128+(j%2)*48,y=40+j*128;
      art.path(c,'M'+(x-16)+' '+y+' q16 -23 32 0 q-16 17 -32 0Z','#bddacc');
      art.circle(c,x,y,3,'#97c2b1');
    }
    c.fillStyle='#eece91';c.fillRect(0,441,512,71);c.fillStyle='#fff0c9';c.fillRect(0,441,512,12);
  });wallpaper.wrapS=T.RepeatWrapping;wallpaper.repeat.x=4;
  panel(toy,0,2.5,-3.5,18,7,wallpaper);
  box(toy,0,-.18,0,22,.35,14,'ochre');box(toy,0,-.015,-.35,7,.04,3.9,'rose');
  const matTop=texture(1024,416,c=>{
    c.fillStyle='#eeb496';c.fillRect(0,0,1024,416);c.strokeStyle='#fff0cd';c.lineWidth=5;c.setLineDash([15,13]);c.strokeRect(13,13,998,390);
    for(let i=0;i<4;i++)art.line(c,[[26,30+6*i],[995,30+6*i]],'#e9a689',2);
  });
  const rug=panel(toy,0,.011,-.35,7,3.9,matTop);rug.rotation.x=-pi/2;
  function toyBlock(x,y,z,s,ch,col,angle){
    const g=group(toy,x,y,z);g.rotation.y=angle;mesh(g,roundRect(s,s,s*.87,.065),col,0,0,-s*.44);
    const face=texture(192,192,c=>{c.fillStyle='#ffebbf';c.fillRect(0,0,192,192);c.strokeStyle=paint[col];c.lineWidth=7;c.strokeRect(8,8,176,176);c.textAlign='center';art.type(c,ch,96,143,132,paint[col],700,'Georgia');});
    panel(g,0,0,s*.46,s*.87,s*.87,face);
  }
  toyBlock(2.20,.41,-1.28,.82,'A','red',-.13);toyBlock(2.99,.36,-1.18,.71,'B','jade',.12);toyBlock(2.32,1.16,-1.25,.68,'C','blue',.10);
  const pegX=-2.7;
  cyl(toy,pegX,.18,-1.34,.72,.34,'cream');cyl(toy,pegX,.91,-1.34,.103,1.48,'ochre');
  for(let i=0;i<4;i++)orb(toy,pegX,.40+i*.26,-1.34,.67-i*.10,.16,.67-i*.1,['red','ochre','jade','blue'][i]);
  orb(toy,pegX,1.58,-1.34,.17,.2,.17,'red');
  const robot=group(toy,.25,0,0),torso=group(robot,0,1.24,0);
  mesh(torso,roundRect(1.05,.98,.64,.16),'red',0,0,-.32);
  box(torso,0,-.32,.34,.81,.13,.05,'ochre');badge(torso,0,.06,.36,.27);
  for(const side of [-1,1]){
    for(const y of [-.32,.32])coin(torso,side*.444,y,.331,.027,.016,'ochre');
    for(let j=0;j<3;j++)box(torso,side*(.17+j*.067),-.32,.370,.029,.043,.012,'red');
  }
  const head=group(torso,0,.97,0);cyl(torso,0,.54,0,.24,.24,'deep');
  mesh(head,roundRect(1.33,.84,.65,.16),'jade',0,.01,-.29);
  mesh(head,roundRect(1.10,.62,.045,.14),'cream',0,.005,.38);
  const eyes=[];for(const side of [-1,1]){
    const gaze=group(head,side*.28,.065,.45);eyes.push(gaze);
    orb(gaze,0,0,0,.080,.108,.038,'ink');orb(gaze,-.018,.032,.036,.022,.022,.010,'white');
    orb(head,side*.44,-.075,.439,.074,.038,.016,'rose');
    orb(head,side*.70,.015,.015,.115,.22,.21,'ochre');
  }
  const mouth=profile([[-.12,0],[.12,.015],[.078,-.065],[.003,-.09],[-.083,-.066]],.015,.008);mesh(head,mouth,'ink',0,-.108,.452);
  const antenna=group(head,.16,.40,-.01);antenna.rotation.z=-.26;
  cyl(antenna,0,.16,0,.032,.34,'deep');orb(antenna,0,.36,0,.106,.106,.106,'red');
  // The three telescoping brass collars expose the spring as the head recoils.
  const collars=[];
  for(let j=0;j<3;j++)collars.push(cyl(antenna,0,.11+j*.052,0,.048-j*.004,.029,'ochre'));
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const a=group(torso,side*.58,.27,0);arms.push(a);
    orb(a,0,0,0,.17,.17,.17,'ochre');cyl(a,0,-.21,0,.10,.33,'deep');
    orb(a,0,-.40,.01,.15,.19,.16,'mint');orb(a,-side*.10,-.36,.11,.065,.10,.077,'mint');
    const leg=group(robot,side*.29,.83,0);legs.push(leg);
    cyl(leg,0,-.18,0,.115,.32,'deep');cyl(leg,0,-.39,0,.16,.17,'ochre');
    mesh(leg,roundRect(.39,.24,.48,.076),'jade',0,-.63,-.16);
    box(leg,0,-.76,.076,.41,.085,.54,'deep');
  }
  const socket=cyl(torso,.574,-.01,-.08,.14,.17,'deep');socket.rotation.z=pi/2;
  const axle=cyl(torso,.69,-.01,-.08,.067,.23,'metal');axle.rotation.z=pi/2;
  const key=group(torso,.69,-.01,-.08);
  box(key,.25,0,0,.57,.095,.11,'ochre');
  const loop=save(new T.TorusGeometry(.16,.046,10,32));
  for(const s of [-1,1])mesh(key,loop,'ochre',.58,s*.145,0);
  const contact=texture(128,128,c=>{
    const shade=c.createRadialGradient(64,64,1,64,64,63);
    shade.addColorStop(0,'rgba(84,58,60,.44)');shade.addColorStop(.58,'rgba(107,73,63,.23)');shade.addColorStop(1,'rgba(107,73,63,0)');
    c.fillStyle=shade;c.fillRect(0,0,128,128);
  });
  const contactMat=save(new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}));
  function castContact(x,z,w,d){
    const shadow=mesh(toy,panelGeo,contactMat,x,.033,z,w,d,1);shadow.rotation.x=-pi/2;return shadow;
  }
  castContact(-2.7,-1.34,1.84,1.42);castContact(2.56,-1.23,2.13,1.23);
  const shadow=castContact(.25,.02,1.67,.88),ballShade=castContact(0,0,.53,.34);
  const ballGroup=group(toy);
  const enamel=save(new T.ShaderMaterial({
    vertexShader:`varying vec3 localN,n,v;void main(){localN=normal;n=normalMatrix*normal;
      vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 localN,n,v;void main(){vec3 N=normalize(n),s=normalize(localN),L=normalize(mat3(viewMatrix)*vec3(-.41,.89,.34));
      vec2 mark=s.xy/max(.4,s.z);float a=mod(atan(mark.x,mark.y)+.628319,1.256637)-.628319;
      float edge=length(mark)-.49/(cos(a)+2.24*abs(sin(a)));
      float stamp=(1.-smoothstep(-.005,.015,edge))*step(.35,s.z);
      float belt=1.-smoothstep(.073,.091,abs(s.y+.42));
      vec3 base=mix(vec3(.76,.162,.109),vec3(.99,.71,.31),max(stamp,belt));
      vec3 col=base*(.68+.15*smoothstep(-.22,-.16,dot(N,L))+.22*smoothstep(.42,.48,dot(N,L)));
      col+=vec3(.20,.15,.095)*smoothstep(.974,.987,dot(N,normalize(normalize(v)+L)));
      gl_FragColor=vec4(col,1.);}`}));
  mesh(ballGroup,sphere,enamel,0,0,0,.29,.29,.29);
  // The last shot is a printed circuit assembly standing on the drafting bench.
  const chipScene=new T.Scene();chipScene.background=new T.Color('#adcac4');
  const chipCam=new T.PerspectiveCamera(34,16/9,.025,60);
  const card=group(chipScene),gpuX=-.87,gpuY=.18;
  card.rotation.z=.056;
  box(card,0,0,-.11,6.2,3.44,.20,'deep');
  const buses=Array.from({length:4},(_,i)=>{
    const y=-.70+i*.072,x=.13+i*.024;
    return [[-.64,y],[x,y],[x+.38,y+.38],[.90,y+.38]];
  });
  const silk=texture(1536,850,(c,w,h)=>{
    c.fillStyle='#347d79';c.fillRect(0,0,w,h);
    for(let j=0;j<3;j++)for(let i=0;i<25;i++){
      const x=52+i*55,y=28+j*216+i%4*13;
      art.line(c,[[x,y],[x+16,y],[x+30,y+14],[x+30,y+42]],'#52958b',2);
      art.circle(c,x+30,y+43,4,'#d6ba7f');art.circle(c,x+30,y+43,2,'#377b76');
    }
    for(let j=0;j<12;j++){
      const y=320+j*11,a=735+j*5;
      art.line(c,[[571,y],[a,y],[a+115,y-115],[1155,y-115]],j%3?'#84baa1':'#e0bd78',3);
      art.circle(c,1155,y-115,4,'#f1d29a');
    }
    for(let j=0;j<15;j++){
      const x=173+j*23;
      art.line(c,[[x,795],[x,681],[x+41,640],[x+41,529]],'#70a998',3);
      art.circle(c,x+41,529,4,'#ead4a0');
    }
    for(const bus of buses){
      const trace=bus.map(([x,y])=>[(.5+x/6.16)*w,(.5-y/3.40)*h]);
      art.line(c,trace,'#e6c677',3);
      art.circle(c,...trace[trace.length-1],5,'#ffdea1');
    }
    c.strokeStyle='#c0d2ac';c.lineWidth=3;c.strokeRect(16,18,w-32,h-36);
    art.type(c,'GPU  /  1999',951,668,56,'#fff0c1',650);
    art.type(c,'GRAPHICS PROCESSOR',956,720,24,'#cbd8b1',600);
    art.type(c,'FRAME BUFFER',1120,99,24,'#d1dcb5',650);
    for(let j=0;j<7;j++)art.type(c,'R'+(j+11),49+j*66,87,18,'#e3dfb2',500);
  });
  panel(card,0,0,.001,6.16,3.40,silk);
  for(let j=0;j<49;j++){if(j===18||j===19)continue;box(card,-2.70+j*.105,-1.79,-.068,.077,.26,.09,'ochre');}
  for(const x of [-2.90,2.88])for(const y of [-1.52,1.51]){
    coin(card,x,y,.032,.095,.05,'ochre');coin(card,x,y,.064,.051,.02,'deep');
  }
  const ceramic=roundRect(.87,.45,.09,.031);
  for(let j=0;j<6;j++){
    const x=-1.98+j%3*1.1,y=j<3?1.29:-1.12;
    mesh(card,ceramic,'ink',x,y,.025);
    for(let i=0;i<8;i++)for(const s of [-1,1])box(card,x-.34+i*.096,y+s*.245,.054,.039,.093,.057,'metal');
    box(card,x-.08,y,.125,.43,.028,.01,'metal');orb(card,x-.33,y+.14,.134,.025,.025,.01,'ochre');
  }
  box(card,gpuX,gpuY,.16,1.94,1.76,.29,'ink');
  for(let k=0;k<14;k++)box(card,gpuX-.86+k*.13,gpuY,.35,.067,1.68,.24,'metal');
  coin(card,gpuX,gpuY,.48,.77,.15,'deep');
  const rotor=group(card,gpuX,gpuY,.59);
  const vane=profile([[.10,-.12],[.43,-.23],[.69,-.09],[.71,.10],[.58,.18],[.39,.045],[.14,.10]],.036,.015);
  for(let i=0;i<7;i++)mesh(rotor,vane,'jade',0,0,0).rotation.z=i*2*pi/7;
  coin(rotor,0,0,.085,.219,.09,'ochre');mesh(rotor,starShape,'cream',0,0,.139,.135,.135,.15);
  for(const x of [-.81,.81])for(const y of [-.70,.70])coin(card,gpuX+x,gpuY+y,.46,.058,.08,'ink');
  for(let i=0;i<4;i++){
    const x=2.59,y=-.76+i*.40;coin(card,x,y,.11,.114,.20,'deep');coin(card,x,y,.222,.091,.025,'metal');
    box(card,x,y,.241,.112,.018,.010,'deep');
  }
  box(card,-3.14,0,-.11,.17,3.95,.42,'metal');
  for(let j=0;j<2;j++){box(card,-2.85,-.55+j*1.12,.27,.44,.75,.48,'metal');box(card,-2.86,-.55+j*1.12,.53,.32,.59,.045,'deep');}
  // Render the real toy into a small frame buffer. Both takes use the very
  // same articulated pose, including the marble registered to the palm.
  const monitor=save(new T.WebGLRenderTarget(120,84,{minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
  for(const subject of [robot,ballGroup])subject.traverse(part=>part.layers.enable(1));
  const monitorCam=new T.OrthographicCamera(-2.36,2.36,1.652,-1.652,.03,25);
  monitorCam.position.set(1.75,1.74,8);monitorCam.lookAt(.40,1.48,0);monitorCam.layers.set(1);
  const phosphor=new T.Color('#284e59');
  let displayFrame=-1;
  function exposeToy(renderer,frame){
    if(frame===displayFrame)return;
    const target=renderer.getRenderTarget(),paper=toy.background;
    try{
      toy.background=phosphor;poseToy(cues[6].hits[7][1]+frame/12);
      renderer.setRenderTarget(monitor);renderer.render(toy,monitorCam);displayFrame=frame;
    }finally{toy.background=paper;renderer.setRenderTarget(target);}
  }
  box(card,1.44,.49,.095,2.04,1.46,.20,'ink');
  const screenUniforms={bufferMap:{value:monitor.texture},scan:{value:0}};
  const screen=save(new T.ShaderMaterial({uniforms:screenUniforms,
    vertexShader:'varying vec2 pos;void main(){pos=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 pos;uniform sampler2D bufferMap;uniform float scan;
      void main(){float y=1.-pos.y;vec3 c=texture2D(bufferMap,pos).rgb;
      c*=1.-.052*step(.5,fract(pos.y*42.));
      c=mix(vec3(.026,.066,.080),c,smoothstep(y-.013,y+.013,scan));
      c+=vec3(.30,.42,.18)*(1.-smoothstep(.003,.020,abs(y-scan)));gl_FragColor=vec4(c,1.);}`}));
  mesh(card,panelGeo,screen,1.44,.49,.202,1.89,1.32);
  const routes=buses.map(bus=>{
    const path=new T.CurvePath();
    for(let i=1;i<bus.length;i++)
      path.add(new T.LineCurve3(new T.Vector3(...bus[i-1],.056),new T.Vector3(...bus[i],.056)));
    return path;
  });
  const activityLamps=[];
  for(let j=0;j<8;j++){
    coin(card,.65+.205*j,-.31,.13,.053,.032,'ink');
    activityLamps.push(coin(card,.65+.205*j,-.31,.154,.032,.018,'cream'));
  }
  const packets=[];
  const triangle=profile([[-.049,-.023],[.054,0],[-.049,.023]],.012,.004);
  for(let i=0;i<12;i++)packets.push(mesh(card,triangle,i%3?'ochre':'cream',0,0,.052));
  function placeCam(cam,eye,at,fov,roll=0){
    cam.position.set(...eye);cam.up.set(0,1,0);cam.lookAt(...at);cam.rotateZ(roll);cam.fov=fov;cam.updateProjectionMatrix();
  }
  function gameDraw(renderer,i,t){
    const c=cues[4],d=cues[5],entry=ease(phase(t,c.start,c.end));
    const door=ease(phase(t,c.hits[5][1]-.10,c.hits[7][1]+.31));
    gatePanels.forEach((p,j)=>{p.position.x=(j?1:-1)*2.88*door;});
    flags.forEach((flag,j)=>{
      const breeze=(t-c.start)*3.7+j*.81;
      flag.rotation.x=.13+.13*Math.sin(breeze);
      flag.rotation.z=.055*Math.sin(breeze*.73);
    });
    shadePaving(renderer,door);
    if(i===4){
      placeCam(gameCam,[1.0*(1-entry),2.02+.20*entry,9.9-5.60*entry],[0,2.81-.55*entry,-.05-2*entry],45+8*entry);
    }else{
      const p=phase(t,d.start,d.end);
      const distance=4.30-23.83*(p*p*(3-2*p));
      const swing=Math.sin(2*pi*p)*Math.sin(pi*p);
      placeCam(gameCam,[.69*swing,2.22-.31*p+.10*Math.sin(6*pi*p)*Math.sin(pi*p),distance],
        [.17*swing,2.26-.35*p,-2.05-20.95*ease(p)],53-12*ease(phase(p,.67,1)),.028*swing);
    }
    const volume=ease(phase(t,quake-.04,quake+.46));
    pickups.forEach(({g,flat,solid,z},j)=>{
      g.visible=gameCam.position.z-z>.75;
      g.position.y=1.62+.10*Math.sin(3.4*(t-c.start)+j*.90);
      flat.visible=volume<.015;flat.quaternion.copy(gameCam.quaternion);
      solid.visible=volume>=.015;
      solid.scale.z=.02+1.63*volume;
      solid.rotation.y=volume*(.90+2.9*(t-quake)+j*.40);
    });
    renderer.render(gate,gameCam);
  }
  const palm=new T.Vector3(),ballStart=new T.Vector3(2.6,1.35,-.77);
  function poseToy(t){
    const c=cues[6],age=t-c.start;
    const wake=ease(phase(t,c.hits[2][1],c.hits[7][1])),toss=phase(t,c.hits[3][1],c.hits[7][1]);
    const flight=phase(t,c.hits[8][1],c.hits[13][1]),height=4*flight*(1-flight);
    const preload=Math.sin(pi*phase(t,c.hits[5][1],c.hits[8][1]));
    const settle=Math.sin(pi*phase(t,c.hits[13][1],c.end));
    const recoil=Math.sin(pi*phase(t,c.hits[7][1],c.hits[9][1]));
    robot.position.y=.38*height;robot.scale.set(1+.035*(preload+settle),1-.075*(preload+settle),1);
    shadow.scale.set(1.65+.40*height,.86+.19*height,1);
    torso.rotation.z=-.08*preload+.045*recoil-.065*height;
    head.rotation.y=.05+.35*wake-.21*height;head.rotation.z=-.055+.10*toss-.08*height;
    antenna.rotation.z=-.26+.25*recoil-.16*settle+.11*height;
    collars.forEach((part,j)=>part.position.y=.10+j*(.050+.032*height-.019*preload));
    const blink=1-.93*Math.max(0,1-Math.abs(t-c.hits[7][1]-.05)/.09);
    eyes.forEach((e,i)=>{
      e.scale.y=blink;e.position.x=(i?1:-1)*.28+.044*Math.sin(pi*toss)+.022*wake;
      e.position.y=.065+.026*Math.sin(pi*toss)-.020*recoil;
    });
    arms[0].rotation.z=-.16-.80*height-.23*settle;arms[1].rotation.z=.32+1.44*wake-.34*recoil+.39*height;
    legs[0].rotation.x=.45*height;legs[1].rotation.x=-.34*height;
    key.rotation.x=age*5.2;
    palm.set(0,-.39,.105);arms[1].localToWorld(palm);palm.y+=.245;palm.z+=.034;
    ballGroup.position.lerpVectors(ballStart,palm,toss);
    ballGroup.position.y+=3.1*toss*(1-toss);
    ballGroup.rotation.z=2.65*(1-toss)-.13*height;
    ballShade.position.x=ballGroup.position.x;ballShade.position.z=ballGroup.position.z;
    ballShade.scale.set(.57+ballGroup.position.y*.11,.32+ballGroup.position.y*.08,1);
  }
  function toyDraw(renderer,t){
    const c=cues[6],opening=ease(phase(t,c.start,c.hits[4][1]+.07)),wind=ease(phase(t,c.hits[11][1],c.end));
    poseToy(t);
    placeCam(toyCam,[.25+1.57*opening+.04*wind,1.30+.87*opening-.69*wind,1.65+4.83*opening-4.83*wind],
      [.25+.23*opening+1.00*wind,1.30+.31*opening-.39*wind,.48-.40*opening-.14*wind],34+.8*opening);
    renderer.render(toy,toyCam);
  }
  function chipDraw(renderer,t){
    const c=cues[7],age=t-c.start;
    const reveal=ease(phase(t,c.start,c.hits[5][1]+.14)),accelerate=ease(phase(t,c.hits[4][1],c.end));
    exposeToy(renderer,Math.floor(12*phase(t,c.hits[6][1],c.end)));
    rotor.rotation.z=-(age*3.5+age*age*5.7);
    screenUniforms.scan.value=1.06*ease(phase(t,c.hits[5][1],c.hits[10][1]));
    activityLamps.forEach((lamp,j)=>{lamp.visible=((Math.floor((age*4+age*age*3)*8)-j+80)%8)<3;});
    packets.forEach((m,i)=>{
      const lane=i%4,k=(age*(.57+accelerate*.37)+Math.floor(i/4)/3+lane*.055)%1;
      routes[lane].getPoint(k,m.position);
      const tangent=routes[lane].getTangent(k);
      m.rotation.z=Math.atan2(tangent.y,tangent.x);m.visible=age>.19;
    });
    const settle=ease(phase(t,c.hits[7][1],c.hits[11][1]+.12));
    placeCam(chipCam,[-.79+2.14*reveal+.10*settle,.16+1.91*reveal-.14*settle,2.07+4.97*reveal-.55*settle],
      [gpuX*(1-reveal)+.26*settle,.18-.18*reveal+.09*settle,.10],32+3*reveal,-.045*(1-reveal));
    renderer.render(chipScene,chipCam);
  }
  return {draw(r,i,t){if(i<6)gameDraw(r,i,t);else if(i===6)toyDraw(r,t);else chipDraw(r,t);},
    dispose(){resources.forEach(v=>v.dispose());}};
}
