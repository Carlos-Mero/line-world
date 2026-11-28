'use strict';

// Calibrated synthetic photographs. The compact teaching field learns a shared
// direction-dependent colour correction on top of a silhouette-carved grid.
function createBridgeImages(T,renderer,world){
  const photoW=432,photoH=312,views=[],thumbnails=[];
  const colorTarget=new T.WebGLRenderTarget(photoW,photoH,{samples:2}),thumbs=new Set([9,0,1,8,2,4,6]);
  const saved=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  world.pose(.44);world.distance.visible=world.sky.visible=false;renderer.setClearColor(0,0);
  const depthTarget=new T.WebGLRenderTarget(photoW,photoH);
  const depthMaterial=new T.ShaderMaterial({side:T.DoubleSide,
    vertexShader:'varying float z;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);z=gl_Position.z*.5+.5;}',
    fragmentShader:'varying float z;void main(){float v=floor(z*65535.+.5);gl_FragColor=vec4(floor(v/256.)/255.,mod(v,256.)/255.,0.,1.);}'});
  renderer.shadowMap.needsUpdate=true;
  try{
    for(let j=0;j<16;j++){
      const camera=new T.OrthographicCamera(-3.85,3.85,2.79,-2.79,.1,30);
      const a=(j%10)*Math.PI/(j<10?5:3)+(j<10?0:.24),height=j<10?3.5:6.3;
      camera.position.set(9*Math.sin(a),height,9*Math.cos(a));camera.lookAt(0,.78,0);camera.updateMatrixWorld();
      renderer.setRenderTarget(colorTarget);renderer.render(world.scene,camera);
      const pixels=new Uint8Array(photoW*photoH*4);renderer.readRenderTargetPixels(colorTarget,0,0,photoW,photoH,pixels);
      let texture=null;if(thumbs.has(j)){texture=new T.DataTexture(pixels,photoW,photoH);texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;thumbnails.push(texture);}
      const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      world.scene.overrideMaterial=depthMaterial;renderer.setRenderTarget(depthTarget);renderer.render(world.scene,camera);
      const encoded=new Uint8Array(photoW*photoH*4);renderer.readRenderTargetPixels(depthTarget,0,0,photoW,photoH,encoded);
      const depths=new Float32Array(photoW*photoH);
      for(let i=0;i<depths.length;i++)depths[i]=encoded[4*i+3]?(256*encoded[4*i]+encoded[4*i+1])/65535:1;
      world.scene.overrideMaterial=null;
      views.push({pixels,depths,m:m.elements,dir:camera.getWorldDirection(new T.Vector3()).negate(),texture,angle:a});
    }
  }finally{world.scene.overrideMaterial=null;colorTarget.dispose();depthTarget.dispose();depthMaterial.dispose();renderer.setClearColor(clear,alpha);renderer.setRenderTarget(saved);world.distance.visible=world.sky.visible=true;}
  const nx=111,ny=93,nz=82,lo=new T.Vector3(-3.22,-1.52,-2.40),hi=new T.Vector3(3.22,3.83,2.4);
  const count=nx*ny*nz,data=new Uint8Array(4*count),occupied=[];
  const dx=(hi.x-lo.x)/nx,dy=(hi.y-lo.y)/ny,dz=(hi.z-lo.z)/nz;
  function project(m,x,y,z){
    const u=Math.floor((.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12]))*photoW);
    const v=Math.floor((.5+.5*(m[1]*x+m[5]*y+m[9]*z+m[13]))*photoH);
    return u<1||v<1||u>=photoW-1||v>=photoH-1?-1:v*photoW+u;
  }
  const depth=(m,x,y,z)=>m[2]*x+m[6]*y+m[10]*z+m[14];
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=lo.x+(i+.5)*dx,y=lo.y+(j+.5)*dy,z=lo.z+(k+.5)*dz;let empty=0,best=1;
    // Synthetic range plates provide a surface prior for thin spars and canvas.
    for(const v of views){
      const p=project(v.m,x,y,z),z01=.5+.5*depth(v.m,x,y,z);
      if(p<0){empty++;}else{
        const gap=z01-v.depths[p];
        best=Math.min(best,Math.abs(gap));if(gap<-.0024)empty++;
      }
      if(empty>2)break;
    }
    if(empty>2||best>.0039)continue;
    const index=(k*ny+j)*nx+i;occupied.push([index,x,y,z]);data[index*4+3]=Math.round(249*Math.exp(-best*best/.000007));
  }
  // Reserve a visible voxel's observations for fitting a six-neuron radiance head.
  const observations=[];
  for(const [index,x,y,z] of occupied){
    const obs=[],rgb=[0,0,0];let total=0;
    for(const v of views){
      const p=project(v.m,x,y,z);if(p<0||v.pixels[4*p+3]<150)continue;
      const gap=.5+.5*depth(v.m,x,y,z)-v.depths[p],w=.000001+Math.exp(-gap*gap/.000005);
      for(let c=0;c<3;c++)rgb[c]+=v.pixels[4*p+c]*w;
      if(w>.23)obs.push([v,p]);total+=w;
    }
    for(let c=0;c<3;c++)data[index*4+c]=total?Math.round(rgb[c]/total):128;
    if(index%9===0&&obs.length>1){
      const from=[data[4*index]/255,data[4*index+1]/255,data[4*index+2]/255];
      for(const [v,p] of obs)observations.push({input:[...from,v.dir.x,v.dir.y,v.dir.z],error:from.map((q,c)=>v.pixels[4*p+c]/255-q)});
    }
  }
  const hidden=Array.from({length:6},(_,i)=>Array.from({length:6},(_,j)=>.51*Math.sin(i*17.3+j*4.7+.4)));
  const output=hidden.map(()=>[0,0,0]),activ=new Float64Array(6);
  for(let epoch=0;epoch<3;epoch++)for(const ob of observations){
    for(let i=0;i<6;i++)activ[i]=Math.tanh(hidden[i].reduce((v,w,j)=>v+w*ob.input[j],0));
    const err=ob.error.map((v,c)=>v-output.reduce((sum,w,i)=>sum+w[c]*activ[i],0));
    for(let i=0;i<6;i++){
      const grad=err.reduce((a,e,c)=>a+e*output[i][c],0)*(1-activ[i]*activ[i]);
      for(let c=0;c<3;c++)output[i][c]+=.006*activ[i]*err[c];
      for(let j=0;j<6;j++)hidden[i][j]+=.006*grad*ob.input[j];
    }
  }
  const volume=new T.Data3DTexture(data,nx,ny,nz);volume.format=T.RGBAFormat;volume.type=T.UnsignedByteType;
  volume.minFilter=volume.magFilter=T.LinearFilter;volume.unpackAlignment=1;volume.needsUpdate=true;
  // Reproject high-frequency photographic detail at the integrated surface.
  const sources=[9,0,1,10],slice=photoW*photoH,rgba=new Uint8Array(slice*4*sources.length),zbuf=new Float32Array(slice*sources.length);
  sources.forEach((j,i)=>{rgba.set(views[j].pixels,slice*i*4);zbuf.set(views[j].depths,slice*i);});
  const photos=new T.DataArrayTexture(rgba,photoW,photoH,sources.length),depths=new T.DataArrayTexture(zbuf,photoW,photoH,sources.length);
  photos.minFilter=photos.magFilter=T.LinearFilter;photos.needsUpdate=true;
  depths.format=T.RedFormat;depths.type=T.FloatType;depths.needsUpdate=true;
  const u={volume:{value:volume},photos:{value:photos},depths:{value:depths},
    calibrate:{value:sources.map(j=>new T.Matrix4().fromArray(views[j].m))},sourceDir:{value:sources.map(j=>views[j].dir)},lo:{value:lo},hi:{value:hi},angle:{value:0},
    rgbW:{value:hidden.map(w=>new T.Vector3(...w.slice(0,3)))},dirW:{value:hidden.map(w=>new T.Vector3(...w.slice(3)))},
    outW:{value:output.map(w=>new T.Vector3(...w))}};
  const fieldMat=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:u,side:T.DoubleSide,
    vertexShader:'precision highp float;in vec3 position;in vec2 uv;uniform mat4 projectionMatrix,modelViewMatrix;out vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`precision highp float;precision highp sampler3D;in vec2 p;out vec4 pixel;
      uniform highp sampler2DArray photos,depths;uniform mat4 calibrate[4];uniform vec3 sourceDir[4];uniform sampler3D volume;uniform vec3 lo,hi,rgbW[6],dirW[6],outW[6];uniform float angle;
      void main(){
        vec3 look=vec3(0,.74,0),eye=vec3(9.*sin(angle),3.85,9.*cos(angle));
        vec3 d=normalize(look-eye),right=normalize(cross(d,vec3(0,1,0))),up=cross(right,d);
        vec3 o=eye+right*(p.x-.5)*7.70+up*(p.y-.5)*5.58;
        vec3 t0=(lo-o)/(d+vec3(.000001)),t1=(hi-o)/(d+vec3(.000001));
        vec3 mn=min(t0,t1),mx=max(t0,t1);float a=max(mn.x,max(mn.y,mn.z)),b=min(mx.x,min(mx.y,mx.z));
        vec3 col=vec3(0);float transmit=1.,moment=0.;
        for(int j=0;j<196;j++){float t=a+(float(j)+.5)*.046;if(t>b||transmit<.012)break;
          vec4 sampleField=texture(volume,(o+t*d-lo)/(hi-lo));float opacity=1.-exp(-sampleField.a*1.27);
          moment+=t*transmit*opacity;col+=transmit*opacity*sampleField.rgb;transmit*=1.-opacity;}
        vec3 base=col/max(.0001,1.-transmit),correct=vec3(0);
        for(int i=0;i<6;i++)correct+=outW[i]*tanh(dot(base,rgbW[i])+dot(-d,dirW[i]));
        if(transmit<.85){
          vec3 hit=o+d*moment/(1.-transmit);vec3 pigment=vec3(0);float total=0.;
          for(int i=0;i<4;i++){
            float minimum=1.;vec4 best=vec4(0);
            for(int j=-4;j<=4;j++){vec3 p3=hit+d*(float(j)*.032);
              vec3 tc=(calibrate[i]*vec4(p3,1.)).xyz*.5+.5;vec3 uvw=vec3(tc.xy,float(i));
              float error=abs(texture(depths,uvw).r-tc.z);vec4 ref=texture(photos,uvw);
              if(ref.a>.9&&error<minimum){minimum=error;best=ref;}}
            float w=pow(max(0.,dot(-d,sourceDir[i])),13.)*exp(-minimum*minimum/.000004);
            pigment+=best.rgb*w;total+=w;
          }
          col=mix(col,(1.-transmit)*pigment/max(.0001,total),.88*smoothstep(.01,.22,total));
        }
        vec3 bg=mix(vec3(.63,.83,.79),vec3(.34,.62,.68),p.y);
        pixel=vec4(clamp(col+(1.-transmit)*clamp(correct,-.17,.17)+transmit*bg,0.,1.),1.);
      }`});
  return {views:views.map(({texture,angle})=>({texture,angle})),fieldMat,u,dispose(){volume.dispose();photos.dispose();depths.dispose();fieldMat.dispose();thumbnails.forEach(map=>map.dispose());}};
}

// Draw projected anisotropic Gaussians in camera-depth order. The covariance
// is projected with the perspective Jacobian rather than facing flat sprites.
function createBridgeSplats(T,world){
  const positions=[],axes=[],scales=[],colors=[],seeds=[],offsets=[];
  let rng=909;const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),e=new T.Vector3(),f=new T.Vector3(),n=new T.Vector3(),pt=new T.Vector3();
  const light=new T.Vector3(-.48,.79,.40).normalize();
  world.island.updateWorldMatrix(true,true);
  world.island.traverse(o=>{
    if(!o.isMesh||!o.material.color)return;
    const geo=o.geometry,v=geo.attributes.position,idx=geo.index,num=idx?idx.count:v.count;
    for(let k=0;k<num;k+=3){
      a.fromBufferAttribute(v,idx?idx.getX(k):k).applyMatrix4(o.matrixWorld);
      b.fromBufferAttribute(v,idx?idx.getX(k+1):k+1).applyMatrix4(o.matrixWorld);
      c.fromBufferAttribute(v,idx?idx.getX(k+2):k+2).applyMatrix4(o.matrixWorld);
      e.subVectors(b,a);f.subVectors(c,a);n.crossVectors(e,f);const area=n.length()*.5;if(area<1e-8)continue;n.normalize();
      const detail=o.material===world.mat.grass||o.material===world.mat.cliff||o.material===world.mat.moss?270:1030;
      const samples=Math.floor(area*detail+rand());
      for(let j=0;j<samples;j++){
        const u=Math.sqrt(rand()),s=rand();pt.copy(a).addScaledVector(e,u*(1-s)).addScaledVector(f,u*s);
        positions.push(...pt.toArray());axes.push(...n.toArray());
        const radius=(.64+.33*rand())/Math.sqrt(detail);scales.push(radius*(1.03+.44*rand()),radius*.82,radius*.24);
        const shade=.68+.31*Math.max(0,n.dot(light))+.13*Math.max(0,n.y);
        const tint=o.material.color;colors.push(tint.r*shade,tint.g*shade,tint.b*shade);seeds.push(rand());
        offsets.push((rand()-.5)*2.6,(rand()-.4)*1.8,(rand()-.5)*2.1);
      }
    }
  });
  const count=seeds.length,texW=512,texH=Math.ceil(4*count/texW),buf=new Float32Array(texW*texH*4);
  for(let i=0;i<count;i++)for(const [j,src] of [positions,axes,scales,colors].entries()){
    const dest=i*16+j*4,k=i*3;
    buf[dest]=src[k];buf[dest+1]=src[k+1];buf[dest+2]=src[k+2];buf[dest+3]=j===0?seeds[i]:offsets[k+j-1];
  }
  const tex=new T.DataTexture(buf,texW,texH,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
  const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);geo.copy(quad);quad.dispose();geo.instanceCount=count;
  const order=new Float32Array(count),depth=new Float32Array(count),indices=[];
  const ids=new T.InstancedBufferAttribute(order,1).setUsage(T.DynamicDrawUsage);geo.setAttribute('splatId',ids);
  const u={table:{value:tex},form:{value:0},births:{value:0},stretch:{value:1},res:{value:new T.Vector2()}};
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`precision highp float;precision highp int;in vec3 position;in float splatId;uniform sampler2D table;
      uniform mat4 projectionMatrix,modelViewMatrix;uniform float form,stretch,births;uniform vec2 res;out vec2 q;out vec3 color;out float alpha,diagram;
      vec4 readCell(int i){return texelFetch(table,ivec2(i%512,i/512),0);}
      vec2 deriv(vec3 v,vec3 p){return .5*res*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*(v.xy*p.z-p.xy*v.z)/(-p.z*p.z);}
      void main(){
        int k=int(splatId)*4;vec4 centre=readCell(k),axis=readCell(k+1),radii=readCell(k+2),ink=readCell(k+3);
        float seed=centre.w;vec3 n=axis.xyz,s=radii.xyz;color=ink.rgb;
        float settle=smoothstep(.46*seed,.51+.49*seed,form),drift=1.-settle;
        s*=1.+3.0*drift;diagram=drift;vec3 v=centre.xyz+drift*vec3(axis.w,radii.w,ink.w);
        vec3 p=(modelViewMatrix*vec4(v,1.)).xyz;mat3 rot=mat3(modelViewMatrix);
        vec3 t=normalize(cross(n,abs(n.y)>.90?vec3(1,0,0):vec3(0,1,0))),h=cross(n,t);
        float phi=axis.w*7.;vec3 major=t*cos(phi)+h*sin(phi),minor=h*cos(phi)-t*sin(phi);
        vec2 v1=deriv(rot*major,p)*s.x*stretch,v2=deriv(rot*minor,p)*s.y,v3=deriv(rot*n,p)*s.z;
        float xx=v1.x*v1.x+v2.x*v2.x+v3.x*v3.x+.28,yy=v1.y*v1.y+v2.y*v2.y+v3.y*v3.y+.28,xy=v1.x*v1.y+v2.x*v2.y+v3.x*v3.y;
        vec2 ev=vec2(.5*(xx+yy));float rad=length(vec2(.5*(xx-yy),xy));ev+=vec2(rad,-rad);
        vec2 dir=abs(xy)>.00001?normalize(vec2(ev.x-yy,xy)):(xx>yy?vec2(1,0):vec2(0,1));
        q=position.xy*2.65;vec2 off=dir*q.x*sqrt(ev.x)+vec2(-dir.y,dir.x)*q.y*sqrt(max(.12,ev.y));
        gl_Position=projectionMatrix*vec4(p,1.);gl_Position.xy+=2.*off/res*gl_Position.w;
        alpha=mix(.90,.92,settle)*smoothstep(0.,max(.0001,births*.075*(1.-form)),births-seed);
      }`,fragmentShader:`precision highp float;in vec2 q;in vec3 color;in float alpha,diagram;out vec4 pixel;
      void main(){float r=length(q),a=alpha*exp(-.5*r*r);if(a<.012)discard;
        float iso=1.-smoothstep(.045,.19,abs(r-1.30));vec3 c=mix(color,vec3(.045,.19,.22),.77*iso*diagram);
        // The cross lies in the two covariance eigenvectors of this projected splat.
        float axes=(1.-smoothstep(.04,.13,min(abs(q.x),abs(q.y))))*(1.-smoothstep(1.17,1.32,r));
        c=mix(c,vec3(.99,.72,.38),axes*diagram*.89);
        c=mix(c,vec3(1.,.87,.59),.82*diagram*(1.-smoothstep(.13,.32,r)));pixel=vec4(c,max(a,alpha*iso*diagram*.72));}`});
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;world.scene.add(mesh);
  function update(cam,form,stretch,w,h){
    mesh.visible=true;cam.updateMatrixWorld();const m=cam.matrixWorldInverse.elements;
    const start=100/count,births=start+(1-start)*Math.pow(T.MathUtils.smoothstep(form,.12,.94),2.35);
    indices.length=0;
    for(let i=0;i<count;i++){
      if(seeds[i]>=births)continue;
      const k=i*3,seed=seeds[i],p=Math.min(1,Math.max(0,(form-.46*seed)/(.51+.03*seed))),d=1-p*p*(3-2*p);
      depth[i]=m[2]*(positions[k]+d*offsets[k])+m[6]*(positions[k+1]+d*offsets[k+1])+m[10]*(positions[k+2]+d*offsets[k+2]);indices.push(i);
    }
    indices.sort((a,b)=>depth[a]-depth[b]||a-b);order.set(indices);geo.instanceCount=indices.length;
    ids.clearUpdateRanges();ids.addUpdateRange(0,indices.length);ids.needsUpdate=true;u.births.value=births;
    u.form.value=form;u.stretch.value=stretch;u.res.value.set(w,h);
  }
  return {mesh,update,dispose(){geo.dispose();material.dispose();tex.dispose();}};
}
