'use strict';

function outroRange(timeline){
  const section=timeline.sections.findIndex(s=>s.en==='Outro');
  const cues=timeline.cues.filter(c=>c.section===section);
  const lastChorusLine=timeline.cues.filter(c=>c.section===section-1).at(-1);
  return {start:cues[0].start,end:cues.at(-1).end,leadIn:lastChorusLine.hits.at(-1)[1],cues};
}

function outroScore(timeline){
  const {start,end,cues}=outroRange(timeline);
  const word=(row,text)=>cues[row].hits.find(([index])=>index===cues[row].text.indexOf(text))[1];
  return {
    start,pixel:word(0,'像'),expand:word(0,'到'),universe:word(0,'宇'),book:cues[1].start,
    story:word(1,'故'),ours:word(1,'我'),hands:word(1,'手'),held:word(1,'中'),
    compute:cues[2].start,graphics:word(2,'Graphics'),where:cues[3].start,
    math:word(3,'mathematics'),meet:word(3,'meets'),imagine:word(3,'imagination'),end
  };
}

function createOutroVoyage(T,k,score){
  const {start}=score;
  const {v,keep,group,mesh}=k,stage=group(),smooth=T.MathUtils.smoothstep;
  stage.position.set(10.8,4.72,-17);
  const atlas=createOutroAtlas(T,k,stage,score),insect=createOutroButterfly(T,k,stage,score);
  const galaxy=group(stage);
  // The dust plate and resolved star clusters use the same logarithmic
  // spiral, including its handedness, tilt and three unequal arms.
  const uniforms={clock:{value:0},spread:{value:0},light:{value:0},height:{value:720}};
  const cloud=mesh(galaxy,keep(new T.PlaneGeometry(2,2)),keep(new T.ShaderMaterial({uniforms,
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 disk;void main(){disk=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 disk;uniform float clock,spread,light;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.3);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){float r=length(disk),a=atan(disk.y,disk.x);
        float n=.52*noise(13.*disk)+.29*noise(32.*disk+4.)+.13*noise(82.*disk)+.06*noise(176.*disk);
        float phase=a-4.65*log(1.+3.8*r)-.038*clock;
        float wave=cos(3.*phase+2.5*(n-.5)),arm=exp(-3.4*(1.-wave));
        float dust=exp(-9.*(1.-cos(3.*phase+.55+3.3*(n-.5))));
        float spurs=exp(-5.*(1.-cos(3.*phase-1.16+6.*n)))*smoothstep(.35,.78,n);
        float diskLight=exp(-2.8*r)*(.35+2.6*arm+.94*spurs)*(.34+1.4*n)*(1.-.83*dust);
        vec3 c=mix(vec3(.12,.27,.66),vec3(.14,.85,.86),n*.85+.25*cos(phase));
        c=mix(c,vec3(.91,.35,.42),.5+.48*sin(phase+.65));c=mix(c,vec3(1.,.67,.31),exp(-5.*r));
        float core=exp(-17.*r)+.75*exp(-77.*r);
        float gate=1.-smoothstep(spread*.99,spread*.99+.12,r);
        // Bright stellar nurseries follow the dense side of each spiral arm.
        float knots=smoothstep(.52,.73,noise(disk*47.+2.*n))*arm;
        vec3 emission=c*diskLight+core*vec3(1.,.82,.56)
          +vec3(.86,.32,.38)*knots*exp(-1.8*r)*smoothstep(.09,.22,r);
        gl_FragColor=vec4(emission,light*gate*(1.-smoothstep(.78,.99,r)));}` })));
  cloud.renderOrder=1;
  // Local generator, independent of other scenes' construction and seek order.
  let state=89711;function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
  const locations=[],data=[];
  for(let i=0;i<8600;i++){
    const r=Math.pow(random(),.64)*.95,arm=i%3;
    const width=(random()+random()+random()-1.5)*(.24+.11/(.13+r));
    const a=arm*2*Math.PI/3+4.65*Math.log(1+3.8*r)+width;
    locations.push(r*Math.cos(a),r*Math.sin(a),(random()+random()-1)*(.012+.052*Math.exp(-6*r)));
    data.push(r,random(),random());
  }
  const sg=keep(new T.BufferGeometry());sg.setAttribute('position',new T.Float32BufferAttribute(locations,3));
  sg.setAttribute('seed',new T.Float32BufferAttribute(data,3));
  const clusters=new T.Points(sg,keep(new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 seed;uniform float spread,light,clock,height;varying vec3 star;
      void main(){float a=.038*clock,c=cos(a),s=sin(a);vec3 p=vec3(mat2(c,s,-s,c)*position.xy,position.z);
        star=vec3(seed.y,seed.z,light*(1.-smoothstep(spread*.99,spread*.99+.09,seed.x)));
        vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(height*(.013+.082*pow(seed.y,12.))/max(3.,-eye.z),1.,height*.011);}`,
    fragmentShader:`varying vec3 star;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);
      float spark=exp(-3.*r*r)+.7*pow(max(0.,1.-abs(q.x*q.y)*17.),6.)*(1.-smoothstep(0.,1.,r))*step(.94,star.x);
      vec3 c=mix(vec3(.35,.76,.97),vec3(1.,.77,.46),star.y);
      gl_FragColor=vec4(c,star.z*spark*(.36+.64*star.x)*(1.-smoothstep(.65,1.,r)));}` })));
  clusters.frustumCulled=false;clusters.renderOrder=2;galaxy.add(clusters);
  const pixel=k.mesh(k.scene,keep(new T.BoxGeometry(.22,.22,.22)),[k.mat.sun,k.mat.sun,k.mat.ivory,k.mat.gold,k.mat.lamp,k.mat.sun]);
  const haloMat=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}`,
    fragmentShader:`varying vec2 q;uniform float power;void main(){float d=length(q);float rays=exp(-abs(q.x)*43.-abs(q.y)*4.)+.8*exp(-abs(q.y)*46.-abs(q.x)*3.8);
      gl_FragColor=vec4(vec3(1.,.69,.32),power*(.73*exp(-d*7.)+rays)*(1.-smoothstep(.7,1.,d)));}`}));
  const glow=mesh(k.scene,keep(new T.PlaneGeometry(1.9,1.9)),haloMat);glow.frustumCulled=false;
  const dest=v(),lamp=v(),map=v(),mapScale=v(),mapRotation=new T.Quaternion();
  const discRotation=new T.Quaternion().setFromEuler(new T.Euler(-.88,.18,-.24));
  function update(t,h,whale){
    stage.visible=t>start-.83;pixel.visible=glow.visible=false;
    if(!stage.visible)return;
    atlas.update(t);
    const pour=smooth(t,score.expand-.17,score.universe+.23),print=smooth(t,score.book,score.ours+.22);
    const open=smooth(t,score.pixel-.08,score.universe+.38);
    atlas.mapAnchor.getWorldPosition(map);stage.worldToLocal(map);atlas.mapAnchor.getWorldQuaternion(mapRotation);atlas.mapAnchor.getWorldScale(mapScale);
    galaxy.position.set(-.30,1.82,-.14).lerp(map,print);
    galaxy.quaternion.copy(discRotation).slerp(mapRotation,print);
    const radius=(.18+5.05*open)*(1-print)+1.34*mapScale.x*print;galaxy.scale.setScalar(radius);
    uniforms.spread.value=pour;uniforms.clock.value=t-score.expand;uniforms.height.value=h;
    uniforms.light.value=(.16+.84*open)*smooth(t,score.pixel,score.expand)*(1-print);
    galaxy.visible=uniforms.light.value>.0001;
    const release=smooth(t,start-.56,score.pixel+.13),travel=smooth(t,score.pixel,score.universe);
    whale.localToWorld(lamp.set(-.26,1.59,0));stage.localToWorld(dest.copy(galaxy.position));
    pixel.position.copy(lamp).lerp(dest,travel);
    pixel.position.x+=.82*release*(1-travel);pixel.position.y+=.70*release*(1-travel)+1.04*Math.sin(Math.PI*travel);
    pixel.scale.setScalar((.21+1.00*release)*(1-smooth(t,score.universe,score.book)));
    pixel.rotation.set(.2+.23*release,.32+.75*travel,.08+.26*travel);
    pixel.visible=glow.visible=t<score.book;glow.position.copy(pixel.position);
    haloMat.uniforms.power.value=release*(.32+.74*travel)*(1-smooth(t,score.universe,score.book));
    insect.update(t);
  }
  return {score,update};
}
