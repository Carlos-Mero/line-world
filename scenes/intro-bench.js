/* Operator's writing desk in the foreground of the opening dolly. */
function dressIntroLaboratory(T,kit,room) {
  const bench = new T.Group();
  bench.position.set(-.58,0,2.48);
  bench.rotation.y = -.14;
  room.add(bench);
  const enamel = kit.mat(0x469caa,.39,.43);
  const iron = kit.mat(0x435575,.5,.54);
  const wood = kit.mat(0xdd9f76,.53,.13);
  const brass = kit.mat(0xf1bf73,.32,.77);
  const ink = kit.mat(0x548894,.64,.12);
  const box = (x,y,z,w,h,d,m,r=0) => kit.box(bench,x,y,z,w,h,d,m,r);
  const cylinder = (x,y,z,ra,rb,h,m,n=32) => kit.cyl(bench,x,y,z,ra,rb,h,m,n);
  box(0,.88,0,1.62,.075,.88,wood,.012);
  box(0,.828,0,1.56,.065,.81,iron,.013);
  for(const x of [-.70,.70]) for(const z of [-.34,.34]) box(x,.42,z,.052,.84,.052,enamel,.008);
  box(.03,.922,.04,.90,.016,.59,ink,.006);

  const paper=kit.canvasTexture(640,440,(ctx,w,h)=>{
    ctx.fillStyle='#fff0cf';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#b6b49e';ctx.lineWidth=1;
    for(let x=19;x<w;x+=13){ctx.beginPath();ctx.moveTo(x,21);ctx.lineTo(x,h-20);ctx.stroke();}
    for(let y=21;y<h;y+=13){ctx.beginPath();ctx.moveTo(18,y);ctx.lineTo(w-15,y);ctx.stroke();}
    ctx.fillStyle='#635647';ctx.font='bold 20px monospace';ctx.fillText('DEFLECTION STUDY',36,50);
    ctx.lineWidth=3;ctx.strokeStyle='#695c4b';
    ctx.beginPath();
    for(let i=0;i<500;i++){const t=i/500*2*Math.PI;const x=290+164*Math.sin(3*t+.5);const y=247+115*Math.sin(2*t);if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();
  });
  const record=new T.Mesh(new T.PlaneGeometry(.42,.29),kit.cel({map:paper}));
  record.position.set(.08,.932,.10);record.rotation.x=-Math.PI/2;record.rotateZ(-.19);bench.add(record);
  for(const [i,color] of [0xd57869,0x488898].entries()){
    const book=new T.Group();bench.add(book);book.position.set(-.48,.923+i*.047,.05);book.rotation.y=.12*i;
    kit.box(book,0,.022,0,.32,.036,.425,kit.mat(0xf1dbb0,.87,.0));
    for (const y of [.003,.043]) kit.box(book,0,y,0,.329,.007,.44,kit.mat(color,.82,.04),.003);
    kit.box(book,-.157,.023,0,.017,.043,.44,kit.mat(color,.82,.04),.003);
  }

  // Cast-iron foot, ball joints, tension rods and a turned enamel shade.
  const lx=.52,lz=.16;
  cylinder(lx,.954,lz,.14,.17,.061,iron);
  cylinder(lx,.988,lz,.132,.145,.025,enamel);
  cylinder(lx,1.052,lz,.034,.045,.127,brass);
  function rod(a,b,r,m) {
    const start=new T.Vector3(...a), end=new T.Vector3(...b), dir=end.clone().sub(start);
    const link=cylinder(...start.clone().lerp(end,.5).toArray(),r,r,dir.length(),m,14);
    link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  }
  const knee=[.34,1.40,.14], neck=[.52,1.71,.085];
  for(const dz of [-.022,.022]){
    rod([lx,1.11,lz+dz],[knee[0],knee[1],knee[2]+dz],.013,enamel);
    rod([knee[0],knee[1],knee[2]+dz],[neck[0],neck[1],neck[2]+dz],.011,brass);
  }
  for(const p of [[lx,1.11,lz],knee,neck]){
    const joint=cylinder(...p,.031,.031,.073,iron);joint.rotation.x=Math.PI/2;
    const pin=cylinder(p[0],p[1],p[2]+.04,.013,.013,.009,brass);pin.rotation.x=Math.PI/2;
  }
  const head=new T.Group();
  head.position.set(...neck);head.rotation.set(.42,0,.70);bench.add(head);
  const profile=[[.043,0],[.055,-.055],[.12,-.088],[.176,-.154],[.185,-.176],[.179,-.184]];
  const shade = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)).reverse(),48);
  const m=kit.cel({color:0xe97561,side:T.DoubleSide},.36);head.add(new T.Mesh(shade,m));
  const bulb=new T.Mesh(new T.CircleGeometry(.177,48),new T.MeshBasicMaterial({color:0xffde99,side:T.DoubleSide}));
  bulb.position.y=-.177;bulb.rotation.x=Math.PI/2;head.add(bulb);
  kit.pipe(bench,[[.51,.995,.20],[.62,.933,.25],[.74,.929,.17],[.825,.898,.14],[.826,.65,.15],[.77,.32,.11]],.008,iron);

  // Ambient contact beneath heavy equipment, including the narrow feet.
  const contact=kit.canvasTexture(128,128,(ctx,w,h)=>{
    const fade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    fade.addColorStop(0,'rgba(53,76,122,.48)');fade.addColorStop(.63,'rgba(53,76,122,.19)');fade.addColorStop(1,'rgba(20,15,11,0)');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  });
  const shadow=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  for(const [x,z,w,d] of [[.96,.03,2.8,1.75],[-2.30,-1.66,2.4,1.44],[2.72,-2.70,2.4,1.24],[-.58,2.48,2.2,1.33]]){
    const pad=new T.Mesh(new T.PlaneGeometry(w,d),shadow);pad.position.set(x,.012,z);pad.rotation.x=-Math.PI/2;room.add(pad);
  }
}
