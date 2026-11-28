'use strict';

// The integer lattice is shared by the growing drawing, the finished landscape
// and the shadow/reflection rays. Cell (0,0,0) is the cube in the opening shot.
const gardenStone={
  green:1, meadow:2, earth:3, rock:4, slate:5, chalk:6, trim:7, wood:8,
  leaves:9, lightLeaves:10, petals:11, blush:12, tile:13, gold:14, pool:15,
  cascade:16, path:17, rose:18, flowers:19, brick:20, indigo:21, lamp:22,
  lilac:23, gravel:24, patina:25, copper:26, cobalt:27, lavender:28, glazing:29, silk:30
};
function createChorusGarden(T) {
  const origin=[-60,-24,-52],size=[120,68,84];
  const [width,height,depth]=size;
  const cells=new Uint8Array(width*height*depth*4);
  const {green,meadow,earth,rock,slate,chalk,trim,wood,leaves,lightLeaves,petals,
    blush,tile,gold,pool,cascade,path,rose,flowers,brick,indigo}=gardenStone;
  const noise=(x,y,z)=>{let h=Math.imul(x+101,374761393)^Math.imul(y+57,668265263)^Math.imul(z+313,1442695);
    h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
  function put(x,y,z,kind){
    const i=x-origin[0],j=y-origin[1],k=z-origin[2];
    if(i<0||j<0||k<0||i>=width||j>=height||k>=depth)return;
    cells[4*(i+width*(j+height*k))]=kind;
  }
  function block(x1,x2,y1,y2,z1,z2,kind){
    for(let z=z1;z<=z2;z++)for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)put(x,y,z,kind);
  }
  function island(cx,cz,rx,rz,level,drop,seed,shape){
    for(let z=cz-rz-1;z<=cz+rz+1;z++)for(let x=cx-rx-1;x<=cx+rx+1;x++){
      const u=(x-cx)/rx,v=(z-cz)/rz;
      const r=Math.hypot(u,v)+.049*Math.sin(x*1.08+seed)+.048*Math.cos(z*.92+seed);
      if(r>1)continue;
      const tip=Math.max(0,1-Math.hypot(u*.94+.09,v*.89-.09));
      const bottom=level-1-Math.floor(drop*Math.pow(tip,.65)+1.3*noise(x,seed,z));
      const [top,cover]=shape?shape(x,z,r):[level,green];
      for(let y=bottom;y<=top;y++){
        const vein=Math.sin(.47*x+.26*z+y*.67)+.40*Math.cos(x*.77-z*.33);
        let m=vein<-.62?slate:rock;
        if(y<level-4 && vein>.99)m=chalk;
        if(y>=top-2)m=earth;
        put(x,y,z,y===top?cover:m);
      }
    }
  }

  // A spring under the sun gate winds forward to the broken lip of the island.
  const streamX=z=>2+Math.sin((z+3)*.36)*1.8;
  const inLake=(x,z)=>Math.pow((x-2)/6.6,2)+Math.pow((z-2.3)/3.7,2)<1
    || (z>=-5&&z<=9&&Math.abs(x-streamX(z))<(z>5?1.6:1.35));
  island(0,0,13,9,0,13,3,(x,z,r)=>{
    if(inLake(x,z))return [0,pool];
    if(z<=-4 && x>=-6&&x<=4)return [2,meadow];
    if(z<-2&&x<=3&&x>=-7)return [1,green];
    const rim=r>.83 && noise(x,0,z)>.58;
    return [0,rim?meadow:green];
  });
  // Only enclosed lakebed cells are dressed. Rays transmitted by the spring
  // reach a pale gravel shelf and a deeper channel beneath the same surface.
  for(let z=-4;z<=6;z++)for(let x=-6;x<=9;x++){
    if(![[0,0],[-1,0],[1,0],[0,-1],[0,1]].every(([dx,dz])=>inLake(x+dx,z+dz)))continue;
    const channel=Math.hypot((x-2.3)/3.5,(z-2.1)/2.4)<1;
    if(channel)put(x,-1,z,pool);
    put(x,channel?-2:-1,z,24);
  }
  put(0,0,0,pool);
  island(-18,-3,6,5,2,8,16);
  island(18,-8,7,6,3,10,9);
  island(13,9,5,4,-2,6,31);
  island(-14,10,3,3,-3,5,20);
  island(-26,-16,4,3,1,6,42);
  island(30,-19,4,4,4,7,17);
  // Broken pieces hanging below the island chain echo the starting cube.
  for(const [x,y,z,r] of [[-7,-12,6,1],[8,-10,6,1],[-17,-8,-1,1],[20,-9,-6,1],[10,-9,12,0],[-24,-4,-12,0]]){
    block(x-r,x+r,y,y+r,z-r,z+r,slate);put(x,y-1,z,rock);
  }
  function fall(x,top,z,length,w){
    for(let j=0;j<w;j++){
      const end=top-length+(j%2)*2;
      for(let y=end;y<=top;y++)put(x+j,y,z,cascade);
      put(x+j,end-2,z,cascade);
    }
  }
  fall(1,0,9,5,3);fall(17,3,-3,11,2);fall(-18,2,2,6,1);
  block(16,18,3,3,-8,-4,pool);

  // A hanging cistern catches the main fall. Two spillways carry the water
  // down the open face, leaving sight lines through its stone corbels.
  for(let z=7;z<=12;z++)for(let x=-2;x<=6;x++){
    const lip=x===-2||x===6||z===7||z===12;
    const notch=z===12&&(x===0||x===4);
    put(x,-6,z,slate);put(x,-5,z,lip&&!notch?trim:pool);
    if(lip&&!notch)put(x,-4,z,brick);
  }
  for(const x of [-2,2,6]){
    block(x,x,-9,-6,7,8,brick);
    for(let j=0;j<4;j++)put(x,-9+j,8+j,trim);
  }
  fall(0,-5,12,5,1);fall(4,-5,12,4,1);
  // Stepping stones, grass embroidery and blocks of garden flowers.
  for(const [x,z] of [[-9,0],[-8,1],[-7,2],[-6,3],[-5,4],[-4,5],[-3,5],[-2,6],[-1,6],
    [0,6],[3,6],[4,6],[5,5],[6,5],[7,4],[8,3],[9,2],[10,1],[-7,-1],[-6,-2]])put(x,0,z,path);
  for(const [x,z] of [[0,3],[2,2],[4,1],[5,0]])put(x,0,z,trim);
  for(const [x,y,z] of [[-9,0,3],[-7,0,4],[-6,0,6],[7,0,3],[9,0,1],[10,0,-2],
    [-17,2,0],[-20,2,-1],[16,3,-5],[21,3,-7],[12,-2,10],[-14,-3,10]]){
    put(x,y,z,flowers);put(x+1,y,z,flowers);
  }
  const rails=[];
  function bridge(x0,z0,x1,z1,base,steps){
    const length=Math.max(Math.abs(x1-x0),Math.abs(z1-z0)),alongX=Math.abs(x1-x0)>=Math.abs(z1-z0);
    for(let i=0;i<=length;i++){
      const t=i/length,x=Math.round(x0+(x1-x0)*t),z=Math.round(z0+(z1-z0)*t);
      const y=base+Math.round(steps*t+1.5*Math.sin(t*Math.PI));
      for(let j=-1;j<=1;j++)put(x+(alongX?0:j),y,z+(alongX?j:0),path);
      for(const j of [-1,1]){
        const px=x+(alongX?0:j),pz=z+(alongX?j:0);
        put(px,y-1,pz,trim);rails.push({x:px,y,z:pz,post:i%3===0||i===length,alongX});
      }
      if(i%8===0){block(x,x,y-4,y-2,z,z,brick);}
    }
  }
  bridge(-9,-1,-16,-3,0,2);bridge(8,-3,16,-7,0,3);
  bridge(8,4,12,8,0,-2);

  // A monumental hollow arch with a gilded oculus and real openings through it.
  const gateX=-3,gateZ=-6;
  for(let z=gateZ-1;z<=gateZ+1;z++)for(let x=-6;x<=6;x++)for(let h=1;h<=12;h++){
    const radius=Math.hypot(x,h-6);
    const mass=h<=6?Math.abs(x)>=4:h<=11&&radius>=4.05&&radius<=6.24;
    if(!mass)continue;
    put(gateX+x,2+h,z,(h===1||h===2||h===6)?trim:chalk);
    if(z===gateZ+1 && h>=6 && radius>=4&&radius<5.06)put(gateX+x,2+h,z,gold);
  }
  for(const dx of [-5,5]){
    block(gateX+dx-1,gateX+dx+1,3,3,gateZ-2,gateZ+2,trim);
    put(gateX+dx,6,gateZ+2,rose);put(gateX+dx,7,gateZ+2,gold);
  }
  put(gateX,14,gateZ,gold);put(gateX,13,gateZ+1,gold);


  function pavilion(x,y,z){
    block(x-3,x+3,y+1,y+1,z-3,z+3,trim);
    for(const dx of [-2,2])for(const dz of [-2,2]){
      block(x+dx,x+dx,y+2,y+5,z+dz,z+dz,chalk);
      put(x+dx,y+5,z+dz,gold);
    }
    block(x-3,x+3,y+6,y+6,z-3,z+3,wood);
    for(let layer=0;layer<4;layer++){
      const r=4-layer;
      block(x-r,x+r,y+7+layer,y+7+layer,z-r,z+r,tile);
      if(layer===0)for(const dx of [-r,r])for(const dz of [-r,r])put(x+dx,y+8,z+dz,tile);
    }
    block(x,x,y+11,y+13,z,z,gold);
    put(x+1,y+13,z,rose);put(x+2,y+13,z,rose);put(x+2,y+12,z,rose);
  }
  pavilion(19,3,-10);

  function bough(x,y,z,rx,ry,rz,pink,seed){
    for(let dz=-rz;dz<=rz;dz++)for(let dy=-ry;dy<=ry;dy++)for(let dx=-rx;dx<=rx;dx++){
      const ell=dx*dx/(rx+.5)**2+dy*dy/(ry+.3)**2+dz*dz/(rz+.5)**2;
      if(ell>1+.14*Math.sin(dx*1.3+dz*1.8+seed))continue;
      const bright=dy+Math.sin(.8*dx+.5*dz)>.2;
      put(x+dx,y+dy,z+dz,pink?(bright?blush:petals):(bright?lightLeaves:leaves));
    }
  }
  function cherry(x,y,z,scale){
    const h=scale===1?6:4;
    block(x,x+1,y+1,y+h,z,z+1,wood);
    for(const [dx,dz,dy] of [[-3,0,1],[2,-2,2],[3,1,0],[-1,2,-1]]){
      const reach=scale===1?3:2;
      for(let i=1;i<=reach;i++)put(x+Math.round(dx*i/reach),y+h-2+i,z+Math.round(dz*i/reach),wood);
      bough(x+dx,y+h+dy+1,z+dz,scale===1?4:3,2,3,true,dx+dz);
    }
    bough(x,y+h+3,z,3,2,3,true,7);
  }
  cherry(-19,2,-4,1);cherry(10,0,-3,.7);
  function pine(x,y,z,h){
    block(x,x,y+1,y+h-1,z,z,wood);
    for(let j=0;j<3;j++){
      const r=Math.max(1,Math.ceil(h*.43)-j);
      bough(x,y+h-3+j*2,z,r,j===0?1:2,r,false,4+j);
    }
  }
  pine(-10,0,-4,5);pine(-16,2,-6,5);pine(22,3,-9,5);pine(13,-2,10,5);
  pine(-26,1,-17,5);pine(30,4,-20,6);pine(15,3,-11,4);
  for(const [x,y,z] of [[-11,0,2],[8,0,5],[-15,-3,10],[23,3,-5]]){
    put(x,y+1,z,wood);bough(x,y+2,z,1,1,1,false,8);
  }
  buildPalaceGardens({put,block,island,fall,bridge,cherry,noise});
  // Quarter-block masonry and planting occupy sparse 4³ tiles. Ordinary
  // blocks still march in a single step, even when tracing their reflections.
  const pages=new Map();
  function inset(qx,qy,qz,material){
    const x=Math.floor((qx+2)/4)-origin[0],y=Math.floor((qy+2)/4)-origin[1],z=Math.floor((qz+2)/4)-origin[2];
    if(x<0||y<0||z<0||x>=width||y>=height||z>=depth)return;
    const index=x+width*(y+height*z);
    let page=pages.get(index);
    if(!page){page=new Uint8Array(64).fill(cells[index*4]);pages.set(index,page);}
    page[((qx+2)&3)+4*(((qy+2)&3)+4*((qz+2)&3))]=material;
  }
  function detail(x,y,z){
    const bx=x*4,by=y*4+2,bz=z*4;
    return (x0,x1,y0,y1,z0,z1,material)=>{
      for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)inset(bx+i,by+j,bz+k,material);
    };
  }
  for(const x of [-2,2,6]){
    const pier=detail(x,-4,12);
    pier(-2,1,0,0,-2,1,trim);pier(-1,0,1,2,-1,0,gold);
  }
  for(const r of rails){
    const d=detail(r.x,r.y,r.z);
    if(r.post){d(-1,0,0,4,-1,0,chalk);d(-1,0,5,5,-1,0,gold);}
    if(r.alongX)d(-2,2,3,3,0,0,wood);else d(0,0,3,3,-2,2,wood);
  }
  // The suspended sun is pierced right through, so the moving sky, its
  // shadow in the courtyard, and its image in the water share the same shape.
  const dial=detail(gateX,8,gateZ);
  dial(-1,0,6,16,-1,0,gold);
  for(let v=-7;v<=7;v++)for(let u=-7;u<=7;u++){
    const rad=Math.hypot(u,v),theta=Math.atan2(v,u);
    if((rad>4.1&&rad<5.45)||(rad>5&&rad<7.3&&Math.cos(theta*8)>.82))dial(u,u,v,v,-1,0,gold);
    if(rad<2.7)dial(u,u,v,v,-1,1,22);
  }
  for(const dx of [-5,5]){
    const d=detail(gateX+dx,2,gateZ+1);
    d(-6,5,15,16,2,3,trim);d(-6,5,17,17,2,3,gold);
    d(-3,2,7,14,2,2,tile);d(-3,-3,6,11,2,2,gold);d(2,2,6,11,2,2,gold);
    d(-2,1,6,6,2,2,tile);d(-1,0,5,5,2,2,tile);
    d(-1,0,10,11,3,3,gold);
  }
  for(const [x,y,z] of [[-8,0,2],[8,0,1],[-16,2,-1],[14,3,-6],[12,-2,8]]){
    const d=detail(x,y,z);
    d(-2,1,0,0,-2,1,trim);d(-1,0,1,3,-1,0,indigo);
    d(-2,1,4,4,-2,1,indigo);d(-1,0,5,7,-1,0,22);
    d(-2,1,8,8,-2,1,tile);d(-1,0,9,9,-1,0,gold);
  }
  for(const [dx,dz] of [[-2,-2],[-2,2],[2,-2],[2,2]]){
    const d=detail(19+dx,3,-10+dz);
    d(-3,2,4,5,-3,2,trim);d(-3,2,16,17,-3,2,trim);d(-3,2,18,18,-3,2,gold);
  }
  const pavilionBell=detail(19,3,-10);
  pavilionBell(-1,0,17,23,-1,0,gold);pavilionBell(-3,2,14,17,-3,2,22);
  pavilionBell(-4,3,13,13,-4,3,wood);
  // Beds of daisies, poppies and lilac delphiniums frame the pale paths.
  function gardenBed(x,y,z,seed){
    const d=detail(x,y,z);
    for(let i=0;i<8;i++){
      const a=Math.floor(noise(x+i,seed,z)*9)-4,b=Math.floor(noise(x,seed+i,z-2)*7)-3;
      const h=1+Math.floor(noise(x-i,seed,z+2)*4),c=[rose,12,23,chalk][(i+seed)%4];
      d(a,a,0,h,b,b,leaves);d(a-1,a,h-1,h-1,b,b,lightLeaves);d(a,a+1,h,h,b,b,c);
      if(i%3===0)d(a,a,h+1,h+1,b,b,gold);
    }
  }
  for(const [i,[x,y,z]] of [[-8,0,4],[-6,0,6],[-4,0,6],[7,0,4],[9,0,1],[10,0,-1],
    [-18,2,0],[-20,2,-1],[16,3,-5],[21,3,-7],[13,-2,11],[-14,-3,11]].entries())gardenBed(x,y,z,i+11);
  for(const [i,[x,z]] of [[-1,1],[0,4],[3,4],[5,2],[-2,2]].entries()){
    const d=detail(x,0,z);d(-1,1,0,0,-1,0,lightLeaves);d(-2,0,0,0,1,1,leaves);
    if(i%2===0){d(-1,0,1,1,-1,0,blush);d(0,0,2,2,0,0,gold);}
  }
  // Vines and root tips break the vertical face of the suspended rocks.
  for(const [x,y,z,length] of [[-7,0,7,17],[-5,0,8,24],[4,0,9,20],[6,0,8,13],
    [12,0,3,17],[17,3,-2,15],[-19,2,2,14],[11,-2,12,12],[0,0,9,12]]){
    const d=detail(x,y,z);
    for(let j=0;j<length;j++){
      const u=Math.round(1.6*Math.sin(j*.21+x)),w=2+Math.floor(j/10);
      d(u,u,-j,-j,w,w,j%5===0?lightLeaves:leaves);
      if(j%4===1)d(u-1,u+1,-j,-j,w,w,lightLeaves);
    }
  }
  dressPalaceGardens({detail,noise,gardenBed});
  const pageSize=[64,64,4*Math.max(1,Math.ceil(pages.size/256))];
  const micro=new Uint8Array(pageSize[0]*pageSize[1]*pageSize[2]);
  let pageID=0;
  for(const [index,page] of pages){
    const ox=(pageID%16)*4,oy=(Math.floor(pageID/16)%16)*4,oz=Math.floor(pageID/256)*4;
    for(let k=0;k<4;k++)for(let j=0;j<4;j++)for(let i=0;i<4;i++)
      micro[ox+i+64*(oy+j+64*(oz+k))]=page[i+4*(j+4*k)];
    cells[4*index]=250;cells[4*index+2]=pageID&255;cells[4*index+3]=pageID>>8;pageID++;
  }

  // Quantised growth fronts and the axis of extrusion live beside the material.
  // Empty 4³ bricks can be stepped over on all three kinds of ray.
  const bricksSize=size.map(n=>n/4);
  const bricks=new Uint8Array(bricksSize[0]*bricksSize[1]*bricksSize[2]).fill(255);
  for(let z=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=4*(x+width*(y+height*z));if(!cells[i])continue;
    const [wx,wy,wz]=[x+origin[0],y+origin[1],z+origin[2]];
    const n=noise(wx,wy,wz),ax=Math.abs(wx),ay=Math.abs(wy),az=Math.abs(wz);
    const dist=.64*(ax+.91*ay+az)+.36*Math.hypot(wx,wy,wz);
    const birth=dist===0?0:Math.max(1,Math.min(238,Math.round(98*Math.log1p(.072*dist)+.32*dist+4*n)));
    const axis=ax>=ay && ax>=az?(wx>=0?0:1):ay>=az?(wy>=0?2:3):(wz>=0?4:5);
    cells[i+1]=birth;
    if(cells[i]!==250){cells[i+2]=axis;cells[i+3]=Math.floor(n*4);}
    const b=(x>>2)+bricksSize[0]*((y>>2)+bricksSize[1]*(z>>2));
    bricks[b]=Math.min(bricks[b],birth);
  }
  function volume(data,dims,format){
    const tex=new T.Data3DTexture(data,...dims);tex.format=format;tex.unpackAlignment=1;
    tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;return tex;
  }
  return {micro:volume(micro,pageSize,T.RedFormat),cells:volume(cells,size,T.RGBAFormat),bricks:volume(bricks,bricksSize,T.RedFormat),
    origin:new T.Vector3(...origin).addScalar(-.5),size:new T.Vector3(...size)};
}
