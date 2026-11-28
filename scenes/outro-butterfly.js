'use strict';

function createOutroButterfly(T,k,stage,s){
  const {v,keep,group,mesh,mat,ball,bar}=k,smooth=T.MathUtils.smoothstep,TAU=2*Math.PI;
  const specimen=group(stage),body=group(specimen);
  const paper=[[0,1.20],[.35,.60],[.68,.00],[.99,-.55],[1.19,-.89],[.70,-.74],[.27,-.63],[.105,-.71],[0,-.64]];
  const profile=[[.03,.39],[.30,.71],[.91,1.07],[1.64,1.19],[1.82,1.08],[1.68,.72],[1.51,.44],[1.39,.15],[1.11,-.10],
    [1.30,-.18],[1.35,-.40],[1.26,-.56],[1.16,-.62],[1.03,-.78],[.91,-.79],[.80,-.72],[.65,-1.17],[.57,-1.23],[.56,-.80],[.35,-.72],[.22,-.57],[.04,-.36]];
  const rim=new T.CatmullRomCurve3(profile.map(([x,y])=>v(x,y,0)),false,'centripetal');
  const geometry=keep(new T.BufferGeometry()),pos=[],crease=[],brush=[],indices=[];
  const nu=120,nr=13;
  for(let i=0;i<=nu;i++){
    const u=i/nu,e=rim.getPoint(u),q=u*(paper.length-1),j=Math.min(paper.length-2,Math.floor(q)),f=q-j;
    const X=T.MathUtils.lerp(paper[j][0],paper[j+1][0],f),Y=T.MathUtils.lerp(paper[j][1],paper[j+1][1],f);
    for(let l=0;l<=nr;l++){
      const r=l/nr;pos.push(.026+(e.x-.026)*r,.02+(e.y-.02)*r,.075*Math.sin(r*Math.PI)*Math.sin(u*4.6));
      const x=X*r,y=.06+(Y-.06)*r;
      crease.push(x,y,.15*Math.min(1,x/.10)*Math.max(0.,1.-Math.abs(x-.10)/.17));
      brush.push(u,r);
      if(i<nu&&l<nr){const a=i*(nr+1)+l,b=a+nr+1;indices.push(a,a+1,b,b,a+1,b+1);}
    }
  }
  geometry.setIndex(indices);
  for(const [name,data,size] of [['position',pos,3],['crease',crease,3],['brush',brush,2]])geometry.setAttribute(name,new T.Float32BufferAttribute(data,size));
  const u={morph:{value:0},colorIn:{value:0},glaze:{value:0},fold:{value:0},clock:{value:0}};
  const foldedWing=`attribute vec3 crease;attribute vec2 brush;uniform float morph,fold;
    vec3 folded(){vec3 p=mix(crease,position,morph);float a=fold*(.34+.66*brush.y);
      p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;return p;}`;
  const wingMat=keep(new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:foldedWing+`varying vec2 uvWing,plan;
      void main(){uvWing=brush;plan=crease.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(folded(),1.);}`,
    fragmentShader:`varying vec2 uvWing,plan;uniform float morph,colorIn,glaze,clock;
      void main(){float a=uvWing.x,r=uvWing.y;
        float mainfold=abs(plan.x-(1.20-plan.y)*.125),outline=1.-smoothstep(.008,.031,1.-r);
        float pencil=max(outline,1.-smoothstep(.009,.022,mainfold));
        float ruled=abs(fract((a+.018*sin(r*5.+2.*a))*9.)-.5);
        float crossbar=abs(fract(3.9*r+.18*sin(a*23.)+.24*a)-.5);
        float veins=max(1.-smoothstep(.018,.055,ruled),1.-smoothstep(.022,.062,crossbar));
        float reveal=colorIn*1.27-(1.2-plan.y)/2.13;
        vec2 cell=vec2(plan.x*4.7+(1.2-plan.y)*1.38,(1.2-plan.y)*3.1);
        vec3 edges=abs(fract(vec3(cell,cell.x-cell.y))-.5);
        float triangles=1.-smoothstep(.014,.035,min(edges.x,min(edges.y,edges.z)));
        if(reveal<0.&&max(pencil,triangles)<.54)discard;
        float foldSide=plan.x-(1.2-plan.y)*.125;
        vec3 paper=mix(vec3(.96,.83,.58),vec3(.29,.61,.65),smoothstep(.012,.034,-foldSide));
        float trim=abs(plan.x-(1.20-plan.y)*.48);
        paper=mix(paper,vec3(.77,.45,.22),.78*(1.-smoothstep(.005,.015,trim)));
        float stamp=abs(abs(plan.x-.52)+.60*abs(plan.y+.18)-.073);
        paper=mix(paper,vec3(.16,.43,.47),1.-smoothstep(.004,.014,stamp));
        float creaseTicks=(1.-smoothstep(.003,.013,abs(foldSide-.062)))*step(.48,fract((plan.y+.35)*11.));
        paper=mix(paper,vec3(.64,.35,.16),.89*creaseTicks);
        paper=mix(paper,vec3(.20,.41,.48),pencil*.76);
        paper+=vec3(.46,.27,.10)*(1.-smoothstep(.012,.076,abs(reveal)));
        if(reveal<0.)paper=mix(vec3(.18,.57,.59),vec3(1.,.76,.37),pencil);
        float fan=a+.015*sin(r*4.7+6.*a),spoke=fan*13.+.24*r;
        float rib=3.68*r+.18*sin(fan*24.)+.43*fan;
        float id=fract(sin(floor(spoke)*52.17+floor(rib)*17.3)*437.219);
        vec3 lapis=mix(vec3(.038,.16,.39),vec3(.055,.67,.73),smoothstep(.13,.80,r)+.16*id);
        float amber=smoothstep(.41,.85,fan+.20*sin(r*4.8)+.09*id);
        vec3 pane=mix(lapis,mix(vec3(.82,.29,.30),vec3(1.,.68,.22),id),amber);
        pane*=.79+.24*id+.11*cos(15.*fan+4.*r+clock*.9);
        float v1=abs(fract(spoke)-.5),v2=abs(fract(rib)-.5);
        float lead=max(1.-smoothstep(.020,.049,v1),.85*(1.-smoothstep(.015,.041,v2)));
        pane=mix(pane,vec3(.026,.095,.17),lead);
        float rim=smoothstep(.84,.94,r);pane=mix(pane,vec3(.026,.082,.143),rim);
        vec2 eye=vec2((fract(fan*21.)-.5)*2.,(r-.924)*26.);
        pane=mix(pane,vec3(.98,.83,.49),1.-smoothstep(.45,.66,length(eye)));
        pane+=vec3(.98,.61,.19)*outline*.87;
        float wet=glaze*1.42-r-.25*a;
        vec3 drafting=mix(paper,mix(vec3(.11,.31,.39),vec3(.77,.82,.68),r*.80),morph*.74);
        drafting=mix(drafting,vec3(.10,.44,.49),morph*veins*.82);
        vec3 col=mix(drafting,pane,smoothstep(-.03,.04,wet));
        col+=vec3(.95,.70,.34)*exp(-abs(wet)*39.)*smoothstep(.003,.1,glaze)*(1.-smoothstep(.96,1.,glaze));
        gl_FragColor=vec4(col,1.);}`}));
  for(const side of [-1,1]){const wing=mesh(specimen,geometry,wingMat);wing.scale.x=side;wing.frustumCulled=false;}
  // The glider and its shadow share the folding vertices. Project them along
  // one light direction onto the opened, curved leaves of the atlas.
  const shadows=group(stage),shadowUniforms={...u,pose:{value:specimen.matrix},sideSign:{value:1},ink:{value:0}};
  for(const side of [-1,1]){
    const m=keep(new T.ShaderMaterial({uniforms:{...shadowUniforms,sideSign:{value:side}},side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:foldedWing+`uniform mat4 pose;uniform float sideSign;varying vec2 onPage;
        void main(){vec3 p=folded();p.x*=sideSign;p=(pose*vec4(p,1.)).xyz;
          onPage=p.xz+vec2(.30,-.21)*p.y;float f=clamp((abs(onPage.x)-.028)/3.43,0.,1.),b=onPage.y/4.44+.5;
          float y=.11*(1.-f)*(1.-f)-.042*sin(3.14159*f)+.012*f*cos(b*3.4)+.03*f*3.43;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(onPage.x,y+.008,onPage.y,1.);}`,
      fragmentShader:`uniform float ink;varying vec2 onPage;void main(){if(abs(onPage.x)>3.45||abs(onPage.x)<.031||abs(onPage.y)>2.21)discard;
        gl_FragColor=vec4(.033,.12,.18,ink);}`}));
    const shadow=mesh(shadows,geometry,m);shadow.frustumCulled=false;
  }
  function plates(g,m,x,y,z,rx,ry,rz){const b=ball(g,m,x,y,z,1);b.scale.set(rx,ry,rz);return b;}
  plates(body,mat.ink,0,-.12,.055,.062,.46,.073);plates(body,mat.gold,0,.115,.104,.074,.154,.066);
  plates(body,mat.jade,0,.29,.084,.102,.093,.081);
  for(const side of [-1,1]){
    const p=[v(.043*side,.32,.10),v(.12*side,.49,.15),v(.26*side,.60,.112),v(.29*side,.72,.075)];
    mesh(body,keep(new T.TubeGeometry(new T.CatmullRomCurve3(p),17,.014,6,false)),mat.brass);
    ball(body,mat.lamp,...p[3].toArray(),.026);
    plates(body,mat.ink,.067*side,.307,.128,.029,.035,.025);
  }
  for(let i=0;i<6;i++)plates(body,i%2?mat.brass:mat.ivory,0,-.08-i*.062,.076,.056-.003*i,.020,.059-.004*i);
  batchLabGeometry(T,body);

  const drawing=group(specimen),strokes=[],pens=[];
  function arc(p,n,r,start,span,color){
    const pts=[];for(let i=0;i<=n;i++){const a=start+i/n*span;pts.push(v(p.x+r*Math.cos(a),p.y+r*Math.sin(a),-.09));}
    const l=k.lines(drawing,pts,color,false);l.material.transparent=true;l.material.depthWrite=false;strokes.push(l);
  }
  for(const sign of [-1,1]){
    const centre=v(sign*.55,.02,0);
    arc(centre,96,1.04,sign>0?-1.38:1.77,Math.PI*1.73,0xedc88b);
    arc(centre,80,.73,sign>0?.53:3.67,Math.PI*1.37,0x77cbc9);
    arc(centre,24,.096,0,TAU,0xffdf9a);
    const nib=ball(specimen,sign>0?mat.lamp:mat.ice,0,0,0,.044);
    pens.push({nib,sign});
  }
  const registrations=group(stage);
  for(let j=0;j<3;j++){
    const g=group(registrations),half=1.07+j*.16,depth=-.20-j*.28;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const xy=v(sx*half,sy*.88*half,depth),color=j===1?0xefbf8d:0x82d3d1;
      k.lines(g,[xy.clone().add(v(-sx*.29,0,0)),xy,xy,xy.clone().add(v(0,-sy*.23,0))],color);
      ball(g,j===1?mat.lamp:mat.ice,xy.x,xy.y,xy.z,.023);
    }
  }

  // Origami flowers share a folded petal blank. Their creases rise from the
  // actual page edges as the butterfly acquires colour.
  const garden=group(stage),blooms=[];
  function petalGeo(){
    const g=keep(new T.BufferGeometry());
    const p=[0,0,0,-.23,.27,.16,-.19,.43,.26,0,.52,.32,.19,.43,.26,.23,.27,.16,0,.29,.26];
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);g.computeVertexNormals();return g;
  }
  const petal=petalGeo(),colors=[0xff9284,0xffce6f,0x85dad5,0xc1a4ed].map(color=>keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pigment:{value:new T.Color(color)}},
    vertexShader:`varying vec3 p,n;void main(){p=position;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 pigment;varying vec3 p,n;void main(){float sun=dot(normalize(n),normalize(vec3(-.5,.8,.43)));
      float stripe=abs(sin(32.*p.x/(.42+p.y)+4.*p.y));vec3 col=pigment*(.43+.31*smoothstep(-.30,-.16,sun)+.24*smoothstep(.37,.52,sun));
      col=mix(col,vec3(.98,.66,.23),.49*(1.-smoothstep(.12,.43,p.y)));
      col+=.15*(1.-smoothstep(.018,.12,stripe))*smoothstep(.12,.31,p.y)+.18*smoothstep(.38,.51,p.y);gl_FragColor=vec4(col,1.);}` })));
  const leafGeo=keep(new T.BufferGeometry().setFromPoints([v(0,0,0),v(-.13,.02,.27),v(0,.03,.53),v(.13,.02,.27),v(0,.08,.23)]));
  leafGeo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);leafGeo.computeVertexNormals();
  const leafMat=keep(new T.MeshToonMaterial({color:0x419d92,side:T.DoubleSide}));
  const planting=[[-2.88,-1.48,1.24],[-2.26,-1.74,.82],[-1.72,-1.81,1.52],[-.87,-1.69,.96],[-.28,-1.89,1.31],
    [.55,-1.87,.99],[1.49,-1.77,1.41],[2.27,-1.57,1.06],[2.98,-1.62,1.59],[2.94,-.65,.77],[-2.99,-.48,.87],[2.89,.34,.54]];
  planting.forEach(([x,z,h],j)=>{
    const g=group(garden);g.position.set(x,.11,z);
    const dx=.16*Math.cos(2.4*j),tip=v(dx,h,.07*Math.sin(j));
    const mid=v(-dx*.35,h*.51,0);mesh(g,keep(new T.TubeGeometry(new T.CatmullRomCurve3([v(),mid,tip]),16,.017,6,false)),mat.jade);
    const blossom=group(g);blossom.position.copy(tip);blossom.rotation.y=j*1.77;blossom.rotation.x=.30+.26*Math.sin(j*3);
    for(let i=0;i<5;i++){const axis=group(blossom);axis.rotation.y=TAU*i/5;const p=mesh(axis,petal,colors[j%4]);p.rotation.x=.40+.12*Math.cos(i*3+j);p.scale.setScalar(.66+.20*(j%3));}
    ball(blossom,mat.lamp,0,.21,0,.078);
    for(let i=0;i<5;i++){const a=i*TAU/5,tip=v(.071*Math.cos(a),.28+.045*(i%2),.071*Math.sin(a));bar(blossom,mat.gold,v(0,.17,0),tip,.009);ball(blossom,mat.ivory,...tip.toArray(),.021);}
    for(let i=0;i<3;i++){const l=mesh(g,leafGeo,leafMat);l.position.copy(mid).multiplyScalar(.43+.37*i);l.rotation.set(-.67,1.5+j*1.27+i*2.4,0);l.scale.setScalar(.74+.24*i);}
    batchLabGeometry(T,g);blooms.push(g);
  });
  // Pollen rises in little helices from the actual flowers when the wings open.
  const pollenCount=72,pollenGeometry=keep(new T.BufferGeometry());
  const pollenPositions=new T.BufferAttribute(new Float32Array(3*pollenCount),3).setUsage(T.DynamicDrawUsage);
  pollenGeometry.setAttribute('position',pollenPositions);
  const pollen=new T.Points(pollenGeometry,keep(new T.PointsMaterial({color:0xffda91,size:.034,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
  pollen.frustumCulled=false;stage.add(pollen);
  const family=[];
  for(let j=0;j<4;j++){
    const moth=group(stage),wings=[];
    const miniature=keep(new T.ShaderMaterial({uniforms:{tone:{value:new T.Color([0xffbb81,0x80e3d6,0xf1a4af,0xb9b9f5][j])}},side:T.DoubleSide,
      vertexShader:'attribute vec2 brush;varying vec2 uvWing;void main(){uvWing=brush;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 uvWing;uniform vec3 tone;void main(){float r=uvWing.y;
        float rib=1.-smoothstep(.015,.095,abs(fract(uvWing.x*9.+.16*r)-.5));
        vec3 c=mix(tone*.31,tone,.3+.7*r);c=mix(c,vec3(.10,.25,.30),.67*rib+.26*smoothstep(.87,.99,r));
        c+=vec3(.55,.47,.24)*smoothstep(.95,.985,r);gl_FragColor=vec4(c,1.);}`}));
    for(const side of [-1,1]){const half=group(moth),m=mesh(half,geometry,miniature);m.scale.x=side;wings.push(half);}
    family.push({moth,wings});
  }
  function update(t){
    const launch=smooth(t,s.compute-.20,s.graphics+.42),math=smooth(t,s.math,s.meet+.19),life=smooth(t,s.imagine-.10,s.imagine+1.32);
    specimen.visible=t>s.compute-.22;
    const sail=smooth(t,s.imagine+.02,s.end-.34);
    specimen.position.set(1.49-.32*launch-.83*sail,.16+1.43*launch+.46*math+.90*sail+.12*sail*Math.sin(3.7*(t-s.imagine)),.02-.32*launch+.24*sail);
    specimen.rotation.set(-Math.PI/2+1.20*launch+.17*sail,.12*launch+.26*Math.sin((t-s.imagine)*2)*sail,-.19*launch+.29*sail);
    const scale=.89+.16*launch;specimen.scale.setScalar(scale);
    u.morph.value=math;u.colorIn.value=smooth(t,s.compute+.12,s.graphics+.35);u.glaze.value=life;u.clock.value=t-s.compute;
    u.fold.value=.07+.50*Math.sin(launch*Math.PI)-.04*math+sail*(.30+.35*Math.sin((t-s.imagine)*6.7));
    specimen.updateMatrix();shadows.visible=specimen.visible;
    shadowUniforms.ink.value=smooth(t,s.compute,s.graphics+.24)*(.26-.12*sail);
    body.visible=math>.005;body.scale.setScalar(math);
    const tracing=smooth(t,s.where-.09,s.meet),erase=smooth(t,s.meet+.16,s.imagine+.58);
    drawing.visible=tracing>0&&erase<1;
    for(const line of strokes){const n=line.geometry.attributes.position.count,a=Math.floor(erase*(n-1)),b=Math.ceil(tracing*(n-1));line.geometry.setDrawRange(a,Math.max(0,b-a+1));line.material.opacity=.78*(1-erase);}
    const converge=smooth(t,s.meet-.13,s.imagine),after=smooth(t,s.imagine,s.imagine+.22);
    for(const {nib,sign} of pens){
      const a=(sign>0?-1.38:1.77)+tracing*Math.PI*1.73;
      nib.visible=tracing>.001&&after<1;
      nib.position.set((sign*.55+1.04*Math.cos(a))*(1-converge),1.04*Math.sin(a)*(1-converge)+.11*converge,.18);
      nib.scale.setScalar((.034+.037*converge)*(1-after));
    }
    const frame=smooth(t,s.compute,s.compute+.39)*(1-smooth(t,s.graphics+.32,s.where+.07));
    registrations.visible=frame>.001;registrations.position.copy(specimen.position);registrations.rotation.copy(specimen.rotation);registrations.scale.setScalar(.68+.48*frame);
    registrations.children.forEach((g,j)=>g.scale.setScalar(smooth(t,s.compute+.11*j,s.compute+.40+.11*j)*(1-smooth(t,s.graphics+.30+.11*j,s.where+.07))));
    garden.visible=t>s.imagine-.09;
    if(garden.visible)blooms.forEach((g,j)=>{const f=smooth(t,s.imagine-.09+.08*j,s.imagine+.91+.08*j);g.scale.set(.43+.57*f,Math.max(.0001,f),.45+.55*f);g.visible=f>.001;});
    pollen.visible=life>.10;
    if(pollen.visible){
      const age=t-s.imagine;
      for(let j=0;j<pollenCount;j++){
        const [x,z,stem]=planting[j%planting.length],f=(Math.max(0,age)*.41+j*.618034)%1;
        const a=5.2*f+j*2.4,wind=f*(.22+.68*f);
        pollenPositions.setXYZ(j,x+wind+.23*f*Math.cos(a),.28+stem+f*1.03,z+.26*f*Math.sin(a));
      }
      pollenPositions.needsUpdate=true;pollen.material.opacity=.76*smooth(life,.1,.85);
    }
    family.forEach(({moth,wings},j)=>{
      const birth=s.imagine+.56+.28*j,f=smooth(t,birth,s.end-.10),side=j%2?1:-1;
      moth.visible=f>.001;if(!moth.visible)return;
      moth.position.set(side*(1.83+j*.15+1.05*f),1.22+(.83+j*.39)*f+.27*Math.sin(Math.PI*f),-1.48-2.52*f+.23*j);
      moth.rotation.set(-.43,side*.36,.23*side);moth.scale.setScalar((.14+j*.017)*Math.min(1,4*f));
      wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*(.46+.36*Math.sin(9.3*t+j)));
    });
  }
  return {update};
}
