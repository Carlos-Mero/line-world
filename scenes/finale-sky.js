'use strict';

function createFinaleSky(T,k){
  const {v,group,mesh,keep,scene}=k,back=group();
  // A narrow band of illuminated dust leaves the surrounding space pure black.
  const material=keep(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{glow:{value:1}},
    vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 direction;uniform float glow;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1117,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float cloud(vec2 p){return .54*noise(p)+.27*noise(p*2.09+14.)+.13*noise(p*4.39+33.)+.06*noise(p*8.63);}
      void main(){vec3 d=normalize(direction);float a=atan(d.x,-d.z),y=d.y;
        float ridge=.095+.24*sin(a*1.9-.55)+.085*sin(a*5.1+1.5);
        vec2 uv=vec2(a*2.50,(y-ridge)*4.);
        float shape=cloud(uv*2.8+vec2(12.8,23.5));float lane=uv.y+.48*(shape-.5);
        float bank=exp(-lane*lane*4.8)*smoothstep(.24,.86,shape);
        float cut=cloud(uv*5.+6.*shape);float peaks=smoothstep(.48,.79,cut);
        vec3 pigment=mix(vec3(.060,.066,.183),vec3(.045,.31,.36),smoothstep(-.55,.70,sin(a*3.+1.)));
        pigment=mix(pigment,vec3(.44,.13,.20),.8*smoothstep(.26,.80,noise(uv*2.+21.)));
        vec3 c=pigment*bank*(.34+peaks*1.19);
        float vein=abs(lane+.20*sin(a*7.+3.*shape)-.16);
        c+=vec3(.16,.20,.25)*exp(-55.*vein)*bank*(.3+peaks);
        gl_FragColor=vec4(c*glow,1.);}`}));
  const sky=mesh(back,keep(new T.SphereGeometry(82,60,32)),material);sky.frustumCulled=false;sky.renderOrder=-20;
  let s=9843;const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const coords=[],props=[];
  for(let j=0;j<9400;j++){
    const a=rand()*Math.PI*2-Math.PI;
    const y=j<5700?rand()*2-1:Math.max(-.995,Math.min(.995,.095+.24*Math.sin(a*1.9-.55)+.085*Math.sin(a*5.1+1.5)+(rand()+rand()-1)*.18));
    const r=Math.sqrt(1-y*y),dist=51+21*rand();coords.push(dist*r*Math.sin(a),dist*y,-dist*r*Math.cos(a));
    props.push(rand(),rand(),rand());
  }
  const geometry=keep(new T.BufferGeometry());geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('spark',new T.Float32BufferAttribute(props,3));
  const u={clock:{value:0},height:{value:720}};
  const stars=new T.Points(geometry,keep(new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 spark;uniform float clock,height;varying vec3 S;void main(){S=spark;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=max(1.2,height/720.*(1.12+2.7*pow(S.x,4.)+11.*pow(S.x,52.))*(.94+.085*sin(clock*2.+S.y*63.)));}`,
    fragmentShader:`varying vec3 S;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),large=smoothstep(.87,1.,S.x);
      float dot=(1.-smoothstep(.05,mix(1.,.35,large),r));float cross=max(exp(-abs(q.x)*19.)*(1.-abs(q.y)),exp(-abs(q.y)*19.)*(1.-abs(q.x)));
      float a=(dot+.72*large*cross)*(.38+.62*S.z);if(a<.023)discard;
      gl_FragColor=vec4(mix(vec3(.51,.79,.94),vec3(1.,.75,.47),S.y),a);}` })));
  back.add(stars);stars.frustumCulled=false;stars.renderOrder=-10;
  // The familiar folded glider returns as a small navigation constellation.
  const chart=group(back);chart.position.set(-18.1,4.8,-49);
  const map=[v(-3.6,.8,0),v(3.7,2.3,0),v(-.15,-1.8,0),v(-1.14,-.05,0),v(-1.72,-1.16,0)];
  const folds=k.lines(chart,[[0,1],[1,2],[2,3],[3,0],[3,1],[3,4],[4,2]].flatMap(([a,b])=>[map[a],map[b]]),0x80c6d3);
  folds.material.transparent=true;folds.material.depthWrite=false;
  const nodes=map.map((p,i)=>k.ball(chart,i===1?k.mat.lamp:k.mat.ice,p.x,p.y,p.z,.063));
  return {update(t,camera,h,glow){
    u.clock.value=t;u.height.value=h;material.uniforms.glow.value=glow;back.position.copy(camera.position);
    const rise=T.MathUtils.smoothstep(t,1.32,2.18),age=rise*(1-.76*T.MathUtils.smoothstep(t,3.4,6.));
    chart.visible=rise>.001;folds.material.opacity=.62*age;nodes.forEach(o=>o.scale.setScalar(.066*Math.sqrt(age)));
  }};
}

// A packet departs the outer epicycle and climbs the same arc as its ink trail.
function createFinaleSignal(T,k){
  const flight=k.group(),tracks=[],beads=[],v=k.v;
  for(let j=0;j<3;j++){
    const g=k.keep(new T.BufferGeometry()),a=new T.BufferAttribute(new Float32Array(81*3),3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',a);const m=k.keep(new T.LineBasicMaterial({color:[0xffdf98,0x73d0d3,0xc49ac2][j],transparent:true,depthWrite:false}));
    const line=new T.Line(g,m);line.frustumCulled=false;flight.add(line);tracks.push({g,a,m});
    for(let n=0;n<5;n++)beads.push(k.ball(flight,j===1?k.mat.ice:k.mat.lamp,0,0,0,.035));
  }
  const tmp=v();
  function update(t,reach,fade,origin,dest){
    flight.visible=reach>.001&&fade<.999;if(!flight.visible)return;
    const curve=new T.CubicBezierCurve3(origin,v(origin.x+1.70,origin.y+.6,origin.z+.33),v(dest.x-1.8,dest.y-.48,dest.z-.4),dest);
    function point(p,j,out){curve.getPoint(p,out);const a=p*11.+t*2+j*2.094,spread=.18*Math.sin(p*Math.PI);
      out.x+=spread*Math.cos(a);out.y+=spread*.6*Math.sin(a);out.z+=spread*Math.sin(a);}
    tracks.forEach(({g,a,m},j)=>{
      for(let i=0;i<=80;i++){point(i/80,j,tmp);a.setXYZ(i,tmp.x,tmp.y,tmp.z);}
      a.needsUpdate=true;g.setDrawRange(0,1+Math.floor(80*reach));m.opacity=(1-fade)*.72;
      for(let n=0;n<5;n++){const progress=(t*.90+n/5+j*.08)%1,b=beads[j*5+n];b.visible=progress<reach;
        point(progress,j,b.position);b.scale.setScalar(.030*(1-fade));}
    });
  }
  return {update};
}
