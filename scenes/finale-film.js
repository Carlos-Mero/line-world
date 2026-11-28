'use strict';

function finaleRange(timeline){
  const section=timeline.sections.findIndex(s=>s.en==='Final Chorus');
  return {section,start:timeline.sections[section].start,end:timeline.sections[section+1]?.start??timeline.duration};
}

function createFinaleFilm(T,renderer,timeline){
  const range=finaleRange(timeline),cues=timeline.cues.filter(c=>c.section===range.section);
  const hit=(row,word)=>{
    const cue=cues[row],index=cue.text.indexOf(word);
    return cue.hits.find(([character])=>character===index)[1];
  };
  const point=hit(0,'点'),drawLine=hit(0,'到'),line=hit(0,'线'),open=cues[1].start,pot=hit(1,'壶'),pour=hit(1,'到'),
    star=hit(1,'星'),geometry=hit(2,'几'),define=hit(2,'定'),land=hit(2,'状'),
    physics=cues[3].start,light=hit(3,'光'),engine=cues[4].start,drive=hit(4,'驱'),turn=hit(4,'转'),
    mind=cues[5].start,expand=hit(5,'拓'),world=hit(5,'世'),dream=hit(5,'想'),end=range.end;
  const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
  const k=createFinaleKit(T),instrument=createFinaleInstrument(T,k),planet=createFinalePlanet(T,k);
  const whales=createFinaleWhales(T,k,{mind:mind-open,expand:expand-open,world:world-open,dream:dream-open,end:end-open,
    calls:[hit(5,'界')-open,hit(5,'的')-open]});
  const sky=createFinaleSky(T,k),signal=createFinaleSignal(T,k);
  const outro=outroScore(timeline);
  let voyage;
  const camera=new T.PerspectiveCamera(36,16/9,.08,105);
  // Non-uniform Hermite interpolation gives one continuous camera move. Each
  // photographic setup lands on a sung word, without resetting camera velocity.
  const keys=[
    [open,[-3.65,2.77,5.34],[-3.88,2.20,0],34],
    [pot,[-3.26,2.81,5.24],[-3.76,2.18,0],34],
    [cues[2].start,[-.85,3.28,8.12],[-1.38,1.02,0],38],
    [define,[.45,2.51,7.27],[-.68,.46,0],37],
    [hit(2,'的'),[2.26,1.52,5.68],[-.66,.12,0],35],
    [physics,[2.37,1.02,5.55],[-.63,.13,0],36],
    [hit(3,'解'),[1.62,.74,5.30],[-.52,.22,0],39],
    [light,[.58,.92,5.60],[-.82,.16,0],40],
    [engine,[.55,2.46,6.74],[-.52,-.32,0],40],
    [hit(4,'动'),[1.63,5.80,6.99],[-.32,-1.14,0],40],
    [turn,[3.53,8.18,8.55],[-.34,-1.30,0],41],
    [expand,[3.42,6.03,8.52],[.35,.23,0],40],
    [world,[3.61,4.00,7.68],[1.89,2.01,-.06],38],
    [dream,[4.03,3.38,7.36],[2.54,2.83,-.08],38],
    [dream+.93,[5.42,3.58,8.10],[3.05,2.96,-.36],39],
    [end,[5.80,4.92,8.94],[5.45,3.86,-2.16],40],
    [outro.pixel,[6.12,5.61,6.28],[7.21,4.76,-5.44],40],
    [outro.universe,[8.32,7.52,-2.36],[9.92,6.15,-14.85],41],
    [outro.book,[9.16,8.10,-4.68],[10.40,6.14,-16.44],41],
    [outro.story,[11.16,10.83,-8.63],[10.65,5.52,-16.94],39],
    [outro.held,[11.52,12.17,-11.85],[10.77,5.03,-16.92],37],
    [outro.compute,[11.65,11.95,-11.62],[10.95,5.05,-16.96],37],
    [outro.graphics,[12.40,9.65,-11.60],[11.61,5.91,-17.05],36],
    [outro.where,[13.0,8.20,-11.18],[11.64,6.32,-17.11],36],
    [outro.meet,[12.20,8.04,-11.07],[11.48,6.76,-17.12],35],
    [outro.imagine+.91,[11.67,8.35,-10.12],[11.23,6.79,-17.12],36],
    [outro.end,[10.10,9.40,-8.14],[10.78,6.36,-17.24],38]
  ];
  function cameraPose(t){
    let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],p=keys[Math.max(0,i-1)],q=keys[Math.min(keys.length-1,i+2)];
    const dt=b[0]-a[0],f=T.MathUtils.clamp((t-a[0])/dt,0,1),f2=f*f,f3=f2*f;
    function axis(x,y,prev,next){return (2*f3-3*f2+1)*x+(-2*f3+3*f2)*y+
      (f3-2*f2+f)*dt*(y-prev)/(b[0]-p[0])+(f3-f2)*dt*(next-x)/(q[0]-a[0]);}
    for(let j=0;j<3;j++){
      camera.position.setComponent(j,axis(a[1][j],b[1][j],p[1][j],q[1][j]));
      aim.setComponent(j,axis(a[2][j],b[2][j],p[2][j],q[2][j]));
    }
    camera.fov=axis(a[3],b[3],p[3],q[3]);camera.lookAt(aim);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  const aim=k.v(),origin=k.v(),dest=k.v();
  const target=new T.WebGLRenderTarget(16,9,{type:T.HalfFloatType,samples:Math.min(4,renderer.capabilities.maxSamples)});
  const u={film:{value:target.texture},res:{value:new T.Vector2()},mode:{value:0},dot:{value:0},lengthX:{value:0},reveal:{value:0},
    captionWidth:{value:0}};
  const screen=new T.Scene(),screenCam=new T.Camera(),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 p;uniform sampler2D film;uniform vec2 res;uniform float mode,dot,lengthX,reveal,captionWidth;
      void main(){float stroke=max(2.,2.*floor(res.y/310.+.5));vec2 px=abs(gl_FragCoord.xy-floor(res*.5));
        vec3 silver=vec3(.745,.778,.799);vec3 c=vec3(0);
        if(mode<.5){
          vec2 halfSize=vec2(mix(.5*stroke,res.x*.5+1.,lengthX),.5*stroke);
          if(px.x<halfSize.x&&px.y<halfSize.y){
            float tip=1.-smoothstep(0.,max(stroke*2.,halfSize.x*.095),halfSize.x-px.x);
            c=silver*dot*(1.+.26*tip*sin(lengthX*3.141593));
          }
        }else{
          float halfHeight=(res.y*.5+stroke)*reveal;float y=px.y;
          if(y<halfHeight){
            c=texture2D(film,p).rgb;
            float lowerLeft=1.-smoothstep(.30,1.,length((p-vec2(.19,.15))/vec2(.31,.29)));
            c*=1.-.36*lowerLeft;
            float spread=(1.-smoothstep(captionWidth*.70,captionWidth+.05,p.x))*(1.-smoothstep(.13,.36,p.y));
            c*=1.-.66*spread*smoothstep(.01,.41,captionWidth);
          }
          if(abs(y-halfHeight)<.5*stroke)c=silver;

        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}));
  quad.frustumCulled=false;screen.add(quad);
  return {draw(t,w,h,lyricLight=true){
    u.res.value.set(w,h);u.dot.value=smooth(t,point-.15,point);u.lengthX.value=smooth(t,drawLine,line+.055);
    u.mode.value=t<open?0:1;u.reveal.value=smooth(t,open,hit(1,'他')+.03);

    u.captionWidth.value=Number(lyricLight)*(.42*smooth(t,outro.book,outro.story)+.47*smooth(t,outro.where-.16,outro.where+.08))
      *(1-smooth(t,outro.end-.33,outro.end));
    if(t>=open){
      if(target.width!==w||target.height!==h)target.setSize(w,h);
      const age=t-open,turns=smooth(t,drive,turn);
      cameraPose(t);sky.update(age,camera,h,.92+.33*smooth(t,pour,star));
      const embryo=.20*smooth(t,star-.04,star+.25)+.80*smooth(t,star+.06,define);
      planet.update(age,embryo,smooth(t,geometry,land+.11),smooth(t,land-.1,physics+.22),smooth(t,physics,light+.24),turns,
        smooth(t,star-.03,hit(2,'义')+.08),w,h,camera);
      instrument.pour(age,smooth(t,pot-.19,pour+.55),smooth(t,pour-.15,star),smooth(t,geometry,hit(2,'义')),planet.landing);
      const driveAge=Math.max(0,t-drive),gearing=.8*(driveAge-.32*(1-Math.exp(-driveAge/.32)));
      instrument.orbit(age,smooth(t,light,hit(4,'法')),gearing,smooth(t,engine-.15,drive+.04));
      const rise=smooth(t,mind-.15,world+.08),form=smooth(t,expand-.12,world+.53);
      whales.update(age,rise,form,h);instrument.beacon.getWorldPosition(origin);whales.hero.getWorldPosition(dest);
      signal.update(age,smooth(t,mind-.21,expand+.1),smooth(t,world,dream+.42),origin,dest);
      if(t>=outro.start-.83)voyage??=createOutroVoyage(T,k,outro);
      voyage?.update(t,h,whales.hero);
      renderer.setRenderTarget(target);renderer.render(k.scene,camera);
    }
    renderer.setRenderTarget(null);renderer.render(screen,screenCam);
    return smooth(t,range.start,range.start+.20)*(1-smooth(t,outro.end-.23,outro.end));
  },dispose(){k.dispose();target.dispose();quad.geometry.dispose();quad.material.dispose();}};
}
