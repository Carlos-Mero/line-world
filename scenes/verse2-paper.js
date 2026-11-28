'use strict';

// The photographic plate in the notebook is integrated from this tabletop
// model. Both sample counts trace the same camera, emitter and geometry.
function createTransportNotebook(T,art,cues,renderer){
  const {ease,phase}=art;
  const paper=art.texture(1920,1080,(c,w,h)=>{
    c.fillStyle='#9abbb2';c.fillRect(0,0,w,h);
    for(let i=0;i<13;i++)art.line(c,[[0,26+i*88],[w,65+i*88]],'#8eb1a8',2);
    art.path(c,'M102 70 L1768 42 1854 998 172 1048Z','#657f79');
    art.path(c,'M77 47 L1760 33 1830 972 133 1027Z','#ce996c','#876f61',5);
    art.path(c,'M98 53 Q533 18 913 68 Q1285 14 1750 43 L1818 948 Q1325 918 946 985 Q500 935 130 989Z','#fff1d3');
    for(let i=0;i<6;i++)art.line(c,[[133,991+i*3],[480,963+i*3],[946,983+i*3],[1370,939+i*3],[1817,946+i*3]],'#c3af92',1.5);
    const spine=c.createLinearGradient(868,0,972,0);
    spine.addColorStop(0,'#fff1d300');spine.addColorStop(.58,'#aa977864');spine.addColorStop(1,'#fff1d300');
    c.fillStyle=spine;c.fillRect(866,75,116,875);
    for(let k=0;k<24;k++)art.line(c,[[157,128+k*32],[866,105+k*32]],'#dfd5b7',1);
    c.save();c.translate(183,170);c.rotate(-.035);
    art.type(c,'KAJIYA',0,24,85,'#345b63',700,'serif');art.type(c,'1986',450,20,54,'#ae654f',600);
    art.line(c,[[2,53],[611,53]],'#5a9391',3);
    art.type(c,'The rendering equation',3,118,42,'#496d76',500,'serif');
    // Tangent plane, upper hemisphere, incoming and outgoing directions.
    const cx=327,cy=465;
    c.strokeStyle='#648c89';c.lineWidth=3;c.beginPath();c.ellipse(cx,cy,144,35,0,0,2*Math.PI);c.stroke();
    c.beginPath();c.ellipse(cx,cy,144,128,0,Math.PI,2*Math.PI);c.stroke();
    // A cosine-weighted meridian fan gives the integration hemisphere scale.
    for(let j=-3;j<=3;j++){
      const cos=Math.cos(j*.35),sin=Math.sin(j*.35);
      art.line(c,[[cx,cy],[cx+133*sin,cy-113*cos]],'#c3b898',1.8);
      art.circle(c,cx+133*sin,cy-113*cos,2.9,'#a78565');
    }
    c.setLineDash([7,7]);art.line(c,[[cx,cy],[cx,cy-150]],'#8c9f95',2);c.setLineDash([]);
    for(const [ax,ay,bx,by,col] of [[cx-98,cy-96,cx,cy,'#bb7664'],[cx,cy,cx+103,cy-112,'#548f8c']]){
      art.line(c,[[ax,ay],[bx,by]],col,4);
      const a=Math.atan2(by-ay,bx-ax);c.save();c.translate(bx,by);c.rotate(a);art.path(c,'M0 0 L-15 -5 L-12 0 L-15 5Z',col);c.restore();}
    art.type(c,'ωᵢ',cx-134,cy-96,28,'#a96851',500,'serif');art.type(c,'ωₒ',cx+107,cy-115,28,'#396e72',500,'serif');
    c.restore();
    art.path(c,'M942 182 L1724 182 L1724 631 L942 631Z','#b2a18c');
    art.path(c,'M932 168 H1727 V626 H932Z','#fffaf0','#c9b797',3);
    for(const [x,y] of [[945,181],[1712,181],[945,613],[1712,613]]){
      c.save();c.translate(x,y);c.rotate(-.27);c.fillStyle='#e5cc8c';c.globalAlpha=.77;c.fillRect(-25,-10,50,20);c.restore();}
    art.type(c,'INDIRECT LIGHT',985,700,30,'#547a79',600);
    for(let i=0;i<5;i++){c.fillStyle=['#d17c68','#e3ad82','#f7dcab','#abd0b8','#599599'][i];c.fillRect(986+i*53,728,46,23);}
  });
  let writtenWidth;
  const equation=art.texture(920,310,c=>{
    c.translate(183,170-230);c.rotate(-.035);c.translate(0,213);c.scale(1.27,1.27);c.translate(0,-213);
    art.type(c,'Lₒ = Lₑ +',2,213,44,'#314f61',500,'serif');
    const integral=2+c.measureText('Lₒ = Lₑ +').width+9;
    art.type(c,'∫',integral,218,78,'#a95645',400,'serif');
    art.type(c,'Ω',integral+24,234,20,'#a95645',500,'serif');
    const terms='fᵣ Lᵢ cos θ dωᵢ',right=integral+50;
    art.type(c,terms,right,212,38,'#314f61',500,'serif');
    writtenWidth=1.27*(right+c.measureText(terms).width);
  });
  const pencil=art.texture(400,52,c=>{
    art.path(c,'M3 26 L43 12 H352 Q359 12 359 19 V34 Q359 39 352 39 H43Z','#ecaa57','#88694f',2);
    art.path(c,'M3 26 L45 12 43 39Z','#ead1a0');art.path(c,'M3 26 L16 21 16 31Z','#324d56');
    art.line(c,[[47,17],[309,17]],'#ffdc8d',4);art.line(c,[[46,34],[308,34]],'#c58a4c',2);
    c.fillStyle='#9fae9f';c.fillRect(310,12,27,27);c.fillStyle='#e99780';c.fillRect(337,13,21,25);
  });
  const samples=128,W=1536,H=864,plateRect=[953/1920,1-604/1080,756/1920,425.25/1080];
  const u={resolution:{value:new T.Vector2(W,H)},sampleCount:{value:samples}};
  const model=lightVerseIntersections+`
    uniform vec2 resolution;uniform int sampleCount;
    const vec3 lamp=vec3(-.46,3.06,.52);const vec2 span=vec2(.86,.49);
    uint state;
    float random01(){state=state*747796405u+2891336453u;uint x=((state>>((state>>28u)+4u))^state)*277803737u;return float((x>>22u)^x)/4294967296.;}
    void arch(inout Hit h,vec3 o,vec3 d){
      vec3 q=o-vec3(.32,1.52,-.75);float aa=dot(d.xy,d.xy);
      for(int j=0;j<2;j++){
        float r=j==0?1.15:.78,b=dot(q.xy,d.xy),disc=b*b-aa*(dot(q.xy,q.xy)-r*r);
        if(aa<.00001||disc<0.)continue;
        for(int k=0;k<2;k++){float t=(-b+(k==0?-1.:1.)*sqrt(disc))/aa;
          vec3 p=q+t*d;if(t>.001&&t<h.t&&p.y>=0.&&abs(p.z)<.20)
            h=Hit(t,normalize(vec3(p.xy,0.))*(j==0?1.:-1.),6);}
      }
      if(abs(d.z)>.00001)for(int k=0;k<2;k++){
        float nz=k==0?-1.:1.,t=(nz*.20-q.z)/d.z;vec2 p=q.xy+t*d.xy;
        if(t>.001&&t<h.t&&p.y>=0.&&length(p)>=.78&&length(p)<=1.15)h=Hit(t,vec3(0,0,nz),6);}
    }
    Hit room(vec3 o,vec3 d){
      Hit h=miss();vec3 inv=reciprocal(d);
      if(d.y<-.00001){float t=-o.y/d.y;if(t>.001)h=Hit(t,vec3(0,1,0),1);}
      if(d.y>.00001){float t=(lamp.y-o.y)/d.y;vec2 q=abs((o+t*d-lamp).xz);
        if(t>.001&&t<h.t&&all(lessThan(q,span)))h=Hit(t,vec3(0,-1,0),9);}
      block(h,o,inv,lamp+vec3(0,.058,0),vec3(span.x+.075,.047,span.y+.065),10);
      block(h,o,inv,vec3(-2.34,1.58,-.78),vec3(.09,1.58,1.68),2);
      block(h,o,inv,vec3(2.37,1.22,-1.20),vec3(.09,1.22,1.34),3);
      block(h,o,inv,vec3(0,1.63,-2.58),vec3(2.43,1.63,.08),4);
      block(h,o,inv,vec3(.23,.057,-.55),vec3(1.30,.057,1.04),6);
      block(h,o,inv,vec3(.32,.16,-.79),vec3(1.13,.048,.67),5);
      for(int k=0;k<2;k++){float x=.32+(k==0?-.965:.965);
        block(h,o,inv,vec3(x,.86,-.75),vec3(.185,.66,.20),6);
        block(h,o,inv,vec3(x,.31,-.75),vec3(.24,.095,.25),5);}
      arch(h,o,d);
      ball(h,o,d,vec3(-.91,.64,.68),.64,7);
      ball(h,o,d,vec3(.99,.405,.91),.405,8);
      return h;
    }
    vec3 paint(Hit h,vec3 p){
      if(h.id==1){float seam=step(.985,fract(p.x*1.25))+step(.985,fract(p.z*1.25));
        return mix(vec3(.76,.69,.51),vec3(.49,.52,.42),min(1.,seam)*.55);}
      if(h.id==10)return vec3(.41,.35,.19);
      if(h.id==2)return vec3(.78,.225,.16);
      if(h.id==3)return vec3(.18,.55,.44);
      if(h.id==4){
        float sun=1.-smoothstep(.41,.42,length(p.xy-vec2(.54,1.88)));
        vec3 b=mix(vec3(.31,.53,.55),vec3(.44,.68,.70),smoothstep(.1,3.,p.y));
        if(p.y<.52+.25*sin(2.3*p.x)+.13*cos(3.8*p.x))b=vec3(.18,.43,.40);
        return mix(b,vec3(.98,.73,.34),sun);
      }
      if(h.id==5)return vec3(.52,.71,.60);
      if(h.id==6){float a=atan(p.y-1.52,p.x-.32);
        return mix(vec3(.97,.75,.44),vec3(.70,.49,.30),.42*step(.975,fract(a*3.82)) * step(1.52,p.y));}
      if(h.id==7)return vec3(.83,.86,.77);
      if(h.id==8)return mix(vec3(.87,.17,.11),vec3(.98,.78,.39),max(star(h.n.xy/max(.42,abs(h.n.z))),1.-smoothstep(.078,.085,abs(h.n.y+.41))));
      return vec3(1.);
    }
    vec3 cosineRay(vec3 n,float u,float v){
      vec3 x=normalize(cross(abs(n.y)<.95?vec3(0,1,0):vec3(1,0,0),n));
      return sqrt(u)*(cos(6.283185*v)*x+sin(6.283185*v)*cross(n,x))+sqrt(1.-u)*n;
    }
    const vec3 plateEye=vec3(2.45,1.96,5.75),plateAim=vec3(-.05,1.27,-.18);
  `;
  const tracer=lightVersePass(T,u,model+`
    const vec3 emission=vec3(7.45,6.38,5.05);
    vec3 pathSample(vec3 o,vec3 d){
      vec3 L=vec3(0),weight=vec3(1);
      for(int k=0;k<4;k++){
        Hit h=room(o,d);
        if(h.id==0){L+=weight*mix(vec3(.44,.66,.74),vec3(.72,.86,.86),max(0.,d.y));break;}
        if(h.id==9){if(k==0)L+=weight*emission;break;}
        vec3 p=o+h.t*d;weight*=paint(h,p);o=p+.0015*h.n;
        float lu=random01(),lv=random01();
        vec3 delta=lamp+vec3((2.*lu-1.)*span.x,0,(2.*lv-1.)*span.y)-o;
        float rr=dot(delta,delta);vec3 wi=delta*inversesqrt(rr);
        float cosine=max(dot(wi,h.n),0.)*max(wi.y,0.);
        if(cosine>0. && room(o,wi).id==9)
          L+=weight*emission*(4.*span.x*span.y*cosine/(3.141593*rr));
        float u=random01(),v=random01();d=cosineRay(h.n,u,v);
      }
      return L;
    }
    void main(){
      uvec2 p=uvec2(gl_FragCoord.xy);vec3 sum=vec3(0);
      for(int i=0;i<${samples};i++){
        if(i>=sampleCount)break;
        state=(p.x*1973u+p.y*9277u+uint(i)*26699u+317u)^0xa8b4d729u;
        // Stratify the primary samples. Subsequent bounces have independent draws.
        vec2 jitter=vec2(random01(),random01());
        if(sampleCount>1)jitter=(vec2(i%16,i/16)+jitter)/vec2(16.,8.);
        vec2 screen=((gl_FragCoord.xy+jitter-.5)/resolution*2.-1.)*vec2(1.777778,1.);
        vec3 o=plateEye;
        vec3 d=cameraRay(o,plateAim,screen,.325);
        sum+=pathSample(o,d);
      }
      pixel=vec4(displayShoulder(sum/float(sampleCount)),1.);
    }`);
  function buffer(){return new T.WebGLRenderTarget(W,H,{depthBuffer:false,stencilBuffer:false});}
  const clean=buffer(),rough=buffer();
  let nextRow=0,roughReady=false;
  function prepare(finish){
    if(nextRow>=H)return;
    const previous=renderer.getRenderTarget();
    if(!roughReady){u.sampleCount.value=1;renderer.setRenderTarget(rough);tracer.draw(renderer);roughReady=true;}
    u.sampleCount.value=samples;
    do{
      const rows=Math.min(12,H-nextRow);clean.scissor.set(0,nextRow,W,rows);clean.scissorTest=true;
      renderer.setRenderTarget(clean);tracer.draw(renderer);nextRow+=rows;
    }while(finish&&nextRow<H);
    renderer.setRenderTarget(previous);
  }
  const view={writtenWidth:{value:writtenWidth},paper:{value:paper},equation:{value:equation},pencil:{value:pencil},penLift:{value:0},pathTime:{value:0},cleanImage:{value:clean.texture},roughImage:{value:rough.texture},
    plateRect:{value:new T.Vector4(...plateRect)},push:{value:0},sampleWave:{value:0},ink:{value:0},travel:{value:0}};
  const page=lightVersePass(T,view,model+lightVerseBeams+`
    uniform sampler2D paper,equation,pencil,cleanImage,roughImage;uniform vec4 plateRect;
    uniform float push,sampleWave,ink,travel,penLift,pathTime,writtenWidth;
    // Show a few representative diffuse paths from the same geometry and
    // cosine sampler as the integrator. Walk them from the emitter for the film.
    struct ExampleRay{int receiver;int bounce;vec3 normal;vec2 sampleUV;vec2 lampUV;float onset;float weight;};
    const ExampleRay rays[3]=ExampleRay[3](
      ExampleRay(7,2,vec3(-.51,.61,.63),vec2(.947447,.411243),vec2(-.53,.07),0.,1.04),
      ExampleRay(7,6,vec3(.46,.86,.20), vec2(.745384,.080663),vec2(.09,.08),.12,.83),
      ExampleRay(8,3,vec3(-.27,.94,.21),vec2(.935760,.233077),vec2(.72,-.13),.21,.79)
    );
    vec4 contactLight(vec3 surface,vec3 hit,vec3 tint,float front,float gain){
      float arrival=smoothstep(-.12,.06,front);
      vec3 diff=surface-hit;
      float radius2=dot(diff,diff)/(.084*.084);
      float r=sqrt(radius2),elapsed=max(0.,front);
      float ring=exp(-18.*pow(r-.55-elapsed*2.5,2.))*exp(-2.8*elapsed);
      float weight=gain*arrival*(.70*exp(-radius2)+.20*exp(-radius2*.16)+.55*ring);
      return vec4(mix(tint,vec3(1.4,1.16,.74),.58)*weight,weight);
    }
    vec3 followSamples(vec3 col,vec2 field){
      vec3 viewRay=cameraRay(plateEye,plateAim,(field*2.-1.)*vec2(1.777778,1.),.325);
      Hit visible=room(plateEye,viewRay);
      vec3 surface=plateEye+visible.t*viewRay;vec4 ink=vec4(0.);
      for(int i=0;i<3;i++){
        ExampleRay ray=rays[i];
        if(pathTime<=ray.onset)continue;
        bool pearl=ray.receiver==7;
        vec3 centre=pearl?vec3(-.91,.64,.68):vec3(.99,.405,.91);
        vec3 aim=centre+(pearl?.64:.405)*normalize(ray.normal);
        vec3 primary=normalize(aim-plateEye);Hit receiver=room(plateEye,primary);
        if(receiver.id!=ray.receiver)continue;
        vec3 end=plateEye+receiver.t*primary;
        vec3 sampled=cosineRay(receiver.n,ray.sampleUV.x,ray.sampleUV.y);
        vec3 origin=end+.0015*receiver.n;Hit bounce=room(origin,sampled);
        if(bounce.id!=ray.bounce)continue;
        vec3 turn=origin+bounce.t*sampled,source=lamp+vec3(ray.lampUV.x,0.,ray.lampUV.y);
        vec3 start=turn+.0015*bounce.n;
        if(room(start,normalize(source-start)).id!=9)continue;
        float first=distance(source,turn),total=first+distance(turn,end);
        float progress=clamp((pathTime-ray.onset)/.59,0.,1.);
        float front=progress*total;
        float fade=smoothstep(0.,.055,progress)*(1.-smoothstep(.85,1.,pathTime))*ray.weight;
        // After scattering the tint follows the diffuse pigment at the hit.
        vec3 albedo=paint(bounce,turn);
        vec3 bounced=mix(vec3(1.16,.79,.36),1.24*albedo/max(max(albedo.r,albedo.g),albedo.b),.82);
        float packet=pathTime>ray.onset+.61?(pathTime-ray.onset-.61)*total*3.3:front;
        ink+=beamStroke(plateEye,viewRay,visible.t,source,turn,vec3(1.26,.66,.19),
          .040,fade,front,packet,.030);
        ink+=beamStroke(plateEye,viewRay,visible.t,turn,end,bounced,.045,fade,front-first,packet-first,.042);
        if(visible.id==bounce.id)ink+=contactLight(surface,turn,bounced,front-first,fade);
        if(visible.id==receiver.id)ink+=contactLight(surface,end,bounced,front-total,fade);
      }
      return exposeBeams(col,ink);
    }
    void main(){
      vec2 focus=plateRect.xy+.5*plateRect.zw;
      float zoom=exp(mix(0.,log(1./plateRect.z),push));
      float desk=1.-push;
      vec2 sheet=mix(vec2(.465,.555),focus,push)+(uv-.5)/(zoom*(1.+.15*desk));
      vec2 field=(sheet-plateRect.xy)/plateRect.zw;
      // Reverse the print on the art desk, placing the sampled wall and pearl
      // together on the clear right side of the caption field.
      field.x=1.-field.x;
      vec3 col=texture(paper,sheet).rgb;
      vec2 sheetPx=vec2(sheet.x*1920.,(1.-sheet.y)*1080.);
      vec2 eq=vec2(sheetPx.x/920.,1.-(sheetPx.y-230.)/310.);
      vec4 lettering=texture(equation,eq);
      col=mix(col,lettering.rgb,lettering.a*(1.-smoothstep(190.+writtenWidth*ink,194.+writtenWidth*ink,sheetPx.x)));
      if(all(greaterThanEqual(field,vec2(0)))&&all(lessThanEqual(field,vec2(1)))){
        field=(field-.5)/(1.+.12*travel)+.5+vec2(.054,.044)*travel;
        vec3 good=texture(cleanImage,field).rgb;
        // A narrow inspection strip exposes the actual one-sample estimate
        // alongside the same image integrated at the final sample count.
        float noisy=smoothstep(sampleWave-.19,sampleWave-.16,field.x)*(1.-smoothstep(sampleWave-.008,sampleWave,field.x));
        col=mix(good,texture(roughImage,field).rgb,noisy*.87);
        float edge=1.-smoothstep(.001,.0035,abs(field.x-sampleWave));
        col=mix(col,vec3(.99,.71,.27),edge*.65);
        if(pathTime>0.&&pathTime<1.)col=followSamples(col,field);
      }
      vec2 nib=vec2(187.+writtenWidth*ink,377.-writtenWidth*.035*ink-42.*penLift+5.*sin(ink*83.));
      float turn=-.51+.09*ink-.13*penLift+.028*sin(ink*32.);
      vec2 d=sheetPx-nib;
      vec2 penUV=vec2(dot(d,vec2(cos(turn),sin(turn)))/400.,.5-dot(d,vec2(-sin(turn),cos(turn)))/52.);
      // The pencil has a transparent margin. Keep texture gradients continuous
      // across it so anisotropic filtering doesn't draw a dotted rectangle.
      vec4 pen=texture(pencil,penUV);
      float shade=texture(pencil,penUV+vec2(-.005,.13+.09*penLift)).a;
      float onDesk=1.-smoothstep(.04,.40,push);
      col=mix(col,col*vec3(.77,.71,.62),shade*.48*onDesk);
      col=mix(col,pen.rgb,pen.a*onDesk);
      pixel=vec4(col,1.);
    }`);
  return {prepare,draw(r,i,t){
    prepare(true);const c=cues[2],d=cues[3];
    view.penLift.value=1-ease(phase(t,c.start,c.hits[4][1]-.09))+ease(phase(t,c.hits[8][1]+.06,c.end));
    view.pathTime.value=phase(t,d.hits[4][1],d.end-.08);
    view.ink.value=ease(phase(t,c.hits[4][1]-.15,c.hits[8][1]+.05));
    view.push.value=ease(phase(t,c.hits[8][1]+.22,d.hits[3][1]+.15));
    view.sampleWave.value=-.22+1.46*ease(phase(t,d.hits[2][1],d.hits[7][1]+.12));
    view.travel.value=ease(phase(t,d.hits[7][1],d.end));
    page.draw(r);
  },dispose(){paper.dispose();equation.dispose();pencil.dispose();tracer.dispose();page.dispose();clean.dispose();rough.dispose();}};
}
