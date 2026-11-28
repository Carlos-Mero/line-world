'use strict';

// One miniature is photographed, reconstructed, printed and finally inhabited.
function createBridgeMill(T,art){
  const owned=new Set(),keep=o=>(owned.add(o),o);
  const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g;};
  const gradient=keep(new T.DataTexture(new Uint8Array([86,150,210,246]),4,1,T.RedFormat));
  gradient.minFilter=gradient.magFilter=T.NearestFilter;gradient.needsUpdate=true;
  const colors={ink:0x314e5e,blue:0x386d81,sea:0x498e91,mint:0x8bc3ac,leaf:0x6fa188,grass:0xa6bd86,
    moss:0x819b79,cliff:0x849495,cream:0xffe6bb,paper:0xfff1d4,ochre:0xe8b15d,brick:0xd97c62,
    tile:0xb96054,plum:0x835b61,wood:0xb58360,dark:0x624f4f,pink:0xe6a299};
  const mat={};for(const [name,color] of Object.entries(colors))
    mat[name]=keep(new T.MeshToonMaterial({color,gradientMap:gradient,side:T.DoubleSide}));
  const cube=keep(new T.BoxGeometry()),sphere=keep(new T.SphereGeometry(1,16,10)),cylinders=new Map();
  function mesh(parent,geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  }
  const box=(g,x,y,z,w,h,d,m)=>mesh(g,cube,m,x,y,z,w,h,d);
  const orb=(g,x,y,z,w,h,d,m)=>mesh(g,sphere,m,x,y,z,w,h,d);
  function cyl(g,x,y,z,rb,rt,h,m,n=20){
    const ratio=rt/rb,key=n+'/'+ratio.toFixed(5);
    if(!cylinders.has(key))cylinders.set(key,keep(new T.CylinderGeometry(ratio,1,1,n)));
    return mesh(g,cylinders.get(key),m,x,y,z,rb,h,rb);
  }
  const va=new T.Vector3(),vb=new T.Vector3(),up=new T.Vector3(0,1,0);
  function rod(g,a,b,r,m,n=8){
    va.fromArray(a);vb.fromArray(b);const mid=va.clone().lerp(vb,.5);
    const o=cyl(g,mid.x,mid.y,mid.z,r,r,va.distanceTo(vb),m,n);
    o.quaternion.setFromUnitVectors(up,vb.sub(va).normalize());return o;
  }
  function surface(g,vertices,indices,m){
    const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
    geo.computeVertexNormals();return mesh(g,geo,m);
  }
  function ring(g,x,y,z,r,tube,m){
    return mesh(g,keep(new T.TorusGeometry(r,tube,6,64)),m,x,y,z);
  }
  let seed=7103;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const scene=new T.Scene(),island=group(scene),mill=group(island,.48,.055,-.26);
  scene.add(new T.HemisphereLight(0xfff4dd,0xa0bcca,1.48));
  const sun=new T.DirectionalLight(0xffe3b5,1.58);sun.position.set(-4,7,5);scene.add(sun);sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-4.4,right:4.4,top:4.4,bottom:-4.4,near:.2,far:23});
  sun.shadow.bias=-.00022;sun.shadow.normalBias=.013;keep(sun.shadow);
  scene.fog=new T.FogExp2(0xd2e3d5,.022);
  function ground(g,x,y,z,r,rz){
    const ratios=Array.from({length:32},(_,i)=>1+.053*Math.sin(i*1.42)+.029*Math.cos(i*2.8));
    const levels=[[.49,-1.42],[.84,-.83],[.99,-.31],[1,-.10],[.966,0]],surfaces=[mat.cliff,mat.cliff,mat.moss,mat.grass];
    const edge=(j,i)=>{const [rad,h]=levels[j],a=i*Math.PI/16,q=ratios[i%32]*rad;
      return [x+r*q*Math.cos(a),y+h+(.045*Math.sin(3*a)+.042*Math.cos(7*a))*(1-j/4),z+rz*q*Math.sin(a)];};
    for(let j=0;j<4;j++){const v=[],ix=[];for(let i=0;i<=32;i++){
      v.push(...edge(j,i),...edge(j+1,i));if(i){const k=2*i;ix.push(k-2,k-1,k,k,k-1,k+1);}
    }surface(g,v,ix,surfaces[j]);}
    const v=[x,y+.012,z],ix=[];for(let i=0;i<=32;i++){v.push(...edge(4,i));if(i)ix.push(0,i+1,i);}
    surface(g,v,ix,mat.grass);
  }
  ground(island,0,0,0,2.95,2.18);
  // A winding cream path runs from the balcony steps to the edge of the meadow.
  const path=[],pathIx=[];for(let j=0;j<=20;j++){
    const t=j/20,x=.52-.66*Math.sin(t*3.5)-1.04*t,z=.20+1.88*t;
    path.push(x-.14-.08*t,.019,z,x+.14+.08*t,.019,z);if(j){const k=2*j;pathIx.push(k-2,k,k-1,k,k+1,k-1);}
  }surface(island,path,pathIx,mat.cream);
  cyl(mill,0,.12,0,.77,.74,.24,mat.cliff,20);cyl(mill,0,1.10,0,.70,.49,1.91,mat.cream,24);
  cyl(mill,0,1.75,0,.524,.52,.105,mat.brick,24);
  cyl(mill,0,2.10,0,.76,.73,.09,mat.dark,24);
  cyl(mill,0,2.19,0,.68,.64,.16,mat.sea,24);
  mesh(mill,keep(new T.LatheGeometry([[.73,0],[.77,.07],[.68,.17],[.58,.32],[.39,.50],[.16,.58],[.015,.61]].map(v=>new T.Vector2(...v)),28)),mat.brick,0,2.23,0);
  for(const [y,r] of [[2.36,.703],[2.49,.606],[2.62,.469]]){
    const seam=ring(mill,0,y,0,r,.013,mat.tile);seam.rotation.x=Math.PI/2;
  }
  for(let j=0;j<35;j++){
    const a=j*2.40,y=.29+(j%10)*.169,r=.71-.21*(y-.13)/1.92;
    if(Math.abs(Math.sin(a*2))<.40)continue;
    const stone=box(mill,r*Math.sin(a),y,r*Math.cos(a),.093+.065*(j%3),.039,.019,j%5===0?mat.wood:mat.paper);stone.rotation.y=a;
  }
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5;rod(mill,[.715*Math.sin(a),2.33,.715*Math.cos(a)],[.19*Math.sin(a),2.78,.19*Math.cos(a)],.014,mat.tile,5);
  }
  cyl(mill,0,2.91,0,.035,.022,.26,mat.dark);orb(mill,0,3.035,0,.062,.062,.062,mat.ochre);
  surface(mill,[0,3.03,0,.40,2.96,.015,.30,2.90,0,.41,2.85,.025,0,2.89,0],[0,1,2,0,2,4,2,3,4],mat.brick);
  // Timber gallery, balusters and spar ends read at both photo and close-up scales.
  cyl(mill,0,1.09,0,.85,.87,.10,mat.wood,24);
  for(let j=0;j<20;j++){const a=j*Math.PI/10,b=(j+1)*Math.PI/10;
    const x=.835*Math.sin(a),z=.835*Math.cos(a);
    rod(mill,[x,1.11,z],[x,1.37,z],.018,mat.dark,6);rod(mill,[x,1.37,z],[.835*Math.sin(b),1.37,.835*Math.cos(b)],.020,mat.cream,6);
    if(j%2===0)rod(mill,[x*.73,.79,z*.73],[x,1.07,z],.025,mat.wood,6);
  }
  for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const g=group(mill);g.rotation.y=a;
    box(g,0,.44,.64,.265,.56,.055,mat.wood);box(g,0,.42,.677,.207,.50,.037,mat.sea);
    orb(g,.069,.44,.708,.021,.021,.015,mat.ochre);
    box(g,0,1.54,.56,.23,.27,.037,mat.dark);box(g,0,1.54,.585,.18,.22,.022,mat.blue);
    box(g,0,1.54,.601,.018,.22,.018,mat.paper);box(g,0,1.55,.601,.18,.018,.018,mat.paper);
    box(g,0,1.395,.585,.30,.044,.085,mat.wood);
    for(let j=0;j<3;j++)box(g,0,.035+j*.052,.88-j*.072,.38,.065,.16,mat.cliff);
  }
  const mast=group(island,-1.52,.06,.12);
  cyl(mast,0,.63,0,.047,.028,1.27,mat.wood,10);
  cyl(mast,0,.08,0,.18,.15,.16,mat.cliff,12);
  const cups=group(mast,0,1.29,0);
  for(let j=0;j<3;j++){
    const a=j*2*Math.PI/3,x=.29*Math.cos(a),z=.29*Math.sin(a);
    rod(cups,[0,0,0],[x,0,z],.017,mat.sea,6);
    const cup=mesh(cups,keep(new T.SphereGeometry(.105,12,8,0,Math.PI)),mat.ochre,x,0,z);
    cup.rotation.y=-a;
  }
  orb(cups,0,.028,0,.06,.052,.06,mat.brick);
  const hub=group(mill,0,2.19,.73),rotor=group(hub);
  for(let j=0;j<4;j++){
    const arm=group(rotor);arm.rotation.z=j*Math.PI/2;
    rod(arm,[0,.04,0],[0,1.44,-.025],.037,mat.dark);
    // Canvas is laced down one side of an open lattice; the last bay stays open.
    surface(arm,[-.008,.36,.014,.19,.40,.068,.32,1.26,.066,.0,1.31,.006],[0,1,2,0,2,3],mat.paper);
    surface(arm,[0,1.03,.021,.29,1.0,.076,.307,1.115,.077,0,1.15,.017],[0,1,2,0,2,3],mat.brick);
    rod(arm,[.17,.30,.038],[.35,1.44,.025],.021,mat.wood,6);
    rod(arm,[.084,.37,.083],[.147,1.42,.079],.010,mat.wood,5);
    for(let q=0;q<7;q++){const y=.32+.18*q;rod(arm,[-.038,y,.083],[.18+.155*q/6,y+.018,.085],.013,mat.wood,5);}
  }
  const collar=cyl(rotor,0,0,.067,.169,.15,.16,mat.sea);collar.rotation.x=Math.PI/2;
  const button=cyl(rotor,0,0,.166,.102,.088,.09,mat.ochre);button.rotation.x=Math.PI/2;
  ring(rotor,0,0,.207,.070,.011,mat.paper);
  function house(g,x,y,z,k){
    const h=group(g,x,y,z);h.scale.setScalar(k);box(h,0,.265,0,.89,.53,.58,mat.paper);
    surface(h,[-.51,.52,-.36,-.51,.81,0,-.51,.52,.36,.51,.52,-.36,.51,.81,0,.51,.52,.36],
      [0,1,2,5,4,3,0,3,4,0,4,1,1,4,5,1,5,2],mat.brick);
    box(h,-.19,.23,.302,.18,.45,.025,mat.sea);box(h,.19,.33,.302,.20,.16,.025,mat.blue);
    box(h,.19,.33,.324,.015,.16,.018,mat.cream);box(h,.24,.78,-.09,.085,.28,.12,mat.plum);
  }
  function tree(g,x,y,z,h){
    rod(g,[x,y,z],[x,y+h*.68,z],h*.034,mat.dark);
    const crown=orb(g,x,y+h*.68,z,h*.24,h*.40,h*.22,mat.leaf);crown.rotation.z=.13;
    orb(g,x-h*.103,y+h*.77,z+h*.036,h*.16,h*.23,h*.16,mat.mint);
  }
  house(island,-1.15,.02,-.56,.69);house(island,-1.67,.02,-.77,.48);
  tree(island,-1.91,0,-.30,1.12);tree(island,-1.48,0,-1.19,1.39);tree(island,1.75,0,-.71,1.10);
  for(let j=0;j<10;j++){const a=-.65+j*.13,x=2.53*Math.sin(a),z=-1.75*Math.cos(a),b=a+.13;
    box(island,x,.16,z,.065,.32,.069,mat.cream);rod(island,[x,.23,z],[2.53*Math.sin(b),.23,-1.75*Math.cos(b)],.023,mat.wood,5);}
  for(let j=0;j<8;j++){
    const a=.20+j*.79,r=1.50+.27*Math.sin(j*5.2),x=Math.cos(a)*r,z=.75*Math.sin(a)*r;
    if(z>.28&&Math.abs(x+.42)<.57)continue;
    const bed=orb(island,x,.005,z,.53+.13*Math.cos(j),.031,.26, j%3===0?mat.moss:mat.mint);
    bed.rotation.y=a+.4;
  }
  for(let j=0;j<14;j++){const t=j/14,x=.52-.66*Math.sin(t*3.5)-1.04*t,z=.20+1.88*t;
    const step=orb(island,x+.06*Math.sin(j*6.1),.027,z,.09+.04*(j%2),.020,.043,mat.paper);step.rotation.y=.39*Math.sin(j);}
  const bench=group(island,1.45,.032,.55);bench.rotation.y=-.56;
  for(let j=0;j<3;j++)box(bench,0,.19,j*.068,.61,.042,.059,mat.wood);
  for(const x of [-.22,.22]){box(bench,x,.10,.06,.048,.19,.17,mat.ink);rod(bench,[x,.16,-.03],[x,.42,-.06],.018,mat.ink);}
  box(bench,0,.35,-.05,.62,.08,.036,mat.brick);
  for(let j=0;j<17;j++){const a=j*.63,x=2.73*Math.cos(a),z=1.98*Math.sin(a);
    const r=.073+.059*(.5+.5*Math.sin(j*5));orb(island,x,.014,z,r,.055,r*.72,j%3?mat.cliff:mat.cream);}
  const blooms=group(island),beds=Array.from({length:5},()=>group(blooms)),petalGeo=keep(new T.SphereGeometry(1,7,4));
  for(let j=0;j<215;j++){
    const a=random()*2*Math.PI,r=Math.sqrt(random()),x=2.74*r*Math.cos(a),z=1.97*r*Math.sin(a);
    if(Math.hypot(x-.48,z+.26)<.98||Math.hypot(x+1.2,z+.55)<.60||Math.abs(x-(.52-.66*Math.sin((z-.2)*1.84)-.55*(z-.2)))<.24&&z>.18)continue;
    const h=.11+.25*random(),size=.050+.059*random(),m=[mat.pink,mat.ochre,mat.paper,mat.brick][j%4];
    const bed=beds[T.MathUtils.clamp(Math.floor((x+.28*z+3)*.83),0,beds.length-1)];
    rod(bed,[x,0,z],[x+.035,h,z],.011,mat.leaf,4);
    const leaf=mesh(bed,petalGeo,mat.leaf,x+.005,h*.46,z,.060,.017,.026);leaf.rotation.z=.40;
    for(let l=0;l<5;l++){const f=l*1.25664;const petal=mesh(bed,petalGeo,m,x+.035+size*.57*Math.cos(f),h+.013,z+size*.57*Math.sin(f),size*.60,size*.33,size*.60);petal.rotation.z=.22;}
    mesh(bed,petalGeo,mat.ochre,x+.035,h+.035,z,size*.40,size*.26,size*.40);
  }
  const distance=group(scene);
  for(const [x,y,z,r] of [[-7.4,-.83,-4.8,3.2],[6.35,-1.1,-5.4,3.1],[-2.4,-1.57,-10.2,3.7],[11,-2,-11,4.1]]){
    ground(distance,x,y,z,r,r*.57);house(distance,x-.63,y,z,.94);house(distance,x+.32,y,z-.28,.60);
    for(let j=0;j<4;j++)tree(distance,x+r*(random()-.46),y,z-.3-random()*.45,.82+.70*random());
  }
  for(let j=0;j<5;j++){
    const x=-5.2+j*.73;box(distance,x,-.49,-4.05,.76,.14,.35,mat.cream);
    rod(distance,[x-.33,-1.72,-4.05],[x-.33,-.50,-4.05],.095,mat.cliff,6);
    rod(distance,[x-.32,-.21,-3.92],[x+.40,-.21,-3.92],.022,mat.wood,5);
    rod(distance,[x-.30,-.47,-3.92],[x-.30,-.2,-3.92],.022,mat.wood,5);
  }
  batchLabGeometry(T,rotor);beds.forEach(bed=>{batchLabGeometry(T,bed);bed.matrixAutoUpdate=false;});
  batchLabGeometry(T,cups);batchLabGeometry(T,island,[rotor,blooms,cups]);batchLabGeometry(T,distance);
  // This miniature has two-sided paper sails. Let the sails, tower and trees
  // shadow the meadow, including in the calibrated colour photographs.
  island.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  // Moveable assemblies are excluded from batching, even when their parent is flattened.
  for(const g of [island,distance])g.traverse(o=>{if(o.isMesh)owned.add(o.geometry);});
  const skyU={cloud:{value:1}};
  const skyMat=keep(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 dir;uniform float cloud;
      void main(){vec3 d=normalize(dir);float a=atan(d.x,-d.z),h=d.y;
        vec3 c=mix(vec3(.98,.83,.62),vec3(.23,.61,.72),smoothstep(-.22,.44,h));
        float disc=dot(d,normalize(vec3(-.62,.25,-1.)));c=mix(c,vec3(1.,.88,.57),smoothstep(.9948,.9955,disc));
        for(int j=0;j<3;j++){float f=float(j),shore=-.145-.098*f+.026*sin(a*(7.+3.*f)+f)+.012*cos(a*18.+f);
          c=mix(c,mix(vec3(.52,.75,.73),vec3(.33,.62,.66),f*.40),1.-smoothstep(shore-.003,shore+.003,h));}
        float wave=.052*sin(a*4.3)+.022*cos(a*11.2)+.013*cos(a*29.);
        wave+=.041*sqrt(max(0.,1.-pow(fract(a*2.55+.34)*2.-1.,2.)));
        float cloudtop=-.24+wave;float bank=1.-smoothstep(cloudtop-.003,cloudtop+.003,h);
        vec3 mist=mix(vec3(.70,.83,.80),vec3(.99,.92,.77),smoothstep(-.53,-.16,h+.045*cos(16.*a)));
        c=mix(c,mist,bank*cloud);
        float curl=cloudtop-h-.068-.013*cos(22.*a);
        c=mix(c,vec3(.80,.86,.80),.38*cloud*smoothstep(.0,.007,curl)*(1.-smoothstep(.014,.024,curl)));
        for(int i=0;i<7;i++){float k=float(i);vec2 q=vec2(atan(sin(a-(k-.3)*.93),cos(a-(k-.3)*.93)),h-(.14+.06*sin(k*2.)));
          float cloudD=min(length(q*vec2(.28,1.))-.026,length((q-vec2(.047,.019))*vec2(.57,1.))-.025);
          c=mix(c,vec3(.99,.94,.82),cloud*(1.-smoothstep(-.002,.002,max(cloudD,-q.y-.009))));}
        gl_FragColor=vec4(c,1.);
      }`}));
  const sky=mesh(scene,keep(new T.SphereGeometry(62,50,25)),skyMat);sky.renderOrder=-20;sky.frustumCulled=false;
  return {scene,island,mill,rotor,blooms,distance,sky,skyU,mat,group,mesh,box,orb,cyl,rod,ring,surface,keep,
    pose(angle,bloom=1,cloud=1,windAge=0){
      cups.rotation.y=2.8*angle;rotor.rotation.z=angle;skyU.cloud.value=cloud;
      beds.forEach((bed,j)=>{
        const growth=T.MathUtils.smoothstep(bloom,.1*j,.60+.1*j);
        const wind=Math.max(0,windAge-.080*j),bend=(1-Math.exp(-4*wind))*(.22+.18*Math.sin(5*wind));
        bed.visible=growth>.002;
        bed.matrix.set(1,bend*growth,0,0, 0,growth,0,0, 0,.27*bend*growth,1,0, 0,0,0,1);
        bed.matrixWorldNeedsUpdate=true;
      });
    },
    dispose(){owned.forEach(o=>o.dispose());}};
}
