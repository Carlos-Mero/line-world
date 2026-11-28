'use strict';

// Original two-colour plates. The chart projects its meridians onto a disc;
// the facing page carries the same planform as the glider built above it.
function outroPlate(T,k,right){
  const paper=document.createElement('canvas');paper.width=800;paper.height=1040;
  const c=paper.getContext('2d'),tau=2*Math.PI;
  const ink='#23566a',gold='#ac7444',cream='#f3dfad',sea='#389998',light='#a5d9ca';
  c.fillStyle='#f3e4c0';c.fillRect(0,0,800,1040);
  let n=right?37:27;function random(){n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;}
  c.fillStyle='rgba(113,81,44,.07)';for(let i=0;i<11000;i++)c.fillRect(random()*800,random()*1040,random()*2+.5,1);
  function path(points,color,width=2,closed=false){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function circle(x,y,r,color,w=2,fill=false){
    c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=w;c.stroke();}
  }
  function star(x,y,r,col){
    c.beginPath();for(let i=0;i<8;i++){const a=i*tau/8,rr=i%2?r*.21:r;const X=x+rr*Math.cos(a),Y=y+rr*Math.sin(a);i?c.lineTo(X,Y):c.moveTo(X,Y);}c.closePath();c.fillStyle=col;c.fill();
  }
  for(const [inset,color,w] of [[24,gold,3],[34,ink,1],[48,gold,1]]){
    c.lineWidth=w;c.strokeStyle=color;c.strokeRect(inset,inset,800-2*inset,1040-2*inset);
  }
  for(const x of [43,757])for(const y of [43,997]){circle(x,y,13,cream,1,true);star(x,y,11,gold);}
  c.lineCap='round';c.lineJoin='round';
  if(!right){
    const X=407,Y=480,R=302;circle(X,Y,R+16,gold,3);circle(X,Y,R+6,sea,2);circle(X,Y,R,'#193f53',1,true);
    c.save();c.beginPath();c.arc(X,Y,R,0,tau);c.clip();
    c.strokeStyle='#699d9c';c.lineWidth=1.6;
    for(let j=1;j<7;j++){
      c.beginPath();c.ellipse(X,Y,R*Math.sin(j*Math.PI/14),R,.24,0,tau);c.stroke();
      c.beginPath();c.ellipse(X,Y,R,R*Math.sin(j*Math.PI/14),.24,0,tau);c.stroke();
    }
    for(let j=0;j<3;j++){
      let prev;
      for(let i=0;i<270;i++){
        const f=(i+.5)/270,a=4.65*Math.log(1+3.8*f)+j*tau/3;
        const px=X+R*f*Math.cos(a),py=Y-R*f*Math.sin(a);
        if(prev)path([prev,[px,py]],j===1?'#e6a891':'#e9bd76',3.2*(1-.64*f));
        prev=[px,py];circle(px+(random()-.5)*43*f,py+(random()-.5)*43*f,1+random()*2,cream,1,true);
      }
    }
    for(let i=0;i<450;i++){const a=tau*random(),r=Math.sqrt(random())*R;star(X+r*Math.cos(a),Y+r*Math.sin(a),1+4*random()**4,light);}
    star(X,Y,18,'#ffde93');c.restore();
    for(let j=0;j<96;j++){const a=j*tau/96,r=R+17;path([[X+r*Math.cos(a),Y+r*Math.sin(a)],[X+(r+(j%8?5:13))*Math.cos(a),Y+(r+(j%8?5:13))*Math.sin(a)]],gold,1.8);}
    // Lunar phase row beneath the map, rendered from the projected terminator.
    for(let j=0;j<7;j++){
      const x=160+j*80,y=881,r=20;circle(x,y,r,ink,1,true);
      c.beginPath();for(let i=0;i<=64;i++){const a=i*Math.PI/64;c.lineTo(x+r*Math.sin(a),y-r*Math.cos(a));}
      for(let i=64;i>=0;i--){const a=i*Math.PI/64;c.lineTo(x+r*Math.cos(j*Math.PI/6)*Math.sin(a),y-r*Math.cos(a));}
      c.closePath();c.fillStyle='#dab578';c.fill();circle(x,y,r,gold,1.3);
    }
    path([[140,95],[284,95]],gold);path([[529,95],[666,95]],gold);star(407,95,15,gold);
  }else{
    const X=370,Y=468;
    c.save();c.fillStyle='#d8e2cd';c.fillRect(81,154,637,622);
    for(let x=90;x<715;x+=25)path([[x,155],[x,775]],'#b4cabb',.85);
    for(let y=163;y<775;y+=25)path([[81,y],[718,y]],'#b4cabb',.85);
    for(const r of [113,184,249])circle(X,Y,r,'#93b8ad',1.6);
    const nose=[X,220],tail=[X,637],l=[X-211,663],r=[X+211,663];
    path([nose,l,tail,r,nose],ink,3);c.setLineDash([8,8]);
    path([[X,188],[X,733]],gold,2);path([nose,[X-47,619],tail,[X+47,619],nose],sea,3);c.setLineDash([]);
    for(const [x,y] of [nose,tail,l,r]){circle(x,y,7,cream,1,true);circle(x,y,7,gold,2);}
    for(const [x,y] of [[107,183],[692,183],[107,745],[692,745]]){path([[x-10,y],[x+10,y]],ink);path([[x,y-10],[x,y+10]],ink);}
    c.restore();
    for(let j=0;j<3;j++){
      const x=182+j*207,y=879;
      circle(x,y,48,gold,1.6);path([[x-27,y+18],[x,y-31],[x+28,y+18],[x-27,y+18]],ink,2.4);
      if(j)path([[x,y-31],[x-3,y+3],[x+28,y+18],[x-3,y+3],[x-27,y+18]],sea,2);
      if(j===2)star(x-3,y+3,9,gold);
    }
    path([[142,100],[303,100]],gold);path([[437,100],[644,100]],gold);star(X,100,13,sea);
  }
  const gutter=c.createLinearGradient(right?0:800,0,right?800:0,0);
  gutter.addColorStop(0,'rgba(61,43,50,.35)');gutter.addColorStop(.095,'rgba(86,60,55,.055)');gutter.addColorStop(.22,'rgba(255,255,255,0)');
  gutter.addColorStop(.74,'rgba(255,255,255,0)');gutter.addColorStop(1,'rgba(103,77,58,.075)');
  c.fillStyle=gutter;c.fillRect(0,0,800,1040);
  const tex=k.keep(new T.CanvasTexture(paper));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}

function createOutroAtlas(T,k,stage,s){
  const {v,keep,group,mesh,mat,ball}=k,smooth=T.MathUtils.smoothstep;
  const book=group(stage),hands=group(stage),leaves=[];
  const W=3.43,L=4.44,box=keep(new T.BoxGeometry(1,1,1));
  function slab(g,m,x,y,z,w,h,d){const p=mesh(g,box,m,x,y,z);p.scale.set(w,h,d);return p;}
  const paper=keep(new T.MeshBasicMaterial({color:0xdcc59e,side:T.DoubleSide}));
  const pageY=(f,b)=>.11*(1-f)**2-.042*Math.sin(Math.PI*f)+.012*f*Math.cos(b*3.4);
  for(const side of [-1,1]){
    const leaf=group(book);leaves.push(leaf);leaf.position.x=side*.028;
    slab(leaf,mat.ink,side*W*.505,-.143,0,W*1.021,.115,L+.17);
    slab(leaf,mat.brass,side*W*.505,-.085,0,W*1.016,.021,L+.125);
    const g=keep(new T.PlaneGeometry(1,1,36,20)),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const x=uv.getX(i),b=1-uv.getY(i),f=side>0?x:1-x;
      p.setXYZ(i,side*f*W,pageY(f,b),(b-.5)*L);
    }
    g.computeVertexNormals();const print=keep(new T.MeshBasicMaterial({map:outroPlate(T,k,side>0),side:T.DoubleSide}));
    mesh(leaf,g,print);
    // Bind the stack to the curved printed surface along its silhouette.
    const border=[],indices=[],edges=[];
    for(const path of [f=>[f,0],f=>[1,f],f=>[1-f,1],f=>[0,1-f]]){
      const first=border.length/3;
      for(let i=0;i<=36;i++){
        const [f,b]=path(i/36),x=side*f*W,y=pageY(f,b),z=(b-.5)*L;
        border.push(x,y-.001,z,x,-.083,z);const a=first+i*2;if(i<36)indices.push(a,a+1,a+2,a+1,a+3,a+2);
        if(i){const [pf,pb]=path((i-1)/36);for(const h of [.27,.57,.80]){
          edges.push(v(side*pf*W*1.0004,T.MathUtils.lerp(-.083,pageY(pf,pb),h),(pb-.5)*L*1.0004),v(x*1.0004,T.MathUtils.lerp(-.083,y,h),z*1.0004));
        }}
      }
    }
    const binding=keep(new T.BufferGeometry());binding.setAttribute('position',new T.Float32BufferAttribute(border,3));binding.setIndex(indices);mesh(leaf,binding,paper);
    k.lines(leaf,edges,0xb7a07a);
    for(const z of [-1,1]){
      const corners=[v(side*(W-.42),-.078,z*(L/2+.071)),v(side*(W+.046),-.078,z*(L/2+.071)),v(side*(W+.046),-.078,z*(L/2-.37))];
      const geo=keep(new T.BufferGeometry().setFromPoints(corners));geo.computeVertexNormals();
      mesh(leaf,geo,keep(new T.MeshBasicMaterial({color:0xdfb873,side:T.DoubleSide})));
    }
  }
  k.bar(book,mat.brass,v(0,-.085,-L*.52),v(0,-.085,L*.52),.104);
  for(const z of [-1.72,-1.59,1.59,1.72])k.bar(book,mat.gold,v(0,-.085,z-.025),v(0,-.085,z+.025),.113);
  const ribbon=keep(new T.ShapeGeometry((()=>{const q=new T.Shape();q.moveTo(0,0);q.lineTo(.24,0);q.lineTo(.24,.91);q.lineTo(.12,.76);q.lineTo(0,.91);q.closePath();return q;})()));
  const mark=mesh(book,ribbon,keep(new T.MeshBasicMaterial({color:0xc66763,side:T.DoubleSide})),.15,-.15,1.95);mark.rotation.x=1.25;
  // Model the grip around the fore-edge. Each finger has its own knuckles
  // and radius profile; the cuff and palm remain below the printed spread.
  const skin=keep(new T.MeshToonMaterial({color:0xe7ad91})),nail=keep(new T.MeshToonMaterial({color:0xffd4ba}));
  function finger(g,knots,radii){
    const curve=new T.CatmullRomCurve3(knots),geo=keep(new T.TubeGeometry(curve,24,1,12,false));
    const p=geo.attributes.position,at=v(),radial=v();
    for(let i=0;i<=24;i++){
      const f=i/24;curve.getPointAt(f,at);
      const q=f*(radii.length-1),j=Math.min(radii.length-2,Math.floor(q)),r=T.MathUtils.lerp(radii[j],radii[j+1],q-j);
      for(let a=0;a<=12;a++){const idx=i*13+a;radial.fromBufferAttribute(p,idx).sub(at);p.setXYZ(idx,at.x+r*radial.x,at.y+r*.81*radial.y,at.z+r*radial.z);}
    }
    geo.computeVertexNormals();mesh(g,geo,skin);
  }
  const grips=[];
  for(const side of [-1,1]){
    const g=group(hands);grips.push(g);g.scale.x=side;
    const palm=ball(g,skin,3.42,-.39,1.23,1);palm.scale.set(.54,.26,.75);palm.rotation.y=-.25;
    const cuff=ball(g,side>0?mat.jade:mat.blue,4.01,-.65,1.85,1);cuff.scale.set(.68,.34,.58);cuff.rotation.y=.5;
    const sleeveColor=side>0?mat.jade:mat.blue;
    const elbow=v(5.64,-1.66,3.75),wrist=v(4.01,-.66,1.87);
    const sleeve=k.bar(g,sleeveColor,wrist,elbow,.49);sleeve.scale.x*=1.15;
    for(const f of [.16,.21])k.bar(g,side>0?mat.gold:mat.jade,wrist.clone().lerp(elbow,f),wrist.clone().lerp(elbow,f+.017),.514);
    k.bar(g,mat.ivory,v(3.78,-.51,1.80),v(3.91,-.60,1.91),.35);
    for(let j=0;j<4;j++){
      const z=.63+.235*j,x=3.36+.065*Math.sin(j);
      finger(g,[v(3.62,-.39,z+.09),v(x+.15,-.29,z),v(x+.10,-.14,z-.05),v(x,-.13,z-.12)],[.116,.133,.104,.018]);
    }
    finger(g,[v(3.72,-.29,1.41),v(3.60,-.036,1.24),v(3.39,.09,1.10),v(3.12,.096,.99),v(3.02,.09,.96)],[.185,.183,.164,.122,.016]);
    const thumb=ball(g,nail,3.16,.191,1.008,1);thumb.scale.set(.121,.026,.078);thumb.rotation.y=-.27;
    batchLabGeometry(T,g);
  }
  const starPin=ball(stage,mat.sun,0,0,0,.054);
  const tether=new T.CubicBezierCurve3(v(-1.66,.18,-.14),v(-.94,.51,-1.21),v(.21,.45,1.34),v(1.50,.17,.02));
  const lineGeo=keep(new T.TubeGeometry(tether,75,.017,6,false)),thread=mesh(stage,lineGeo,mat.gold);
  const mapAnchor=group(leaves[0]);
  mapAnchor.position.set(-1.68,.043,-.17);mapAnchor.rotation.x=-Math.PI/2;
  // A brass alidade turns around the same celestial pole as the printed map.
  const ruler=group(leaves[0]);ruler.position.set(-1.68,.082,-.17);
  slab(ruler,mat.brass,.02,0,0,2.50,.019,.039);
  for(let i=0;i<=12;i++)slab(ruler,mat.gold,-1.17+i*.195,.015,0,.014,.009,i%3?.064:.116);
  for(const side of [-1,1]){
    const eyepiece=k.ring(ruler,.071,.015,mat.gold,.041);
    eyepiece.position.x=side*1.20;eyepiece.rotation.set(0,Math.PI/2,0);
  }
  ball(ruler,mat.lamp,0,.029,0,.053);
  return {mapAnchor,update(t){
    const arrival=smooth(t,s.book-.36,s.ours+.04),open=smooth(t,s.book-.12,s.ours);
    book.visible=t>s.book-.36;const size=.11+.89*arrival;
    book.position.y=-1.82*(1-arrival);book.scale.setScalar(size);
    leaves.forEach((leaf,j)=>leaf.rotation.z=(j?1:-1)*(.65*(1-open)+.030));
    const hold=smooth(t,s.story-.08,s.held);hands.visible=hold>.001;hands.position.copy(book.position);hands.scale.copy(book.scale);
    grips.forEach((g,j)=>{g.position.set((j?1:-1)*3.21*(1-hold),-1.56*(1-hold),1.82*(1-hold));});
    ruler.rotation.y=-1.18+1.57*smooth(t,s.story,s.hands)+.23*smooth(t,s.hands,s.held);
    const point=smooth(t,s.hands-.09,s.compute+.15);
    thread.visible=starPin.visible=t>s.hands-.09&&t<s.graphics+.12;
    const tail=smooth(t,s.compute+.02,s.graphics+.12);
    if(thread.visible){const first=Math.floor(tail*75);lineGeo.setDrawRange(first*36,Math.max(0,Math.ceil(point*75)-first)*36);tether.getPointAt(point,starPin.position);starPin.scale.setScalar(.047*(1-tail));}
  }};
}
