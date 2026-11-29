'use strict';

function chorusPassages(timeline){
  return timeline.sections.flatMap((s,i)=>s.en==='Chorus'&&timeline.sections[i+1]?.en==='Reprise'
    ? [{section:i,start:s.start,end:timeline.sections[i+2]?.start??timeline.duration}] : []);
}

// Each construction line is an edge of the seed cube. Growing an endpoint
// keeps the original edge and its extension on a single stroked centreline.
function createConstructionLines(T){
  const starts=Array.from({length:12},()=>new T.Vector3());
  const ends=Array.from({length:12},()=>new T.Vector3());
  const a=new T.Vector3(),b=new T.Vector3();
  function update(camera,height,depth,reach){
    const low=[-.5,-.5,.5-depth],high=[.5,.5,.5];
    const eye=camera.position;
    const focal=.5*height*camera.projectionMatrix.elements[5];
    camera.updateMatrixWorld();
    function project(p,out){out.set(-focal*p.x/p.z,-focal*p.y/p.z,-1/p.z);}
    let count=0;
    for(let axis=0;axis<3;axis++){
      const u=(axis+1)%3,v=(axis+2)%3;
      for(const sideU of [-1,1])for(const sideV of [-1,1]){
        const x=(sideU<0?low:high)[u],y=(sideV<0?low:high)[v];
        if(sideU*(eye.getComponent(u)-x)<=0 && sideV*(eye.getComponent(v)-y)<=0)continue;
        a.setComponent(axis,low[axis]).setComponent(u,x).setComponent(v,y);
        b.copy(a).setComponent(axis,high[axis]);
        if(axis===0 && a.y===.5 && a.z===.5){a.x-=reach;b.x+=reach;}
        if(axis===1 && a.x===.5 && a.z===.5)a.y-=Math.min(reach,3);
        if(axis===2 && a.y===.5){
          if(a.x===.5)b.z+=reach;
          else a.z-=reach;
        }
        a.applyMatrix4(camera.matrixWorldInverse);b.applyMatrix4(camera.matrixWorldInverse);
        // A growing edge can pass the camera on its way out of frame.
        const near=-camera.near;
        if(a.z>near && b.z>near)continue;
        if(a.z>near)a.lerp(b,(near-a.z)/(b.z-a.z));
        if(b.z>near)b.lerp(a,(near-b.z)/(a.z-b.z));
        project(a,starts[count]);project(b,ends[count]);count++;
      }
    }
    return count;
  }
  return {starts,ends,update};
}

function createChorusFilm(T,renderer,timeline) {
  const first=chorusPassages(timeline)[0], cues=timeline.cues.filter(c=>c.section===first.section||c.section===first.section+1);
  const syllable=(row,word)=>{const c=cues[row],i=c.text.indexOf(word);return c.hits.find(([idx])=>idx===i)[1]-first.start;};
  const ramp=(t,a,b)=>{const p=Math.min(1,Math.max(0,(t-a)/(b-a)));return p*p*(3-2*p);};
  const dot=syllable(0,'点'),toLine=syllable(0,'到'),line=syllable(0,'线');
  const plane=cues[1].start-first.start, flat=syllable(1,'面'), turn=syllable(1,'到'), space=syllable(1,'间');
  const growth=cues[2].start-first.start,world=syllable(3,'界'),colour=syllable(3,'终'),seen=syllable(3,'见');
  const relight=cues[4].start-first.start,light=syllable(4,'光'),last=syllable(5,'见'),end=first.end-first.start;
  const garden=createChorusGarden(T);
  const lines=createConstructionLines(T);
  const u={
    wheel:{value:createGardenWheel(T)},wheelCentre:{value:new T.Vector3(21,-3.5,12.5)},
    blocks:{value:garden.cells},bricks:{value:garden.bricks},micro:{value:garden.micro},tiles:{value:createChorusTiles(T)},
    low:{value:garden.origin},extent:{value:garden.size},res:{value:new T.Vector2()},
    eye:{value:new T.Vector3()},aim:{value:new T.Vector3()},age:{value:0},seedDepth:{value:0},
    front:{value:0},inkWidth:{value:0},inkHeight:{value:0},dotOpacity:{value:0},strokeWidth:{value:0},
    lineStart:{value:lines.starts},lineEnd:{value:lines.ends},lineCount:{value:0},
    colourSweep:{value:0},lightSweep:{value:0},fade:{value:0},mode:{value:0}
  };
  const lightCache=createGardenIrradiance(T,renderer,garden,u);
  u.faceLookup={value:lightCache.lookup};
  u.irradiance={value:lightCache.texture};
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:u,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
    vertexShader:`precision highp float;
      in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;precision highp int;
    precision highp sampler3D;precision highp sampler2DArray;
    uniform sampler3D blocks,bricks,micro,wheel;
    uniform vec3 wheelCentre;
    uniform sampler2DArray tiles;
    uniform vec3 low,extent,eye,aim;
    uniform vec2 res;
    uniform float age,front,seedDepth,inkWidth,inkHeight,dotOpacity,strokeWidth,colourSweep,lightSweep,fade;
    uniform int mode,lineCount;
    uniform vec3 lineStart[12],lineEnd[12];
    out vec4 frag;
    const float lens=.31529879; // tan(17.5 degrees)
    const vec3 ink=vec3(.226,.248,.268);
    const vec3 sun=vec3(-.582,.714,-.389);
    ${gardenRayScene}
    ${gardenLightTransport}
    ${gardenSurfaceLighting}
    vec3 sunlit(Hit h,vec3 p,vec3 rd,float px,float lit){
      vec3 pigment=tileAt(h,p,px);
      float toon=dot(h.n,vec3(-.32,.78,.39));
      vec3 base=pigment*mix(.86,1.04,.5+.5*toon);
      if(lit<.999){
        Hit canopy=trace(p+h.n*.007,normalize(vec3(-.32,.84,.31)),false);
        base*=mix(vec3(.67,.75,.79),vec3(1.),smoothstep(.04,7.,canopy.t));
      }
      if(lit<=0.)return base;
      return mix(base,displayRGB(surfaceRadiance(h,p,rd,px)),lit);
    }
    vec3 waterSurface(Hit h,vec3 p,vec3 rd,float px,float lit){
      bool top=h.n.y>.5;
      float phase=age*1.9, waves=sin(p.z*3.6+p.x*.8-phase)+.52*sin(p.x*4.1-p.z*1.2+phase*.82);
      vec3 base=tileAt(h,p,px)*vec3(.91,1.00,1.);
      if(!top){
        float ribbon=.5+.5*cos((p.x+p.z)*4.8+.50*sin(p.y*.69+phase*1.5));
        base=mix(base,vec3(.57,.85,.84)+vec3(.13,.10,.09)*ribbon,.53);
      }
      float threads=smoothstep(1.15,1.48,waves);
      if(!top){
        float streak=sin(p.x*9.1+p.z*8.6+sin(p.y*.62+phase)*.40);
        threads=smoothstep(.91,.99,streak)*(.45+.55*sin(p.y*2.3+phase*3.2)*.5);
      }
      base+=vec3(.035,.049,.046)*threads;
      if(lit<=0.)return base;
      vec3 normal;
      if(top){
        vec2 slope=.023*vec2(1.8,2.4)*cos(dot(p.xz,vec2(1.8,2.4))-phase)
                  +.014*vec2(-3.4,2.1)*cos(dot(p.xz,vec2(-3.4,2.1))+phase*.83);
        normal=normalize(h.n-vec3(slope.x,0.,slope.y));
      }else{
        vec3 tangent=abs(h.n.x)>.5?vec3(0,0,1):vec3(1,0,0);
        float band=dot(p,tangent)*4.8,down=.83*(p.y+2.8*age);
        normal=normalize(h.n+tangent*(.11*cos(band+.8*sin(down)))
                              +vec3(0.,.062*sin(down*2.+band),0.));
      }
      if(dot(normal,rd)>-.001)normal=h.n;
      vec3 ro=p+h.n*.006,r=reflect(rd,normal);
      vec3 mirror=arriving(trace(ro,r,true),ro,r,px);
      vec3 tr,td,weight,scatter;
      Hit through=transmitted(p,h,normal,rd,tr,td,weight,scatter);
      vec3 lookingThrough=arriving(through,tr,td,px)*weight;
      // Single-scattering colour of the water. Its contribution vanishes as
      // optical depth tends to zero, leaving the traced bed visible.
      vec3 ambient=skyLight(normalize(vec3(-.12,1.,.16)));
      vec3 incident=ambient+.49*sunlight*sunVisibility(p+h.n*.008,normalize(sun));
      vec3 scatteringAlbedo=h.mat==16?
        mix(vec3(.13,.54,.66),vec3(.45,.79,.86),bubbles(p,h.n)):vec3(.045,.53,.61);
      lookingThrough+=scatter*scatteringAlbedo*incident;
      float F=dielectricFresnel(-dot(rd,normal),1./waterIOR);
      vec3 radiance=mix(lookingThrough,mirror,F);
      float alignment=dot(reflect(-normalize(sun),normal),-rd);
      float sunImage=smoothstep(.9983,.99945,alignment);
      if(sunImage>0.)radiance+=F*sunImage*sunlight*8.*sunVisibility(ro,normalize(sun));
      return mix(base,displayRGB(radiance),lit);
    }
    float edgeInk(vec2 uv,vec2 pixel,float width){
      vec2 f=abs(fract(uv+.5)-.5);
      vec2 stroke=(1.-smoothstep(vec2(width)+pixel*.19,vec2(width)+pixel*1.10,f))
        *(1.-.68*smoothstep(vec2(.14),vec2(.60),pixel));
      return max(stroke.x,stroke.y);
    }
    float strokeCoverage(float distancePx){
      return clamp(.5*(strokeWidth+1.)-distancePx,0.,1.);
    }
    float constructionInk(vec2 pixel,Hit h,vec3 rd,vec3 forward,vec3 right,vec3 up){
      float coverage=0.;
      for(int i=0;i<12;i++){
        if(i>=lineCount)break;
        vec3 a=lineStart[i],b=lineEnd[i];
        vec2 delta=b.xy-a.xy;
        float t=clamp(dot(pixel-a.xy,delta)/max(dot(delta,delta),.000001),0.,1.);
        vec2 centre=mix(a.xy,b.xy,t);
        float stroke=strokeCoverage(length(pixel-centre));
        if(stroke<=coverage)continue;
        if(h.mat!=0){
          // Compare depths at the centreline, so the front surface of the
          // cube cannot shave half the stroke off an inclined edge.
          vec3 ray=forward+(right*centre.x+up*centre.y)*(2.*lens/res.y);
          float denom=dot(h.n,ray);
          float surfaceZ=denom<-.0001?h.t*dot(h.n,rd)/denom:h.t*dot(rd,forward);
          if(1./mix(a.z,b.z,t)>surfaceZ+.0015)continue;
        }
        coverage=stroke;
      }
      return coverage;
    }
    // Two angled waves travel across the composition in opposite directions.
    float wipe(float u,float field){return 1.-smoothstep(u-.053,u+.053,field);}
    void main(){
      vec2 uv=gl_FragCoord.xy/res,screen=(gl_FragCoord.xy-.5*res)/res.y;
      gl_FragDepth=1.;
      if(fade<=.00001){frag=vec4(0,0,0,1);return;}
      if(mode==0){
        // Snap the outside of the stationary pixel to the raster. Its two
        // sides then separate horizontally and vertically around the same pen.
        vec2 centre=floor(.5*(res-strokeWidth)+.5)+.5*strokeWidth;
        vec2 q=abs(gl_FragCoord.xy-centre)-vec2(inkWidth,inkHeight)*res.y;
        float graph=dotOpacity*strokeCoverage(abs(max(q.x,q.y)));
        // Fresh graphite at the two tips stays inside the same square nib footprint.
        float tip=1.-smoothstep(strokeWidth*.5,strokeWidth*2.,abs(q.x));
        float edgeFresh=1.-smoothstep(strokeWidth,strokeWidth*2.5,abs(q.y));
        vec3 pencil=mix(ink,vec3(.12,.14,.16),.65*max(tip*smoothstep(.001,.03,inkWidth),edgeFresh*smoothstep(.001,.03,inkHeight)));
        frag=vec4(mix(vec3(1.),pencil,graph)*fade,1.);return;
      }
      vec3 forward=normalize(aim-eye),right=normalize(cross(forward,vec3(0,1,0))),up=cross(right,forward);
      vec3 rd=normalize(forward+(right*screen.x+up*screen.y)*(2.*lens));
      float colour=wipe(colourSweep,uv.x+.14*(uv.y-.5));
      float lit=wipe(lightSweep,1.-uv.x+.20*(uv.y-.5));
      vec3 result=mix(vec3(1.),skyColour(rd,lit),colour);
      Hit h;
      if(mode==1){
        vec3 n;vec2 t=box(eye,1./safeDir(rd),vec3(-.5,-.5,.5-seedDepth),vec3(.5),n);
        h=miss();if(t.y>=max(0.,t.x))h=Hit(t.x,n,ivec3(0),15,0,1.);
      }else{h=trace(eye,rd,false);}
      bool seed=false;float seedPaper=1.;
      if(h.mat!=0){
        float zEye=h.t*dot(rd,forward);
        gl_FragDepth=220./219.9-(22./219.9)/max(.1,zEye);
        vec3 p=eye+rd*h.t;
        float px=max(.00025,2.*lens*h.t/res.y/max(.2,abs(dot(h.n,rd))));
        vec2 uvFace=projectFace(p-low,h.n);
        float incidence=dot(h.n,rd);
        vec2 du=projectFace(right-rd*(dot(right,h.n)/incidence),h.n);
        vec2 dv=projectFace(up-rd*(dot(up,h.n)/incidence),h.n);
        vec2 pixel=sqrt(du*du+dv*dv)*(2.*lens*h.t/res.y)*dot(rd,forward);
        float edge=edgeInk(uvFace,pixel,.005);
        if(h.cell.x<0){
          vec3 wp=wheelLocal(p-wheelCentre),wn=wheelLocal(h.n);
          edge=edgeInk(projectFace(wp*2.+.5,wn),pixel*2.,.009);
        }
        if(h.growth<0.)edge=edgeInk(uvFace*4.,pixel*4.,.008)*.54;
        float chalk=.931+.058*h.n.y-.055*h.n.x+.036*h.n.z;
        // A short visibility ray separates overhangs, reveals and footings in the unpainted model.
        if(mode==2 && colour<.999 && front>8.){
          Hit blocker=trace(p+h.n*.012,normalize(vec3(-.39,.86,.34)),false);
          chalk-=.18*(1.-smoothstep(.05,4.7,blocker.t))*smoothstep(8.,34.,front);
        }
        seed=mode==1||all(equal(h.cell,ivec3(floor(-low))));
        seedPaper=chalk;
        float closeUp=1.-smoothstep(7.,29.,h.t);
        vec3 paper=mix(vec3(chalk),mix(vec3(.44,.46,.48),ink,closeUp),edge*(.88+.12*closeUp));
        if(colour>.001){
          vec3 pigment=water(h.mat)?waterSurface(h,p,rd,px,lit):sunlit(h,p,rd,px,lit);
          float haze=smoothstep(88.,164.,h.t)*(.135+.095*lit);
          pigment=mix(pigment,skyColour(rd,lit),haze);
          result=mix(paper,pigment,colour);
        }else result=paper;
      }
      if(lineCount>0){
        float stroke=constructionInk(gl_FragCoord.xy-.5*res,h,rd,forward,right,up);
        vec3 drawing=mix(seed?vec3(seedPaper):result,ink,stroke);
        result=mix(result,drawing,1.-smoothstep(30.,50.,front));
      }
      float rim=1.-smoothstep(.003,.019,abs((uv.x+.14*(uv.y-.5))-colourSweep));
      float ray=lightSweep-(1.-uv.x+.20*(uv.y-.5));
      result=mix(result,vec3(1.,.95,.72),rim*.46);
      result+=vec3(.14,.105,.055)*exp(-abs(ray)*28.);
      frag=vec4(clamp(result,0.,1.)*fade,1.);
    }`});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,16/9,.1,220),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);
  quad.frustumCulled=false;scene.add(quad);
  const breeze=createGardenBreeze(T,u);scene.add(breeze);
  function draw(t,w,h){
    const {value:aim}=u.aim,{value:eye}=u.eye;
    u.age.value=t;u.res.value.set(w,h);
    u.fade.value=ramp(t,.045,.36)*(1-ramp(t,last+.03,end-.11));
    const reach=ramp(t,toLine,line+.055);
    u.dotOpacity.value=ramp(t,dot-.16,dot+.01);
    // The projected square has exactly the size of the physical cube's front face.
    const initialDistance=3.95,half=.5/(2*(initialDistance-.5)*.31529879);
    // The nib first accelerates, then settles at the two corners on the held vowel.
    const settle=reach+(Math.sin(reach*Math.PI*2)*.038);
    u.inkWidth.value=half*settle;u.inkHeight.value=half*ramp(t,plane,flat+.12);
    u.mode.value=t<turn?0:t<growth?1:2;
    const turnAmount=ramp(t,turn,space+.12);
    // Six pixels for the flat drawing and four for its turned edges at 1080p.
    const flatStroke=Math.max(1,Math.round(h/180)),cubeStroke=Math.max(1,Math.round(h/270));
    u.strokeWidth.value=T.MathUtils.lerp(flatStroke,cubeStroke,turnAmount);
    u.seedDepth.value=.001+.999*turnAmount;
    const pull=ramp(t,growth-.08,world+.05);
    const hold=ramp(t,world,end);
    // An exponential dolly lets the first neighbouring cubes read at their own
    // scale before the camera clears the whole island chain.
    const distance=initialDistance*Math.exp(3.34*pull+.054*hold);
    const cadence=ramp(t,cues[5].start-first.start,last+.08);
    const angle=.55*turnAmount-.76*pull+.40*hold+.025*cadence;
    const tilt=.32*turnAmount+.078*pull-.084*hold;
    aim.set(.60*pull,(11.4-1.0*hold)*pull,-8.7*pull);
    eye.set(aim.x+distance*Math.sin(angle)*Math.cos(tilt),aim.y+distance*Math.sin(tilt),
      aim.z+distance*Math.cos(angle)*Math.cos(tilt));
    const growing=Math.max(0,Math.min(1,(t-growth)/(world-growth)));
    u.front.value=258*(.30*growing+.70*growing*growing);
    if(t>=world)u.front.value=258;
    u.colourSweep.value=-.20+1.40*ramp(t,colour-.06,seen+.13);
    u.lightSweep.value=-.20+1.40*ramp(t,relight,light+.12);
    // Accumulate the larger garden's diffuse atlas during the drawing and
    // colour passes. A direct seek to the relight still completes it immediately.
    if(t>=growth && u.fade.value>0)lightCache.prepare(t>=relight);
    camera.position.copy(eye);camera.aspect=w/h;camera.lookAt(aim);camera.updateProjectionMatrix();
    u.lineCount.value=u.mode.value>0 && u.front.value<50
      ? lines.update(camera,h,u.seedDepth.value,Math.min(u.front.value*.17,6.8)) : 0;
    breeze.visible=t>=colour-.06&&u.fade.value>0;
    renderer.setRenderTarget(null);renderer.render(scene,camera);
    // The picture opens slowly from black. Give the singer the very next
    // frame for the opening word, and close the captions on the final blackout.
    return ramp(t,0,1/30)*(1-ramp(t,end-.15,end-.11));
  }
  return {draw,dispose(){
    breeze.geometry.dispose();breeze.material.dispose();quad.geometry.dispose();material.dispose();
    for(const tex of [u.wheel.value,garden.micro,garden.cells,garden.bricks,u.tiles.value])tex.dispose();
    lightCache.dispose();
  }};
}

// Blossoms in the breeze and spray at the three falls use the primary ray
// depth. A petal can pass behind an arch and emerge above the pool in one take.
function createGardenBreeze(T,u){
  const points=[],seeds=[];
  let seed=923;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function scatter(x,y,z,n,kind){
    for(let i=0;i<n;i++){
      const spread=kind===0?5.6:kind===1?.85:4;
      points.push(x+(random()-.5)*spread,y+random()*(kind===0?2.3:1),z+(random()-.5)*spread);
      seeds.push(random(),random(),kind);
    }
  }
  scatter(-19,10,-4,33,0);scatter(10,6,-3,24,0);
  scatter(2,-11,9,27,1);scatter(17.5,-7,-3,17,1);scatter(-18,-3,2,10,1);
  scatter(-2,1,3,12,2);scatter(-36,5,3,19,0);scatter(-35,-3,-4,21,1);
  scatter(25,-8,11,18,1);scatter(5.5,.05,1,9,1);scatter(47,14,-23,13,0);
  // Two small flights of swifts provide a moving scale reference between the
  // roofs. Staggered positions leave enough sky for each wing beat to read.
  for(const [x,y,z,n] of [[-47,21,-17,5],[8,25,-37,3]]){
    for(let i=0;i<n;i++){
      points.push(x-i*1.45,y+Math.abs(i-2)*.65,z-i*1.23);
      seeds.push(random(),random(),3);
    }
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`precision highp float;
      in vec3 position,seed;uniform mat4 modelViewMatrix,projectionMatrix;
      uniform vec2 res;uniform float age;out vec4 fleck;
      void main(){
        float kind=seed.z,cycle=fract(age*(kind<.5?.125:kind<1.5?.55:.14)+seed.x);
        float spin=6.283*seed.y+age*(kind<.5?1.55:.64),size;
        vec3 p=position;
        if(kind<.5){
          p+=vec3(5.3*cycle+sin(spin+cycle*8.)*.85,-7.4*cycle,.7*cycle+sin(cycle*6.+spin)*1.1);
          size=.22+.18*seed.y;
        }else if(kind<1.5){
          p+=vec3((seed.y-.5)*3.8*cycle,.5-3.*cycle*cycle,1.8*cycle);
          size=.11+.20*cycle;
        }else if(kind<2.5){
          p+=vec3(sin(spin)*.7,1.6*cycle,cos(spin)*.45);
          size=.14+.12*seed.y;
        }else{
          float t=age-10.;
          p+=vec3(2.58*t,.20*t+.48*sin(t*1.8+seed.y),-1.12*t);
          spin=sin(age*8.2+seed.x*6.28);size=1.2+.22*seed.y;
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size*res.y/(.6306*max(1.,-mv.z)),1.,24.);
        fleck=vec4(kind,spin,kind>2.5?1.:sin(cycle*3.14159),seed.y);
      }`,
    fragmentShader:`precision highp float;
      uniform vec2 res;uniform float colourSweep,lightSweep,fade;in vec4 fleck;out vec4 pixel;
      void main(){
        vec2 uv=gl_FragCoord.xy/res,p=gl_PointCoord-.5;
        float reveal=1.-smoothstep(colourSweep-.054,colourSweep+.054,uv.x+.14*(uv.y-.5));
        float lit=1.-smoothstep(lightSweep-.05,lightSweep+.05,1.-uv.x+.20*(uv.y-.5));
        float sn=sin(fleck.y),cs=cos(fleck.y);if(fleck.x<2.5)p=mat2(cs,-sn,sn,cs)*p;
        float d;vec3 colour;
        if(fleck.x<.5){
          p.x*=1.3+.8*abs(sn);
          d=1.-smoothstep(.33,.48,abs(p.x)+.8*abs(p.y));
          colour=mix(vec3(.98,.64,.69),vec3(1.,.90,.79),step(0.,p.x));
        }else if(fleck.x<1.5){
          d=1.-smoothstep(.27,.48,abs(p.x)+abs(p.y));colour=vec3(.87,.97,.94);
        }else if(fleck.x<2.5){
          d=1.-smoothstep(.04,.13,min(abs(p.x),abs(p.y))+.20*max(abs(p.x),abs(p.y)));
          colour=vec3(1.,.94,.68);reveal*=lit;
        }else{
          float span=abs(p.x),centre=span*(.27+.64*fleck.y)-.75*span*span;
          float wing=abs(p.y-centre)/max(.012,.090-.17*span);
          d=(1.-smoothstep(.65,1.4,wing))*(1.-smoothstep(.40,.50,span));
          colour=mix(vec3(.18,.35,.40),vec3(.96,.87,.66),smoothstep(.0,.07,p.y-centre));
        }
        pixel=vec4(colour*fade,d*reveal*fleck.z*.89);
      }`});
  const breeze=new T.Points(geometry,material);breeze.frustumCulled=false;breeze.renderOrder=1;return breeze;
}
