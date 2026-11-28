'use strict';

// Centre, terrace level, ridge half-length, roofing and ridge orientation.
const gardenVillas=[
  [-49,13,-39,3,'copper',true],[-40,13,-40,3,'tile',false],
  [-47,10,-33,4,'patina',true],[-55,10,-36,2,'copper',false],
  [31,13,-41,4,'patina',true],[39,13,-40,3,'copper',false],[35,11,-35,4,'tile',true]
];

// Integer coordinates are the structural blocks. All three looks, including
// the secondary rays in the last look, see the same openings and roof profiles.
function buildPalaceGardens({put,block,island,fall,bridge,cherry,noise}){
  const {green,meadow,leaves,lightLeaves,flowers,chalk,trim,wood,brick,slate,
    path,tile,gold,pool,cascade,lilac,indigo,lamp,patina,copper,cobalt,lavender,glazing,silk}=gardenStone;

  // Arcades have a real vault with daylight from front to back. The springers
  // and the recessed soffit change material at the actual curve of each bay.
  function arcade(x,z,alongX,bays,span,foot,spring,depth,stone){
    const radius=span*.5-.62,top=Math.ceil(foot+spring+radius)+1;
    const lay=(u,y,v,m)=>put(x+(alongX?u:v),y,z+(alongX?v:u),m);
    for(let u=0;u<=bays*span;u++){
      const offset=Math.abs((u%span)-span/2),pier=offset>=radius;
      const ceiling=foot+spring+Math.sqrt(Math.max(0,radius*radius-offset*offset));
      for(let v=0;v<depth;v++)for(let y=foot;y<=top;y++){
        if(!pier && y<ceiling)continue;
        const carved=y===foot||y===foot+spring||y===top||(!pier&&y-ceiling<1);
        lay(u,y,v,carved?trim:stone);
      }
      if(u%span===Math.floor(span/2))lay(u,top-1,depth-1,gold);
    }
    return top;
  }
  function cypress(x,y,z,h){
    block(x,x,y+1,y+h-1,z,z,wood);
    for(let i=2;i<h;i++){
      const radius=i<h-2?1:0;
      for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)
        if(Math.abs(dx)+Math.abs(dz)<2)put(x+dx,y+i,z+dz,dx===-1||i>=h-3?lightLeaves:leaves);
    }
    put(x,y+h,z,lightLeaves);
  }
  // Ridge tiles step over a hollow shell; the ridge direction follows each
  // contour of the hillside, giving the two little towns different skylines.
  function villa(x,y,z,half,roof,alongX){
    const lay=(u,h,v,mat)=>put(x+(alongX?u:v),y+h,z+(alongX?v:u),mat);
    for(let u=-half;u<=half;u++)for(let v=-2;v<=2;v++){
      lay(u,0,v,trim);
      if(Math.abs(v)!==2 && Math.abs(u)!==half)continue;
      for(let h=1;h<=4;h++){
        if(Math.abs(v)===2&&Math.abs(u)<half&&h<4&&u%3===0)continue;
        lay(u,h,v,h===4?wood:chalk);
      }
    }
    for(let v=-3;v<=3;v++)for(let u=-half-1;u<=half+1;u++){
      const h=5+Math.min(2,3-Math.abs(v));
      lay(u,h,v,Math.abs(v)===3?indigo:roof);
      if(Math.abs(u)===half&&Math.abs(v)<2)lay(u,h-1,v,trim);
    }
    for(let u=-half-1;u<=half+1;u++)lay(u,8,0,copper);
    lay(half-1,7,-1,brick);lay(half-1,8,-1,brick);
  }
  // A stair descends independently of the rock silhouette. Keep its centre
  // clear of the water so that both routes can be followed from above.
  function terraceStair(x,top,z,steps,width){
    for(let i=0;i<steps;i++){
      const y=top-Math.floor(i*2/3);
      block(x-width,x+width,y-1,y,z+i,z+i,path);
      if(i%5===0)block(x,x,y-4,y-2,z+i,z+i,brick);
      for(const side of [-1,1]){
        put(x+side*(width+1),y,z+i,trim);
        if(i%4===0)put(x+side*(width+1),y+1,z+i,chalk);
      }
    }
  }

  // The high sanctuary rests on a perforated loggia above the sun gate.
  island(-6,-31,19,10,7,17,67,(x,z,r)=>[r<.68?8:7,r<.82?meadow:green]);
  arcade(-21,-21,true,5,6,2,4,3,chalk);
  block(-22,10,11,11,-26,-19,trim);
  block(-22,10,12,12,-25,-19,path);
  for(const x of [-21,-15,-9,-3,3,9]){
    block(x,x,7,10,-25,-22,brick);put(x,11,-18,cobalt);
  }
  // A square-to-octagon drum leaves four monumental portals under the dome.
  const cx=-6,cz=-30;
  const oct=(x,z)=>Math.max(Math.abs(x),Math.abs(z),(.71*Math.abs(x)+.71*Math.abs(z)));
  for(let z=-9;z<=9;z++)for(let x=-9;x<=9;x++){
    const r=oct(x,z),side=Math.min(Math.abs(x),Math.abs(z));
    if(r>9)continue;
    block(cx+x,cx+x,9,12,cz+z,cz+z,r>8?trim:path);
    for(let y=13;y<=21;y++){
      if(r<7.3)continue;
      const crown=15.7+Math.sqrt(Math.max(0,3.5*3.5-side*side));
      if(side<3.5 && y<crown)continue;
      put(cx+x,y,cz+z,y>19?(y===20?gold:trim):side<4.1&&y<crown+1.1?trim:chalk);
    }
  }
  // The roof is a hollow shell. Eight standing ribs follow its profile and
  // meet in the lantern. The colour bands wrap across faces at the same level.
  const radii=[9.5,8.9,8.7,8.4,8,7.4,6.7,5.8,4.8,3.6,2.4];
  for(let j=0;j<radii.length;j++){
    const radius=radii[j],y=22+j;
    for(let z=-10;z<=10;z++)for(let x=-10;x<=10;x++){
      const r=Math.hypot(x,z);
      if(r>radius+.1||r<Math.min(radius-1.3,(radii[j+1]??0)-.38))continue;
      const seam=Math.min(Math.abs(x),Math.abs(z),Math.abs(Math.abs(x)-Math.abs(z))*.71);
      put(cx+x,y,cz+z,j===0?indigo:seam<.74?gold:(seam<1.6||j===2||j===7?patina:tile));
    }
  }
  block(cx-1,cx+1,33,33,cz-1,cz+1,trim);
  for(const dx of [-1,1])for(const dz of [-1,1])block(cx+dx,cx+dx,34,35,cz+dz,cz+dz,gold);
  put(cx,34,cz,lamp);block(cx-1,cx+1,36,36,cz-1,cz+1,copper);put(cx,37,cz,gold);
  for(const x of [-18,6]){
    block(x-2,x+2,9,13,-30,-26,trim);
    for(const dx of [-1,1])for(const dz of [-1,1])
      block(x+dx,x+dx,14,18,-28+dz,-28+dz,chalk);
    block(x-2,x+2,19,19,-30,-26,patina);
    block(x-1,x+1,20,20,-29,-27,tile);block(x,x,21,22,-28,-28,gold);
  }
  terraceStair(8,12,-18,19,1);
  // Water from the conservatory basin steps down beside the grand stair and
  // joins the pond. Lips alternate with shallow pools, with no dry gap at a riser.
  for(let x=-6;x<=5;x++){
    put(x,12,-25,trim);put(x,13,-25,pool);
  }
  for(let z=-27;z<=-25;z++)put(-6,13,z,pool);
  for(let z=-24;z<=-19;z++){
    block(4,7,12,12,z,z,trim);
    put(4,13,z,chalk);put(5,13,z,pool);put(6,13,z,pool);put(7,13,z,chalk);
  }
  for(let i=0;i<=19;i++){
    const y=12-Math.floor(i*2/3),z=-18+i;
    block(4,7,y-1,y-1,z,z,trim);
    for(const x of [5,6]){
      put(x,y,z,pool);
      if(i>0&&Math.floor(i*2/3)>Math.floor((i-1)*2/3))put(x,y+1,z,cascade);
    }
    for(const x of [4,7])put(x,y,z,i%5===0?cobalt:trim);
  }
  for(const x of [-19,-13,-1,6])cypress(x,12,-22,x===-19?6:4);

  // A gravity-fed aqueduct connects the brass-ribbed palm house to the lower
  // grove. Its sluice discharges into a second, lower lily court.
  island(-32,-11,10,7,3,11,74);
  island(-30,5,9,6,-2,9,89,(x,z,r)=>{
    const y=-3+(z<=7?1:0)+(z<=4?1:0)+(z<=1?1:0);
    const walk=x===-30||z===1||z===4||z===7||r>.90;
    return [y,walk?path:(Math.abs(x+30)%4===0?green:lavender)];
  });
  const conduit=arcade(-32,-18,true,3,6,-1,4,2,brick);
  block(-33,-13,conduit+1,conduit+1,-19,-17,trim);
  for(let x=-33;x<=-13;x++){
    put(x,conduit+2,-18,pool);put(x,conduit+2,-19,chalk);put(x,conduit+2,-17,chalk);
  }
  for(let z=-17;z<=-6;z++){
    put(-33,conduit+2,z,z===-6?pool:trim);put(-34,conduit+2,z,trim);put(-35,conduit+2,z,pool);
    put(-36,conduit+2,z,chalk);put(-35,conduit+1,z,trim);
    if(z%4===0)block(-35,-35,3,conduit,z,z,brick);
  }
  block(-35,-33,conduit+1,conduit+1,-18,-18,trim);
  block(-35,-33,conduit+2,conduit+2,-18,-18,pool);
  fall(-35,conduit+2,-5,12,2);
  block(-37,-33,-3,-3,-5,1,trim);block(-36,-34,-2,-2,-5,1,pool);
  fall(-36,-2,1,6,2);
  bridge(-27,-7,-26,1,3,-3);
  bridge(-23,3,-19,-1,-1,3);

  // Sawtooth ridges divide the orangery into glazed bays. The tall arched
  // entrance and the open side panels expose the specimen trees within.
  for(let z=-16;z<=-8;z++){
    const rib=(z+16)%4===0;
    for(let x=-6;x<=6;x++){
      const h=8+Math.round(4.5*Math.sqrt(Math.max(0,1-(x/6)**2)));
      put(-31+x,4,z,trim);
      if(rib||Math.abs(x)===6||((z+x)%3!==0&&Math.abs(x)>1))
        put(-31+x,h,z,rib||Math.abs(x)===6?copper:glazing);
      if(Math.abs(x)===6 && rib)block(-31+x,-31+x,5,h,z,z,chalk);
      if(rib&&(z===-8||z===-16)&&Math.abs(x)>2)
        block(-31+x,-31+x,7,h-1,z,z,Math.abs(x)%2===0?glazing:patina);
    }
  }
  block(-37,-25,5,5,-16,-16,cobalt);
  block(-31,-31,13,13,-16,-8,gold);
  for(const x of [-34,-28])cypress(x,4,-11,5);
  for(const x of [-36,-24])cypress(x,-1,3,6);
  for(const x of [-34,-26])for(const z of [5,8])put(x,z===5?-1:-2,z,lilac);

  // A mature wisteria has a crooked double trunk and a horizontal crown.
  // Its purple flowers hang in open curtains between the thin pergola posts.
  for(const x of [-39,-31])for(const z of [2,5])
    block(x,x,-3,4,z,z,wood);
  block(-39,-31,4,4,2,2,trim);block(-39,-31,4,4,5,5,trim);
  for(let x=-39;x<=-31;x+=2)block(x,x,5,5,1,6,wood);
  for(let j=0;j<7;j++){
    const x=-37+Math.floor(j*.42);
    put(x,j,3,wood);if(j<5)put(x,j,4,wood);
  }
  for(let z=-1;z<=6;z++)for(let x=-42;x<=-29;x++){
    const d=Math.min(Math.hypot((x+38)/4.9,(z-1)/2.7),Math.hypot((x+34)/4.5,(z-3.7)/2.8));
    if(d>1)continue;
    const y=7+Math.round((1-d)*1.7+.68*Math.sin(x*.81+z*.62));
    put(x,y,z,noise(x,y,z)>.38?lightLeaves:leaves);
    if(d<.8&&noise(x,2,z)>.52)put(x,y-1,z,leaves);
    if(d>.58&&noise(x,1,z)>.40){
      const len=1+Math.floor(noise(x,3,z)*4);
      for(let j=1;j<=len;j++)put(x,y-j,z,j===len?lilac:lavender);
    }
  }
  for(let x=-39;x<=-32;x++)put(x,6,3,wood);

  // The east bell tower is an open stack. Copper roofs, a hanging bell and
  // twin long standards give it a different outline from the central lantern.
  island(33,-14,8,7,5,13,96,(x,z,r)=>[r<.72?6:5,r<.7?path:green]);
  const tx=33,tz=-15;
  block(tx-4,tx+4,7,8,tz-4,tz+4,trim);
  for(const dx of [-3,3])for(const dz of [-3,3]){
    block(tx+dx-1,tx+dx+1,9,10,tz+dz,tz+dz,chalk);
    block(tx+dx,tx+dx,11,23,tz+dz,tz+dz,chalk);
    put(tx+dx,15,tz+dz,cobalt);put(tx+dx,22,tz+dz,gold);
  }
  for(const side of [-3,3]){
    block(tx-3,tx+3,16,16,tz+side,tz+side,brick);
    block(tx+side,tx+side,16,16,tz-3,tz+3,brick);
  }
  block(tx-4,tx+4,17,17,tz-4,tz+4,patina);
  block(tx-3,tx+3,23,23,tz-3,tz+3,wood);
  for(let y=24;y<=30;y++){
    const r=[5,4,3,3,2,1,1][y-24];
    block(tx-r,tx+r,y,y,tz-r,tz+r,y===24?indigo:y===28?gold:copper);
  }
  block(tx,tx,31,33,tz,tz,gold);put(tx,32,tz+1,silk);
  block(tx,tx,20,22,tz,tz,gold);block(tx-1,tx+1,19,20,tz-1,tz+1,copper);put(tx,18,tz,gold);
  bridge(22,-9,30,-13,3,3);
  for(const x of [29,37])for(let i=0;i<5;i++)put(x,15-i,-11,silk);

  // The parterre has a raised perimeter walk and four sunken beds around a
  // single reflecting pool. A lower overflow gives the eastern court its own lip.
  island(25,6,9,6,0,11,104,(x,z,r)=>{
    const dx=x-25,dz=z-6;
    if(Math.abs(dx)<=3&&Math.abs(dz)<=1)return [0,pool];
    if(dx===0||Math.abs(dz)===2||Math.abs(dx)===5||r>.86)return [0,path];
    return [0,Math.abs(dx)>5?green:flowers];
  });
  bridge(15,8,19,7,-2,2);bridge(24,-6,25,1,3,-3);
  for(const x of [19,31])for(const z of [4,8])cypress(x,0,z,4);
  // The narrow rill continues right through the balustrade to the mill.
  for(let z=7;z<=11;z++){put(25,0,z,pool);put(24,0,z,z>=9?pool:trim);}
  fall(24,0,11,9,2);
  for(const x of [19,22]){
    block(x,x,-4,-3,7,10,wood);
    for(let i=0;i<4;i++)put(x,-7+i,7+i,trim);
  }
  block(19,22,-4,-3,10,10,wood);block(21,21,-4,-4,11,12,indigo);

  // The remote hills have distinct profiles and leave sky between the island
  // chains. Their orchards and ruins give a scale even beyond the aqueduct.
  island(-47,-26,7,5,6,9,131);island(48,-26,9,6,8,12,157);
  island(16,-37,8,4,9,10,139);island(-34,-38,6,4,10,8,167);
  bridge(-37,-15,-44,-23,3,3);bridge(39,-18,44,-23,5,3);
  bridge(7,-31,13,-36,7,2);
  for(const [x,y,z,h] of [[-51,6,-27,7],[-44,6,-28,5],[-36,10,-38,7],
    [-32,10,-39,5],[14,9,-37,5],[19,9,-38,7],[51,8,-27,7],[45,8,-29,6]])cypress(x,y,z,h);
  cherry(47,8,-24,.7);
  // The fruit grove wraps the edge below the eastern hillside. Low trees
  // preserve the clock silhouette as it passes in front of the distant island.
  for(const [x,z] of [[45,-23],[50,-23],[52,-25],[-47,-24],[-51,-25]]){
    const y=x>0?8:6;
    put(x,y+1,z,wood);put(x,y+2,z,wood);
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      put(x+dx,y+3,z+dz,noise(x+dx,1,z+dz)>.76?copper:leaves);
      if(Math.abs(dx)+Math.abs(dz)<2)put(x+dx,y+4,z+dz,lightLeaves);
    }
  }
  // A ruined pair of gates on the far ridge is visible through the belfry.
  arcade(42,-29,true,2,5,9,2,1,chalk);
  for(const [x,y,z] of [[-46,6,-24],[-32,10,-37],[53,8,-27],[13,9,-36]]){
    put(x,y,z,flowers);put(x+1,y,z,flowers);
  }
  // Paired hill towns rise *behind* the water gardens. Their bridges are
  // high enough that the open arches read against the sky instead of rock.
  island(-45,-37,11,7,10,11,186,(x,z,r)=>[z<-37?13:z<-34?12:10,r>.83?green:path]);
  island(34,-39,10,6,11,13,197,(x,z,r)=>[z<-38?13:11,r>.78?green:path]);
  for(const [x,y,z,half,roof,alongX] of gardenVillas) villa(x,y,z,half,gardenStone[roof],alongX);
  // A stair and two short lateral galleries carry the upper walk down onto
  // each roof terrace rather than ending over empty space.
  arcade(-40,-34,true,3,7,9,3,2,chalk);
  for(let x=-40;x<=-19;x++){
    block(x,x,17,17,-34,-32,trim);
    put(x,18,-34,patina);put(x,18,-32,patina);
  }
  for(const x of [-40,-33,-26,-19]){
    block(x,x,5,9,-34,-33,brick);
    put(x,18,-32,chalk);
  }
  terraceStair(-39,17,-33,9,1);terraceStair(-20,17,-33,12,1);
  // The eastern viaduct has tall uprights and a thinner parapet; it frames
  // the cloud gap between the dome and the public clock.
  arcade(9,-36,true,3,7,8,3,2,chalk);
  for(let x=9;x<=30;x++){
    block(x,x,16,16,-36,-34,path);put(x,17,-36,trim);
    if((x-9)%3===0)put(x,17,-34,cobalt);
  }
  terraceStair(29,16,-35,9,1);terraceStair(10,16,-35,12,1);
  for(const [x,y,z,h] of [[-52,11,-34,5],[-42,13,-39,6],[28,13,-40,5],[42,11,-37,5]])
    cypress(x,y,z,h);

  // An amber citrus tree grows through the domed winter garden. Through the
  // axial portal its trunk is silhouetted over an octagonal turquoise basin.
  for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++){
    const r=Math.hypot(x,z);if(r>3.4)continue;
    put(cx+x,13,cz+z,r>2.5?cobalt:pool);
  }
  block(cx,cx,14,17,cz,cz,wood);
  for(const [dx,dz,dy] of [[-2,0,0],[2,0,1],[-1,1,2],[1,-1,2]]){
    put(cx+Math.sign(dx),16+dy,cz+Math.sign(dz),wood);
    for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++){
      if(x*x/5+y*y+z*z*.7>1.3)continue;
      const k=noise(cx+x+dx,dy+y,cz+dz+z);
      put(cx+dx+x,17+dy+y,cz+dz+z,k>.79?gold:y>0?lightLeaves:leaves);
    }
  }
  for(const [x,y,z,len] of [[-31,-8,7,3],[-46,2,-22,3],[37,0,-10,5],[49,2,-22,4],[1,-2,-32,3]]){
    for(let j=0;j<len;j++){put(x,y-j,z,slate);if(j<2)put(x+1,y-j,z,brick);}
  }
}

function dressPalaceGardens({detail,noise,gardenBed}){
  const {gold,chalk,trim,cobalt,copper,wood,patina,cascade,leaves,lightLeaves,
    blush,petals,rose,lamp,lilac,lavender,silk}=gardenStone;
  // A quarter-block compass rose is suspended above the roofline. Its broken
  // skyline reads against sky, while the needle and ecliptic cross in depth.
  const crown=detail(-6,37,-30);
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
    const r=Math.hypot(i,j);
    if(r>5.2&&r<6.7)crown(i,i,j+6,j+6,-1,0,gold);
    if(Math.abs(j-.40*i)<.72&&r<7.4)crown(i,i,j+6,j+6,0,1,copper);
  }
  crown(-1,0,2,15,-1,0,gold);crown(-1,0,5,7,0,2,lamp);
  // Narrow arc lamps repeat at pedestrian scale along the broad palace face.
  for(let x=-21;x<=9;x+=3){
    const d=detail(x,12,-19);
    d(-1,0,0,4,-1,0,chalk);d(-6,6,3,3,0,0,trim);
    if((x+21)%6===0){d(-2,1,4,4,-2,1,cobalt);d(-1,0,5,7,-1,0,lamp);d(-2,1,8,8,-2,1,gold);}
  }
  for(const x of [-12,0]){
    const d=detail(x,12,-23);
    d(-3,2,5,18,1,2,cobalt);d(-2,1,4,4,1,2,cobalt);
    for(let j=-2;j<=2;j++){const w=2-Math.abs(j);d(-w,w,11+j,11+j,3,3,gold);}
    d(-3,2,17,17,3,3,gold);
  }
  // Copper glazing bars cross the planted orangery. One bay is open at each
  // end, revealing the trellis instead of an opaque rectangular facade.
  for(const z of [-16,-12,-8]){
    const d=detail(-31,3,z);
    for(let x=-22;x<=22;x++){
      const h=15+Math.round(17*Math.sqrt(Math.max(0,1-(x/24)**2)));
      d(x,x,h,h+1,1,2,copper);
    }
    d(-22,-21,4,16,1,2,patina);d(21,22,4,16,1,2,patina);
    if(z===-8){
      d(-21,21,13,13,1,1,patina);
      for(const x of [-17,-10,10,17])d(x,x,1,24,1,1,patina);
      d(-2,1,28,29,2,3,gold);
    }
  }
  // A quarter-block weave gives both standards an asymmetric forked hem.
  // An enamel clock hangs between the lower pillars. The block-depth rim,
  // enamel and gilt batons are separate surfaces seen from both balconies.
  const clock=detail(33,11,-12);
  for(let j=-11;j<=11;j++)for(let i=-11;i<=11;i++){
    const r=Math.hypot(i,j);if(r>11.4)continue;
    const spoke=Math.abs(Math.sin(6*Math.atan2(j,i)))*r;
    clock(i,i,j+1,j+1,-1,r>9.7?2:0,r>9.7?copper:r>7.7&&spoke<1.2?gold:cobalt);
  }
  clock(-1,0,10,18,-2,-1,wood);clock(0,0,1,8,1,2,gold);
  for(let j=0;j<6;j++)clock(j,j+1,1-j,1-j,1,2,chalk);
  clock(-1,1,0,2,2,3,lamp);
  for(const x of [29,37]){
    const d=detail(x,11,-11);d(-4,3,18,18,-2,2,gold);
    for(let j=-4;j<=17;j++){
      const fold=Math.round(Math.sin((j+3)*.36));
      const w=j<0?1:3;
      d(-w,w,j,j,2+fold,2+fold,silk);
      if(j>=0)d(-3,-3,j,j,2+fold,2+fold,trim);
      if(j>5&&j<12){const a=3-Math.abs(j-9);if(a>=0)d(-a,a,j,j,3+fold,3+fold,gold);}
    }
  }
  // The east gardens are edged in quarter-block box and roses. Identical
  // paired beds, urns and slender water jets distinguish them from the wild groves.
  for(const x of [21,29])for(const z of [3,9]){
    const d=detail(x,0,z);
    for(const side of [-1,1]){
      d(-6,6,0,1,side*3,side*3,leaves);d(side*6,side*6,0,1,-3,3,lightLeaves);
    }
    for(let i=0;i<5;i++)d(-4+i*2,-3+i*2,1,2,-1,0,i%2?blush:rose);
  }
  const fountain=detail(25,0,6);
  fountain(-2,2,0,1,-2,2,trim);fountain(-1,1,2,4,-1,1,cobalt);
  fountain(-4,4,5,5,-3,3,trim);fountain(-1,0,6,8,-1,0,gold);
  for(const [dx,dz] of [[1,0],[-1,0],[0,-1],[0,1]]){
    for(let i=0;i<=8;i++){
      const y=Math.round(8+1.35*i-.30*i*i);
      if(y>=0)fountain(dx*i,dx*i,y,y,dz*i,dz*i,cascade);
    }
  }
  for(const [i,[x,y,z]] of [[-34,-1,4],[-27,-1,4],[-32,-2,6],[-28,-2,6],
    [-35,3,-9],[-23,3,-10],[18,0,6],[32,0,6],[-18,12,-20],[5,12,-20],
    [43,8,-24],[-48,6,-24],[34,6,-9]].entries())gardenBed(x,y,z,i+34);
  // Specimen box cones, blossom fans and meandering rows of irises fill
  // separate beds. Grow in small clumps so there is lawn between colours.
  for(const [cx,y,cz,rows,colour] of [[-30,-1,3,3,lavender],[-30,-2,6,3,lilac],
    [21,0,2,2,rose],[29,0,9,2,blush],[-15,12,-23,2,petals],[4,12,-23,2,lilac]]){
    for(const side of [-1,1])for(let row=0;row<rows;row++){
      const d=detail(cx+side*(2+row),y,cz);
      for(let j=-3;j<=3;j+=2){
        const k=Math.round(2*Math.sin(j+row));
        d(k,k,0,3,j,j,leaves);d(k-1,k+1,3,4,j,j,colour);d(k,k,5,5,j,j,chalk);
      }
    }
  }
  for(const [x,y,z] of [[-36,-1,4],[-24,-1,4],[20,0,5],[30,0,5],[-19,12,-24],[7,12,-24]]){
    const d=detail(x,y,z);
    d(-2,1,0,0,-2,1,trim);d(-1,0,1,2,-1,0,copper);d(-2,1,3,4,-2,1,trim);
    d(-1,0,5,7,-1,0,wood);d(-2,1,7,9,-2,1,leaves);d(-1,0,10,12,-1,0,lightLeaves);
  }
  // Repeating narrow furrows let the lavender terraces read at landscape
  // scale. Roots follow the exact stepped lawn profile, including the front lip.
  for(let x=-35;x<=-25;x+=2)for(let z=2;z<=9;z++){
    if(Math.abs(x+30)>4 && z>8)continue;
    const y=-3+(z<=7?1:0)+(z<=4?1:0);
    const d=detail(x,y,z);
    d(-1,0,0,1,-2,1,leaves);
    for(let k=-2;k<=1;k++){
      const h=2+Math.floor(2*noise(x,k,z));
      d(0,0,2,h,k,k,(x+z)%3?lavender:lilac);
    }
  }
  // Casements, window boxes and rolled awnings give the hillside houses a
  // human scale next to the very large palace drum.
  for(const [x,y,z,w,,alongX] of gardenVillas){
    const d=detail(x,y,z);
    function facade(u0,u1,h0,h1,v0,v1,mat){
      if(alongX)d(u0,u1,h0,h1,v0,v1,mat);
      else d(v0,v1,h0,h1,u0,u1,mat);
    }
    for(const u of [-w*2,w*2]){
      facade(u-2,u+2,4,10,10,10,cobalt);
      facade(u,u,4,10,11,11,trim);facade(u-2,u+2,7,7,11,11,trim);
      facade(u-3,u+3,3,3,10,12,copper);facade(u-2,u+2,4,4,12,12,leaves);
      facade(u-3,u+3,12,12,10,12,patina);facade(u-3,u+3,11,11,13,13,patina);
    }
  }
  // Long wisteria racemes hang free of the west terrace lip and across the
  // aqueduct spandrels. Leave the spans themselves open to the sky.
  for(const [x,y,z,n] of [[-33,0,3,6],[-29,-1,7,7],[-32,8,-16,5],[-20,8,-16,5],
    [20,0,10,4],[29,0,10,5],[-17,12,-19,4]]){
    const d=detail(x,y,z);
    for(let k=0;k<n;k++){
      const u=k*2-5,len=4+Math.floor(8*noise(x,k,z)),offset=k%2;
      for(let j=0;j<len;j++){
        const w=j>2&&j<len-2?1:0;
        d(u-w,u+w,-j,-j,2+offset,2+offset,j<3?leaves:j%3===0?lilac:lavender);
      }
    }
  }
}

// A separate half-block lattice can rotate without rebaking the landscape.
// The same volume supplies the visible paddles, their shadows and mirror rays.
function createGardenWheel(T){
  const {copper,trim,gold,indigo}=gardenStone;
  const size=19,depth=7,data=new Uint8Array(size*size*depth);
  for(let k=0;k<depth;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=(i-9)*.5,y=(j-9)*.5,z=Math.abs((k-3)*.5),radius=Math.hypot(x,y);
    const angle=Math.atan2(y,x);
    function distanceToSpoke(count){
      const step=2*Math.PI/count,nearest=Math.round(angle/step)*step;
      return radius*Math.abs(Math.sin(angle-nearest));
    }
    let m=0;
    if(z===1 && radius>=3.05 && radius<=3.85)m=copper;
    if(z===.5 && radius<3.55 && distanceToSpoke(6)<.34)m=trim;
    if(z<=1.0 && radius>=3.40 && radius<=4.45 && distanceToSpoke(10)<.32)m=z===1?trim:copper;
    if(radius<.95 && z<=1.05)m=z===1?gold:copper;
    if(radius<.46)m=z===1.5?gold:indigo;
    data[i+size*(j+size*k)]=m;
  }
  const tex=new T.Data3DTexture(data,size,size,depth);
  tex.format=T.RedFormat;tex.unpackAlignment=1;tex.needsUpdate=true;
  return tex;
}
