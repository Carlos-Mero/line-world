'use strict';

// Pack separate triangle hierarchies for the coast, boat and articulated bird.
// The GPU uses the same meshes for primary, reflected
// and shadow rays; only the inverse pose matrices change during a take.
function packRapGeometry(T,roots){
  const nodes=[],data=[],p=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix4(),normal=new T.Matrix3();
  function build(tris){
    const node=nodes.length/8,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const t of tris)for(const q of t.pos)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],q[a]);hi[a]=Math.max(hi[a],q[a]);}
    nodes.push(...lo,0,...hi,0);
    if(tris.length<=6){
      nodes[node*8+3]=-1-data.length/24;nodes[node*8+7]=tris.length;
      for(const t of tris){
        for(let j=0;j<3;j++)data.push(...t.pos[j],t.mat);
        for(let j=0;j<3;j++)data.push(...t.norm[j],0);
      }
    }else{
      let axis=0;for(let j=1;j<3;j++)if(hi[j]-lo[j]>hi[axis]-lo[axis])axis=j;
      tris.sort((a,b)=>a.centre[axis]-b.centre[axis]);const mid=tris.length>>1;
      nodes[node*8+3]=build(tris.slice(0,mid));nodes[node*8+7]=build(tris.slice(mid));
    }
    return node;
  }
  const indices=roots.map(root=>{
    root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),triangles=[];
    root.traverse(m=>{
      if(!m.isMesh)return;
      matrix.multiplyMatrices(inv,m.matrixWorld);normal.getNormalMatrix(matrix);
      const geo=m.geometry,pos=geo.attributes.position,idx=geo.index,norm=geo.attributes.normal;
      const count=idx?idx.count:pos.count;
      for(let j=0;j<count;j+=3){
        const tri={pos:[],norm:[],centre:[0,0,0],mat:m.material.userData.index};
        for(let a=0;a<3;a++){
          const k=idx?idx.getX(j+a):j+a;
          const v=p.fromBufferAttribute(pos,k).applyMatrix4(matrix).toArray();tri.pos.push(v);
          tri.norm.push(n.fromBufferAttribute(norm,k).applyMatrix3(normal).normalize().toArray());
          for(let axis=0;axis<3;axis++)tri.centre[axis]+=v[axis]/3;
        }
        triangles.push(tri);
      }
    });
    return build(triangles);
  });
  function atlas(values){
    const width=1024,h=Math.ceil(values.length/(4*width)),buf=new Float32Array(width*h*4);buf.set(values);
    const tex=new T.DataTexture(buf,width,h,T.RGBAFormat,T.FloatType);
    tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;return tex;
  }
  const boxes=indices.map(i=>new T.Box3(new T.Vector3().fromArray(nodes,i*8),new T.Vector3().fromArray(nodes,i*8+4)));
  return {roots:indices,boxes,nodes:atlas(nodes),triangles:atlas(data)};
}

function createRapHarbour(k,cues,art){
  const {T,c,group,box,orb,cyl,rod,mesh,keep}=k;
  const coast=group(),tx=-2.42,tz=-2.28;
  // The stone landing, keepers' cottages and open lantern all reflect in
  // the same tidal pool. Leave the water in front of the quay unobstructed.
  function island(x,z,w,d,y){
    const foot=cyl(coast,x,y-.47,z,1,.96,.89,c.rock,10);foot.scale.x=w;foot.scale.z=d;
    const sod=cyl(coast,x,y+.017,z,1,.105,.97,c.leaf,10);sod.scale.x=w*.90;sod.scale.z=d*.90;
  }
  island(-2.8,-3.05,2.36,1.62,.41);island(2.4,-4.95,2.45,1.19,.31);island(-6.4,-6.0,2.31,1.27,.32);
  cyl(coast,tx,.54,tz,.67,.24,.94,c.slate,24);
  cyl(coast,tx,1.05,tz,.535,.83,.86,c.pale,32);
  cyl(coast,tx,1.67,tz,.46,.41,.92,c.coral,32);
  cyl(coast,tx,2.12,tz,.424,.49,.88,c.ivory,32);
  cyl(coast,tx,2.48,tz,.379,.24,.94,c.coral,32);
  cyl(coast,tx,2.65,tz,.48,.13,1.17,c.ink,32);cyl(coast,tx,2.748,tz,.61,.085,1,c.pale,32);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
    const x=tx+.57*Math.cos(a),z=tz+.57*Math.sin(a);
    rod(coast,[x,2.78,z],[x,3.03,z],.015,c.ink,5);
    rod(coast,[x,3.03,z],[tx+.57*Math.cos(b),3.03,tz+.57*Math.sin(b)],.018,c.ink,5);
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;rod(coast,[tx+.35*Math.cos(a),2.78,tz+.35*Math.sin(a)],[tx+.35*Math.cos(a),3.39,tz+.35*Math.sin(a)],.035,c.ink);
  }
  cyl(coast,tx,3.43,tz,.48,.105,.98,c.gold,20);cyl(coast,tx,3.635,tz,.51,.34,.06,c.coral,12);
  orb(coast,tx,3.86,tz,.06,.10,.06,c.gold);
  cyl(coast,tx,2.85,tz,.20,.12,.84,c.copper,16);
  orb(coast,tx,3.106,tz,.187,.225,.187,c.flame);
  for(let i=0;i<6;i++)cyl(coast,tx,2.973+i*.052,tz,.203-.015*Math.abs(i-2.5),.012,1,c.gold,32);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;rod(coast,[tx+.445*Math.cos(a),3.48,tz+.445*Math.sin(a)],
      [tx+.066*Math.cos(a),3.78,tz+.066*Math.sin(a)],.012,c.copper,5);
  }
  for(let j=0;j<2;j++){
    const zz=tz+(j?.442:.502);
    box(coast,tx,j?2.11:1.10,zz,.16,.25,.035,c.ink);
    box(coast,tx,j?2.11:1.10,zz+.024,.12,.19,.018,c.mint);
    box(coast,tx,j?2.11:1.10,zz+.039,.018,.19,.014,c.pale);
  }
  // The quay-side entrance is set below the tower windows.
  const door=group(coast,tx+.50,.65,tz+.18);door.rotation.y=1.10;
  box(door,0,.18,0,.23,.37,.043,c.copper);
  orb(door,0,.36,0,.115,.098,.024,c.copper);
  box(door,0,.17,.026,.177,.33,.024,c.ink);
  orb(door,0,.33,.027,.089,.083,.017,c.ink);
  for(let j=0;j<3;j++)box(door,-.054+.055*j,.157,.044,.044,.272,.016,c.wood);
  orb(door,.055,.183,.058,.014,.014,.009,c.gold);
  box(door,0,-.016,.05,.31,.05,.16,c.slate);
  function cottage(x,y,z,scale,wall,roof){
    const g=group(coast,x,y,z);g.scale.setScalar(scale);
    box(g,0,.37,0,1.19,.75,.74,wall);
    const ends=keep(new T.BufferGeometry());const wallEnds=[];
    for(const x of [-.59,.59])wallEnds.push(x,.71,-.39,x,1.03,0,x,.71,.39);
    ends.setAttribute('position',new T.Float32BufferAttribute(wallEnds,3));ends.computeVertexNormals();mesh(g,ends,wall,0,0,0);
    for(const s of [-1,1]){
      const m=box(g,0,.87,s*.22,1.39,.078,.59,roof);m.rotation.x=s*.59;
      for(let j=0;j<5;j++){const seam=box(g,-.54+j*.27,.904,s*.22,.023,.027,.60,c.copper);seam.rotation.x=s*.59;}
    }
    box(g,.16,.26,.381,.22,.50,.027,c.ink);
    for(const s of [-1,1]){
      box(g,s*.39,.40,.382,.235,.27,.028,c.blue);box(g,s*.39,.40,.400,.022,.27,.016,c.ivory);
      box(g,s*.39,.40,.400,.24,.024,.018,c.ivory);}
    box(g,-.34,1.02,-.08,.12,.37,.15,c.slate);
  }
  cottage(-3.63,.48,-2.95,.90,c.pale,c.coral);cottage(2.0,.36,-4.81,.90,c.amber,c.blue);
  cottage(3.22,.37,-5.10,.68,c.ivory,c.coral);cottage(-6.6,.36,-6.10,.87,c.ivory,c.blue);
  island(.1,-7.77,7.2,1.58,.38);
  for(let j=0;j<29;j++){
    const copse=Math.floor(j/5),tree=j%5;
    const x=-5.66+2.09*copse+.28*tree+.09*Math.sin(j*4.2),z=-7.68+.48*Math.cos(j*3.42),
      h=.51+.82*(.5+.5*Math.sin(j*2.63))+.12*Math.cos(copse);

    rod(coast,[x,.38,z],[x,.65+h*.41,z],.045,c.wood);
    for(let l=0;l<2;l++){
      const crown=cyl(coast,x,.74+h*(.29+.35*l),z,(.29+.07*h)*(1-.22*l),h*(.85-.16*l),.055,j%4?c.leaf:c.sea,8);
      crown.rotation.y=j*.82;
    }
  }
  for(let j=0;j<7;j++){
    const x=-4.32+j*.42,z=-1.85-.30*Math.cos(j*.8);
    const stone=cyl(coast,x,.10,z,.27+.045*Math.sin(j),.48,.65,c.rock,7);stone.rotation.z=.19*Math.sin(j);
  }
  for(let j=0;j<14;j++)box(coast,-2.89+.16*j,.42,-1.07,.148,.09,.46,j%3?c.wood:c.copper);
  for(const x of [-2.77,-1.91,-.86])for(const z of [-1.23,-.91]){cyl(coast,x,.13,z,.055,.64,.97,c.darkwood,8);}
  for(const x of [-2.77,-1.82]){cyl(coast,x,.65,-1.22,.041,.48,.94,c.pale,8);}
  rod(coast,[-2.77,.84,-1.22],[-1.82,.84,-1.22],.023,c.gold);
  for(const x of [-2.73,-1.86])rod(coast,[x,.04,-.92],[x+.63,.37,-.92],.029,c.wood,6);
  for(const x of [.76,1.12]){const z=-2.66+(x-.76)*.50;
    orb(coast,x,.095,z,.085,.15,.085,c.coral);cyl(coast,x,.175,z,.063,.055,1,c.pale,10);}
  // Ladder and lifesaving ring on the quay give the reflected lighthouse a human scale.
  for(const x of [-2.57,-2.31])rod(coast,[x,-.26,-.77],[x,.66,-.77],.023,c.gold,6);
  for(let j=0;j<5;j++)rod(coast,[-2.57,-.18+j*.18,-.77],[-2.31,-.18+j*.18,-.77],.018,c.copper,6);
  const buoy=group(coast,-1.93,.65,-1.17);
  for(let j=0;j<8;j++){
    const arc=keep(new T.TorusGeometry(.147,.040,6,5,Math.PI/4));
    mesh(buoy,arc,j%2?c.ivory:c.coral,0,0,0).rotation.z=j*Math.PI/4;
  }
  const boat=group();
  function panel(parent,vertices,indices,mat){
    const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
    geo.computeVertexNormals();return mesh(parent,geo,mat,0,0,0);
  }
  // A clinker-built hull has a narrow keel and distinct sheer, bulwark and deck.
  const frames=Array.from({length:17},(_,j)=>{
    const t=j/16,w=.008+.252*Math.sin(Math.PI*t)**.85,y=.22+.079*Math.abs(t*2-1)**2;
    return {x:-.83+1.68*t,w,y};
  });
  function planks(bands,mat){
    const v=[],idx=[];
    frames.forEach(({x,w,y},j)=>{
      for(const [height,breadth] of bands)v.push(x,y+height,breadth*w);
      if(j){const a=2*j;idx.push(a-2,a-1,a,a-1,a+1,a);}
    });panel(boat,v,idx,mat);
  }
  for(const side of [-1,1]){
    planks([[-.31,0],[-.13,side*.79]],c.blue);
    planks([[-.13,side*.79],[-.061,side*.96]],c.coral);
    planks([[-.061,side*.96],[-.035,side*.99]],c.pale);
    planks([[-.035,side*.99],[0,side]],c.blue);
  }
  planks([[0,1],[0,-1]],c.wood);
  for(const x of [-.45,.32,.54])box(boat,x,.249,0,.074,.024,x>.5?.33:.40,c.pale);
  rod(boat,[.06,.22,0],[.06,1.57,0],.022,c.darkwood);
  function sail(span,head,foot,cloth,strip){
    const cols=8,rows=12,verts=[],main=[],band=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const v=j/rows,u=i/cols;
      verts.push(.06+Math.sign(span)*.038+span*u*(1-v),
        foot+(head-foot)*v+.067*u*(1-v),.025+.16*(1-v)*Math.sin(u*Math.PI*.92));
      if(i&&j){const a=j*(cols+1)+i,b=a-cols-1;const ids=j===8||j===9?band:main;
        ids.push(b-1,b,a-1,b,a,a-1);}
    }
    panel(boat,verts,main,cloth);panel(boat,verts,band,strip);
    rod(boat,[.06,foot,0],[.06+span,foot+.067,.032],.015,c.copper,6);
  }
  sail(-.77,1.53,.34,c.ivory,c.coral);sail(.54,1.29,.36,c.pale,c.mint);
  rod(boat,[-.71,.29,.035],[.06,1.54,0],.009,c.darkwood,5);
  panel(boat,[.06,1.55,0,-.20,1.54,.041,-.108,1.48,.054,-.21,1.435,.047,.06,1.46,0],[0,1,2,0,2,4,4,2,3],c.coral);
  const bird=createRapBird(k),actors=[bird.body,...bird.wings,bird.legs,boat];
  const packed=packRapGeometry(T,[coast,...actors]);
  keep(packed.nodes);keep(packed.triangles);
  const inverse=actors.map(()=>new T.Matrix4()),worldBoxes=actors.map(()=>new T.Box3());
  const u={boundsMap:{value:packed.nodes},triMap:{value:packed.triangles},roots:{value:new Int32Array(packed.roots)},
    poses:{value:inverse},actorMin:{value:worldBoxes.map(box=>box.min)},actorMax:{value:worldBoxes.map(box=>box.max)},
    hues:{value:k.materials.map(m=>m.color)},surface:{value:k.materials.map(m=>new T.Vector2(m.userData.metal,m.userData.rough))},
    eye:{value:new T.Vector3()},aim:{value:new T.Vector3()},lens:{value:.30},clock:{value:0},lampOn:{value:0},
    beamAngle:{value:0},touch:{value:new T.Vector2()},wakeAge:{value:-1},res:{value:new T.Vector2()}};
  const pass=lightVersePass(T,u,'#define ACTOR_COUNT '+actors.length+'\n'+rapHarbourShader);
  const lamp=new T.Vector3(tx,3.106,tz),birdFocus=new T.Vector3(),start=new T.Vector3(),wide=new T.Vector3(),at=new T.Vector3();
  const lightCue=cues[6],flightCue=cues[7],touchTime=flightCue.hits.find(([j])=>flightCue.text[j]==='映')[1];
  function poseBird(t){
    const flight=art.phase(t,flightCue.start,flightCue.end);
    const lift=art.ease(art.phase(t,flightCue.start,flightCue.hits[5][1]));
    const skim=art.ease(art.phase(t,flightCue.hits[4][1],touchTime));
    const crouch=art.ease(art.phase(t,lightCue.hits[8][1],flightCue.start))*(1-lift);
    const flap=.08-.24*crouch+lift*(.10-1.13*Math.cos((t-touchTime)*10.2));
    bird.root.position.set(-.97+3.32*flight,.42-.065*crouch+.43*lift-.67*skim+.045*Math.sin(3*Math.PI*flight)*lift,-1.06+1.48*lift);
    bird.root.rotation.set(.16*skim*Math.cos((t-touchTime)*2.8),-.22+.13*lift,-.057-.12*crouch+.15*lift-.25*skim);
    bird.root.scale.setScalar(.53+.11*lift);bird.flap(flap,.86*lift);
    bird.legs.rotation.z=-1.28*lift+.10*crouch;
  }
  // Register one downstroke against the water on “映”. The same animated tip
  // defines both the physical contact and the centre of the travelling wave.
  poseBird(touchTime);
  const contact=bird.wings[1].localToWorld(bird.tips[1].clone()),dip=.003-contact.y;
  u.touch.value.set(contact.x,contact.z);
  function draw(r,i,t,w,h){
    const a=lightCue,b=flightCue,open=art.ease(art.phase(t,a.hits[3][1],a.hits[9][1]+.09));
    const chase=art.ease(art.phase(t,b.start,b.hits[13][1]+.24)),flight=art.phase(t,b.start,b.end),age=t-touchTime;
    poseBird(t);bird.root.position.y+=dip*Math.exp(-(age*age)/.056);
    bird.root.updateWorldMatrix(true,true);u.wakeAge.value=age;
    const tide=t-a.start;
    boat.position.set(2.84,.027+.021*Math.sin(tide*2.25),-2.57);
    boat.rotation.set(.025*Math.sin(tide*2.25),-.42,.038*Math.sin(tide*1.83));boat.updateWorldMatrix(true,false);
    actors.forEach((g,j)=>{inverse[j].copy(g.matrixWorld).invert();worldBoxes[j].copy(packed.boxes[j+1]).applyMatrix4(g.matrixWorld);});
    birdFocus.copy(bird.root.position);birdFocus.y+=.54;
    start.copy(lamp);start.y+=.19;start.z+=2.12;wide.set(.32,2.65,4.85);
    u.eye.value.copy(start).lerp(wide,open);
    at.set(-1.63,1.59,-1.96);u.aim.value.copy(lamp).lerp(at,open);
    start.set(1.33+flight*1.86,1.38-.18*flight,5.91);
    u.eye.value.lerp(start,chase);at.copy(birdFocus);at.x-=.40;at.y=.13;u.aim.value.lerp(at,chase);
    u.lens.value=.32+.041*open+.016*chase;u.clock.value=t-a.start;
    u.lampOn.value=art.ease(art.phase(t,a.hits[4][1],a.hits[6][1]));
    u.beamAngle.value=-.61+.63*open+.43*Math.sin((t-a.hits[4][1])*1.40);
    u.res.value.set(w,h);pass.draw(r);
  }
  return {draw,dispose:pass.dispose};
}

const rapHarbourShader=`
  uniform sampler2D boundsMap,triMap;
  uniform int roots[ACTOR_COUNT+1];uniform mat4 poses[ACTOR_COUNT];uniform vec3 actorMin[ACTOR_COUNT],actorMax[ACTOR_COUNT];
  uniform vec2 touch;uniform float wakeAge;
  uniform vec3 hues[16],eye,aim;uniform vec2 surface[16],res;
  uniform float clock,lens,lampOn,beamAngle;
  const vec3 beacon=vec3(-2.42,3.106,-2.28),sun=normalize(vec3(-.74,.23,-1.20));
  struct Contact{float t;vec3 n;int mat;};
  vec4 cell(sampler2D tex,int k){return texelFetch(tex,ivec2(k&1023,k>>10),0);}
  bool touches(vec3 o,vec3 inv,vec3 lo,vec3 hi,float limit){
    vec3 a=(lo-o)*inv,b=(hi-o)*inv,L=min(a,b),H=max(a,b);
    return max(.001,max(max(L.x,L.y),L.z))<=min(limit,min(min(H.x,H.y),H.z))+.00001;
  }
  bool walk(int root,vec3 o,vec3 d,bool shadow,inout Contact hit){
    vec3 inv=(step(vec3(0),d)*2.-1.)/max(abs(d),vec3(.0000001));int stack[32];int top=1;stack[0]=root;bool found=false;
    while(top>0){
      int id=stack[--top];vec4 lo=cell(boundsMap,id*2),hi=cell(boundsMap,id*2+1);
      if(!touches(o,inv,lo.xyz,hi.xyz,hit.t))continue;
      if(lo.w>=0.){stack[top++]=int(hi.w);stack[top++]=int(lo.w);continue;}
      int first=int(-1.-lo.w);
      for(int j=0;j<6;j++){
        if(j>=int(hi.w))break;int base=(first+j)*6;
        vec4 vert=cell(triMap,base);vec3 a=vert.xyz,ab=cell(triMap,base+1).xyz-a,ac=cell(triMap,base+2).xyz-a;
        vec3 p=cross(d,ac);float den=dot(ab,p);if(abs(den)<1e-8)continue;
        vec3 q=o-a;float u=dot(q,p)/den;if(u<0.||u>1.)continue;
        vec3 s=cross(q,ab);float v=dot(d,s)/den;if(v<0.||u+v>1.)continue;
        float t=dot(ac,s)/den;if(t<=.001||t>=hit.t)continue;
        if(shadow)return true;
        hit.t=t;hit.mat=int(vert.w);
        hit.n=normalize((1.-u-v)*cell(triMap,base+3).xyz+u*cell(triMap,base+4).xyz+v*cell(triMap,base+5).xyz);found=true;
      }
    }
    return found;
  }
  bool intersectScene(vec3 o,vec3 d,bool shadow,inout Contact hit){
    bool touched=walk(roots[0],o,d,shadow,hit);if(shadow&&touched)return true;
    vec3 inverseRay=(step(vec3(0),d)*2.-1.)/max(abs(d),vec3(.0000001));
    for(int i=0;i<ACTOR_COUNT;i++){
      if(!touches(o,inverseRay,actorMin[i],actorMax[i],hit.t))continue;
      mat4 inv=poses[i];vec3 local=(inv*vec4(o,1)).xyz,dir=mat3(inv)*d;
      if(!walk(roots[i+1],local,dir,shadow,hit))continue;
      if(shadow)return true;
      hit.n=normalize(transpose(mat3(inv))*hit.n);touched=true;
    }
    if(touched&&dot(hit.n,d)>0.)hit.n=-hit.n;return touched;
  }
  vec3 sky(vec3 d){
    vec3 sky=mix(vec3(.95,.78,.54),vec3(.28,.62,.73),smoothstep(-.04,.64,d.y));
    float a=atan(d.x,-d.z),ridge=.034+.020*sin(7.*a+.4)+.011*cos(14.*a);
    sky=mix(vec3(.30,.53,.54),sky,smoothstep(ridge-.003,ridge+.003,d.y));
    float nearR=.018+.008*sin(11.*a-1.6);sky=mix(vec3(.22,.42,.43),sky,smoothstep(nearR-.002,nearR+.002,d.y));
    float disc=dot(d,sun);sky=mix(sky,vec3(1.48,1.05,.54),smoothstep(.9960,.9968,disc));
    for(int i=0;i<3;i++){
      vec2 q=vec2(a-(-.83+float(i)*.77),d.y-(.26+.058*cos(float(i)*2.5)));
      float cloud=min(length(q*vec2(.28,1.))-.022,length((q-vec2(.050,.015))*vec2(.52,1.))-.026);
      sky=mix(sky,vec3(.93,.91,.74),.86*(1.-smoothstep(-.002,.001,max(cloud,-q.y-.012))));}
    return sky;
  }
  float shadowRay(vec3 p,vec3 n){
    Contact h=Contact(35.,vec3(0),-1);
    return intersectScene(p+n*.0035,sun,true,h)?.18:1.;
  }
  vec3 beamAxis(){return normalize(vec3(cos(beamAngle),-.26,sin(beamAngle)));}
  float lampIrradiance(vec3 p,vec3 n){
    vec3 axis=beamAxis(),source=beacon+.41*axis,delta=source-p;
    float dist=length(delta);vec3 wi=delta/max(dist,.001);
    float power=lampOn*max(0.,dot(wi,n))*smoothstep(.961,.991,dot(-wi,axis))/(1.+.14*dist*dist);
    if(power<.001)return 0.;
    Contact blocker=Contact(dist-.018,vec3(0),-1);
    return intersectScene(p+n*.0035,wi,true,blocker)?0.:power;
  }
  vec3 painted(Contact h,vec3 p,vec3 view,bool shadows){
    vec3 albedo=hues[h.mat],n=h.n;float nl=max(dot(n,sun),0.);
    float lit=shadows&&nl>.001?shadowRay(p,n):1.;
    vec3 skyFill=normalize(vec3(.12,.83,.54));
    float roundLight=.5+.5*dot(n,skyFill);
    float diffuse=.32+.59*roundLight+.13*smoothstep(-.12,.15,dot(n,sun))+.39*nl*lit;
    vec2 mr=surface[h.mat];vec3 f0=mix(vec3(.04),albedo,mr.x);
    float nh=max(0.,dot(n,normalize(sun-view)));
    vec3 color=albedo*diffuse+f0*pow(nh,mix(108.,11.,mr.y))*(.42+.72*mr.x)*lit;
    float skySheen=pow(max(0.,dot(n,normalize(skyFill-view))),mix(66.,14.,mr.y));
    color+=f0*vec3(.68,.83,.85)*skySheen*(1.-mr.y);
    float rim=1.-smoothstep(.02,.43,max(0.,dot(n,-view)));
    color+=rim*vec3(.084,.065,.034)*(.25+nl*lit)*(.6+mr.x);
    if(h.mat==14){ // Tidal strata follow the exposed rock, including in the mirror.
      float layer=p.y+.036*sin(p.x*2.8)+.025*sin(p.z*4.);
      color*=.88+.10*smoothstep(-.02,.06,layer)+.08*smoothstep(.16,.19,layer);
    }
    if(shadows&&h.mat!=15)color+=albedo*vec3(1.32,.89,.29)*lampIrradiance(p,n);
    if(h.mat==15){
      float facet=.5+.5*cos((p.y-beacon.y)*152.0);
      float filament=exp(-length((p-beacon).xz)*3.)*(.75+.55*facet);
      vec3 glass=mix(vec3(.19,.39,.42),vec3(.72,.85,.72),.32+.36*facet+.23*rim);
      float streak=pow(max(0.,1.-abs(n.x+.23)),20.);
      glass+=vec3(.26,.26,.19)*streak;
      color=mix(glass,vec3(2.5,1.48,.44)*filament+color*.40,lampOn);

    }
    if(h.mat==11||h.mat==12)color*=.94+.06*cos(p.x*47.+sin(p.z*65.)*1.4);
    return color;
  }
  vec3 reflectedWorld(vec3 o,vec3 d){
    float water=d.y<-.0001?-o.y/d.y:1000.;Contact h=Contact(water>.001?min(90.,water):90.,vec3(0),-1);
    if(intersectScene(o,d,false,h))return painted(h,o+h.t*d,d,true);
    if(d.y<0.)return vec3(.16,.44,.45);
    return sky(d);
  }
  vec3 waterColour(vec3 p,vec3 d,float distance){
    float k1=p.x*3.6+p.z*2.2-clock*2.05,k2=p.x*-2.17+p.z*5.14+clock*1.64;
    float attenuation=(1.-smoothstep(11.,38.,distance))/(1.+.040*distance);
    vec2 slope=vec2(.016*cos(k1)-.012*cos(k2),.016*cos(k1)+.025*cos(k2))*attenuation;
    vec2 delta=p.xz-touch;float r=length(delta),travel=r-1.20*wakeAge;
    float wave=smoothstep(0.,.12,wakeAge)*(1.-smoothstep(.57,1.23,wakeAge))*exp(-22.*travel*travel);
    slope+=wave*.082*sin(31.*travel)*delta/max(.01,r);
    // Long ripples from the rocking hull bend the actual secondary rays.
    vec2 hull=(p.xz-vec2(2.84,-2.57))*mat2(.91,-.41,.41,.91);
    float hullR=length(hull*vec2(.82,1.60));
    float envelope=smoothstep(.36,.63,hullR)*exp(-2.*max(0.,hullR-.56));
    vec2 hullGrad=(hull*vec2(.6724,2.56))/max(.05,hullR);
    slope+=.032*envelope*cos(19.*hullR-clock*3.65)*(mat2(.91,-.41,.41,.91)*hullGrad);
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 reflection=reflectedWorld(p+vec3(0,.003,0),reflect(d,n));
    float grazing=pow(1.-max(0.,dot(-d,n)),4.);
    float fresnel=.61+.35*grazing;float lit=shadowRay(p,vec3(0,1,0));
    vec3 water=mix(vec3(.095,.39,.40)*(.76+.24*lit),reflection,fresnel);
    float ripples=sin(k1*1.09+1.45*sin(k2*.53));
    water+=vec3(.20,.27,.20)*smoothstep(.953,.997,ripples)*smoothstep(.44,.92,sin(k2*1.35))*.50*attenuation;
    water+=vec3(.18,.21,.15)*wave*smoothstep(.65,.99,cos(31.*travel));
    return mix(water,sky(d),smoothstep(32.,90.,distance));
  }
  vec3 renderRay(vec2 sampleUV){
    vec3 forward=normalize(aim-eye),right=normalize(cross(forward,vec3(0,1,0)));
    vec2 xy=(sampleUV*2.-1.)*vec2(1.777778,1.);
    vec3 d=normalize(forward+lens*(right*xy.x+cross(right,forward)*xy.y));
    float water=d.y<-.00001?-eye.y/d.y:1000.;Contact h=Contact(min(water,90.),vec3(0),-1);
    vec3 color;
    if(intersectScene(eye,d,false,h)){
      vec3 p=eye+h.t*d;color=painted(h,p,d,true);vec2 mr=surface[h.mat];
      bool enamel=h.mat==1||h.mat==2;
      if(mr.x>.65||enamel){
        vec3 wr=reflect(d,h.n),env=reflectedWorld(p+.004*h.n,wr);
        float grazing=pow(1.-clamp(dot(-d,h.n),0.,1.),4.);
        float weight=enamel?.044+.17*grazing:.40*(1.-mr.y);
        color=mix(color,env*mix(vec3(1),hues[h.mat],enamel?.15:.56),weight);
      }
    }else if(water<90.)color=waterColour(eye+water*d,d,water);
    else color=sky(d);
    // Integrate a finite band of light around the rotating lantern. Opaque
    // primary hits clip the shaft; the scene reflection is traced above.
    if(lampOn>.001){
      vec3 axis=beamAxis();
      vec3 delta=eye-beacon;float q=dot(axis,d);
      float u=clamp((dot(delta,axis)-dot(delta,d)*q)/max(.0001,1.-q*q),0.,6.);
      vec3 nearPoint=beacon+u*axis;float depth=dot(nearPoint-eye,d);
      if(depth>0.&&depth<h.t+.02){vec3 off=eye+depth*d-nearPoint;
        float radius=.074+.098*u;float density=exp(-dot(off,off)/(radius*radius))*.49*exp(-.30*u);
        color+=lampOn*density*vec3(1.7,1.08,.35);}
    }
    return color/(1.+.46*max(0.,dot(color,vec3(.21,.72,.07))-.70));
  }
  void main(){
    // Two rotated subpixel samples for rigging, roof edges and their reflections.
    vec2 aa=vec2(.24,.32)/res;
    pixel=vec4(.5*(renderRay(uv-aa)+renderRay(uv+aa)),1.);
  }`;
