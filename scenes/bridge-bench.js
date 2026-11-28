'use strict';

// Fit angle and radius by differentiating smooth image coverage at every pixel.
function bridgeBladeFit(){
  const target=[.49,1.02],grid=[],states=[],sig=x=>1/(1+Math.exp(-38*x));
  function mask(x,y,angle,radius){
    let outside=1,angleGrad=0,radiusGrad=0;
    for(let j=0;j<4;j++){
      const a=angle+j*Math.PI/2,s=x*Math.cos(a)+y*Math.sin(a),q=-x*Math.sin(a)+y*Math.cos(a);
      const a0=sig(s-.14),a1=sig(radius-s),a2=sig(q+.032),a3=sig(.08+.13*s-q);
      const cov=a0*a1*a2*a3;
      const dA=38*cov*((1-a0)*q-(1-a1)*q-(1-a2)*s+(1-a3)*(.13*q+s));
      const dR=38*cov*(1-a1);
      angleGrad=angleGrad*(1-cov)+outside*dA;radiusGrad=radiusGrad*(1-cov)+outside*dR;outside*=1-cov;
    }
    return [1-outside,angleGrad,radiusGrad];
  }
  for(let j=0;j<40;j++)for(let i=0;i<40;i++){
    const x=(i-19.5)*.061,y=(j-19.5)*.061;grid.push([x,y,mask(x,y,...target)[0]]);
  }
  let angle=.19,radius=.65;
  for(let step=0;step<78;step++){
    let loss=0,ga=0,gr=0;
    for(const [x,y,ref] of grid){
      const [v,da,dr]=mask(x,y,angle,radius),err=v-ref;loss+=err*err;ga+=2*err*da;gr+=2*err*dr;
    }
    states.push({angle,radius,loss:loss/grid.length});
    if(loss/grid.length<1e-8)break;
    angle-=.20*ga/grid.length;radius-=.72*gr/grid.length;
  }
  return {states,target};
}

function createBridgeBench(T,art,images,cues){
  const {cel,plane,path,line,circle,type}=art,scene=new T.Scene(),camera=art.camera();
  const photo=new T.Group(),book=new T.Group();scene.add(photo,book);
  const ink='#324f59',gold='#e6b365',paper='#fff0ce',teal='#548f92';
  function rect(c,x,y,w,h,r,fill,stroke,lineWidth=3){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth;c.stroke();}
  }
  function screw(c,x,y){circle(c,x,y,7,'#c7c3a4',ink,2);line(c,[[x-4,y+2],[x+4,y-2]],ink,1.5);}
  function field(c,w,h,top,bottom){
    const g=c.createLinearGradient(0,0,w*.65,h);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let j=0;j<34;j++)line(c,[[j*74-280,0],[j*74+220,h]],'#ecf1d417',2);
  }
  cel(photo,2000,1100,(c,w,h)=>{
    field(c,w,h,'#a3c4af','#528184');c.translate(200,100);
    rect(c,55,67,1501,690,27,'#507b7d',ink);rect(c,50,51,1501,680,24,'#dbc9a4',ink);
    rect(c,71,69,1460,641,16,'#477378',ink);rect(c,89,90,1422,598,11,'#345966','#719496');
    for(let j=0;j<28;j++)line(c,[[112+j*52,101],[112+j*52,672]],'#71979044',1);
    for(let j=0;j<12;j++)line(c,[[102,115+j*48],[1498,115+j*48]],'#71979044',1);
    for(const x of [80,1520])for(const y of [80,703])screw(c,x,y);
    for(let j=0;j<59;j++)line(c,[[626+14*j,678],[626+14*j,678+(j%5?5:12)]],'#b7c8b3',2);
    rect(c,597,639,830,12,6,'#233d4a','#789795',2);
    for(let j=0;j<8;j++)rect(c,208+32*j,707,20,6,3,'#7e897c');
  },800,450,-42);
  function printFrame(parent,w,h,caption){
    return cel(parent,w+42,h+79,(c,W,H)=>{
      rect(c,5,9,W-9,H-12,5,'#253f48a8');rect(c,2,2,W-12,H-16,5,paper,'#8d937c',2);
      rect(c,15,15,w+4,h+3,1,'#374f56');
      type(c,caption,20,H-27,Math.round(w*.039),ink,700,'monospace');
      // View-registration corners remain on the paper as the photograph moves.
      for(const [x,y,sx,sy] of [[10,10,1,1],[W-20,10,-1,1],[10,H-46,1,-1],[W-20,H-46,-1,-1]]){
        line(c,[[x+sx*21,y],[x,y],[x,y+sy*17]],'#c08053',3);
      }
      for(let j=0;j<4;j++)circle(c,W-39-j*11,H-31,2.2,j===0?gold:'#9da58a');
    },800,450,0,true);
  }
  const thumbMat=view=>new T.ShaderMaterial({uniforms:{film:{value:view.texture}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform sampler2D film;void main(){vec4 s=texture2D(film,p);
      gl_FragColor=vec4(s.rgb+(1.-s.a)*mix(vec3(.64,.81,.74),vec3(.32,.57,.62),p.y),1.);}`});
  const prints=[],plates=[];
  for(const [j,angle] of [9,0,1].entries()){
    const g=new T.Group();photo.add(g);printFrame(g,330,214,['01   −36°','02     0°','03   +36°'][j]);
    plates.push(plane(g,330,214,thumbMat(images.views[angle]),796,430,2));prints.push(g);
  }
  const proof=new T.Group();photo.add(proof);printFrame(proof,673,466,'NOVEL VIEW');
  const developed=plane(proof,673,466,images.fieldMat,796,430,2);
  const slider=cel(photo,76,37,c=>{rect(c,3,3,69,27,6,'#e8bb77',ink);for(let j=0;j<5;j++)line(c,[[21+j*6,9],[21+j*6,22]],'#94794e',2);},800,647,18,true);

  const fit=bridgeBladeFit();
  cel(book,2000,1100,(c,w,h)=>{
    field(c,w,h,'#90b8ab','#689895');c.translate(200,100);
    rect(c,74,84,1453,638,18,'#546e70',ink);rect(c,65,63,1450,635,15,'#c27860',ink);
    rect(c,82,46,1413,629,8,'#d2bda2','#856f63');rect(c,92,29,1395,631,8,paper,'#a2947d');
    rect(c,109,52,1360,585,4,'#f6e6c1','#afb29a',2);
    for(let j=0;j<48;j++)line(c,[[127+j*28,69],[127+j*28,622]],'#95b3a03c',1);
    for(let j=0;j<20;j++)line(c,[[120,72+j*28],[1455,72+j*28]],'#95b3a03c',1);
    line(c,[[598,54],[598,636]],'#c3b79c',3);
    type(c,'ROTOR STUDY',151,123,32,ink,700,'monospace');
    type(c,'REFERENCE',155,167,18,'#647e79',600,'monospace');
    rect(c,148,188,376,249,4,'#d4c5a5','#879082',2);
    type(c,'IMAGE ERROR',157,481,17,teal,700,'monospace');
    line(c,[[153,500],[153,582],[520,582]],'#829789',2);
    for(let j=0;j<=4;j++)line(c,[[153,505+j*19],[520,505+j*19]],'#c5c6aa',1);
    for(let j=0;j<13;j++){const x=143+j*105;circle(c,x,51,5,'#726e62');rect(c,x-3,20,6,33,3,'#b69974','#596d68',1);}
    type(c,'INVERSE RENDERING',1060,93,20,teal,600,'monospace');
  },800,450,-40);
  plane(book,358,234,thumbMat(images.views[0]),334,311,1);
  const chart=cel(book,380,90,c=>{
    const pts=fit.states.map((s,j)=>[7+363*j/(fit.states.length-1),82-74*s.loss/fit.states[0].loss]);
    line(c,pts,'#cc7854',4);
    pts.forEach(([x,y],j)=>{if(j%3===0)circle(c,x,y,3.3,'#f8e8bb','#a55d44',1.8);});
  },336,541,2,true);
  const nib=cel(book,24,24,c=>{circle(c,12,12,8,paper,ink,2);circle(c,12,12,3.5,'#cf7852');},800,450,4,true);
  chart.material.onBeforeCompile=sh=>{sh.uniforms.progress=progress;sh.fragmentShader='uniform float progress;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vMapUv.x>progress)discard;');};
  const progress={value:0},bladeU={angle:{value:0},lengthR:{value:1},target:{value:new T.Vector2(...fit.target)},join:{value:0}};
  const drawing=new T.ShaderMaterial({uniforms:bladeU,transparent:true,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform vec2 target;uniform float angle,lengthR,join;
      vec3 blades(vec2 v,float a,float len){float mask=0.,rib=0.,crossbar=0.;
        for(int i=0;i<4;i++){float t=a+1.5707963*float(i);vec2 d=vec2(cos(t),sin(t)),q=vec2(dot(v,d),dot(v,vec2(-d.y,d.x)));
          float dist=max(max(.14-q.x,q.x-len),max(-.032-q.y,q.y-.08-.13*q.x));
          float inside=1.-smoothstep(-.007,.007,dist);mask=max(mask,inside);
          rib=max(rib,inside*(1.-smoothstep(.012,.023,abs(q.y))));
          crossbar=max(crossbar,inside*(1.-smoothstep(.055,.115,abs(fract(7.*q.x)-.5))));}
        return vec3(mask,rib,crossbar);}
      void main(){vec2 v=(p-.5)*2.48;float r=length(v);
        vec3 ref=blades(v,target.x,target.y),model=blades(v,angle,lengthR);
        float ring=1.-smoothstep(.002,.008,min(abs(r-1.15),abs(r-.80)));
        float tick=(1.-smoothstep(.03,.08,abs(fract(atan(v.y,v.x)*11.459)-.5)))*smoothstep(1.07,1.10,r)*(1.-smoothstep(1.15,1.16,r));
        float axis=1.-smoothstep(.002,.009,min(abs(v.x),abs(v.y)));
        vec3 col=vec3(.24,.40,.38);float op=.54*max(tick,max(ring,axis*.55));
        if(ref.x>.01){col=mix(vec3(.68,.34,.23),vec3(.90,.60,.41),step(.5,fract((v.x+v.y)*28.)));op=max(op,ref.x*.87);}
        if(model.x>.01){
          col=mix(vec3(.11,.45,.47),vec3(.84,.49,.17),join);
          float tip=smoothstep(lengthR-.135,lengthR-.122,r)*(1.-smoothstep(lengthR-.084,lengthR-.069,r));
          col=mix(col,vec3(.61,.19,.095),tip*join);
          col=mix(col,vec3(.085,.20,.23),max(model.y,model.z*.70));op=max(op,model.x);
        }
        // The arc shrinks to zero as the recovered orientation meets the reference.
        float a=atan(sin(atan(v.y,v.x)-angle),cos(atan(v.y,v.x)-angle));
        float error=atan(sin(target.x-angle),cos(target.x-angle));
        if(a*sign(error)>0. && abs(a)<abs(error)){
          float residual=1.-smoothstep(.007,.018,abs(r-.95));
          col=mix(col,vec3(.85,.39,.16),residual);op=max(op,residual);
        }
        if(r<.15){col=r>.122?vec3(.15,.36,.39):r>.068?vec3(.94,.62,.24):vec3(.26,.34,.34);op=1.;}
        gl_FragColor=vec4(col,op);}`});
  plane(book,632,632,drawing,1027,362,5);
  function draw(renderer,i,t){
    const c=cues[i],ramp=(a,b)=>art.ease(art.phase(t,c.hits[a][1],c.hits[b][1]));
    photo.visible=i===1;book.visible=i===4;
    if(i===1){
      const fan=ramp(0,5),select=ramp(6,12);
      prints.forEach((g,j)=>{art.place(g,344+(j-1)*(31+68*fan),317+(j-1)*(35+61*fan),4+j*2);g.rotation.z=(j-1)*(.06+.095*fan);});
      art.place(proof,1042-37*select,371,14);proof.rotation.z=-.046+.043*select;
      images.u.angle.value=.53-.96*select-.05*fan;
      art.place(slider,1247-540*select,646,18);
      camera.zoom=1.01+.13*select;camera.position.x=68*select;camera.position.y=9+8*select;
    }else{
      const solve=ramp(3,10),pos=solve*(fit.states.length-1),k=Math.floor(pos),b=fit.states[Math.min(k+1,fit.states.length-1)],a=fit.states[k];
      bladeU.angle.value=T.MathUtils.lerp(a.angle,b.angle,pos-k);bladeU.lengthR.value=T.MathUtils.lerp(a.radius,b.radius,pos-k);bladeU.join.value=ramp(7,9);
      progress.value=solve;camera.zoom=1.005+.046*solve;camera.position.x=8+15*solve;camera.position.y=16;
      const loss=T.MathUtils.lerp(a.loss,b.loss,pos-k);
      art.place(nib,153+363*solve,578-74*loss/fit.states[0].loss,4);
    }
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  // Project the printed image, including the moving card and bench camera.
  // The edit can now hinge on this exact sheet at every export resolution.
  const centre=new T.Vector3(),edge=new T.Vector3();
  function printRect(front,rect){
    const image=front?plates[2]:developed,{width,height}=image.geometry.parameters;
    centre.set(0,0,0);image.localToWorld(centre).project(camera);
    edge.set(width/2,0,0);image.localToWorld(edge).project(camera);
    rect.set(.5+.5*centre.x,.5+.5*centre.y,.5*Math.hypot((edge.x-centre.x)*16/9,edge.y-centre.y),Math.atan2(edge.y-centre.y,(edge.x-centre.x)*16/9));
    return height/width;
  }
  return {draw,printRect,dispose(){const owned=new Set();scene.traverse(o=>{if(!o.isMesh)return;owned.add(o.geometry);if(o.material!==images.fieldMat){owned.add(o.material);if(o.material.map)owned.add(o.material.map);}});owned.forEach(o=>o.dispose());}};
}
