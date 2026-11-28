'use strict';

// A single triangulated drawing is programmed on the sheet, printed by the
// parallel blocks, then photographed on the optical recognition table.
function createRapPrint(T,art,cues){
  const {texture,cel,plane,line,path,circle,type,phase,ease}=art;
  const ink='#284958',paper='#fff1ce',mint='#96cebb',sun='#efb667';
  const press=new T.Group(),blocks=new T.Group(),optic=new T.Group();
  const camera=art.camera(),scene=new T.Scene();
  scene.add(press,blocks,optic);
  const pts=[[35,286],[143,252],[178,213],[113,61],[205,123],[263,179],[319,127],[372,102],[414,120],[435,139],
    [550,128],[423,159],[390,174],[369,234],[305,274],[232,282],[175,256],[84,309],[278,223],[326,174],
    [359,145],[408,144],[381,167],[290,195],[194,177],[350,126],[310,244],[225,202]];
  const faces=[
    [0,1,16,'#275064'],[0,16,17,'#65b1ae'],[1,2,16,'#43878a'],[16,15,17,'#36637a'],
    [2,27,16,'#599899'],[16,27,18,'#377988'],[16,18,15,'#4f98a1'],[15,18,14,'#dd9164'],[18,26,14,'#f6bc76'],
    [18,23,26,'#f1ad65'],[23,19,26,'#e08b54'],[19,13,26,'#eba05f'],[26,13,14,'#f6c084'],
    [19,12,13,'#f3dec1'],[19,22,12,'#fff0cf'],[22,11,12,'#315769'],
    [5,6,19,'#39858f'],[5,19,23,'#285e73'],[6,25,19,'#61b7ae'],[6,7,25,'#58a9a8'],[7,8,25,'#86cbb6'],
    [25,8,20,'#4eaaa8'],[8,9,21,'#408e96'],[8,21,20,'#4da8a9'],[20,21,22,'#1c4b62'],
    [19,20,22,'#d57c53'],[25,20,19,'#36778d'],[22,21,11,'#33667c'],
    [9,10,21,'#294a5c'],[21,10,11,'#c18b51'],
    [2,3,24,'#2c637e'],[3,4,24,'#7fc7bf'],[4,5,24,'#54aaa9'],[24,5,27,'#3d939a'],
    [27,5,23,'#348293'],[27,23,18,'#5baeb0'],[2,24,27,'#447d93']
  ];
  const panelCount=faces.length;
  // Eye and cheek markings belong to the mesh as well as its printed proof.
  function disc(x,y,r,color,n=14){
    const k=pts.push([x,y])-1;
    for(let j=0;j<n;j++)pts.push([x+r*Math.cos(j*2*Math.PI/n),y+r*Math.sin(j*2*Math.PI/n)]);
    for(let j=0;j<n;j++)faces.push([k,k+1+j,k+1+(j+1)%n,color]);
  }
  disc(394,137,9,'#f8dc9c');disc(395,137,6.4,'#243e50');disc(397,134.6,2.4,'#fff8de');
  for(const [x,y] of [[172,145],[186,154],[200,162],[213,170],[333,135],[344,130],[356,125]])
    disc(x,y,2.5,'#c6e8ce',7);
  function printBird(c,x,y,scale,shade){
    c.save();c.translate(x,y);c.scale(scale,scale);
    for(const [a,b,d,color] of faces){
      c.beginPath();c.moveTo(...pts[a]);c.lineTo(...pts[b]);c.lineTo(...pts[d]);c.closePath();
      c.fillStyle=c.strokeStyle=shade||color;c.lineWidth=.65;c.fill();c.stroke();
    }c.restore();
  }
  const proof=texture(768,480,c=>{c.fillStyle=paper;c.fillRect(0,0,768,480);printBird(c,8,-12,1.39);});
  function plate(c,x,y,w,h,col,stroke=ink,r=10){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=3;c.stroke();}
  }
  function screw(c,x,y,r=7){circle(c,x,y,r,'#cbd4bd','#526b70',2);line(c,[[x-r*.53,y+r*.36],[x+r*.5,y-r*.36]],'#516469',2);}
  function label(c,s,x,y,size=20,col=ink){type(c,s,x,y,size,col,700,'monospace');}
  function base(c,w,h,top,bottom){
    const g=c.createLinearGradient(0,0,w*.13,h);g.addColorStop(0,top);g.addColorStop(1,bottom);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let k=0;k<8;k++)line(c,[[0,100+k*134],[w,39+k*134]],'#879c902b',2);
  }
  cel(press,2200,1200,(c,w,h)=>{
    base(c,w,h,'#b6cfbd','#87b0a4');c.translate(300,150);
    path(c,'M-70 270 L1390 90 1666 250 1646 766 190 887 -70 775Z','#658e87');
    plate(c,38,140,1520,596,'#456978','#375764',29);
    plate(c,33,116,1520,584,'#d9c99e',ink,28);
    plate(c,62,139,1460,526,'#f6dfae','#928d71',15);
    plate(c,80,150,453,476,'#568d8e','#446c72',12);
    plate(c,115,181,385,63,'#38596a','#90b4a4',6);
    label(c,'SHADER',141,222,33,'#fff1ce');
    for(let i=0;i<4;i++)circle(c,401+i*21,211,5,i<2?sun:'#749590');
    for(let i=0;i<3;i++){plate(c,121,303+77*i,369,52,'#344f5d','#aec4ac',6);
      for(let j=0;j<18;j++)line(c,[[143+j*19,323+i*77],[143+j*19,341+i*77]],'#b09b71',2);}
    plate(c,566,154,917,480,'#bca682','#8e8d73',6);
    plate(c,580,141,894,477,'#fff1ce','#8b9580',3);
    for(let j=0;j<17;j++)line(c,[[610,189+j*24],[1440,189+j*24]],'#b6bf9b48',1);
    for(let j=0;j<35;j++)line(c,[[608+j*24,169],[608+j*24,592]],'#b6bf9b48',1);
    for(const x of [611,1444])for(const y of [175,588]){
      line(c,[[x-9,y],[x+9,y]],'#668d87',2);line(c,[[x,y-9],[x,y+9]],'#668d87',2);}
    for(let j=0;j<3;j++){
      const y=327+77*j,offset=24+j*8;
      const route=[[481,y],[503+j*9,y],[530+j*9,y-offset],[577,y-offset],[591,y-offset-14],[614,y-offset-14]];
      line(c,route,'#355e61',5);line(c,route,'#c4b780',1.7);
      circle(c,614,y-offset-14,4,'#ddb373',ink,1.5);
    }
    plate(c,599,146,850,10,'#84a29a','#526f70',3);
    for(const x of [599,1448]){plate(c,x-6,140,13,23,'#53747b',ink,3);screw(c,x,150,4);}
    label(c,'VERTEX',629,200,15,'#70938b');label(c,'FRAGMENT',1317,578,15,'#70938b');
    for(let i=0;i<37;i++){const x=581+i*24;line(c,[[x,644],[x,644+(i%5?7:16)]],'#998e70',2);}
    for(const x of [60,1509])for(const y of [142,677])screw(c,x,y);
    for(let i=0;i<10;i++)plate(c,160+i*31,667,18,6,'#789386',null,3);
    for(const x of [547,1498]){plate(c,x-6,192,12,369,'#74958f','#678781',4);plate(c,x-10,330,20,71,'#e8b579','#8d856c',4);}
  },800,450,-60);
  const cards=[];
  for(let i=0;i<3;i++)cards.push(cel(press,376,67,c=>{
    plate(c,3,4,366,58,[mint,'#f6ce84','#e89c77'][i],ink,8);
    for(let j=0;j<11;j++)for(let y=0;y<2;y++)if((j*5+y+i)%4!==0)
      plate(c,20+j*14,17+y*14,7,8,'#4d6868',null,1);
    label(c,['IN','VTX','RGB'][i],250,43,23);line(c,[[315,15],[315,49]],'#789183',2);
    for(let j=0;j<3;j++)line(c,[[324+9*j,17],[324+9*j,48]],'#778b7b',3);
  },303,326+77*i,2+i,true));
  const pulses=cards.map(()=>cel(press,26,26,c=>{
    circle(c,13,13,10,'#e6be7355');circle(c,13,13,5,'#ffe9ae','#906b42',1.5);
  },800,450,6,true));
  // An edge used by only one feather panel belongs to the outer silhouette.
  const edgeKey=(a,b)=>a<b?a+','+b:b+','+a;
  const edgeUse=new Map();
  for(const [a,b,d] of faces.slice(0,panelCount))for(const key of [edgeKey(a,b),edgeKey(b,d),edgeKey(d,a)])
    edgeUse.set(key,(edgeUse.get(key)||0)+1);
  const position=[],bary=[],colors=[],outline=[];
  faces.forEach(([a,b,d,col],face)=>{
    const skin=face<panelCount;
    const sides=[edgeKey(b,d),edgeKey(d,a),edgeKey(a,b)].map(k=>skin&&edgeUse.get(k)===1?1:0);
    const pigment=new T.Color(col);
    for(const [n,id] of [a,b,d].entries()){
      position.push((pts[id][0]-283)*1.45,(183-pts[id][1])*1.45,0);
      bary.push(skin?+(n===0):1,skin?+(n===1):1,skin?+(n===2):1);
      colors.push(pigment.r,pigment.g,pigment.b);outline.push(...sides);
    }
  });
  const geo=new T.BufferGeometry();
  for(const [key,val] of [['position',position],['corner',bary],['pigment',colors],['perimeter',outline]])
    geo.setAttribute(key,new T.Float32BufferAttribute(val,3));
  const inkU={assemble:{value:0},fill:{value:-1},program:{value:0},anchor:{value:0},pointSize:{value:10},pixels:{value:1}};
  const deformer=`uniform float assemble;
    vec3 folded(vec3 p,float opened){float wing=smoothstep(0.,163.,p.y)*(1.-smoothstep(-70.,20.,p.x));
    p.y-=wing*(1.-opened)*190.;p.x+=wing*((1.-opened)*95.-23.*sin(3.14159*opened));
    p.y+=(1.-opened)*.10*p.x;return p;}
    vec3 fold(vec3 p){return folded(p,assemble);}`;
  const feathers=new T.ShaderMaterial({uniforms:inkU,side:T.DoubleSide,depthTest:false,transparent:true,
    vertexShader:`attribute vec3 corner,pigment,perimeter;varying vec3 bc,col,rim;varying vec2 field;${deformer}
      void main(){field=position.xy;bc=corner;col=pigment;rim=perimeter;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(fold(position),1.);}`,
    fragmentShader:`varying vec3 bc,col,rim;varying vec2 field;uniform float fill,program,pixels;
      void main(){
        vec3 dist=bc/max(fwidth(bc),vec3(.00001));
        float inner=1.-smoothstep(.15,pixels+.65,min(dist.x,min(dist.y,dist.z)));
        vec3 border=rim*(1.-smoothstep(vec3(2.4*pixels-.35),vec3(2.4*pixels+.65),dist));
        float silhouette=max(border.x,max(border.y,border.z));
        float path=field.x-.21*field.y-fill;
        float hatch=1.-smoothstep(.065,.16,abs(fract(.082*field.x+.13*field.y)-.5));
        float iso=1.-smoothstep(.035,.14,abs(fract(4.*bc.y)-.5));
        float front=1.-smoothstep(-5.,5.,path);
        vec3 base=mix(vec3(.86,.80,.61),vec3(1.,.91,.72),clamp(.42+col.g,0.,1.));
        base*=1.-.16*hatch*smoothstep(.18,.62,bc.z);
        vec3 gradient=col*(.79+.23*bc.x)+vec3(.05,.027,.012)*bc.y;
        vec3 result=mix(base,gradient,front);
        result+=vec3(.16,.10,.04)*iso*exp(-abs(path)*.024)*front;
        result=mix(result,mix(vec3(.15,.34,.37),col*.83,front),inner);
        result=mix(result,mix(vec3(.045,.17,.20),col*.58,front),silhouette);
        if(min(bc.x,min(bc.y,bc.z))>.90)result=mix(vec3(.18,.37,.38)+col*.26,col,front);
        result=mix(result,vec3(1.,.70,.30),.52*(1.-smoothstep(.4,3.8,abs(path))));
        gl_FragColor=vec4(result,program);}`});
  const mesh=new T.Mesh(geo,feathers);press.add(mesh);art.place(mesh,1010,382,7);mesh.renderOrder=2;
  const register=new T.Mesh(geo,new T.ShaderMaterial({uniforms:inkU,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:deformer+`attribute vec3 corner;varying vec3 bc;varying vec2 pos;
      void main(){vec3 p=folded(position,0.);bc=corner;pos=p.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float assemble,anchor;varying vec3 bc;varying vec2 pos;
      void main(){vec3 d=bc/max(vec3(.0001),fwidth(bc));float edge=1.-smoothstep(.45,1.45,min(d.x,min(d.y,d.z)));
        float dash=smoothstep(.22,.48,fract((pos.x+.68*pos.y)*.081));
        gl_FragColor=vec4(.70,.31,.19,edge*dash*anchor*smoothstep(.04,.38,assemble));}`}));
  press.add(register);art.place(register,1010,382,6.6);register.renderOrder=1;
  const handles=new T.BufferGeometry();
  handles.setAttribute('position',new T.Float32BufferAttribute([0,3,5,7,10,13,14,17,24].flatMap(j=>[(pts[j][0]-283)*1.45,(183-pts[j][1])*1.45,0]),3));
  const anchors=new T.Points(handles,new T.ShaderMaterial({uniforms:inkU,depthTest:false,transparent:true,
    vertexShader:deformer+`uniform float pointSize;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(fold(position),1.);gl_PointSize=pointSize;}`,
    fragmentShader:`uniform float anchor;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.98,.72,.30),vec3(.065,.21,.26),smoothstep(.22,.28,r)),anchor*(1.-smoothstep(.40,.49,r)));}`}));
  press.add(anchors);art.place(anchors,1010,382,8);anchors.renderOrder=3;
  const carriage=cel(press,62,206,c=>{
    plate(c,20,0,20,180,'#90aca4','#4f7373',4);line(c,[[26,4],[26,173]],'#d5d8b4',3);
    plate(c,5,7,49,27,'#547881',ink,6);screw(c,17,20,5);screw(c,42,20,5);
    plate(c,13,166,38,33,'#d3ad75',ink,5);screw(c,32,181,6);
  },750,195,11,true);carriage.scale.y=.60;carriage.renderOrder=4;
  const stylus=cel(press,120,110,c=>{
    path(c,'M10 83 L46 35 96 11 108 27 64 67 16 90Z','#dba365',ink,3);
    path(c,'M9 86 L15 71 29 83Z','#3d5965');line(c,[[28,75],[90,22]],'#ffdfa0',4);
  },750,295,12,true);stylus.renderOrder=5;
  // The fronts of the raised blocks sample disjoint tiles of the original plate.
  cel(blocks,2200,1200,(c,w,h)=>{base(c,w,h,'#b8d9c8','#83aaa7');c.translate(300,150);
    for(let k=0;k<20;k++)line(c,[[k*98-500,1050],[k*98+620,-70]],'#c5dac43f',2);
  },800,450,-120);
  const bed=new T.Group();blocks.add(bed);art.place(bed,835,423,0);
  cel(bed,1180,680,(c,w,h)=>{
    plate(c,15,26,w-30,h-34,'#375966',ink,28);plate(c,10,7,w-24,h-48,'#e2bb81','#49696a',24);
    plate(c,26,24,w-56,h-85,'#376371','#537e7e',19);
    label(c,'CUDA',52,70,35,'#ffe0a2');label(c,'THREAD BLOCKS',180,65,17,'#a6c7b6');
    for(let i=0;i<18;i++)circle(c,730+i*21,49,4,i%4?'#74a79e':'#f6c882');
    for(const x of [40,1138])for(const y of [41,595])screw(c,x,y,6);
    for(let i=0;i<22;i++)line(c,[[58+i*49,633],[58+i*49,645]],'#8e8065',3);
  },800,450,0,true);
  const cols=24,rows=12,tile=new T.BoxGeometry(36,36,17),cells=new T.InstancedBufferGeometry().copy(tile);
  const ids=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)ids.push(i,j);
  cells.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(ids),2));cells.instanceCount=cols*rows;tile.dispose();
  const compute={proof:{value:proof},wave:{value:-.2},finish:{value:0}};
  const dies=new T.ShaderMaterial({uniforms:compute,
    vertexShader:`attribute vec2 cell;varying vec2 page,localUV;varying float face,work,groupTint;uniform float wave,finish;void main(){
      vec2 count=vec2(24.,12.);localUV=position.xy/36.+.5;
      float lag=(floor(cell.x/4.)+floor(cell.y/4.)*.58)/6.2;float age=wave-lag;
      float lift=exp(-age*age/.017);work=smoothstep(-.035,.10,age);
      float pitch=mix(39.5,36.15,finish);
      vec3 p=position+vec3((cell-(count-1.)*.5)*pitch,26.+lift*64.);
      page=(cell+.5+position.xy/36.)/count;face=normal.z;groupTint=mod(floor(cell.x/4.)+floor(cell.y/4.),2.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform sampler2D proof;varying vec2 page,localUV;varying float face,work,groupTint;
      void main(){vec3 raw=mix(vec3(.20,.43,.43),vec3(.34,.57,.49),groupTint);
      float pad=1.-smoothstep(.069,.103,length(localUV-vec2(.29,.64)));
      vec2 trace=abs(localUV-vec2(.59,.64));
      float track=(1.-smoothstep(.016,.047,trace.y))*(1.-smoothstep(.29,.32,trace.x));
      raw=mix(raw,vec3(.64,.66,.40),.47*max(pad,track));
      vec2 blockUV=fract(page*vec2(6.,3.));
      float boundary=min(min(blockUV.x,1.-blockUV.x),min(blockUV.y,1.-blockUV.y));
      raw=mix(raw,vec3(.94,.68,.34),.78*(1.-smoothstep(.008,.024,boundary)));
      vec3 c=mix(raw,texture2D(proof,page).rgb,work);
      float edge=min(min(localUV.x,1.-localUV.x),min(localUV.y,1.-localUV.y));
      float dispatch=4.*work*(1.-work);
      c+=vec3(.44,.28,.075)*dispatch*(1.-smoothstep(.01,.13,edge));
      if(face<.9)c=mix(vec3(.12,.26,.30),vec3(.69,.42,.20),work);
      gl_FragColor=vec4(c,1.);}`});
  const gridMesh=new T.Mesh(cells,dies);gridMesh.frustumCulled=false;bed.add(gridMesh);
  cel(optic,2200,1200,(c,w,h)=>{
    base(c,w,h,'#708f91','#4e757c');c.translate(300,150);
    plate(c,72,49,1460,747,'#365965',ink,27);plate(c,90,66,1422,708,'#c2d5c2','#789e96',23);
    plate(c,104,82,1394,676,'#f3e8c5','#a6b49c',20);
    for(let i=0;i<31;i++)line(c,[[137+i*44,119],[137+i*44,711]],'#c5c8ab80',1);
    for(let i=0;i<14;i++)line(c,[[128,132+i*43],[1475,132+i*43]],'#c5c8ab80',1);
    label(c,'FEATURE MAP',159,158,22,'#597f7e');
    for(const x of [126,1472])for(const y of [108,720])screw(c,x,y);
  },800,450,-50);
  const sheets=[];
  for(let i=0;i<3;i++){
    const u={proof:{value:proof},kind:{value:i},scan:{value:0},extract:{value:0}};
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 p;uniform sampler2D proof;uniform float kind,scan,extract;
        float l(vec2 q){return dot(texture2D(proof,q).rgb,vec3(.21,.72,.07));}
        void main(){vec2 q=clamp((p-.035)/.93,0.,1.),dx=vec2(.004,0),dy=vec2(0,.0064);
          float gx=l(q+dx-dy)+2.*l(q+dx)+l(q+dx+dy)-l(q-dx-dy)-2.*l(q-dx)-l(q-dx+dy);
          float gy=l(q+dy-dx)+2.*l(q+dy)+l(q+dy+dx)-l(q-dy-dx)-2.*l(q-dy)-l(q-dy+dx);
          float line=smoothstep(.10,.47,length(vec2(gx,gy)));
          vec3 rgb=texture2D(proof,q).rgb;
          vec2 gradient=vec2(gx,gy)/max(.001,length(vec2(gx,gy)));
          vec3 edgeInk=mix(vec3(.39,.85,.78),vec3(1.,.74,.44),abs(gradient.x));
          vec3 cyan=mix(vec3(.10,.27,.33),edgeInk,line);
          vec3 mask=mix(vec3(.94,.79,.56),mix(vec3(.16,.38,.41),rgb,.80),1.-smoothstep(.48,.72,l(q)));
          vec3 classified=mix(cyan,mask,1.-smoothstep(scan-.02,scan+.02,q.x));
          float slit=1.-smoothstep(.001,.008,abs(q.x-scan));
          classified+=slit*vec3(.48,.32,.08)*(.30+.70*line);
          vec3 outputInk=kind<.5?rgb:kind<1.5?cyan:mix(rgb,classified,extract);
          float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
          outputInk=mix(vec3(.21,.34,.35),mix(vec3(.91,.84,.65),outputInk,step(.033,edge)),smoothstep(.0,.007,edge));
          gl_FragColor=vec4(outputInk,1.);}`});
    const m=plane(optic,750,470,mat,800,412,2+i*4);sheets.push({m,u});
  }
  // Compare the scan to mean silhouette descriptors of three illustrated classes.
  // Training examples include minor changes of registration, angle and size.
  function identify(image){
    const patch=document.createElement('canvas');patch.width=32;patch.height=20;
    const ctx=patch.getContext('2d',{willReadFrequently:true});
    const names=['KINGFISHER','GULL','SAILBOAT'];
    function features(kind,variant){
      ctx.save();ctx.fillStyle=paper;ctx.fillRect(0,0,32,20);ctx.scale(32/768,20/480);
      ctx.translate(384+7*variant,240-3*variant);ctx.rotate(.024*variant);
      ctx.scale(1+.024*variant,1+.014*variant);ctx.translate(-384,-240);
      if(kind===-1)ctx.drawImage(image,0,0);
      else if(kind===0)printBird(ctx,8,-12,1.39,ink);
      else if(kind===1)path(ctx,'M38 153 Q178 110 357 235 Q475 78 722 98 Q506 179 428 299 L368 316 312 279 Q174 188 38 153Z',ink);
      else path(ctx,'M160 346 L682 331 601 398 242 400Z M364 322 L542 101 557 320Z M518 100 L334 323 154 323Z',ink);
      ctx.restore();
      const data=ctx.getImageData(0,0,32,20).data;
      return Float32Array.from({length:640},(_,j)=>Math.min(1,Math.hypot(data[j*4]-255,data[j*4+1]-241,data[j*4+2]-206)/100));
    }
    const query=features(-1,0);
    const scores=names.map((_,j)=>{
      const variants=[-2,-1,0,1,2].map(k=>features(j,k));
      return query.reduce((sum,v,i)=>sum+(v-variants.reduce((n,f)=>n+f[i],0)/variants.length)**2,0);
    });
    return names[scores.indexOf(Math.min(...scores))];
  }
  const result=identify(proof.image);
  const stamp=cel(sheets[2].m,197,48,c=>{
    plate(c,2,2,191,42,'#f3ce88','#456967',5);
    line(c,[[11,22],[18,29],[30,12]],'#397b73',4);label(c,result,39,30,23);
  },1017,629,3,true);
  stamp.renderOrder=2;
  function draw(r,i,t){
    const c=cues[i],beat=(n,m)=>ease(phase(t,c.hits[n][1],c.hits[m][1]));
    press.visible=i<2;blocks.visible=i===2;optic.visible=i===3;
    let cx=800,cy=450,zoom=1;
    if(i<2){
      const a=cues[0],b=cues[1],pan=ease(phase(t,a.hits[5][1],b.hits[1][1])),close=ease(phase(t,b.hits[8][1],b.end));
      for(let j=0;j<3;j++){const v=ease(phase(t,a.hits[3+j][1],a.hits[5+j][1]));art.place(cards[j],219+v*84,298+j*77+28*v,2+j);cards[j].rotation.z=(1-v)*(.08-j*.018);}
      pulses.forEach((p,j)=>{
        const start=a.hits[4+j][1],f=phase(t,start,start+.43),y=327+77*j,offset=24+j*8;
        const route=[[481,y],[503+j*9,y],[530+j*9,y-offset],[577,y-offset],[591,y-offset-14],[614,y-offset-14]];
        const step=f*5,k=Math.min(4,Math.floor(step)),v=step-k;
        art.place(p,route[k][0]*(1-v)+route[k+1][0]*v,route[k][1]*(1-v)+route[k+1][1]*v,6);p.visible=f>0&&f<1;
      });
      inkU.program.value=.82+.18*ease(phase(t,a.hits[4][1],a.hits[8][1]));
      inkU.assemble.value=ease(phase(t,b.hits[0][1],b.hits[5][1]));
      inkU.fill.value=-450+905*ease(phase(t,b.hits[6][1],b.hits[11][1]));
      const writing=ease(phase(t,b.hits[6][1],b.hits[11][1]));
      const nibY=348+86*(1-writing)-64*Math.sin(Math.PI*writing);
      const nibX=1010+inkU.fill.value+.21*(382-nibY);
      inkU.anchor.value=.72*(1-ease(phase(t,b.hits[5][1],b.hits[7][1])));
      inkU.pixels.value=r.getRenderTarget().height/900;
      inkU.pointSize.value=(10+4*pan)*inkU.pixels.value;
      const x=Math.min(1423,Math.max(622,nibX))+42;
      const penY=nibY-31,railY=151,socketY=penY-32;
      carriage.scale.y=(socketY-railY)/161;
      art.place(stylus,x,penY,12);art.place(carriage,x+39,railY+83*carriage.scale.y,11);
      cx=708+284*pan+18*close;cy=405-24*pan;zoom=1.03+.47*pan+.08*close;
    }else if(i===2){
      const open=beat(0,2),end=ease(phase(t,c.hits[7][1],c.end));
      bed.rotation.set(-.47+.40*end,.15*(1-end),-.07*(1-end));
      compute.wave.value=-.26+1.60*ease(phase(t,c.start+.13,c.hits[9][1]+.05));
      compute.finish.value=end;cx=810+48*end;cy=422;zoom=1.4-.34*open+.32*end;
    }else{
      const spread=beat(3,8),exit=ease(phase(t,c.hits[10][1],c.end));
      const positions=[[408,336,-.16],[751,383,-.07],[1136,409,.046]];
      sheets.forEach(({m,u},j)=>{const [x,y,ang]=positions[j];art.place(m,834+(x-834)*spread,409+(y-409)*spread,2+j*4);
        m.rotation.z=ang*spread*(1-exit*.74);m.scale.setScalar(.98-.26*spread+.34*exit*(j===2));u.extract.value=beat(1,4);u.scan.value=-.12+1.24*beat(6,12);});
      const identified=ease(phase(t,c.hits[9][1],c.hits[12][1]));
      stamp.visible=identified>0;stamp.scale.setScalar(1+.32*(1-identified));stamp.rotation.z=.043-.12*(1-identified);
      stamp.material.opacity=identified;stamp.position.y=-178+33*(1-identified);
      cx=827+299*exit;cy=402;zoom=1.28-.30*spread+.68*exit;
    }
    camera.zoom=zoom;camera.position.x=cx-800;camera.position.y=450-cy;camera.updateProjectionMatrix();r.render(scene,camera);
  }
  return {draw,dispose(){const owned=new Set([proof]);scene.traverse(o=>{if(o.isMesh||o.isPoints){owned.add(o.geometry);owned.add(o.material);if(o.material.map)owned.add(o.material.map);}});owned.forEach(x=>x.dispose());}};
}
