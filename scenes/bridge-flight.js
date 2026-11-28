'use strict';

function createBridgeFlight(T,world,cues){
  const {scene,group,mat,keep,surface,rod,orb}=world;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const dart=group(scene),seed=group(scene),pathPoints=36;
  // A short tapered wake follows the same arc-length parameter as its flyer.
  function wake(color,opacity){
    const geom=keep(new T.BufferGeometry()),positions=new T.BufferAttribute(new Float32Array((pathPoints+1)*6),3).setUsage(T.DynamicDrawUsage);
    const index=[];
    for(let j=0;j<pathPoints;j++){const k=2*j;index.push(k,k+1,k+2,k+1,k+3,k+2);}
    geom.setAttribute('position',positions);geom.setIndex(index);
    const mesh=world.mesh(scene,geom,keep(new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})));
    mesh.frustumCulled=false;
    const pos=v(0,0,0);
    return {mesh,draw(sample,start,end,width){
      for(let j=0;j<=pathPoints;j++){
        const u=j/pathPoints;sample(start+(end-start)*u,pos);
        const r=width*Math.sin(Math.PI*u);
        positions.setXYZ(j*2,pos.x,pos.y-r,pos.z);positions.setXYZ(j*2+1,pos.x,pos.y+r,pos.z);
      }
      positions.needsUpdate=true;
    }};
  }
  const paperWake=wake(0xffedbf,.66),seedWake=wake(0xf5cf80,.77);
  const nose=[.63,.015,0],tail=[-.37,.088,0],keel=[-.23,-.13,0];
  const port=[-.43,.107,.40],starboard=[-.46,.112,-.42];
  for(const [tip,top,under] of [[port,mat.paper,mat.mint],[starboard,mat.mint,mat.paper]]){
    surface(dart,[...nose,...tail,...tip],[0,1,2],top);
    surface(dart,[...nose,...keel,...tip],[0,1,2],under);
    rod(dart,tip,nose,.007,mat.dark,5);
    rod(dart,tip,tail,.008,mat.wood,5);
  }
  // Registration stripes run along each folded wing into the moving view.
  for(const tip of [port,starboard]){
    const corner=v(...tip),bow=v(...nose),aft=v(...tail);
    for(const f of [.60,.68]){
      const a=bow.clone().lerp(corner,f),b=aft.clone().lerp(corner,f);
      a.y+=.007;b.y+=.007;rod(dart,a.toArray(),b.toArray(),.009,mat.brick,5);
    }
  }
  rod(dart,tail,nose,.009,mat.dark,6);
  surface(dart,[...nose,...tail,...keel],[0,1,2],mat.brick);
  const fly=new T.CatmullRomCurve3([v(-3.88,1.58,2.56),v(-1.65,1.48,2.92),v(.48,1.70,2.78),v(2.40,2.19,2.49),v(4.7,2.76,3.65)]);
  function drawDart(p){
    fly.getPointAt(p,dart.position);const d=fly.getTangentAt(p);
    dart.rotation.order='YXZ';dart.rotation.set(.52+.45*Math.sin(2*Math.PI*p-.55),-Math.atan2(d.z,d.x),Math.asin(d.y));
    paperWake.draw((u,pos)=>fly.getPointAt(u,pos),Math.max(0,p-.16),Math.max(0,p-.036),.012);
  }

  // Each wing has a curved leading edge, a cambered membrane and veins which
  // branch along that surface. The two seed cases meet at a single stalk.
  function wing(side,length,span,sweep,base,shade){
    function point(u,s){
      const taper=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.62);
      return v(side*(sweep*u+.051*Math.sin(Math.PI*u)+span*taper*s),
        .020+length*u-.052*taper*s,.022+.073*Math.sin(3.7*u)+.026*taper*Math.sin(s*Math.PI));
    }
    const segments=16,verts=[],bands=[[],[]];
    for(let j=0;j<=segments;j++){
      for(const s of [0,.34,1])verts.push(...point(j/segments,s).toArray());
      if(j===0)continue;
      for(let l=0;l<2;l++){const k=3*(j-1)+l;bands[l].push(k,k+3,k+1,k+1,k+3,k+4);}
    }
    surface(seed,verts,bands[0],shade);surface(seed,verts,bands[1],base);
    function vein(a,b,r,m){a.z+=.004;b.z+=.004;rod(seed,a.toArray(),b.toArray(),r,m,5);}
    for(let j=0;j<segments;j++)vein(point(j/segments,.09),point((j+1)/segments,.09),.0048,mat.wood);
    for(let j=0;j<7;j++){
      const u=.12+j*.098,mid=point(u+.075,.56);
      vein(point(u,.11),mid.clone(),.0036,mat.wood);vein(mid,point(u+.14,.94),.0026,mat.wood);
    }
    const nut=orb(seed,side*.028,-.006,.032,.054,.079,.049,mat.wood);nut.rotation.z=-side*.37;
    vein(v(side*.055,.030,.073),v(side*.039,-.040,.076),.006,mat.ochre);
  }
  wing(1,.58,.166,.16,mat.ochre,mat.cream);wing(-1,.35,.119,.30,mat.brick,mat.pink);
  rod(seed,[0,-.025,.028],[-.032,-.104,.02],.013,mat.dark,7);

  const furrows=[];
  for(let j=0;j<3;j++)furrows.push(wake(j===1?0x8dd2cc:0xf8dca6,.65));
  const release=cues[7].hits[4][1],windOnset=cues[6].hits[8][1],dt=1/120;
  function rotorAngle(t){
    const age=Math.max(0,t-windOnset);
    return .44+1.85*(age-.22*(1-Math.exp(-age/.22)));
  }
  // Local coordinates of a lashing on the second sail, in the unrotated hub frame.
  const socket=v(-1.405,.155,.085);
  function attached(t){return socket.clone().applyAxisAngle(v(0,0,1),rotorAngle(t)).applyMatrix4(world.rotor.parent.matrixWorld);}
  world.rotor.parent.updateWorldMatrix(true,false);
  const flight=[attached(release)],vel=attached(release).sub(attached(release-dt)).multiplyScalar(1/dt);
  const steps=Math.ceil((cues[7].end-release)/dt)+2;
  for(let j=0;j<steps;j++){
    const time=j*dt,pos=flight[j],wind=v(2.55+.35*Math.sin(time*3.2),.70+.25*Math.cos(time*3.8),.32+.17*Math.sin(time*4));
    const rel=wind.sub(vel);vel.addScaledVector(rel,.99*(1+.23*rel.length())*dt);vel.y-=1.40*dt;
    flight.push(pos.clone().addScaledVector(vel,dt));
  }
  function sampleSeed(age,pos){
    const u=T.MathUtils.clamp(age/dt,0,flight.length-1),k=Math.min(flight.length-2,Math.floor(u));
    return pos.copy(flight[k]).lerp(flight[k+1],u-k);
  }
  function drawSeed(t,scale){
    const age=Math.max(0,t-release);
    if(t<release)seed.position.copy(attached(t));else sampleSeed(age,seed.position);
    const lift=1-Math.exp(-age*3.2);
    seed.rotation.set(.27*Math.sin(age*6.2),-.31+lift*(.19+.78*Math.sin(age*5.1)),
      .36+rotorAngle(Math.min(t,release))-rotorAngle(release)+.41*(1-Math.exp(-age*4.5))-.98*age*lift);
    seed.scale.setScalar(scale);
    // Air slips around the spinning seed on staggered streamlines.
    furrows.forEach((wake,j)=>{
      const phase=(t-windOnset)*.87+j*.32;
      wake.mesh.visible=t>windOnset+.05 && t<release+1.48;
      if(!wake.mesh.visible)return;
      wake.draw((u,pos)=>{
        const x=(u-.55)*1.55;
        pos.copy(seed.position);pos.x+=x;pos.y+=(j-1)*.17+.11*Math.sin(5*u+phase);
        pos.z+=.09*Math.cos(u*4+phase);return pos;
      },Math.max(0,phase%1-.53),Math.max(.001,phase%1),.012);
    });
    seedWake.mesh.visible=age>.075;
    if(seedWake.mesh.visible)seedWake.draw(sampleSeed,Math.max(0,age-.39),age-.045,.009);
  }
  function select(i){for(const line of furrows)line.mesh.visible=false;dart.visible=paperWake.mesh.visible=i===3;seed.visible=i===6||i===7;seedWake.mesh.visible=false;}
  select(-1);
  return {select,drawDart,drawSeed,rotorAngle,release,seed};
}
