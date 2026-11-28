'use strict';

// Both the irradiance integrator and the camera shader intersect these same
// blocks, including the quarter-block lattice inside planted and carved tiles.
const gardenRayScene = `
    struct Hit {float t; vec3 n; ivec3 cell; int mat; int variation; float growth;};
    vec3 safeDir(vec3 d){return mix(d,mix(vec3(-.000001),vec3(.000001),step(vec3(0),d)),lessThan(abs(d),vec3(.000001)));}
    vec3 firstAxis(vec3 v){return v.x<=v.y&&v.x<=v.z?vec3(1,0,0):v.y<=v.z?vec3(0,1,0):vec3(0,0,1);}
    vec3 lastAxis(vec3 v){return firstAxis(-v);}
    vec2 box(vec3 ro,vec3 inv,vec3 a,vec3 b,out vec3 normal){
      vec3 p=(a-ro)*inv,q=(b-ro)*inv,near=min(p,q),far=max(p,q);
      normal=-sign(inv)*lastAxis(near);
      return vec2(max(max(near.x,near.y),near.z),min(min(far.x,far.y),far.z));
    }
    Hit miss(){return Hit(1e4,vec3(0),ivec3(0),0,0,1.);}
    bool water(int m){return m==15||m==16;}
    Hit detailHit(vec3 ro,vec3 rd,vec3 inv,float entry,vec3 normal,ivec3 cell,int page,bool secondary){
      ivec3 offset=4*ivec3(page%16,(page/16)%16,page/256);
      vec3 base=low+vec3(cell);
      float t=entry;
      for(int i=0;i<13;i++){
        vec3 p=(ro+rd*t-base)*4.;
        ivec3 sub=ivec3(floor(p));
        if(any(lessThan(sub,ivec3(0)))||any(greaterThan(sub,ivec3(3))))break;
        int m=int(texelFetch(micro,offset+sub,0).r*255.+.5);
        if(m>0 && !(secondary&&water(m)))return Hit(t,normal,cell,m,(cell.x+cell.z)%4,-.25);
        vec3 stepT=(floor(p)+step(vec3(0),inv)-p)*inv*.25;
        vec3 side=firstAxis(stepT);t+=max(.00001,dot(stepT,side))+.0004;normal=-sign(inv)*side;
      }
      return miss();
    }
    // Clip to the swept bounds in world space before entering the moving
    // lattice. Distances are in world units, so wheel and terrain hits compete.
    vec3 wheelLocal(vec3 d){
      float phase=.62*age,c=cos(phase),s=sin(phase);
      return vec3(c*d.x-s*d.y,s*d.x+c*d.y,d.z);
    }
    vec3 wheelWorldNormal(vec3 n){
      float phase=.62*age,c=cos(phase),s=sin(phase);
      return vec3(c*n.x+s*n.y,-s*n.x+c*n.y,n.z);
    }
    Hit mill(vec3 ro,vec3 rd,vec3 inv){
      if(front<130.)return miss();
      vec3 n,r=ro-wheelCentre;
      vec2 bound=box(r,inv,vec3(-4.85,-4.85,-1.75),vec3(4.85,4.85,1.75),n);
      if(bound.y<=max(0.,bound.x))return miss();
      vec3 dim=vec3(textureSize(wheel,0)),halfSize=dim*.25;
      vec3 o=wheelLocal(r)+halfSize,d=wheelLocal(rd),reciprocal=1./safeDir(d);
      vec2 span=box(o,reciprocal,vec3(0),halfSize*2.,n);
      float t=max(.0,span.x)+.0004;
      for(int i=0;i<48;i++){
        if(t>=span.y)break;
        vec3 p=(o+t*d)*2.;ivec3 cell=ivec3(floor(p));
        if(any(lessThan(cell,ivec3(0)))||any(greaterThanEqual(cell,ivec3(dim))))break;
        int mat=int(texelFetch(wheel,cell,0).r*255.+.5);
        if(mat!=0 && (front>164. || 130.+length(p.xy-dim.xy*.5)*3.6<=front))
          return Hit(t,wheelWorldNormal(n),ivec3(-1),mat,(cell.x+cell.y)%4,1.);
        vec3 travel=(floor(p)+step(vec3(0),reciprocal)-p)*reciprocal*.5;
        vec3 side=firstAxis(travel);t+=max(.00001,dot(travel,side))+.0004;n=-sign(reciprocal)*side;
      }
      return miss();
    }
    Hit trace(vec3 ro,vec3 rd,bool secondary){
      vec3 inv=1./safeDir(rd),n,absolute=sign(inv);
      vec2 clip=box(ro,inv,low,low+extent,n);
      Hit rotating=mill(ro,rd,inv);
      clip.y=min(clip.y,rotating.t);
      float t=max(clip.x,0.)+.0004;
      for(int it=0;it<256;it++){
        if(t>=clip.y)break;
        vec3 p=ro+rd*t-low;ivec3 i=ivec3(floor(p));
        if(any(lessThan(i,ivec3(0)))||any(greaterThanEqual(i,ivec3(extent))))break;
        ivec3 br=i/4;
        float earliest=texelFetch(bricks,br,0).r*255.;
        float stride=4.;
        if(earliest<254. && earliest<=front+.01){
          stride=1.;
          ivec4 voxel=ivec4(floor(texelFetch(blocks,i,0)*255.+.5));
          if(voxel.r==250 && float(voxel.g)+4.<=front){
            Hit d=detailHit(ro,rd,inv,t,n,i,voxel.b+voxel.a*256,secondary);
            if(d.mat!=0){if(d.t<rotating.t)return d;return rotating;}
          }else if(voxel.r>0 && voxel.r!=250 && !(secondary&&water(voxel.r)) && float(voxel.g)<=front){
            float g=voxel.g==0?1.:clamp((front-float(voxel.g))/9.,0.,1.);
            if(g>.998)return Hit(t,n,i,voxel.r,voxel.a,g);
            if(g>.002){
              vec3 a=low+vec3(i),b=a+1.;int axis=voxel.b/2;
              if(voxel.b%2==0)b[axis]=a[axis]+g;else a[axis]=b[axis]-g;
              vec3 normal;vec2 span=box(ro,inv,a,b,normal);
              if(span.y>max(.0001,span.x) && span.x<rotating.t)return Hit(max(.0001,span.x),normal,i,voxel.r,voxel.a,g);
            }
          }
        }
        vec3 wall=(floor(p/stride)+step(vec3(0),absolute))*stride;
        vec3 travel=(wall-p)*inv;vec3 side=firstAxis(travel);
        t+=max(.00001,dot(travel,side))+.0004;n=-absolute*side;
      }
      return rotating;
    }
    vec2 projectFace(vec3 p,vec3 n){
      return abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy;
    }
    vec3 tileAt(Hit h,vec3 p,float footprint){
      vec2 uv=h.cell.x<0?fract(projectFace(wheelLocal(p-wheelCentre)*2.+.5,wheelLocal(h.n))):fract(projectFace(p-low,h.n));
      float layer=float((h.mat*2+(h.n.y>.5?0:1))*4+h.variation);
      vec3 colour=textureLod(tiles,vec3(uv,layer),clamp(log2(max(1.,footprint*18.)),0.,4.)).rgb;
      if(h.mat==27 && h.n.z>.8 && abs(p.z+11.75)<.10){
        vec2 face=p.xy-vec2(33.125,11.875);
        float tick=floor(age+.0001)*.10472,arm=dot(face,vec2(sin(tick),cos(tick)));
        float crossArm=abs(dot(face,vec2(cos(tick),-sin(tick))));
        if(arm>-.35 && arm<2.04)colour=mix(colour,vec3(.98,.58,.42),1.-smoothstep(.038,.07+footprint*.4,crossArm));
      }
      return colour;
    }
    // Layered, stair-stepped cloud banks live at fixed directions in the sky.
    // The same sky function is also seen by the secondary rays above the pools.
    float puff(vec2 p,vec2 c,vec2 radius){return (1.-length((p-c)/radius))*min(radius.x,radius.y);}
    float cloud(vec2 sky,vec2 center,float scale){
      vec2 p=(sky-center)/scale;
      p=floor(p*166.+.5)/166.;
      float d=puff(p,vec2(-.13,.011),vec2(.16,.031));
      d=max(d,puff(p,vec2(-.055,.040),vec2(.075,.067)));
      d=max(d,puff(p,vec2(.016,.068),vec2(.078,.095)));
      d=max(d,puff(p,vec2(.102,.035),vec2(.082,.055)));
      d=max(d,puff(p,vec2(.178,.008),vec2(.12,.029)));
      return min(d,p.y+.018+.008*step(0.,p.x))*scale;
    }
    // Far airborne terraces and pencil cypresses sit behind the hero island.
    float terrace(vec2 s,vec2 center,float k){
      vec2 p=floor((s-center)/k*210.)/210.;float x=p.x;
      float roof=.009+.006*cos(x*57.)+.009*step(.4,cos(x*87.+1.));
      roof+=.020*step(abs(x+.052),.030)+.017*step(abs(x+.050),.017);
      roof+=.035*step(abs(x-.038),.013)+.019*step(abs(x-.038),.006);
      float base=-.016-.065*(1.-min(1.,abs(x)*8.))-.015*max(0.,cos(x*115.));
      return smoothstep(-.003,.002,min(.124-abs(x),min(roof-p.y,p.y-base)));
    }
    vec3 skyColour(vec3 d,float lit){
      float ang=atan(d.x,-d.z),alt=d.y/max(.2,length(d.xz));
      vec2 s=vec2(ang,alt);
      vec3 top=mix(vec3(.48,.77,.88),vec3(.43,.68,.84),lit);
      vec3 horizon=mix(vec3(.88,.941,.90),vec3(1.,.87,.70),lit);
      vec3 below=mix(vec3(.59,.80,.88),vec3(.66,.78,.88),lit);
      vec3 col=mix(mix(horizon,below,smoothstep(.22,.69,-alt)),top,smoothstep(-.24,.10,alt));
      float ridge=max(terrace(s,vec2(-.72,-.25),1.),terrace(s,vec2(.26,-.29),.79));
      ridge=max(ridge,terrace(s,vec2(-.98,-.33),.62));
      col=mix(col,mix(vec3(.58,.76,.79),vec3(.73,.72,.77),lit),ridge*.34);
      float drift=.0009*(age-9.);
      float c0=cloud(s,vec2(-.76+drift,-.155),.66);
      float c1=cloud(s,vec2(.30+drift,-.12),.70);
      float c2=cloud(s,vec2(-.99+drift,-.40),.80);
      float c3=cloud(s,vec2(.49+drift,-.39),.75);
      float c4=cloud(s,vec2(-.30+drift,.10),.47);
      float clouds=max(max(c0,c1),max(max(c2,c3),c4));
      vec3 cream=mix(vec3(.97,.98,.934),vec3(1.,.933,.798),lit);
      col=mix(col,cream,smoothstep(-.001,.002,clouds)*.92);
      float shelf=max(cloud(s,vec2(-.78+drift,-.170),.55),cloud(s,vec2(.37+drift,-.135),.51));
      col=mix(col,mix(vec3(.81,.89,.88),vec3(.89,.82,.78),lit),smoothstep(0.,.003,min(clouds,shelf))*.57);
      float warm=pow(max(0.,dot(d,normalize(vec3(-.76,.14,-.8)))),9.);
      float strands=.5+.5*cos(17.*ang-7.*alt+1.4*sin(9.*ang-4.*alt));
      col+=vec3(.042,.029,.014)*lit*warm*strands;
      return col+vec3(.067,.025,0.)*warm*lit;
    }
`;

// All transport below is in linear RGB. The hand-painted tiles and the sky
// plate are sRGB assets. The solar term is incident irradiance divided by pi.
const gardenLightTransport = `
  const vec3 sunlight=vec3(2.46,1.73,1.10);
  const float waterIOR=1.333, pi=3.14159265;
  vec3 linearRGB(vec3 s){
    return mix(s/12.92,pow((s+.055)/1.055,vec3(2.4)),step(vec3(.04045),s));
  }
  vec3 displayRGB(vec3 L){
    // A luminance shoulder retains the painted hue of sunlit limestone.
    float y=dot(L,vec3(.2126,.7152,.0722));
    L=max(L,vec3(0.))/(1.+.70*max(0.,y-.61));
    return mix(12.92*L,1.055*pow(L,vec3(1./2.4))-.055,step(vec3(.0031308),L));
  }
  vec3 skyLight(vec3 dir){
    return linearRGB(skyColour(dir,1.))*mix(.50,1.02,smoothstep(-.78,.52,dir.y));
  }
  vec3 emitted(int mat){return mat==22?vec3(4.0,2.04,.54):vec3(0.);}
  vec3 diffuseColour(Hit h,vec3 p,float px){
    vec3 colour=linearRGB(tileAt(h,p,px));
    return (h.mat==14?.19:h.mat==26?.61:.96)*colour;
  }
  vec3 frameDirection(vec3 n,vec3 v){
    vec3 axis=abs(n.y)<.96?vec3(0,1,0):vec3(1,0,0);
    vec3 x=normalize(cross(axis,n));return x*v.x+cross(n,x)*v.y+n*v.z;
  }
  vec3 hemisphere(vec3 normal,vec2 u){
    float r=sqrt(u.x),a=2.*pi*u.y;
    return frameDirection(normal,vec3(r*cos(a),r*sin(a),sqrt(1.-u.x)));
  }
  vec3 cone(vec3 axis,vec2 disk,float spread){
    return normalize(frameDirection(axis,vec3(disk*spread,1.)));
  }
  float dielectricFresnel(float cosIn,float eta){
    float c=clamp(cosIn,0.,1.),s2=eta*eta*(1.-c*c);
    if(s2>=1.)return 1.;
    float t=sqrt(1.-s2);
    vec2 R=vec2((eta*c-t)/(eta*c+t),(c-eta*t)/(c+eta*t));
    return dot(R,R)*.5;
  }
  // Entrained air forms moving, aerated ribbons within the falling sheets.
  float bubbles(vec3 p,vec3 face){
    float across=abs(face.x)>.5?p.z:p.x;
    float down=p.y+2.8*age;
    float ribbon=sin(across*5.2+.62*sin(.73*down))+.38*sin(across*11.3+.85*sin(1.6*down));
    return smoothstep(-.65,.94,ribbon);
  }
  vec3 transparency(int material,float distance,float air){
    vec3 extinction=material==16?vec3(.98,.51,.37)*mix(.38,1.75,air):vec3(.68,.19,.10);
    return exp(-extinction*distance);
  }
  // Find the actual far interface of contiguous water, including subvoxel
  // tiles. At the interface n points back into the water.
  Hit leaveWater(vec3 ro,vec3 rd){
    vec3 inv=1./safeDir(rd),n=-rd;
    float t=.0005;
    for(int stepNo=0;stepNo<96;stepNo++){
      vec3 p=ro+t*rd-low;ivec3 i=ivec3(floor(p));
      if(any(lessThan(i,ivec3(0)))||any(greaterThanEqual(i,ivec3(extent))))
        return Hit(t,n,i,0,0,1.);
      ivec4 v=ivec4(texelFetch(blocks,i,0)*255.+.5);
      float scale=1.;int m=v.r;
      if(m==250){
        int page=v.b+256*v.a;
        ivec3 origin=4*ivec3(page%16,(page/16)%16,page/256);
        m=int(texelFetch(micro,origin+ivec3(floor(fract(p)*4.)),0).r*255.+.5);
        scale=.25;
      }
      if(!water(m))return Hit(t,n,i,m,scale<1.?(i.x+i.z)%4:v.a,scale<1.?-.25:1.);
      vec3 timeToFace=((floor(p/scale)+step(vec3(0),inv))*scale-p)*inv;
      vec3 side=firstAxis(timeToFace);n=-sign(inv)*side;
      t+=max(.00001,dot(timeToFace,side))+.0004;
    }
    return miss();
  }
  // Follow transmission through the medium. A hit is relative to the new
  // origin. Both attenuation and refraction use distance in world units.
  Hit transmitted(vec3 p,Hit entry,vec3 normal,vec3 incident,
                  out vec3 ro,out vec3 rd,out vec3 attenuation,out vec3 scatter){
    ro=p-entry.n*.003;rd=refract(incident,normal,1./waterIOR);
    attenuation=vec3(1.);scatter=vec3(0.);
    for(int internal=0;internal<3;internal++){
      Hit exitHit=leaveWater(ro,rd);
      vec3 segment=transparency(entry.mat,exitHit.t,entry.mat==16?bubbles(p,entry.n):0.);
      scatter+=attenuation*(1.-segment);
      attenuation*=segment;
      if(exitHit.mat!=0 || exitHit.t>999.)return exitHit;
      vec3 edge=ro+rd*exitHit.t,air=refract(rd,exitHit.n,waterIOR);
      if(dot(air,air)>.1){
        attenuation*=1.-dielectricFresnel(-dot(rd,exitHit.n),waterIOR);
        rd=air;ro=edge-exitHit.n*.003;
        return trace(ro,rd,true);
      }
      rd=reflect(rd,exitHit.n);ro=edge+exitHit.n*.003;
    }
    attenuation=vec3(0.);return miss();
  }
  // Shadow rays aimed at the sun also measure the optical depth of intervening water.
  vec3 sunVisibility(vec3 ro,vec3 dir){
    Hit blocker=trace(ro,dir,false);
    if(blocker.mat==0)return vec3(1.);
    if(!water(blocker.mat))return vec3(0.);
    vec3 inside=blocker.t<.002?ro:ro+dir*blocker.t-blocker.n*.003;
    Hit exitHit=leaveWater(inside,dir);
    if(exitHit.mat!=0||exitHit.t>999.)return vec3(0.);
    Hit beyond=trace(inside+dir*exitHit.t-exitHit.n*.003,dir,true);
    return beyond.mat==0?transparency(blocker.mat,exitHit.t,.5):vec3(0.);
  }
  vec3 directSun(vec3 ro,vec3 n,vec3 dir){
    float cosine=max(0.,dot(n,dir));
    if(cosine<.0001)return vec3(0.);
    return sunlight*cosine*sunVisibility(ro,dir);
  }
`;

// Produce a compact surface atlas from the actual voxel textures. A coarse
// face has 4×4 irradiance samples, a quarter-block face 2×2. Faces between
// opaque cells never need storage. Submerged faces are reachable by refraction.
function createGardenLightAtlas(T,garden) {
  const {data:cells,width,height,depth}=garden.cells.image;
  const micro=garden.micro.image.data, volume=width*height*depth;
  const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  const index=(x,y,z)=>x+width*(y+height*z);
  const pageOf=i=>cells[4*i+2]+256*cells[4*i+3];
  const microMaterial=(page,sx,sy,sz)=>micro[4*(page%16)+sx+64*(4*((page>>4)%16)+sy+64*(4*(page>>8)+sz))];
  const solid=m=>m!==0&&m!==15&&m!==16;
  const within=(x,y,z)=>x>=0&&x<width&&y>=0&&y<height&&z>=0&&z<depth;
  function atQuarter(x,y,z){
    const i=x>>2,j=y>>2,k=z>>2;
    if(!within(i,j,k))return 0;
    const id=index(i,j,k),mat=cells[4*id];
    return mat===250?microMaterial(pageOf(id),x&3,y&3,z&3):mat;
  }
  // Four face addresses per texel keep both atlas dimensions within the
  // WebGL 2 minimum maximum texture size even for the expanded palace.
  const pageCount=garden.micro.image.depth/4*256, lookupWidth=1024;
  const lookupHeight=Math.ceil(6*(volume+pageCount*64)/(4*lookupWidth));
  const lookup=new Uint32Array(4*lookupWidth*lookupHeight),samples=[];
  const low=garden.origin.toArray();
  function face(base,side,cx,cy,cz,scale,n){
    const [nx,ny,nz]=normals[side];
    lookup[base*6+side]=1+samples.length/4;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=(i+.5)/n-.5,v=(j+.5)/n-.5;
      samples.push(cx+scale*(nx*.5+(nx?0:u)),cy+scale*(ny*.5+(ny?0:v)),
        cz+scale*(nz*.5+(nx?u:ny?v:0)),side+1);
    }
  }
  for(let z=0;z<depth;z++)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const id=index(x,y,z),m=cells[id*4];
    if(!solid(m))continue;
    const bx=x+low[0],by=y+low[1],bz=z+low[2];
    if(m===250){
      const page=pageOf(id);
      for(let k=0;k<4;k++)for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        if(!solid(microMaterial(page,i,j,k)))continue;
        for(let side=0;side<6;side++){
          const [dx,dy,dz]=normals[side];
          if(solid(atQuarter(4*x+i+dx,4*y+j+dy,4*z+k+dz)))continue;
          const base=volume+64*page+i+4*(j+4*k);
          face(base,side,bx+(i+.5)*.25,by+(j+.5)*.25,bz+(k+.5)*.25,.25,2);
        }
      }
    }else{
      for(let side=0;side<6;side++){
        const [dx,dy,dz]=normals[side],a=x+dx,b=y+dy,c=z+dz;
        const neighbor=within(a,b,c)?cells[4*index(a,b,c)]:0;
        if(!solid(neighbor)||neighbor===250)face(id,side,bx+.5,by+.5,bz+.5,1,4);
      }
    }
  }
  const atlasWidth=512,atlasHeight=Math.ceil(samples.length/(4*atlasWidth));
  const descriptors=new Float32Array(4*atlasWidth*atlasHeight);descriptors.set(samples);
  function dataTexture(data,w,h,format,type){
    const texture=new T.DataTexture(data,w,h,format,type);
    texture.needsUpdate=true;return texture;
  }
  return {
    width:atlasWidth,height:atlasHeight,
    points:dataTexture(descriptors,atlasWidth,atlasHeight,T.RGBAFormat,T.FloatType),
    lookup:dataTexture(lookup,lookupWidth,lookupHeight,T.RGBAIntegerFormat,T.UnsignedIntType)
  };
}

// Freeze only view-independent diffuse transport in world space. The camera
// still traces the sun, glossy reflection and the air/water interfaces per frame.
function createGardenIrradiance(T,renderer,garden,uniforms){
  const atlas=createGardenLightAtlas(T,garden);
  const target=new T.WebGLRenderTarget(atlas.width,atlas.height,{
    type:T.UnsignedByteType, minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false
  });
  const count=96;
  const sequence=new Float32Array(count*3*4);
  function radicalInverse(i,base){
    let value=0,weight=1/base;
    while(i){value+=(i%base)*weight;i=Math.floor(i/base);weight/=base;}
    return value;
  }
  const bases=[2,3,5,7,11,13,17,19,23,29,31,37];
  for(let i=0;i<count;i++)for(let k=0;k<12;k++){
    sequence[4*(i+count*(k>>2))+(k&3)]=k===0?(i+.5)/count:radicalInverse(i+1,bases[k-1]);
  }
  const samples=new T.DataTexture(sequence,count,3,T.RGBAFormat,T.FloatType);samples.needsUpdate=true;
  const material=new T.RawShaderMaterial({
    glslVersion:T.GLSL3,depthWrite:false,depthTest:false,
    uniforms:{...uniforms,front:{value:258},age:{value:17.8},points:{value:atlas.points},samples:{value:samples}},
    vertexShader:'precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;precision highp int;
      precision highp sampler2DArray;precision highp sampler3D;
      uniform sampler3D blocks,bricks,micro,wheel;uniform vec3 wheelCentre;uniform sampler2DArray tiles;
      uniform sampler2D points,samples;uniform vec3 low,extent;uniform float front,age;
      const vec3 sun=vec3(-.582,.714,-.389);
      out vec4 pixel;
      ${gardenRayScene}
      ${gardenLightTransport}
      vec3 samplePath(vec3 p,vec3 normal,int s){
        vec4 a=texelFetch(samples,ivec2(s,0),0),b=texelFetch(samples,ivec2(s,1),0),c=texelFetch(samples,ivec2(s,2),0);
        vec3 ro=p+normal*.004,rd=hemisphere(normal,a.xy);
        vec3 sum=vec3(0.),weight=vec3(1.);
        for(int bounce=0;bounce<3;bounce++){
          Hit h=trace(ro,rd,false);
          if(water(h.mat)){
            vec3 waterPoint=ro+rd*h.t;
            float F=dielectricFresnel(-dot(rd,h.n),1./waterIOR);
            if((bounce==0?c.x:c.y)<F){
              rd=reflect(rd,h.n);ro=waterPoint+h.n*.004;
              h=trace(ro,rd,true);
            }else{
              vec3 trans,scatter,incoming=rd;
              Hit entry=h;
              h=transmitted(waterPoint,entry,entry.n,incoming,ro,rd,trans,scatter);
              sum+=weight*scatter*(entry.mat==16?vec3(.31,.53,.56):vec3(.025,.17,.18));
              weight*=trans;
            }
          }
          if(h.mat==0){sum+=weight*skyLight(rd);break;}
          vec3 hitPoint=ro+rd*h.t;
          sum+=weight*emitted(h.mat);
          if(bounce==2)break;
          // Cosine sampling cancels cos(theta)/pi against the Lambert PDF.
          weight*=diffuseColour(h,hitPoint,.16);
          vec2 sampleSun=bounce==0?a.zw:b.zw;
          float theta=2.*pi*sampleSun.y;
          vec3 lightDir=cone(normalize(sun),sqrt(sampleSun.x)*vec2(cos(theta),sin(theta)),.041);
          ro=hitPoint+h.n*.004;
          sum+=weight*directSun(ro,h.n,lightDir);
          rd=hemisphere(h.n,bounce==0?b.xy:c.zw);
        }
        return sum;
      }
      void main(){
        vec4 point=texelFetch(points,ivec2(gl_FragCoord.xy),0);
        if(point.w<.5){pixel=vec4(0.);return;}
        int side=int(point.w)-1;vec3 normal=vec3(0.);normal[side/2]=side%2==0?1.:-1.;
        vec3 L=vec3(0.);
        for(int i=0;i<${count};i++)L+=samplePath(point.xyz,normal,i);
        pixel=vec4(sqrt(clamp(L/(${count}.0*4.),0.,1.)),1.);
      }`
  });
  const scene=new T.Scene(),camera=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;scene.add(quad);
  let row=0,released=false;
  function releaseBake(){
    if(released)return;
    released=true;quad.geometry.dispose();material.dispose();atlas.points.dispose();samples.dispose();
  }
  function prepare(finish){
    if(row>=atlas.height)return;
    const previous=renderer.getRenderTarget();
    do{
      // Short independent submissions also bound the first seek into the reprise.
      const rows=Math.min(6,atlas.height-row);
      target.scissor.set(0,row,atlas.width,rows);target.scissorTest=true;
      renderer.setRenderTarget(target);renderer.render(scene,camera);row+=rows;
    }while(finish&&row<atlas.height);
    renderer.setRenderTarget(previous);
    if(row===atlas.height)releaseBake();
  }
  return {lookup:atlas.lookup,texture:target.texture,prepare,dispose(){
    releaseBake();atlas.lookup.dispose();target.dispose();
  }};
}

const gardenSurfaceLighting = `
  uniform highp usampler2D faceLookup;
  uniform sampler2D irradiance;
  vec3 luxel(int index){
    int w=textureSize(irradiance,0).x;
    vec3 v=texelFetch(irradiance,ivec2(index%w,index/w),0).rgb;
    return 4.*v*v;
  }
  vec3 bakedIrradiance(Hit h,vec3 p){
    ivec3 dim=ivec3(extent);
    int object=h.cell.x+dim.x*(h.cell.y+dim.y*h.cell.z);
    vec3 local=clamp(p-low-vec3(h.cell)-h.n*.001,vec3(0),vec3(.99999));
    int n=4;
    if(h.growth<0.){
      ivec2 bytes=ivec2(texelFetch(blocks,h.cell,0).ba*255.+.5);
      ivec3 sub=ivec3(local*4.);
      object=dim.x*dim.y*dim.z+64*(bytes.x+bytes.y*256)+sub.x+4*(sub.y+4*sub.z);
      local=fract(4.*local);n=2;
    }
    int face=h.n.x>.5?0:h.n.x<-.5?1:h.n.y>.5?2:h.n.y<-.5?3:h.n.z>.5?4:5;
    int address=object*6+face,w=textureSize(faceLookup,0).x;
    int texel=address/4;
    int base=int(texelFetch(faceLookup,ivec2(texel%w,texel/w),0)[address%4])-1;
    if(base<0)return vec3(0.);
    vec2 q=clamp(projectFace(local,h.n)*float(n)-.5,vec2(0.),vec2(float(n-1)));
    ivec2 a=ivec2(q),b=min(a+1,ivec2(n-1));vec2 f=fract(q);
    return mix(mix(luxel(base+a.x+n*a.y),luxel(base+b.x+n*a.y),f.x),
               mix(luxel(base+a.x+n*b.y),luxel(base+b.x+n*b.y),f.x),f.y);
  }
  vec3 indirectAt(Hit h,vec3 p){
    if(h.cell.x>=0)return bakedIrradiance(h,p);
    // Moving blades have no static luxels. Gather the incident sky or the
    // precomputed diffuse field of the first fixed surface in each direction.
    vec3 sum=vec3(0.),ro=p+.006*h.n;
    for(int i=0;i<4;i++){
      vec3 d=hemisphere(h.n,vec2((float(i)+.5)*.25,fract(float(i)*.618+.12)));
      Hit b=trace(ro,d,true);
      if(b.mat==0){sum+=skyLight(d);continue;}
      if(b.cell.x<0)continue;
      vec3 point=ro+d*b.t;
      sum+=emitted(b.mat)+diffuseColour(b,point,.15)*(bakedIrradiance(b,point)+directSun(point+.006*b.n,b.n,normalize(sun)));
    }
    return sum*.25;
  }
  vec3 areaSun(vec3 p,vec3 n){
    if(dot(n,sun)<-.041)return vec3(0.);
    vec3 origin=p+n*.006,axis=normalize(sun),L=vec3(0.);
    // Deterministic equal-area samples on a finite solar disk.
    for(int i=0;i<6;i++){
      float j=float(i),r=sqrt((j+.5)/6.);
      L+=directSun(origin,n,cone(axis,r*vec2(cos(j*2.39996),sin(j*2.39996)),.041));
    }
    return L/6.;
  }
  vec3 diffuseRadiance(Hit h,vec3 p,float px){
    return emitted(h.mat)+diffuseColour(h,p,px)*(indirectAt(h,p)+areaSun(p,h.n));
  }
  vec3 arriving(Hit h,vec3 ro,vec3 rd,float px){
    if(h.mat==0)return skyLight(rd);
    return diffuseRadiance(h,ro+rd*h.t,px);
  }
  float smithG1(float cosine,float a2){
    return 2.*cosine/(cosine+sqrt(a2+(1.-a2)*cosine*cosine));
  }
  vec3 schlick(vec3 F0,float cosine){return F0+(1.-F0)*pow(1.-cosine,5.);}
  vec3 surfaceRadiance(Hit h,vec3 p,vec3 rd,float px){
    vec3 L=diffuseRadiance(h,p,px);
    bool metal=h.mat==14||h.mat==26;
    if(!metal && h.mat!=13 && h.mat!=25 && h.mat!=29)return L;
    vec3 F0=h.mat==14?vec3(.97,.70,.31):h.mat==26?vec3(.69,.36,.20):vec3(.045);
    float alpha=h.mat==14?.115:h.mat==29?.085:h.mat==25?.29:.19,a2=alpha*alpha;
    float nv=max(.001,-dot(rd,h.n)),gv=smithG1(nv,a2);
    if(!metal)L*=1.-schlick(F0,nv);
    vec3 ro=p+h.n*.006;
    // GGX normal-distribution importance sampling. The weight is BRDF*cos/pdf.
    for(int s=0;s<6;s++){
      float u=(float(s)+.5)/6.,phi=2.39996*float(s);
      float tan2=a2*u/(1.-u),nh=inversesqrt(1.+tan2),sn=sqrt(max(0.,1.-nh*nh));
      vec3 halfDir=frameDirection(h.n,vec3(cos(phi)*sn,sin(phi)*sn,nh));
      float vh=-dot(rd,halfDir);vec3 d=reflect(rd,halfDir);
      float nl=dot(d,h.n);if(vh<=0.||nl<=0.)continue;
      vec3 incoming=arriving(trace(ro,d,true),ro,d,max(.1,px));
      L+=incoming*schlick(F0,vh)*(gv*smithG1(nl,a2)*vh/(nv*nh*6.));
    }
    vec3 dir=normalize(sun);float nl=dot(h.n,dir);
    if(nl>0.){
      vec3 halfDir=normalize(dir-rd);float nh=max(0.,dot(h.n,halfDir)),vh=max(0.,-dot(rd,halfDir));
      float denom=1.+nh*nh*(a2-1.);
      L+=sunlight*sunVisibility(ro,dir)*schlick(F0,vh)*(a2*gv*smithG1(nl,a2)/(4.*nv*denom*denom));
    }
    return L;
  }
`;
