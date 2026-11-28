'use strict';

function createRapObjects(T,art){
  const owned=new Set(),keep=x=>(owned.add(x),x),materials=[];
  function material(hex,metalness=0,roughness=.65){
    const m=keep(new T.MeshStandardMaterial({color:hex,metalness,roughness}));
    m.userData.index=materials.length;m.userData.metal=metalness;m.userData.rough=roughness;materials.push(m);return m;
  }
  const c={ink:material(0x294655,.21,.39),blue:material(0x277887,.42,.24),sea:material(0x419d9e,.27,.28),
    mint:material(0x94d3be,.12,.29),pale:material(0xffe9ba,.04,.48),amber:material(0xf4ae68,.10,.35),
    coral:material(0xdf785e,.12,.44),gold:material(0xe6b368,.91,.21),copper:material(0xc47b54,.86,.43),
    ivory:material(0xfff4d9,.06,.27),slate:material(0x526a77,.20,.57),wood:material(0xab795e,.0,.84),
    darkwood:material(0x785f56,0,.77),leaf:material(0x78ae91,0,.86),rock:material(0x81968e,0,.9),
    flame:material(0xffdc94,.06,.2)};
  c.flame.emissive.setHex(0xffb84c);c.flame.emissiveIntensity=.27;
  const boxGeo=keep(new T.BoxGeometry()),orbGeo=keep(new T.SphereGeometry(1,28,18));
  const cylinders=new Map();
  function mesh(g,geo,mat,x,y,z,sx=1,sy=1,sz=1){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;
  }
  function group(g,x=0,y=0,z=0){const o=new T.Group();if(g)g.add(o);o.position.set(x,y,z);return o;}
  const box=(g,x,y,z,w,h,d,m)=>mesh(g,boxGeo,m,x,y,z,w,h,d);
  const orb=(g,x,y,z,w,h,d,m)=>mesh(g,orbGeo,m,x,y,z,w,h,d);
  function cyl(g,x,y,z,r,h,ratio,m,n=24){
    const key=ratio+'/'+n;
    if(!cylinders.has(key))cylinders.set(key,keep(new T.CylinderGeometry(ratio,1,1,n)));
    return mesh(g,cylinders.get(key),m,x,y,z,r,h,r);
  }
  function rod(g,a,b,r,m,n=8){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5);
    const o=cyl(g,mid.x,mid.y,mid.z,r,p.distanceTo(q),1,m,n);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return o;
  }
  function sign(g,x,y,z,w,h,word,sub){
    const tex=keep(art.texture(640,154,(ctx)=>{
      ctx.fillStyle='#32535d';ctx.fillRect(0,0,640,154);ctx.strokeStyle='#e9ca8b';ctx.lineWidth=3;ctx.strokeRect(7,7,626,140);
      ctx.textAlign='center';art.type(ctx,word,320,91,61,'#fff0c8',650,'Georgia');art.type(ctx,sub,320,129,21,'#d3dfc2',600);
    }));
    return mesh(g,keep(new T.PlaneGeometry(w,h)),keep(new T.MeshBasicMaterial({map:tex})),x,y,z);
  }
  function crest(g,x,y,z,r,m){
    const s=new T.Shape();for(let j=0;j<10;j++){const a=Math.PI*.5+j*Math.PI/5,k=j%2?.44:1;s[j?'lineTo':'moveTo'](r*k*Math.cos(a),r*k*Math.sin(a));}
    s.closePath();return mesh(g,keep(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false})),m,x,y,z);
  }
  return {T,c,owned,keep,materials,mesh,group,box,orb,cyl,rod,sign,crest,dispose(){owned.forEach(o=>o.dispose());}};
}

function createRapBird(k){
  const {T,c,group,orb,cyl,rod,mesh,keep,crest}=k;
  const root=group(),body=group(root),legs=group(root,-.04,.34,0),wings=[],tips=[];
  // Cut enamel and metal from one shared shell. Smooth normals agree across
  // the inlay, which also keeps the colour boundary clean in the reflection.
  function shell(cx,cy,rx,ry,rz,rise,back,border,breast,angle){
    const point=(u,v)=>new T.Vector3(cx+rx*Math.sin(u),cy+rise*Math.sin(u)+ry*Math.cos(u)*Math.cos(v),
      rz*Math.cos(u)*(1+.09*Math.sin(u))*Math.sin(v));
    const materials=[breast,border,back,border,breast],steps=[10,1,18,1,10];
    materials.forEach((mat,band)=>{
      const vertices=[],normals=[],indices=[],around=steps[band],along=36;
      for(let j=0;j<=along;j++){
        const u=(j/along-.5)*(Math.PI-.0001),seam=angle+.17*Math.cos(2*u+.6);
        const stops=[-Math.PI,-seam-.020,-seam,seam,seam+.020,Math.PI];
        for(let i=0;i<=around;i++){
          const v=T.MathUtils.lerp(stops[band],stops[band+1],i/around);
          const p=point(u,v),du=point(u+.0001,v).sub(point(u-.0001,v)),dv=point(u,v+.0001).sub(point(u,v-.0001));
          vertices.push(...p.toArray());normals.push(...dv.cross(du).normalize().toArray());
          if(i&&j){const a=j*(around+1)+i;indices.push(a-around-2,a-around-1,a,a-around-2,a,a-1);}
        }
      }
      const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setIndex(indices);mesh(body,geo,mat,0,0,0);
    });
  }
  shell(-.08,.78,.73,.50,.40,.15,c.sea,c.gold,c.amber,1.25);
  shell(.32,1.315,.445,.345,.345,.012,c.sea,c.mint,c.blue,1.07);
  const grainSize=128,grain=new Uint8Array(grainSize*grainSize*4);
  for(let v=0;v<grainSize;v++)for(let u=0;u<grainSize;u++){
    const i=(v*grainSize+u)*4,phase=2*Math.PI*u/grainSize;
    const value=Math.round(194+37*Math.sin(2*Math.PI*v*37/grainSize+.47*Math.cos(phase))
      +18*Math.cos(2*Math.PI*v*19/grainSize-1.3*Math.sin(phase*2)));
    grain.set([value,value,value,255],i);
  }
  const satin=keep(new T.DataTexture(grain,grainSize,grainSize));satin.wrapS=satin.wrapT=T.RepeatWrapping;
  satin.generateMipmaps=true;satin.magFilter=T.LinearFilter;satin.minFilter=T.LinearMipmapLinearFilter;satin.anisotropy=4;satin.needsUpdate=true;
  const vanes=[c.copper,c.gold,c.blue].map((m,j)=>{
    const skin=keep(m.clone());skin.side=T.DoubleSide;
    if(j<2){skin.roughnessMap=satin;skin.bumpMap=satin;skin.bumpScale=.0018;}
    return skin;
  });
  // A tapered four-faced bill keeps its dark ridge even at sprite scale.
  const beak=cyl(body,.93,1.225,0,.145,.79,.025,c.ink,4);beak.rotation.z=-Math.PI/2+.055;
  const jaw=cyl(body,.88,1.18,0,.083,.67,.03,c.gold,4);jaw.rotation.z=-Math.PI/2+.09;
  for(const s of [-1,1]){
    orb(body,.40,1.147,.268*s,.30,.135,.082,c.pale).rotation.z=.24;
    orb(body,.29,1.245,.30*s,.18,.116,.065,c.coral).rotation.z=.18;
    orb(body,.49,1.322,.288*s,.112,.113,.049,c.gold);
    orb(body,.50,1.327,.327*s,.080,.079,.031,c.ink);
    orb(body,.525,1.354,.353*s,.023,.025,.014,c.ivory);
    for(let j=0;j<4;j++)orb(body,.07+j*.095,1.46+.041*Math.sin(j),s*(.217+j*.014),.044,.017,.031,c.mint).rotation.z=.40;
    rod(legs,[0,0,.16*s],[-.02,-.21,.16*s],.037,c.copper);
    for(let j=-1;j<=1;j++)rod(legs,[-.02,-.20,.16*s],[.16,-.26,.16*s+.045*j],.021,c.gold,6);
    const tail=orb(body,-.72,.58,.09*s,.57,.075,.115,c.blue);tail.rotation.z=.23;tail.rotation.y=.15*s;
    const w=group(root,-.09,.93,s*.22);wings.push(w);
    // The three stamped vanes have a convex ridge and a tapered tip.
    for(let j=0;j<3;j++){
      const positions=[],indices=[],uvs=[],count=24;
      function surfacePoint(u,v){
        const bulge=Math.sin(Math.PI*u)**.69+.012;
        const x=.045-(.92+.16*j)*u,y=.03+(.23-.17*j)*u,z=s*(.115+(.37+.09*j)*u+.085*bulge);
        const convex=.13+.69*(1-Math.abs(v));return [x+.045*v*bulge,y+v*.137*bulge,z+s*convex*.115*bulge];
      }
      for(let l=0;l<=count;l++){
        const u=l/count,bulge=Math.sin(Math.PI*u)**.69+.012;
        for(const [v,dz] of [[-1,0],[0,0],[1,0],[0,-1.30]]){
          const [x,y,z]=surfacePoint(u,v);positions.push(x,y,z+s*dz*.115*bulge);uvs.push(u,(v+1)*.5);
        }
        if(l)for(let h=0;h<4;h++){
          const a=(l-1)*4+h,b=(l-1)*4+(h+1)%4;indices.push(a,b,a+4,b,b+4,a+4);
        }
      }
      const geo=keep(new T.BufferGeometry());geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
      mesh(w,geo,vanes[j],0,0,0);
      if(j===2)tips.push(new T.Vector3(...surfacePoint(1,0)));
      // Hairline grooves meet a polished central quill on the convex face.
      const marks=[];
      function groove(ua,va,ub,vb,width){
        let last;
        for(let i=0;i<=12;i++){
          const t=i/12,u=ua+(ub-ua)*t;
          const v=va+(vb-va)*(t+.13*Math.sin(Math.PI*t)),half=width*(.24+.76*Math.sin(Math.PI*t));
          const pair=[surfacePoint(u,v-half),surfacePoint(u,v+half)];
          if(last)for(const pt of [last[0],last[1],pair[0],last[1],pair[1],pair[0]])
            marks.push(pt[0],pt[1],pt[2]+s*.003);
          last=pair;
        }
      }
      groove(.12,0,.92,0,.048);
      for(let n=0;n<5;n++){const u=.22+.116*n;
        for(const v of [-.67,.64])groove(u,0,u+.12,v*(1-.07*n),.033);
      }
      const inlay=keep(new T.BufferGeometry());inlay.setAttribute('position',new T.Float32BufferAttribute(marks,3));inlay.computeVertexNormals();
      const fine=[c.gold,c.copper,c.sea][j];fine.side=T.DoubleSide;mesh(w,inlay,fine,0,0,0);

    }
    orb(w,-.17,.04,s*.10,.34,.205,.095,c.sea).rotation.z=.19;
    const pin=cyl(w,.032,.048,.195*s,.119,.05,1,c.gold);pin.rotation.x=Math.PI*.5;
    const hub=cyl(w,.032,.048,.227*s,.083,.025,1,c.ink);hub.rotation.x=Math.PI*.5;
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;orb(w,.032+.105*Math.cos(a),.048+.105*Math.sin(a),s*.224,.010,.010,.008,c.ink);
    }
    if(s===1)crest(w,.032,.048,.246,.062,c.pale);
    for(let j=0;j<3;j++)orb(w,-.16-j*.066,.10-j*.03,s*.189,.033,.016,.012,c.mint);
  }
  return {root,body,legs,wings,vanes,tips,flap(a,spread=0){wings.forEach((w,i)=>{const side=i===0?-1:1;w.rotation.x=-side*a;w.rotation.y=side*(.055+1.10*spread);});}};
}

function createRapExhibit(k,art,cues,renderer){
  const {T,c,group,box,orb,cyl,rod,sign,keep}=k;
  const scene=new T.Scene();scene.background=new T.Color('#afd3ca');
  const stage=group(scene),bird=createRapBird(k),turn=group(stage,.21,.69,0);turn.add(bird.root);bird.root.position.y=-.096;
  // Photograph a tiny light tent into a prefiltered environment, so the moving
  // material highlights follow actual normals and GGX roughness.
  const tent=new T.Scene();tent.background=new T.Color('#a5c1b9');
  const panel=(x,y,z,w,h,col,power)=>{
    const m=keep(new T.MeshBasicMaterial({color:new T.Color(col).multiplyScalar(power),side:T.DoubleSide}));
    const p=k.mesh(tent,keep(new T.PlaneGeometry(w,h)),m,x,y,z);p.lookAt(0,0,0);
  };
  panel(-3,3,2.3,1.9,4.8,'#fff0c4',4.5);panel(2.2,1.4,3.1,.65,3.8,'#fff7e4',5.2);
  panel(.6,0,-3.4,5.4,1.5,'#d66d56',1.25);panel(-2,-.4,-.8,1.2,4,'#294958',.36);
  const saved=renderer.getRenderTarget(),pmrem=new T.PMREMGenerator(renderer);
  try{scene.environment=keep(pmrem.fromScene(tent,.018,.1,20)).texture;}finally{pmrem.dispose();renderer.setRenderTarget(saved);}
  scene.environmentIntensity=.83;
  scene.add(new T.HemisphereLight('#fff0cb','#729895',1.14));
  const key=new T.DirectionalLight('#fff0cd',2.05);key.position.set(-3,5.4,4);scene.add(key);
  const rim=new T.DirectionalLight('#bcf6ec',1.1);rim.position.set(3.5,2.6,-3);scene.add(rim);
  box(stage,0,-.25,-.5,30,.48,28,c.mint);
  cyl(stage,.21,.13,0,1.79,.26,1,c.ink,64);
  cyl(stage,.21,.31,0,1.75,.10,1,c.gold,64);
  cyl(stage,.21,.46,0,1.67,.24,.97,c.sea,64);cyl(stage,.21,.62,0,1.63,.11,1,c.pale,64);
  for(let i=0;i<52;i++){
    const a=i*Math.PI/26;const bar=box(stage,.21+1.666*Math.sin(a),.46,1.666*Math.cos(a),.022,i%4?.073:.139,.024,c.gold);bar.rotation.y=a;
  }
  const shade=keep(art.texture(128,128,(ctx)=>{
    const a=ctx.createRadialGradient(64,64,0,64,64,63);a.addColorStop(0,'rgba(86,62,53,.57)');a.addColorStop(.55,'rgba(113,84,56,.25)');a.addColorStop(1,'rgba(118,91,64,0)');ctx.fillStyle=a;ctx.fillRect(0,0,128,128);
  }));
  const contact=k.mesh(turn,keep(new T.PlaneGeometry(1.50,.79)),keep(new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})),-.17,-.013,0);contact.rotation.x=-Math.PI/2;
  // Three enamel test domes are lit by the same moving key and environment
  // as the wing. Only the microfacet roughness changes along this brass rail.
  const swatches=[];
  for(let j=0;j<3;j++){
    const x=.34+j*.28,z=1.26-.065*j;
    cyl(stage,x,.704,z,.116,.047,1,c.gold,24);
    const finish=keep(new T.MeshStandardMaterial({color:0xcfa16a,metalness:.91,roughness:.14+.30*j}));
    swatches.push(orb(stage,x,.742,z,.098,.080,.098,finish));
  }
  const plaque=sign(stage,1.39,.42,.95,.74,.19,'PBR','MATERIAL ATELIER');plaque.rotation.y=.48;
  rod(stage,[1.39,.10,.91],[1.39,.46,.91],.022,c.gold);

  // The curtain pleats slide on a physical rail, keeping the silhouette clear.
  const curtains=[];
  for(const side of [-1,1]){
    const curtain=group(stage,0,0,.84);curtains.push(curtain);
    const cloth=keep(new T.BufferGeometry()),pts=[],ids=[],cols=61,rows=14;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,fold=Math.cos(u*Math.PI*16+.34*Math.sin(v*4));
      const tied=Math.exp(-((v-.45)**2)/.037);
      pts.push(side*(.02+2.1*u+.24*tied*(1-u)),.12+3.74*v+.075*(1-fold)*(1-v)**7,.14*fold*(1-.45*tied)-.08*v);
      if(j&&i){const a=j*(cols+1)+i;ids.push(a-1,a-cols-2,a,a-cols-2,a-cols-1,a);}
    }
    cloth.setAttribute('position',new T.Float32BufferAttribute(pts,3));cloth.setIndex(ids);cloth.computeVertexNormals();
    const velvet=keep(new T.MeshStandardMaterial({color:0xd47f6a,roughness:.91,side:T.DoubleSide}));
    k.mesh(curtain,cloth,velvet,0,0,0);
    rod(curtain,[side*.21,1.72,.14],[side*2.08,1.77,.14],.021,c.gold);
    const post=3.10*side;
    cyl(stage,post,.095,-1.15,.17,.19,.84,c.ink,12);
    cyl(stage,post,.22,-1.15,.126,.078,.89,c.gold,12);
    rod(stage,[post,.25,-1.15],[post,3.98,-1.15],.072,c.sea,12);
    cyl(stage,post,3.85,-1.15,.11,.18,1.35,c.gold,12);

  }
  rod(stage,[-3.3,4.0,-1.15],[3.3,4.0,-1.15],.062,c.gold);
  const mural=keep(art.texture(1440,720,(ctx,w,h)=>{
    ctx.fillStyle='#b6d5c9';ctx.fillRect(0,0,w,h);
    art.circle(ctx,946,283,120,'#fae3b1');
    art.path(ctx,'M0 456 Q220 325 388 425 T754 406 Q980 277 1130 375 T1440 332 V720 H0Z','#7daaa5');
    art.path(ctx,'M0 548 Q290 429 511 517 Q735 445 942 492 Q1135 386 1440 464 V720 H0Z','#598f90');
    // The painted headland is the harbour the bird will fly into.
    art.path(ctx,'M830 540 Q883 521 928 525 L987 499 1032 497 1065 470 1112 472 1140 488 1222 485 1278 504 1370 535Z','#729e96');
    art.path(ctx,'M865 543 L975 523 1038 518 1076 510 1186 507 1250 520 1315 533 1370 535Z','#a0b7a0');
    art.path(ctx,'M1059 473 L1062 429 1072 429 1076 473Z','#e7d4ae');
    art.path(ctx,'M1061 453 L1074 453 1073 445 1061 445Z','#bb8e77');
    art.path(ctx,'M1058 430 H1076 V427 H1058Z M1061 425 L1062 415 1073 415 1074 425Z','#658a87');
    art.path(ctx,'M1058 416 L1067 408 1077 416Z','#b58b78');
    art.line(ctx,[[1064,419],[1070,419]],'#f3deb2',2);
    for(let j=0;j<9;j++){const x=925+j*28,y=525-8*Math.sin(j*.7);art.line(ctx,[[x,y],[x+16,y-1]],'#c4ceac',2);}
    for(let j=0;j<19;j++)art.line(ctx,[[55+j*78,590+j%4*22],[118+j*78,590+j%4*22]],'#a3c9b7',3);
  }));
  k.mesh(stage,keep(new T.PlaneGeometry(12,6)),keep(new T.MeshBasicMaterial({map:mural})),0,2.6,-3.2);
  const cam=new T.PerspectiveCamera(30,16/9,.02,65);
  const eye=new T.Vector3(),at=new T.Vector3(),pinWorld=new T.Vector3(),birdAim=new T.Vector3(.06,1.52,0);
  function draw(r,i,t){
    const a=cues[4],b=cues[5],open=art.ease(art.phase(t,a.start,a.hits[7][1])),macro=art.ease(art.phase(t,b.start-.13,b.hits[4][1]));
    const finish=art.ease(art.phase(t,b.hits[8][1],b.end));
    curtains.forEach((g,j)=>g.position.x=(j?1:-1)*(.32+2.53*open));
    turn.rotation.y=-.28+.56*art.ease(art.phase(t,a.start,b.hits[2][1]))-.34*finish;
    bird.flap(.04+.25*macro+.18*finish,.08*macro);
    const glint=art.ease(art.phase(t,b.hits[0][1],b.hits[3][1])),polish=art.ease(art.phase(t,b.hits[3][1],b.hits[9][1]));
    bird.vanes[1].metalness=.43+.54*glint;bird.vanes[1].roughness=.44-.26*polish;
    bird.vanes[0].roughness=.23+.58*polish;
    swatches.forEach((sample,j)=>{sample.position.y=.744+.046*Math.sin(Math.PI*art.phase(t,b.hits[j+2][1],b.hits[j+4][1]));});
    key.position.set(-3+4.1*polish,5.4,4.0-2*polish);
    turn.updateWorldMatrix(true,true);pinWorld.set(.032,.048,.25);bird.wings[1].localToWorld(pinWorld);
    eye.set(2.1-.72*open,2.35-.13*open,6.85-1.67*open);
    at.copy(birdAim);
    eye.lerp(new T.Vector3(-.32,2.27,3.63),macro);at.lerp(new T.Vector3(-.20,1.67,.18),macro);
    eye.lerp(new T.Vector3(pinWorld.x+.07,pinWorld.y+.065,pinWorld.z+1.23),finish);
    at.lerp(pinWorld,finish);cam.position.copy(eye);cam.lookAt(at);cam.updateProjectionMatrix();r.render(scene,cam);
  }
  return {draw};
}
