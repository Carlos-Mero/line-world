'use strict';

function createDraftingShots(a,cues) {
  const {T,phase,ease,between,place,cel,plane,shader,path,line,circle,type,grid}=a;
  const shots=[];
  const field=new T.Group();
  // A coast chart replaces the convex graticule. Its islands remain legible
  // under the sweep because their outlines are printed on a separate cel.
  cel(field,1600,900,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,w,h);wash.addColorStop(0,'#173346');wash.addColorStop(.69,'#205260');wash.addColorStop(1,'#264455');
    c.fillStyle=wash;c.fillRect(0,0,w,h);grid(c,w,h,50,'#87cfbb18');
    const coast='M-140 -160 L640 -160 Q554 -20 456 33 Q408 77 427 105 Q397 134 350 134 Q302 151 307 172 Q328 185 305 199 Q243 207 213 259 Q208 282 165 288 Q98 293 98 319 Q59 355 9 360 L-110 437 Z';
    const island='M1164 196 Q1202 178 1235 194 L1262 174 Q1303 174 1337 197 Q1382 214 1401 229 L1380 240 Q1323 225 1292 254 Q1265 264 1240 245 L1201 245 Q1185 225 1153 222 Z';
    for(const shape of [coast,island]){
      for(const lw of [44,25,11])path(c,shape,null,'#67aca520',lw);
      path(c,shape,'#477e7e','#8dd0bb',2);
    }
    c.save();c.setLineDash([5,9]);
    path(c,'M110 208 Q390 252 572 153 T902 130 Q1065 164 1169 246',null,'#a0ceba60',1.5);
    path(c,'M36 243 Q352 288 527 205 T835 181 Q929 200 988 238',null,'#85b6ac55',1.5);
    path(c,'M1315 292 Q1380 337 1426 326 T1608 354',null,'#98c3ac65',1.5);c.restore();
    for(const [x,y] of [[614,184],[817,138],[1114,212]]){
      circle(c,x,y,5,null,'#acd1bd',1.5);line(c,[[x-9,y],[x+9,y]],'#96bfaf',1);
    }
    for(const [x,y] of [[303,125],[1316,210],[131,269],[1227,215],[356,84]]){
      for(let i=0;i<4;i++)line(c,[[x+i*11,y+2],[x+i*11+12,y-7]],'#98c5af66',1.6);
    }
    for(let i=0;i<72;i++){
      const v=i*Math.PI/36, major=i%6===0, r=341;
      line(c,[[985+Math.cos(v)*(r-(major?15:6)),416+Math.sin(v)*(r-(major?15:6))],[985+Math.cos(v)*r,416+Math.sin(v)*r]],major?'#b6dfb6':'#6da8a0',major?2:1);
    }
    type(c,'DEFLECTION  /  X–Y',86,99,17,'#b1dbc5');type(c,'P₁',1000,69,18,'#cbe6ce');
    for(const [x,y,l] of [[1375,240,'A'],[203,279,'B'],[1170,140,'N']])type(c,l,x,y,15,'#9dc2b9');
  });
  const sweep={clock:{value:0},spark:{value:0},pass:{value:0}};
  plane(field,1600,900,shader(sweep,`
    uniform float clock,spark,pass;
    void main(){
      vec2 p=vec2(vUv.x*1600.,(1.-vUv.y)*900.)-vec2(985.,416.);
      float r=length(p), angle=atan(p.y,p.x), sweepAngle=clock*1.16-2.6;
      float tail=mod(sweepAngle-angle+12.56637,6.2831853);
      float rings=1.-smoothstep(1.,2.6,abs(mod(r+42.,84.)-42.));
      float spokes=1.-smoothstep(.8,2.,min(abs(p.x),abs(p.y)));
      float fan=exp(-tail*5.)*step(r,336.);
      float echo=length(p-mix(vec2(-96.+clock*13.,-74.+11.*sin(clock*2.)),vec2(-755.,205.),pass));
      float wave=abs(echo-mod(clock*64.,80.));
      float mark=exp(-echo*.10)+.46*exp(-wave*.53)*(1.-smoothstep(10.,80.,echo));
      for(int i=0;i<4;i++){
        float a=float(i)*1.65-.5;vec2 target=vec2(cos(a),sin(a))*(135.+float(i)*36.);
        float since=mod(sweepAngle-a+12.56637,6.2831853);
        float d=length(p-target);
        mark+=exp(-since*1.85)*(.86*exp(-d*.31)+.32*exp(-abs(d-6.-since*16.)*.5));
      }
      float alpha=clamp(.23*rings*step(r,338.)+.13*spokes+fan*.52+mark*(.42+spark*.55),0.,1.);
      gl_FragColor=vec4(mix(vec3(.16,.66,.51),vec3(.76,1.,.57),smoothstep(.22,.85,mark)),alpha);
      /* output */
    }`,true),800,450,2);
  shots.push({group:field,update(t){
    sweep.pass.value=ease(phase(t,cues[0].hits.at(-1)[1],cues[0].end));
    sweep.clock.value=t-cues[0].start+1.75;
    sweep.spark.value=phase(t,cues[0].hits[4][1],cues[0].hits[8][1]);
  }});

  const chart=new T.Group();
  cel(chart,1600,900,(c,w,h)=>{
    c.fillStyle='#fcf0d1';c.fillRect(0,0,w,h);
    grid(c,w,h,50,'#577d8b28');
    path(c,'M0 0 H1600 V98 L0 225 Z','#a7d9cc');
    c.save();c.rotate(-.066);type(c,'WHIRLWIND',85,139,65,'#2f6074',850,'Arial');
    type(c,'POSITION REGISTER     X / Y',528,135,17,'#426a76');c.restore();
    // The tape holes are an encoded sequence of sampled coordinates.
    c.save();c.translate(770,720);c.rotate(-.095);c.fillStyle='#d9ad83';c.fillRect(-90,6,1120,126);
    c.fillStyle='#efc28f';c.fillRect(-100,0,1120,123);
    for(let i=0;i<55;i++){const b=(i*i+5*i+19)%64;
      for(let j=0;j<6;j++)if(b&(1<<j))circle(c,-89+i*22,15+j*17,5,'#9e796d');
      circle(c,-89+i*22,62,2.2,'#90746d');
    }c.restore();
    line(c,[[180,625],[1502,625]],'#467c86',3);
    for(let j=0;j<23;j++){const x=216+56*j;line(c,[[x,625],[x,625+(j%4?8:16)]],'#467c86',2);}
    type(c,'t',1497,658,18,'#467c86');type(c,'y',157,274,18,'#467c86');
    line(c,[[180,277],[180,625]],'#467c86',2);
  });
  const plot={run:{value:0},handoff:{value:0}};
  plane(chart,1600,900,shader(plot,`
    uniform float run,handoff;
    float trajectory(float u){float k=u<.54?u/.54:(u<.84?(u-.54)/.30:(u-.84)/.16);
      return 621.-4.*k*(1.-k)*(u<.54?335.:(u<.84?158.:65.));}
    void main(){
      vec2 p=vec2(vUv.x*1600.,(1.-vUv.y)*900.);float x=clamp((p.x-230.)/1130.,0.,1.);
      float h=trajectory(x),slope=(trajectory(clamp(x+.0003,0.,1.))-trajectory(clamp(x-.0003,0.,1.)))/.678;
      float d=abs(p.y-h)/sqrt(1.+slope*slope);
      float trail=(1.-smoothstep(2.7,4.1,d))*step(.001,x)*step(x,run);
      float i=floor(x*24.+.5)/24.;float sampleD=length(p-vec2(230.+1130.*i,trajectory(i)));
      float dots=(1.-smoothstep(5.,6.5,sampleD))*step(i,run);
      vec2 cursor=mix(vec2(230.+1130.*run,trajectory(run)),vec2(672.,486.),handoff);
      cursor.y-=110.*sin(3.14159*handoff);
      // Drop the newest four measured ordinates to their time-axis ticks.
      float tick=floor(x*24.+.5)/24.,age=run-tick;
      float guide=(1.-smoothstep(1.,2.8,abs(p.x-230.-1130.*tick)))*step(trajectory(tick),p.y)*step(p.y,621.);
      guide*=step(0.,age)*(1.-smoothstep(.01,.18,age))*smoothstep(.27,.48,fract(p.y/13.))*(1.-handoff);
      float ball=length(p-cursor);
      vec3 col=mix(vec3(.10,.35,.38),vec3(.91,.26,.14),step(ball,13.));
      col=mix(col,vec3(1.,.80,.39),step(ball,7.));
      gl_FragColor=vec4(col,max(max(trail,dots),max(.71*guide,1.-smoothstep(13.,15.,ball))));
      /* output */
    }`,true),800,450,2);
  const registerCanvas=document.createElement('canvas');
  registerCanvas.width=342;registerCanvas.height=92;
  const registerMap=new T.CanvasTexture(registerCanvas);registerMap.colorSpace=T.SRGBColorSpace;
  plane(chart,342,92,new T.MeshBasicMaterial({map:registerMap,transparent:true}),1307,124,4);
  const register=registerCanvas.getContext('2d');
  let lastSample=-1;
  function readout(progress){
    const sample=Math.floor(progress*24);if(sample===lastSample)return;lastSample=sample;
    const x=sample/24, k=x<.54?x/.54:x<.84?(x-.54)/.30:(x-.84)/.16;
    const y=Math.round(4*k*(1-k)*(x<.54?335:x<.84?158:65));
    register.clearRect(0,0,342,92);
    type(register,'X',16,28,18,'#467784');type(register,'Y',177,28,18,'#467784');
    type(register,String(Math.round(x*1130)).padStart(4,'0'),44,61,39,'#346478');
    type(register,String(y).padStart(3,'0'),209,61,39,'#bc7162');registerMap.needsUpdate=true;
  }
  shots.push({group:chart,update(t){
    const c=cues[1];plot.run.value=phase(t,c.start,c.hits[7][1]);
    plot.handoff.value=ease(phase(t,c.hits.at(-1)[1],c.end));
    readout(plot.run.value);
  }});

  const desk=new T.Group();
  cel(desk,1600,900,(c,w,h)=>{
    c.fillStyle='#ade0d2';c.fillRect(0,0,w,h);
    path(c,'M0 65 L1600 0 V126 L0 330 Z','#d8eed9');
    path(c,'M0 430 L1600 286 V900 H0 Z','#eabd8e');
    for(let i=0;i<11;i++) line(c,[[0,505+i*45],[1600,355+i*45]],'#be917a',1.5);
    // A sloping function-key bank beside the TX-2 drawing display.
    path(c,'M-60 452 L514 399 L628 693 L-30 793 Z','#4f7b89','#35576b',4);
    path(c,'M-40 444 L504 397 L580 605 L-30 707 Z','#e8ddbd','#45667a',4);
    for(let r=0;r<3;r++)for(let i=0;i<7;i++){
      const x=18+i*62+r*11,y=485+52*r-i*6;
      path(c,`M${x} ${y}l40 -4 8 23 -42 5z`,['#437886','#6ca5a5','#db826c','#e6ba6e'][(i+2*r)%4],'#476075',2);
    }
    path(c,'M490 92 L1325 59 L1399 107 L1399 712 L1329 752 L510 731 Z','#65999f','#314f65',6);
    path(c,'M474 86 Q474 67 495 66 L1297 66 Q1328 66 1328 98 V713 H475 Z','#e0dfc5','#446678',5);
    path(c,'M511 138 H1232 V610 H511 Z','#789aa2','#38576a',7);
    type(c,'SKETCHPAD   /   1963',535,665,19,'#426778');
    type(c,'TX–2',535,114,27,'#35556c',800);type(c,'GRAPHICAL DISPLAY',639,111,14,'#536d79');
    for(let j=0;j<5;j++)line(c,[[1263,187+j*22],[1294,185+j*22]],'#71868a',4);
    for(let j=0;j<3;j++){circle(c,1274,423+j*73,21,'#415d72','#375168',3);line(c,[[1271,416+j*73],[1280,407+j*73]],'#e5cf9e',3);}
    type(c,'LIGHT PEN',1016,671,16,'#41677b');circle(c,1186,662,12,'#da7966');
  });

  const display={x:872,y:373,w:664,h:412};
  const closeZoom=2.48;
  // In close-up the finished strokes occupy the same coordinates as the
  // triangle on the following exposure sheet. The nib and beam share this path.
  const wing=a.wing;
  const stroke=[wing.fold,wing.tail,wing.nose,wing.heel,wing.fold,wing.nose];
  const knots=stroke.map(([x,y])=>[.5+(x-800)/(display.w*closeZoom),.5+(y-450)/(display.h*closeZoom)]);
  const ink={progress:{value:0},contact:{value:0},snap:{value:0},tip:{value:new T.Vector2()}};
  plane(desk,display.w,display.h,shader(ink,`
    uniform float progress,contact,snap;uniform vec2 tip;
    const vec2 pts[6]=vec2[6](${knots.map(p=>'vec2('+p.join(',')+')').join(',')});
    void main(){
      vec2 uv=vec2(vUv.x,1.-vUv.y),aspect=vec2(${display.w/display.h},1.);
      vec2 p=uv*aspect;
      vec3 col=mix(vec3(.022,.065,.083),vec3(.045,.14,.151),1.-length(uv-.5));
      vec2 cell=abs(fract(p*18.+.5)-.5);
      col+=vec3(.011,.026,.024)*(1.-smoothstep(.005,.032,min(cell.x,cell.y)));
      float reticle=abs(length(p-pts[0]*aspect)-.020);
      col+=vec3(.17,.43,.33)*(1.-smoothstep(.001,.003,reticle))*(1.-smoothstep(0.,.55,progress));
      // Acquisition gate on the pickup, then orthogonal guides through the live nib.
      vec2 delta=abs(p-tip*aspect);
      float gate=max(delta.x,delta.y);
      float corners=(1.-smoothstep(.001,.003,abs(gate-.037)))*smoothstep(.020,.024,min(delta.x,delta.y));
      float axes=(1.-smoothstep(.0005,.0019,min(delta.x,delta.y)))*smoothstep(.024,.039,gate)*(1.-smoothstep(.09,.14,gate));
      col+=vec3(.39,.71,.38)*(corners*(.8-.37*contact)+contact*axes*.65);
      for(int i=0;i<5;i++){
        float k=clamp(progress-float(i),0.,1.);vec2 a=pts[i]*aspect,b=pts[i+1]*aspect;
        float d=seg(p,a,mix(a,b,max(.00001,k)));
        col+=vec3(.31,.83,.51)*((1.-smoothstep(.0015,.0038,d))+.24*exp(-d*130.))*step(.0001,k);
        float box=abs(max(abs(p.x-b.x),abs(p.y-b.y))-.008);
        col+=vec3(.76,.46,.15)*(1.-smoothstep(.001,.003,box))*step(.995,k);
      }
      float nib=length((uv-tip)*aspect), ring=abs(length(p-pts[5]*aspect)-.020);
      col+=contact*vec3(.58,.97,.57)*exp(-nib*270.) + snap*vec3(.80,.42,.20)*(1.-smoothstep(.001,.003,ring));
      gl_FragColor=vec4(col,1.);
      /* output */
    }`),display.x,display.y,4);
  const stylus=new T.Group();desk.add(stylus);
  // Draw in nib-local coordinates so tilt and lift always pivot at the hit.
  cel(stylus,326,58,c=>{
    path(c,'M2 29 L35 17 64 15 77 9 H253 Q269 9 278 16 L296 17 307 21 307 36 296 41 276 42 Q269 49 252 49 H78 L62 43 35 40 Z','#31566b','#223d52',3);
    path(c,'M2 29 L36 20 44 23 40 33Z','#ffe2a1');path(c,'M37 20 L70 16 72 23 44 27Z','#a7c8be');
    path(c,'M83 14 H249 Q258 14 265 18 L248 21 H80Z','#96c6c7');
    path(c,'M166 10 H176 V48 H166Z','#df8874');path(c,'M275 18 H296 V23 H278Z','#a2baba');
    for(let x=83;x<126;x+=6)line(c,[[x,26],[x-4,40]],'#648b98',2);
    line(c,[[212,27],[242,27]],'#527c8a',3);
  },800+161,450,0,true);
  // Keep the lead plugged into the console as the pen moves. The narrow
  // ribbon follows a cubic in desk coordinates, with its first tangent at the barrel.
  const jack=new T.Vector2(1186,662);
  const cable=new T.CubicBezierCurve(new T.Vector2(),new T.Vector2(),new T.Vector2(1356,729),jack);
  const sections=44,cableGeo=new T.BufferGeometry();
  const cableCoords=new T.BufferAttribute(new Float32Array((sections+1)*6),3);
  cableCoords.setUsage(T.DynamicDrawUsage);cableGeo.setAttribute('position',cableCoords);
  const indices=[];
  for(let j=0;j<sections;j++){const k=2*j;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  cableGeo.setIndex(indices);
  const wire=new T.Mesh(cableGeo,new T.MeshBasicMaterial({color:0x355564,side:T.DoubleSide}));
  wire.frustumCulled=false;wire.position.z=6;desk.add(wire);
  const sample=new T.Vector2(),tangent=new T.Vector2();
  function flexLead(x,y,angle,scale){
    const dx=Math.cos(angle),dy=-Math.sin(angle);
    cable.v0.set(x+304*scale*dx,y+304*scale*dy);
    cable.v1.set(cable.v0.x+82*dx,cable.v0.y+82*dy);
    for(let j=0;j<=sections;j++){
      cable.getPoint(j/sections,sample);cable.getTangent(j/sections,tangent);
      const nx=-tangent.y*1.5,ny=tangent.x*1.5;
      cableCoords.setXYZ(2*j,sample.x+nx-800,450-sample.y-ny,0);
      cableCoords.setXYZ(2*j+1,sample.x-nx-800,450-sample.y+ny,0);
    }
    cableCoords.needsUpdate=true;
  }
  const reading=cues[2],drawing=cues[3];
  const corners=[drawing.start,drawing.hits[3][1],drawing.hits[6][1]+.18,
    drawing.hits[10][1]+.08,drawing.hits.at(-1)[1],drawing.hits.at(-1)[1]+.37];
  function updateDesk(t){
    const push=ease(phase(t,reading.hits[4][1]-.06,reading.end));
    const zoom=between(1,closeZoom,push);
    desk.scale.set(zoom,zoom,1);desk.position.set(-72*zoom*push,-77*zoom*push,0);
    let segment=0;
    while(segment<corners.length-2 && t>=corners[segment+1])segment++;
    const k=phase(t,corners[segment],corners[segment+1]);
    // Ease into each corner briefly; the long middle of each stroke travels at speed.
    const travel=.68*k+.32*ease(k);
    const uv=ink.tip.value;
    uv.set(between(knots[segment][0],knots[segment+1][0],travel),
      between(knots[segment][1],knots[segment+1][1],travel));
    ink.progress.value=t<drawing.start?0:segment+travel;
    const lift=ease(phase(t,corners.at(-1)+.035,drawing.end));
    ink.contact.value=ease(phase(t,reading.end-.12,drawing.start+.06))*(1-lift);
    ink.snap.value=ease(phase(t,corners.at(-1)-.025,corners.at(-1)+.07));
    const dock=ease(phase(t,reading.hits[4][1]-.15,reading.end-.08));
    const fx=display.x+(uv.x-.5)*display.w,fy=display.y+(uv.y-.5)*display.h;
    const x=between(1219,fx,dock)+99*lift,y=between(718,fy,dock)-63*Math.sin(Math.PI*dock)-62*lift;
    place(stylus,x,y,8);stylus.rotation.z=between(.77,-.36,dock)+.12*lift;
    stylus.scale.setScalar(between(.77,.43,dock));
    flexLead(x,y,stylus.rotation.z,stylus.scale.x);
  }
  // Two successive shots are two framings of this one physical setup.
  shots.push({group:desk,update:updateDesk},{group:desk,update:updateDesk});
  return shots;
}
