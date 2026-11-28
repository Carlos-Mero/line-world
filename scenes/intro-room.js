/* Practical scenery for the opening laboratory. Positive Z faces the camera. */
function createIntroRoom(THREE, kit) {
  const room = new THREE.Group();
  room.name = 'Analogue computation laboratory';
  room.userData.reels = [];
  const {box, cyl, pipe, mat, canvasTexture} = kit;
  const tau = 2 * Math.PI;
  const enamel = mat(0x58bcb9, .54, .21);
  const darkEnamel = mat(0x3d7990, .56, .23);
  const ivory = mat(0xffe4a5, .62, .13);
  const edge = mat(0x78abc1, .43, .62);
  const nickel = mat(0xf5e9c5, .36, .62);
  const soot = mat(0x344769, .68, .16);
  const rubber = mat(0x273449, .82, .03);
  const copper = mat(0xc8795d, .53, .55);
  const rust = mat(0xf06a55, .60, .19);
  const amber = kit.cel({
    color:0xf4a44c,
    emissive:0xff7118, emissiveIntensity:1.45
  });
  const porcelain = mat(0xffe1a1, .38, .16);

  function group(parent, x, y, z) {
    const node = new THREE.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  function mesh(parent, geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function zCylinder(parent,x,y,z,r,h,material,segments=24) {
    const object = cyl(parent,x,y,z,r,r,h,material,segments);
    object.rotation.x = Math.PI / 2;
    return object;
  }
  function face(parent,x,y,z,w,h,material) {
    return mesh(parent,new THREE.PlaneGeometry(w,h),material,x,y,z);
  }
  function ring(parent,x,y,z,r,width,material,segments=48) {
    return mesh(parent,new THREE.TorusGeometry(r,width,6,segments),material,x,y,z);
  }
  function painted(width,height,draw,roughness=.71,metalness=.10) {
    const texture = canvasTexture(width,height,draw);
    return kit.cel({map:texture},metalness*(1.3-roughness));
  }
  function randomSequence(seed) {
    return () => {
      seed = (1664525*seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  const rand = randomSequence(1958);
  function print(ctx,text,x,y,size,color,align='left',weight=600) {
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.font=weight+' '+size+'px "Helvetica Neue",Arial,sans-serif';
    ctx.fillText(text,x,y);
  }
  function gaugeFace() {
    return painted(256,148,(ctx,w,h)=>{
      const paper=ctx.createLinearGradient(0,0,0,h);
      paper.addColorStop(0,'#d5d7c4');paper.addColorStop(.34,'#fff0c8');paper.addColorStop(1,'#f4e2b5');
      ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
      const cx=128,cy=150,r=119;
      for(let i=0;i<=30;i++){
        const a=-2.33+i/30*1.52;
        const inner=r-(i%5===0?13:6);
        ctx.strokeStyle=i>25?'#90442f':'#31382f';ctx.lineWidth=i%5===0?2.3:1.3;
        ctx.beginPath();ctx.moveTo(cx+inner*Math.cos(a),cy+inner*Math.sin(a));
        ctx.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a));ctx.stroke();
        if(i%5===0) print(ctx,String(i),cx+(r+12)*Math.cos(a),cy+(r+12)*Math.sin(a)+3,10,'#383b31','center');
      }
      ctx.strokeStyle='#454e43';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,r,-2.33,-.81);ctx.stroke();
      ctx.strokeStyle='#a03522';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx,114);ctx.lineTo(153,34);ctx.stroke();
      print(ctx,'mA',128,92,17,'#42473a','center');ctx.fillStyle='#676451';ctx.beginPath();ctx.arc(cx,119,11,0,tau);ctx.fill();
    });
  }
  const meterMap=gaugeFace();
  function meter(parent,x,y,z,w,h) {
    box(parent,x,y,z,w,h,.055,soot,.016);
    face(parent,x,y,z+.029,w*.88,h*.78,meterMap);
  }
  function placard(parent,x,y,z,w,h,top,bottom,dark=true) {
    const m=painted(512,100,(ctx,cw,ch)=>{
      const bg=dark?'#3e627a':'#f7e6bf', ink=dark?'#fff0c7':'#375573';
      ctx.fillStyle=bg;ctx.fillRect(0,0,cw,ch);
      ctx.strokeStyle=ink;ctx.globalAlpha=.65;ctx.strokeRect(5,5,cw-10,ch-10);ctx.globalAlpha=1;
      for(const side of [12,cw-12]){ctx.fillStyle='#969887';ctx.beginPath();ctx.arc(side,ch/2,3,0,tau);ctx.fill();}
      print(ctx,top,cw/2,bottom?48:65,bottom?31:39,ink,'center');
      if(bottom) print(ctx,bottom,cw/2,80,17,ink,'center',500);
    });
    face(parent,x,y,z,w,h,m);
  }

  // Large printed tiles and the two wall colours keep the wide shot legible.
  const floorMap=painted(1024,1024,(ctx,w)=>{
    const size=w/16;
    for(let row=0;row<16;row++) for(let col=0;col<16;col++){
      ctx.fillStyle=(row+col)%2===0?'#a9d1cf':'#cee4d9';
      ctx.fillRect(col*size,row*size,size,size);
      ctx.fillStyle='#89b9bc';ctx.fillRect(col*size,row*size,size,1);ctx.fillRect(col*size,row*size,1,size);
    }
  },.77,.08);
  const floor=face(room,0,-.005,.95,9.6,9.7,floorMap);
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;

  const plaster=mat(0xf5e9cb,.95,0);
  face(room,0,1.85,-3.90,9.6,3.7,plaster);
  for(const sign of [-1,1]){
    const wall=face(room,sign*4.8,1.85,.95,9.7,3.7,plaster);
    wall.rotation.y=-sign*Math.PI/2;
  }
  const dado=mat(0x9bcfd1,.78,.08), cap=mat(0x659da7,.67,.10);
  box(room,0,.50,-3.876,9.6,1,.04,dado);
  box(room,0,1.005,-3.85,9.6,.045,.075,cap,.01);
  box(room,0,.075,-3.834,9.6,.15,.09,soot);
  for(const sign of [-1,1]){
    box(room,sign*4.78,.50,.95,.04,1,9.7,dado);
    box(room,sign*4.75,1.005,.95,.075,.045,9.7,cap,.01);
    box(room,sign*4.735,.075,.95,.09,.15,9.7,soot);
  }
  const ceiling=mat(0xf5e3bb,.89,.05);
  box(room,0,3.73,.95,9.6,.07,9.7,ceiling);
  for(const z of [-3.4,-.6,2.65,5.6]) box(room,0,3.53,z,9.6,.3,.20,ceiling,.008);
  for(const x of [3.86,4.07]) {
    pipe(room,[[x,3.33,-3.67],[x,3.33,-2.5],[x,3.33,1],[x,3.33,5.65]],.051,copper);
    for(const z of [-2.63,-.3,2.43,4.94]){
      const collar=zCylinder(room,x,3.33,z,.061,.054,edge,16);
      box(room,x,3.48,collar.position.z,.02,.26,.024,edge);
    }
  }
  // Frosted clerestory and cold sky through the western wall.
  const windowFrame=group(room,-4.74,2.28,-.30);windowFrame.rotation.y=Math.PI/2;
  const skyTexture=canvasTexture(896,320,(ctx,w,h)=>{
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#73c5ed');sky.addColorStop(.7,'#c1edec');sky.addColorStop(1,'#ffebbd');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff2d8';
    for(const [x,y,scale] of [[93,101,1],[388,151,.58],[680,67,1.2]]){
      ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); ctx.beginPath(); ctx.moveTo(-75,0);
      ctx.bezierCurveTo(-69,-10,-52,-12,-38,-11);ctx.bezierCurveTo(-27,-36,5,-41,20,-17);
      ctx.bezierCurveTo(37,-24,51,-16,55,-9);ctx.lineTo(95,0);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.fillStyle='#83b9cb';ctx.beginPath();ctx.moveTo(0,237);
    for(let x=0;x<=w;x+=18) ctx.lineTo(x,234+Math.sin(x/76)*8-rand()*8);
    ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    for(let i=0;i<9;i++){
      const x=i*119+13,y=229+rand()*9;ctx.fillStyle='#689faf';
      ctx.fillRect(x,y,109,h-y);ctx.fillRect(x+13,y-21,4,25);
    }

  });
  const skyMaterial=new THREE.MeshBasicMaterial({map:skyTexture,color:0xffffff});
  const ww=5.5,wh=1.48;
  face(windowFrame,0,0,0,ww,wh,skyMaterial);
  for(const y of [-wh/2,-.38,.19,wh/2]) box(windowFrame,0,y,.037,ww+.14,y===-.38?.043:.067,.088,darkEnamel,.008);
  for(let i=0;i<=8;i++) box(windowFrame,-ww/2+i*ww/8,0,.033,i%2?.033:.071,wh,.085,darkEnamel,.007);
  for(let i=0;i<3;i++){
    const slat=box(windowFrame,0,.67-i*.102,.111,ww-.08,.023,.104,edge);
    slat.rotation.x=-.36;
  }
  box(windowFrame,0,-wh/2-.055,.10,ww+.20,.07,.25,ivory,.009);
  for(const x of [-2.18,1.84]){
    cyl(windowFrame,x,.28,.105,.004,.004,.67,soot,6);
    cyl(windowFrame,x,-.07,.105,.014,.010,.035,porcelain,10);
  }

  // Enamel pendant luminaires have their own visible white-glass diffuser.
  const lampGlass=kit.cel({color:0xffedbb,emissive:0xffde95,emissiveIntensity:.28});
  for(const [x,z] of [[-.35,-1.03],[1.65,2.50]]){
    cyl(room,x,3.55,z,.014,.014,.28,soot,8);
    cyl(room,x,3.37,z,.078,.081,.10,darkEnamel,20);
    cyl(room,x,3.265,z,.07,.265,.15,enamel,36);
    cyl(room,x,3.184,z,.266,.262,.024,edge,36);
    cyl(room,x,3.163,z,.235,.168,.038,lampGlass,36);
  }
  // Rear conduit rack, distribution junctions and the mechanical workshop clock.
  for(let i=0;i<3;i++) {
    const y=2.97+i*.074;
    pipe(room,[[-4.63,y,-3.78],[-3.28,y,-3.78],[-1.8,y,-3.78],[.33,y,-3.78]],.017,edge);
    pipe(room,[[.33,y,-3.78],[.48+i*.03,y-.013,-3.78],[.51+i*.05,y-.16,-3.78],[.51+i*.05,2.48,-3.78]],.017,edge);
  }
  box(room,.57,2.40,-3.77,.35,.23,.14,enamel,.018);
  placard(room,1.55,2.97,-3.845,1.52,.26,'COMPUTATION LABORATORY','ANALOGUE SYSTEMS     /     INSTRUMENT ROOM',false);
  const clockMap=painted(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#f8e8bb';ctx.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){
      const a=i*tau/60-Math.PI/2;
      const strong=i%5===0;
      ctx.strokeStyle='#26352e';ctx.lineWidth=strong?3.8:1.4;
      ctx.beginPath();ctx.moveTo(128+Math.cos(a)*(strong?96:105),128+Math.sin(a)*(strong?96:105));ctx.lineTo(128+Math.cos(a)*113,128+Math.sin(a)*113);ctx.stroke();
      if(strong) print(ctx,String(i===0?12:i/5),128+Math.cos(a)*83,128+Math.sin(a)*83+7,19,'#354137','center');
    }
    for(const [a,l,thick,color] of [[-2.68,53,7,'#2a342d'],[-.84,81,5,'#2a342d'],[1.14,90,2,'#a95337']]){
      ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.beginPath();ctx.moveTo(128,128);ctx.lineTo(128+l*Math.cos(a),128+l*Math.sin(a));ctx.stroke();
    }
    ctx.fillStyle='#665741';ctx.beginPath();ctx.arc(128,128,6,0,tau);ctx.fill();
  });
  zCylinder(room,3.73,2.87,-3.775,.202,.074,soot,40);
  mesh(room,new THREE.CircleGeometry(.176,48),clockMap,3.73,2.87,-3.732);
  ring(room,3.73,2.87,-3.73,.183,.009,nickel);

  function cabinet(parent,x,z,width,height,depth,shell=enamel) {
    // All front-panel detailing is expressed in metres from this face.
    const rack=group(parent,x,0,z);
    box(rack,0,.105,-depth/2,width-.09,.21,depth-.06,soot,.018);
    box(rack,0,(height+.18)/2,-depth/2,width,height-.18,depth,shell,.032);
    box(rack,0,(height+.2)/2,-.018,width-.095,height-.28,.055,darkEnamel,.013);
    for(const side of [-1,1]) box(rack,side*(width/2-.032),height/2+.055,.002,.028,height-.22,.05,edge,.006);
    box(rack,0,height-.056,.006,width-.08,.086,.048,ivory,.01);
    return rack;
  }

  const vents=painted(384,180,(ctx,w,h)=>{
    ctx.fillStyle='#76adae';ctx.fillRect(0,0,w,h);
    for(let row=0;row<10;row++) for(let col=0;col<3;col++){
      const x=13+col*122,y=14+row*16;
      ctx.fillStyle='#39798b';ctx.fillRect(x,y,105,6);ctx.fillStyle='#4d7284';ctx.fillRect(x,y+2,105,3);
      ctx.fillStyle='#afdcd0';ctx.fillRect(x+1,y+6,103,1.6);
    }
  });
  function accessDoor(parent,x,y,w,h) {
    box(parent,x,y,.010,w,h,.035,soot,.012);
    box(parent,x,y,.027,w-.023,h-.024,.033,enamel,.010);
    face(parent,x,y+.040,.046,w*.87,h*.63,vents);
    box(parent,x+w*.32,y-h*.33,.058,.105,.021,.04,edge,.005);
  }
  function knob(parent,x,y,z,r=0.036) {
    zCylinder(parent,x,y,z,r*1.2,.023,edge,18);
    zCylinder(parent,x,y,z+.024,r,.047,rubber,18);
    const line=box(parent,x+.005,y+.007,z+.05,.006,r*.72,.003,ivory);
    line.rotation.z=-.43;
  }
  const spoolSurface=painted(256,256,(ctx,w,h)=>{
    ctx.fillStyle='#8b555a';ctx.fillRect(0,0,w,h);
    for(let r=5;r<129;r+=4){
      ctx.strokeStyle=r%3<1?'#bea08a':'#a47770';
      ctx.lineWidth=1.15;ctx.beginPath();ctx.arc(128,128,r,0,tau);ctx.stroke();
    }
  },.57,.18);
  const reelShape=new THREE.Shape();
  reelShape.absarc(0,0,.310,0,tau,false);
  for(let i=0;i<6;i++){
    const a=i*tau/6,slot=new THREE.Path();
    slot.absellipse(.199*Math.cos(a),.199*Math.sin(a),.078,.055,0,tau,true,a);
    reelShape.holes.push(slot);
  }
  const aluminium=kit.cel({color:0xf4e6c8},.47,true);
  const flangeGeometry=new THREE.ExtrudeGeometry(reelShape,{depth:.010,bevelEnabled:true,bevelThickness:.002,bevelSize:.003,bevelSegments:1,curveSegments:12});
  const spoolFaceGeometry=new THREE.CircleGeometry(.29,48);
  function addReel(parent,x,y,z,phase) {
    const reel=group(parent,x,y,z);
    reel.rotation.z=phase;
    reel.userData.restAngle=phase;
    room.userData.reels.push(reel);
    zCylinder(reel,0,0,-.021,.288,.049,rubber,48);
    mesh(reel,spoolFaceGeometry,spoolSurface,0,0,.007);
    mesh(reel,flangeGeometry,aluminium,0,0,.018);
    // The radial leader splice and opposing balance weight make the reel speed legible.
    box(reel,.177,.065,.032,.124,.018,.003,ivory);
    box(reel,.135,.065,.034,.013,.018,.003,rust);
    // Enamel registration marks rotate with the supply and take-up reels.
    for(const [start,angle,colour] of [[.13,1.07,0xec7159],[1.28,.14,0xec7159],[3.23,.59,0x50abae]]) {
      mesh(reel,new THREE.RingGeometry(.282,.296,36,1,start,angle),mat(colour,.8,.02),0,0,.0305);
    }
    ring(reel,0,0,.029,.305,.0055,edge);
    ring(reel,0,0,.031,.100,.0055,edge,32);
    zCylinder(reel,0,0,.044,.081,.037,soot);
    zCylinder(reel,0,0,.070,.059,.035,ivory,24);
    box(reel,0,0,.094,.083,.018,.023,nickel,.005);
    for(let n=0;n<3;n++){
      const a=.4+n*tau/3;
      zCylinder(reel,.12*Math.cos(a),.12*Math.sin(a),.032,.010,.006,soot,8);
    }
    return reel;
  }
  const tape=cabinet(room,-2.30,-1.30,1.76,2.28,.79);
  box(tape,0,1.56,.016,1.59,1.15,.055,soot,.022);
  const tapePanel=painted(768,494,(ctx,w,h)=>{
    ctx.fillStyle='#ffebc6';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ea896e';ctx.fillRect(0,0,9,h);
    print(ctx,'MAGNETIC TAPE',25,31,16,'#35463b');print(ctx,'TRANSPORT   /   UNIT 02',w-26,30,10,'#465446','right');
    ctx.fillStyle='#7d8572';ctx.fillRect(25,41,w-50,1.6);
    print(ctx,'SUPPLY',w*.258,h*.69,10,'#565d4c','center');print(ctx,'TAKE UP',w*.746,h*.69,10,'#565d4c','center');
    print(ctx,'READ / WRITE',w*.5,h*.81,10,'#414c40','center');
  },.50,.23);
  face(tape,0,1.56,.048,1.54,1.10,tapePanel);
  for(const x of [-.40,.40]){
    zCylinder(tape,x,1.70,.076,.34,.054,darkEnamel,48);
    zCylinder(tape,x,1.70,.112,.323,.035,soot,48);
  }
  addReel(tape,-.40,1.70,.14,-.12);
  addReel(tape,.40,1.70,.14,.30);
  // The brown tape passes over the guides, the read head and the capstan.
  const guidePoints=[[-.645,1.49,.134],[-.671,1.28,.135],[-.642,1.204,.135],[-.544,1.178,.135],[-.40,1.207,.135],[-.32,1.245,.135],[-.235,1.236,.135],[-.13,1.194,.135],[.16,1.194,.135],[.28,1.232,.135],[.392,1.219,.135],[.519,1.174,.135],[.618,1.19,.135],[.656,1.26,.135],[.643,1.48,.135]];
  pipe(tape,guidePoints,.009,mat(0x955456,.48,.14));
  const tapePath=new THREE.CatmullRomCurve3(guidePoints.map(v=>new THREE.Vector3(...v)));
  const splice=box(tape,0,0,0,.035,.013,.009,ivory);
  const tangent=new THREE.Vector3();
  room.userData.splice=splice;
  room.userData.feedTape=t=>{
    const f=(.27+.63*t)%1;
    tapePath.getPointAt(f,splice.position);splice.position.z+=.010;
    tapePath.getTangentAt(f,tangent);splice.rotation.z=Math.atan2(tangent.y,tangent.x);
  };
  for(const [x,y,r] of [[-.62,1.25,.056],[-.31,1.21,.044],[-.12,1.22,.034],[.31,1.19,.046],[.59,1.24,.058]]){
    zCylinder(tape,x,y,.094,r,.073,edge,20);
    zCylinder(tape,x,y,.134,r*.86,.028,soot,20);
    zCylinder(tape,x,y,.153,r*.29,.011,nickel,12);
  }
  box(tape,.022,1.22,.103,.205,.095,.094,soot,.016);
  box(tape,.022,1.257,.146,.179,.038,.030,nickel,.005);
  for(const x of [-.74,.74])for(const y of [1.045,2.077])zCylinder(tape,x,y,.053,.010,.007,edge,8);
  box(tape,0,.882,.029,1.53,.165,.068,ivory,.011);
  for(let i=0;i<6;i++) {
    box(tape,-.57+i*.106,.889,.087,.077,.061,.056,i===0?rust:i===4?enamel:soot,.008);
  }
  knob(tape,.48,.883,.083,.043);
  zCylinder(tape,.65,.885,.085,.025,.016,amber,14);
  accessDoor(tape,-.39,.499,.748,.52);
  accessDoor(tape,.39,.499,.748,.52);

  // Thin-walled radio glass. The sky and pendant reflections stay fixed in the
  // room as the camera moves, with most of the glass visible at grazing angles.
  const glass=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vNormalW;
      varying vec3 vEye;
      varying vec3 vLocal;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        vLocal=position;
        vNormalW=(vec4(normalize(normalMatrix*normal),0.)*viewMatrix).xyz;
        vEye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 vNormalW;
      varying vec3 vEye;
      varying vec3 vLocal;
      void main(){
        vec3 n=normalize(vNormalW), eye=normalize(vEye);
        vec3 r=reflect(-eye,n);
        float edge=pow(1.-max(dot(n,eye),0.),2.8);
        float windowBand=exp(-pow(abs(r.x+.79)/.045,2.))
          *smoothstep(-.3,-.09,r.y)*(1.-smoothstep(.68,.90,r.y))*smoothstep(-.12,.26,r.z);
        float warmBand=exp(-pow(abs(r.x-.49)/.078,2.))
          *smoothstep(-.45,-.16,r.y)*(1.-smoothstep(.67,.93,r.y))*smoothstep(-.15,.25,r.z);
        // A patch of evaporated getter metal silvers the inside of the shoulder.
        float getter=smoothstep(.199,.219,vLocal.y-.014*n.x)*
          (1.-smoothstep(.247,.264,vLocal.y));
        float rim=smoothstep(.16,.21,edge);
        float cool=smoothstep(.22,.32,windowBand);
        float warm=smoothstep(.39,.47,warmBand);
        vec3 tint=mix(vec3(.31,.62,.73),vec3(.71,.94,1.),rim);
        tint=mix(tint,vec3(.43,.66,.79),getter);
        tint=mix(tint,vec3(.85,1.,.97),cool);
        tint=mix(tint,vec3(1.,.85,.58),warm);
        float alpha=.07+.26*rim+.43*cool+.52*warm+.39*getter;
        gl_FragColor=vec4(tint,min(alpha,.93));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mica=mat(0xe3bf8f,.53,.37), anode=mat(0x637f98,.46,.52);
  const pinMetal=mat(0xf2c280,.36,.67), phenolic=mat(0xa95d62,.54,.14);
  const gridWire=mat(0xf4c58d,.48,.49);
  const glassSection=[[0,.053],[.044,.053],[.052,.067],[.059,.083],[.060,.101],[.060,.176],[.059,.199],[.055,.214],[.046,.225],[.026,.235],[.011,.241],[.006,.25],[.003,.256],[0,.258]];
  const glassBody=new THREE.LatheGeometry(glassSection.map(([r,y])=>new THREE.Vector2(r,y)),32);
  const electrodeShape=new THREE.Shape();
  electrodeShape.moveTo(-.029,-.048);electrodeShape.lineTo(.029,-.048);
  electrodeShape.lineTo(.034,-.039);electrodeShape.lineTo(.034,.039);
  electrodeShape.lineTo(.025,.050);electrodeShape.lineTo(-.026,.050);
  electrodeShape.lineTo(-.034,.040);electrodeShape.lineTo(-.034,-.040);electrodeShape.closePath();
  // Punched slots look through to the grid and cathode in the middle.
  for(let j=0;j<5;j++){
    const cy=-.030+j*.015,slot=new THREE.Path();
    slot.absellipse(0,cy,.022,.004,0,tau,true,0);
    electrodeShape.holes.push(slot);
  }
  const punchedPlate=new THREE.ExtrudeGeometry(electrodeShape,{
    depth:.0028,bevelEnabled:true,bevelSize:.0007,bevelThickness:.0006,bevelSegments:1,curveSegments:8
  });
  class ValveGrid extends THREE.Curve {
    getPoint(t,target=new THREE.Vector3()){
      const angle=t*tau*8;
      return target.set(.021*Math.cos(angle),.089+t*.09,.0165*Math.sin(angle));
    }
  }
  const gridGeometry=new THREE.TubeGeometry(new ValveGrid(),96,.00115,4,false);
  const filamentLevels=[0xff9455,0xffbd64,0xff8957,0xffaf52].map(color=>new THREE.MeshBasicMaterial({color,toneMapped:false}));
  room.userData.heaters=filamentLevels;
  const heaterGeometry=new THREE.CylinderGeometry(.0017,.0017,.085,6);
  const hotBead=new THREE.SphereGeometry(.0034,7,5);
  const decalGeometry=new THREE.CylinderGeometry(.061,.061,.032,14,1,true,-1.02,1.72);
  const decals=['6SN7','6SJ7'].map((type,k)=>{
    const map=canvasTexture(192,64,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);
      ctx.strokeStyle='#e5dfcd';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(8,28);ctx.lineTo(26,13);ctx.lineTo(44,28);ctx.lineTo(26,42);ctx.closePath();ctx.stroke();
      print(ctx,type,111,34,26,'#e5dfcd','center',600);
      print(ctx,k?'A / 314':'C / 182',110,52,12,'#d9d5c2','center',500);
    });
    return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.69,depthWrite:false});
  });
  function tube(parent,x,y,z,model) {
    const socket=group(parent,x,y,z);
    cyl(socket,0,.012,0,.059,.060,.024,rubber,20);
    const valve=group(socket,0,0,0);
    const sizes=[1,.91,1.08,.99];
    valve.scale.setScalar(sizes[model%4]);
    valve.scale.y*=model%3===0?1.055:.98;
    valve.rotation.y=[-.24,.18,-.08,.32,-.27][model%5];
    for(let k=0;k<6;k++){
      const a=k*tau/6;
      cyl(valve,.036*Math.sin(a),.038,.036*Math.cos(a),.0033,.0031,.033,pinMetal,6);
    }
    cyl(valve,0,.061,0,.051,.052,.029,phenolic,20);
    cyl(valve,0,.078,0,.054,.053,.008,soot,20);
    mesh(valve,glassBody,glass,0,0,0);
    for(const h of [.086,.191]) cyl(valve,0,h,0,.045,.044,.005,mica,10);
    for(const side of [-1,1]){
      cyl(valve,side*.037,.140,-.005,.0022,.0022,.127,pinMetal,6);
      box(valve,side*.030,.139,-.003,.003,.085,.035,anode);
      box(valve,side*.029,.141,.020,.003,.086,.005,soot);
    }
    mesh(valve,punchedPlate,anode,0,.139,.020);
    box(valve,0,.138,-.021,.057,.092,.003,anode);
    mesh(valve,gridGeometry,gridWire,0,0,0);
    const intensity=filamentLevels[model%filamentLevels.length];
    for(const side of [-1,1]){
      const wire=mesh(valve,heaterGeometry,intensity,side*.0034,.134,.010);
      wire.rotation.z=side*.06;
      mesh(valve,hotBead,intensity,side*.008,.092,.01);
    }
    cyl(valve,0,.201,-.012,.0021,.0021,.031,pinMetal,6);
    if(model%3!==1)mesh(valve,decalGeometry,decals[model%2],0,.117,0).renderOrder=2;
  }

  const vermilion=mat(0xdb7669,.62,.16);
  const valves=cabinet(room,2.72,-2.48,1.65,2.49,.76,vermilion);
  box(valves,0,1.70,.023,1.48,.89,.066,mat(0x526883,.79,.02),.018);
  for(const y of [1.36,1.75]){
    box(valves,0,y-.016,.108,1.42,.052,.216,darkEnamel,.008);
    box(valves,0,y-.011,.224,1.44,.047,.025,vermilion,.004);
    for(let i=0;i<8;i++){
      const x=-.573+i*.163;
      tube(valves,x,y,.132,i+(y>1.5?3:0));
      const tile=painted(128,42,(c)=>{
        c.fillStyle='#f6deb0';c.fillRect(0,0,128,42);
        c.fillStyle='#394e55';c.fillRect(3,3,8,36);
        c.font='bold 30px monospace';c.textAlign='center';c.fillText((y>1.5?'B':'A')+'0'+(i+1),71,31);
      });
      face(valves,x,y-.010,.239,.111,.036,tile);
    }
  }
  for(const x of [-.739,.739])box(valves,x,1.705,.142,.032,.86,.24,edge,.005);
  box(valves,0,2.151,.117,1.51,.065,.211,vermilion,.007);
  placard(valves,0,2.295,.019,1.10,.118,'ELECTRONIC INTEGRATOR','AMPLIFIER BANK     /     SERIES IV');
  box(valves,0,1.042,.025,1.48,.335,.068,ivory,.012);
  meter(valves,-.442,1.053,.069,.326,.18);
  for(let i=0;i<5;i++) knob(valves,-.078+i*.145,1.048,.065,.036);
  accessDoor(valves,0,.536,1.46,.55);

  const panelMap=painted(600,246,(ctx,w,h)=>{
    ctx.fillStyle='#d6e7d9';ctx.fillRect(0,0,w,h);
    print(ctx,'REGISTER',19,23,13,'#37483c');ctx.fillStyle='#697463';ctx.fillRect(17,31,w-34,1);
    for(let row=0;row<3;row++) for(let col=0;col<10;col++){
      const x=38+col*58,y=63+row*65;
      ctx.fillStyle='#3c493e';ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.fill();
      ctx.fillStyle=(row*13+col)%6===1?'#ff9a47':'#71979c';ctx.beginPath();ctx.arc(x,y,5,0,tau);ctx.fill();
      print(ctx,String(row*10+col+1).padStart(2,'0'),x,y+21,8,'#465344','center',500);
    }
  });
  const backXs=[-1.32,-.12,1.08];
  backXs.forEach((x,i)=>{
    const r=cabinet(room,x,-3.22,1.15,2.35,.59);
    box(r,0,1.836,.035,.986,.651,.065,ivory,.014);
    face(r,0,1.85,.072,.947,.595,panelMap);
    placard(r,0,2.20,.016,.734,.087,['ACCUMULATOR','CONTROL REGISTERS','FUNCTION GENERATOR'][i],'');
    box(r,0,1.277,.026,.99,.381,.068,ivory,.014);
    meter(r,-.231,1.297,.062,.278,.151);
    for(const k of [0,1,2])knob(r,.034+k*.145,1.285,.065,.036);
    box(r,0,.980,.037,.979,.130,.068,soot,.007);
    for(let k=0;k<7;k++)box(r,-.365+k*.119,.978,.082,.071,.048,.045,k===i+1?rust:ivory,.006);
    accessDoor(r,0,.565,.978,.59);
  });

  // Small accessories along the periphery give the establishing shot a human scale.
  const trolley=group(room,4.12,0,.72);trolley.rotation.y=-.29;
  for(const x of [-.40,.40])for(const z of [-.24,.24]){
    cyl(trolley,x,.45,z,.019,.019,.72,edge,10);
    zCylinder(trolley,x,.095,z,.071,.044,rubber,12);
  }
  for(const y of [.22,.79])box(trolley,0,y,0,.87,.052,.56,enamel,.012);
  const manuals=[ivory,darkEnamel,rust];
  for(let i=0;i<3;i++){
    const book=group(trolley,-.08+i*.013,.245+i*.042,-.005);
    book.rotation.y=.04+i*.047;
    box(book,0,.018,0,.44,.032,.30,ivory);
    box(book,0,.036,0,.452,.008,.312,manuals[i]);
  }
  box(trolley,0,.97,.015,.54,.28,.35,darkEnamel,.023);
  meter(trolley,-.08,1.0,.209,.21,.104);
  knob(trolley,.15,.981,.206,.032);
  const stool=group(room,3.80,0,1.69);
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2+.64;
    pipe(stool,[[.220*Math.cos(a),.028,.220*Math.sin(a)],[.161*Math.cos(a),.414,.161*Math.sin(a)],[.136*Math.cos(a),.509,.136*Math.sin(a)]],.014,edge);
  }
  cyl(stool,0,.513,0,.222,.211,.036,copper,28);
  cyl(stool,0,.54,0,.207,.221,.029,mat(0xbb7351,.77,.05),28);
  return room;
}
