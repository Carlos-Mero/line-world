/* Oscillograph workbench. Coordinates are metres; the instrument faces +Z. */
function createIntroConsole(THREE, kit, screenMaterial) {
  const group = new THREE.Group();
  group.name = 'Oscillograph workbench';
  const { mat, canvasTexture } = kit;
  const paint = mat(0x62c0bc, .54, .26);
  const rim = mat(0xc3dfdd, .38, .66);
  const bright = mat(0xffe9bd, .32, .72);
  const alloy = mat(0x78adbf, .47, .57);
  const rubber = mat(0x304564, .82, .03);
  const bakelite = mat(0x34445e, .42, .12);
  const recess = mat(0x293a52, .73, .08);
  const cream = mat(0xfff1c3, .52, .10);
  const brass = mat(0xedb667, .38, .66);
  const inkRed = mat(0xec705c, .44, .09);
  const deskSteel = mat(0x458096, .64, .25);
  const fullTurn = Math.PI * 2;

  function add(geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  const box = (x,y,z,w,h,d,m,r=0) => kit.box(group,x,y,z,w,h,d,m,r);
  function frontCylinder(x, y, z, radius, depth, material, segments=28) {
    const part = kit.cyl(group,x,y,z,radius,radius,depth,material,segments);
    part.rotation.x = Math.PI / 2;
    return part;
  }
  function sheet(x, y, z, w, h, texture, roughness=.7, metalness=.08) {
    const m = kit.cel({map:texture},metalness*(1.3-roughness));
    return add(new THREE.PlaneGeometry(w,h),m,x,y,z);
  }

  let seed = 5017;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // The same contour builder makes concentric metal lips, the recessed rubber
  // gasket, and the screen itself. Adjacent radii form a continuous annulus.
  function turnedFace(x, y, profile, material, uvRadius, slices=96) {
    const positions = [], uvs = [], faces = [];
    for (const [r,z] of profile) {
      for (let i=0;i<=slices;i++) {
        const a=i/slices*fullTurn, px=r*Math.cos(a), py=r*Math.sin(a);
        positions.push(px,py,z);
        uvs.push(.5 + px/(2*uvRadius), .5 + py/(2*uvRadius));
      }
    }
    const stride=slices+1;
    for (let j=0;j<profile.length-1;j++) {
      for (let i=0;i<slices;i++) {
        const inner=j*stride+i, outer=inner+stride;
        faces.push(inner,outer,outer+1, inner,outer+1,inner+1);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return add(geometry,material,x,y,0);
  }

  // Brushed enamel face, engraved control legends and radial dial scales.
  // Lettering is fixed to the engraved plate and follows the 3D perspective.
  const faceWidth=1.484, faceHeight=1.014, faceX=.225, faceY=1.699;
  const left=faceX-faceWidth/2, top=faceY+faceHeight/2;
  const panelMap=canvasTexture(1536,1050,(ctx,w,h)=>{
    const sx=w/faceWidth, sy=h/faceHeight;
    const X=x=>(x-left)*sx, Y=y=>(top-y)*sy;
    ctx.fillStyle='#abded4';ctx.fillRect(0,0,w,h);
    // Ivory control bank and vermilion indexing stripe screen-printed on the enamel.
    ctx.fillStyle='#f8e9bc';ctx.fillRect(X(.528),0,w-X(.528),h);
    ctx.fillStyle='#55969d';ctx.fillRect(X(.519),0,3,h);
    ctx.fillStyle='#e57962';ctx.fillRect(X(.528),0,w-X(.528),10);
    ctx.fillStyle='#ed9c70';ctx.fillRect(0,h-11,X(.519),6);
    function label(text,x,y,size=12,align='center',color='#26465b',font='Arial') {
      ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
      ctx.font='600 '+size+'px '+font;ctx.fillText(text,X(x),Y(y));
    }
    function line(x,y,x2,y2,color='#637569',width=1) {
      ctx.beginPath();ctx.moveTo(X(x),Y(y));ctx.lineTo(X(x2),Y(y2));
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function scale(x,y,r,ticks) {
      for(let i=0;i<=ticks;i++){
        const a=(-224+i*270/ticks)*Math.PI/180;
        const length=i%5===0?.016:.008;
        const c=Math.cos(a),s=Math.sin(a);
        line(x+r*c,y-r*s,x+(r+length)*c,y-(r+length)*s,'#385971',i%5===0?2:1.4);
      }
    }

    label('CATHODE  RAY  OSCILLOSCOPE',-.011,2.177,19);
    label('BEAM CURRENT',.724,2.160,12);
    label('HORIZONTAL',.639,1.834,11);
    label('VERTICAL',.840,1.834,11);
    label('POSITION',.739,1.655,10);
    line(.547,1.655,.674,1.655);
    line(.800,1.655,.934,1.655);
    label('FOCUS',.641,1.584,12);
    label('INTENSITY',.841,1.584,12);
    label('INPUT',.640,1.353,11);
    label('EARTH',.845,1.353,11);
    label('SERIES   C / R',-.060,1.220,11);
    line(-.388,1.22,-.157,1.22);
    line(.041,1.22,.319,1.22);
    scale(.638,1.730,.066,20);scale(.841,1.730,.066,20);
    scale(.638,1.478,.063,15);scale(.841,1.478,.063,15);

    const shade=ctx.createRadialGradient(X(0),Y(1.7),.423*sx,X(0),Y(1.7),.481*sx);
    shade.addColorStop(0,'rgba(41,70,90,.22)');shade.addColorStop(1,'rgba(22,27,22,0)');
    ctx.fillStyle=shade;ctx.beginPath();ctx.arc(X(0),Y(1.7),.481*sx,0,fullTurn);ctx.fill();
  });

  // Rolled-edge steel enclosure with a narrow seam between its bezel and shell.
  box(.225,1.70,-.402,1.56,1.092,.736,paint,.042);
  box(.225,1.70,-.025,1.526,1.055,.050,rim,.019);
  sheet(faceX,faceY,.001,faceWidth,faceHeight,panelMap,.57,.19);
  for (const x of [-.396,.837]) for (const z of [-.106,-.657])
    box(x,1.125,z,.131,.057,.142,rubber,.012);

  const screenProfile=[];
  for(let i=0;i<=10;i++) {
    const t=i/10;
    screenProfile.push([.380*t,.061-.035*t*t]);
  }
  const glass=turnedFace(0,1.70,screenProfile,screenMaterial,.380);
  glass.name='Phosphor face';
  turnedFace(0,1.70,[[.378,.025],[.381,.047],[.386,.065],[.395,.075],[.406,.075],[.416,.067],[.427,.046]],rubber,.427);
  turnedFace(0,1.70,[[.414,.062],[.42,.074],[.425,.077],[.430,.072],[.440,.049],[.448,.035],[.455,.025]],rim,.455);
  turnedFace(0,1.70,[[.448,.035],[.454,.035],[.460,.029],[.463,.020],[.461,.009]],alloy,.463);
  turnedFace(0,1.70,[[.420,.0745],[.422,.0788],[.424,.0798],[.425,.0768]],bright,.425);

  function screw(x,y,z,r=.009,orientation=0) {
    frontCylinder(x,y,z,r,.005,alloy,14);
    const slot=box(x,y,z+.0029,r*1.24,.0026,.001,recess);
    slot.rotation.z=orientation;
  }
  for (const x of [-.49,.941]) for (const y of [1.222,2.179])
    screw(x,y,.006,.011,random()*Math.PI);
  for (const a of [40,140,220,320]) {
    const angle=a*Math.PI/180;
    screw(.446*Math.cos(angle),1.70+.446*Math.sin(angle),.040,.0088,-angle);
  }

  // Moving-coil meter with a recessed paper scale and printed needle shadow.
  const meterX=.736,meterY=2.014;
  box(meterX,meterY,.025,.377,.220,.053,bakelite,.016);
  box(meterX,meterY,.053,.351,.193,.012,alloy,.008);
  const meterMap=canvasTexture(620,320,(ctx,w,h)=>{
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#c6cdbf');bg.addColorStop(.21,'#fff0cd');bg.addColorStop(.57,'#fff3cf');bg.addColorStop(1,'#e8d8b7');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const cx=310,cy=334,r=259;
    function point(angle,radius){return [cx+Math.cos(angle)*radius,cy-Math.sin(angle)*radius];}
    const arcStart=31*Math.PI/180,arcEnd=149*Math.PI/180;
    ctx.beginPath();ctx.arc(cx,cy,r,-arcEnd,-arcStart);ctx.strokeStyle='#413a2d';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,r+6,-55*Math.PI/180,-arcStart);ctx.strokeStyle='#995744';ctx.lineWidth=7;ctx.stroke();
    for(let i=0;i<=40;i++){
      const a=arcEnd-(arcEnd-arcStart)*i/40, major=i%8===0;
      ctx.beginPath();ctx.moveTo(...point(a,r));ctx.lineTo(...point(a,r-(major?20:9)));
      ctx.lineWidth=major?3:1.6;ctx.strokeStyle='#292a23';ctx.stroke();
      if(major){
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='22px Georgia';ctx.fillStyle='#302d24';
        ctx.fillText(String(i/8),...point(a,r-39));
      }
    }
    ctx.fillStyle='#443f30';ctx.textAlign='center';ctx.font='italic 35px Georgia';ctx.fillText('mA',310,207);
    ctx.font='13px Arial';ctx.fillText('D. C.   •   MOVING COIL',310,239);
  });
  sheet(meterX,meterY,.061,.334,.170,meterMap,.34,.03);
  const needle = new THREE.Group();
  needle.position.set(meterX,meterY-.077,.064);
  group.add(needle);
  const hand = new THREE.Shape();
  hand.moveTo(-.0018,0);hand.lineTo(.0018,0);hand.lineTo(.00035,.126);hand.lineTo(-.00035,.126);hand.closePath();
  needle.add(new THREE.Mesh(new THREE.ShapeGeometry(hand),inkRed));
  frontCylinder(meterX,meterY-.077,.065,.007,.004,bakelite,20);
  group.userData.beamMeter = needle;

  // Faceted Bakelite knobs. Two alternating radii mould the longitudinal flutes.
  function knob(x,y,r,angle) {
    frontCylinder(x,y,.018,r*1.04,.027,alloy);
    const path=new THREE.Shape();
    for (let i=0;i<48;i++) {
      const a=i/48*fullTurn, radius=(i%2===0?.97:.89)*r;
      const px=Math.cos(a)*radius,py=Math.sin(a)*radius;
      if(i===0) path.moveTo(px,py); else path.lineTo(px,py);
    }
    path.closePath();
    const grip=new THREE.ExtrudeGeometry(path,{depth:.047,bevelEnabled:true,bevelSegments:1,bevelSize:.002,bevelThickness:.005,curveSegments:1});
    add(grip,bakelite,x,y,.033);
    frontCylinder(x,y,.086,r*.70,.009,bakelite);
    const dx=Math.sin(angle),dy=Math.cos(angle);
    const stripe=box(x+dx*r*.51,y+dy*r*.51,.0914,.005,r*.51,.0017,cream);
    stripe.rotation.z=-angle;
  }
  knob(.638,1.730,.056,-.2);
  knob(.841,1.730,.056,.56);
  knob(.638,1.478,.052,-.82);
  knob(.841,1.478,.052,.37);
  for(const x of [.64,.845]) {
    frontCylinder(x,1.286,.011,.035,.018,rubber);
    frontCylinder(x,1.286,.026,.027,.022,brass);
    frontCylinder(x,1.286,.040,.016,.014,x<.7?inkRed:recess);
    frontCylinder(x,1.286,.048,.008,.002,recess);
  }

  // Louver blades have a separate bright upper edge and a deep shadow below.
  for (const side of [-1,1]) {
    const x=.225+side*.781;
    for(let row=0;row<16;row++) {
      const y=1.400+row*.040;
      box(x,y,-.46,.003,.019,.399,recess,.001);
      box(x+side*.0026,y+.009,-.46,.004,.006,.392,alloy,.001);
    }
    // Period folding side handle, connected by a bent chrome rod.
    for (const z of [-.63,-.23]) box(x,1.89,z,.024,.065,.052,alloy,.005);
    kit.pipe(group,[[x,1.89,-.63],[x+side*.043,1.89,-.63],[x+side*.060,1.89,-.595],
      [x+side*.060,1.89,-.267],[x+side*.043,1.89,-.23],[x,1.89,-.23]],.012,rim);
  }
  for(let i=0;i<18;i++) {
    const x=-.265+i*.055;
    box(x,2.246,-.49,.02,.003,.298,recess,.001);
  }

  const woodMap=canvasTexture(768,384,(ctx,w,h)=>{
    ctx.fillStyle='#efb780';ctx.fillRect(0,0,w,h);
    const phase1=random()*5,phase2=random()*5;
    for(let i=0;i<24;i++) {
      const y=random()*h, offset=8*Math.sin(y*.014+phase1);
      ctx.strokeStyle=random()<.55?'rgba(139,80,62,.17)':'rgba(255,237,188,.38)';
      ctx.lineWidth=1.1+random()*1.0;ctx.beginPath();
      for(let x=0;x<=w;x+=12){
        const dy=offset*Math.sin(x*.009+phase2)+2.2*Math.sin(x*.026+y*.07);
        if(!x)ctx.moveTo(x,y+dy);else ctx.lineTo(x,y+dy);
      }
      ctx.stroke();
    }
  });
  // Trestle, stretcher, laminated walnut top and a few instruments at hand.
  box(.18,1.063,-.170,2.15,.078,1.38,mat(0xcc8869,.61,.02),.014);
  const topSkin=sheet(.18,1.1025,-.17,2.126,1.351,woodMap,.6,.03);
  topSkin.rotation.x=-Math.PI/2;
  box(.18,.981,-.17,2.01,.095,1.26,deskSteel,.009);
  for (const x of [-.79,1.15]) for(const z of [-.745,.386]) {
    box(x,.51,z,.074,.982,.074,deskSteel,.004);
    box(x,.028,z,.092,.055,.092,rubber,.004);
  }
  for(const x of [-.79,1.15]) box(x,.185,-.18,.05,.07,1.17,deskSteel,.003);
  box(.18,.20,-.721,1.94,.086,.042,deskSteel,.003);

  const chart=canvasTexture(720,446,(ctx,w,h)=>{
    ctx.fillStyle='#fff1ca';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#a99e82';ctx.lineWidth=1;
    for(let y=107;y<382;y+=15){ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(w-34,y);ctx.stroke();}
    for(let x=35;x<w-33;x+=18){ctx.beginPath();ctx.moveTo(x,107);ctx.lineTo(x,376);ctx.stroke();}
    ctx.fillStyle='#5b5344';ctx.font='bold 15px monospace';ctx.fillText('LABORATORY RECORD',35,39);
    ctx.font='14px monospace';ctx.fillText('DEFLECTION / TRIAL 04',35,71);ctx.fillText('X   _____     Y   _____',420,71);
    ctx.strokeStyle='#5d6252';ctx.lineWidth=2.5;ctx.beginPath();
    for(let x=36;x<685;x+=2){
      const ph=(x-36)/47;
      const y=246-77*Math.sin(ph)*(.75+.15*Math.cos(ph/2))-6*Math.sin(ph*3);
      if(x===36)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }ctx.stroke();
    ctx.fillStyle='#716957';ctx.font='12px monospace';ctx.fillText('OPERATING CHARACTERISTIC     /     OSCILLOGRAPH',35,412);
  });
  const paper=sheet(-.244,1.106,.291,.49,.285,chart,.93,.01);
  paper.rotation.order='YXZ';paper.rotation.set(-Math.PI/2,-.105,0);
  const pencil=kit.cyl(group,.041,1.114,.290,.0041,.0041,.217,brass,6);
  pencil.rotation.x=Math.PI/2;pencil.rotation.z=-.22;
  box(.736,1.157,.280,.322,.107,.235,paint,.013);
  kit.cyl(group,.680,1.230,.272,.051,.058,.041,bakelite,40);
  box(.680,1.251,.242,.005,.0015,.024,cream).rotation.y=.12;
  kit.cyl(group,.833,1.224,.284,.021,.024,.027,inkRed,20);
  kit.pipe(group,[[.64,1.285,.049],[.635,1.283,.084],[.607,1.252,.162],[.521,1.156,.208],
    [.470,1.116,.207],[.494,1.113,.130],[.651,1.118,.117],[.714,1.154,.165]],.0075,rubber);

  return {group};
}
