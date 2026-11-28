'use strict';

// A row identifies an original lyric and two positions within its performance.
// Source time decreases while the soundtrack and the physical strip move on.
function createCreditsScore(timeline){
  const start=outroRange(timeline).end;
  const beats=timeline.beats.filter(t=>t>=start),bySection=timeline.sections.map((_,i)=>timeline.cues.filter(c=>c.section===i));
  const takes=[
    // Beat, section, lyric, source fractions at the head and tail of the take.
    [-1,'Outro',3,1,.73], [1,'Outro',1,.88,.57],
    [2,'Final Chorus',5,.80,.56], [4,'Final Chorus',4,.91,.58],
    [5,'Final Chorus',3,.75,.46], [6,'Final Chorus',1,.92,.53],
    [7,'Bridge',6,.92,.47], [8,'Bridge',2,.86,.42], [9,'Bridge',1,.82,.42],
    [10,'Reprise',0,.84,.55], [12,'Rap',7,.73,.42], [13,'Rap',5,.77,.31],
    [14,'Rap',1,.86,.49], [15,'Verse 2',6,.90,.42], [16,'Verse 2',3,.80,.36],
    [17,'Verse 2',1,.89,.32], [18,'Chorus',3,.66,.42], [19,'Chorus',2,.64,.24],
    [20,'Verse 1',7,.85,.51], [21,'Verse 1',4,.81,.34], [22,'Verse 1',3,.87,.54],
    [23,'Intro',1,.88,.32]
  ].map(([beat,section,row,head,tail])=>{
    const index=section==='Reprise'?timeline.sections.findLastIndex(s=>s.en===section):timeline.sections.findIndex(s=>s.en===section);
    const cue=bySection[index][row],span=cue.end-cue.start;
    return {cut:beat<0?start:beats[beat],head:Math.min(start-.001,cue.start+head*span),tail:cue.start+tail*span};
  });
  const staff='GPT-6.2-Astra',music='Suno v6 mini';
  const cards=[
    {beat:0,rows:[['作曲',music],['演唱',music]]},
    {beat:4,rows:[['故事构成 · 分镜设计',staff],['演出 · 原画',staff]]},
    {beat:9,rows:[['美术设定 · 场景设计',staff],['道具设计 · 色彩设计',staff]]},
    {beat:14,rows:[['三维建模 · 材质绘制',staff],['角色动画 · 摄影',staff]]},
    {beat:18,rows:[['灯光设计 · 光线追踪',staff],['特效合成 · 剪辑',staff]]},
    {beat:22,director:true,rows:[['导演','晚星']]}
  ].map(card=>({...card,at:beats[card.beat]}));
  return {start,end:timeline.duration,waveform:timeline.waveform,beats,takes,cards,room:beats[24],settled:beats[27],title:beats[28]};
}

function createCreditsFilm(T,renderer,score){
  const {takes,beats}=score,linear=T.MathUtils.lerp,clamp=T.MathUtils.clamp,smooth=T.MathUtils.smoothstep;
  let front,back,width=0,height=0;
  // A variable-area soundtrack along the film edge uses the measured song envelope.
  const density=Uint8Array.from(score.waveform,a=>Math.round(255*a/100));
  const track=new T.DataTexture(density,density.length,1,T.RedFormat);
  track.minFilter=track.magFilter=T.LinearFilter;track.needsUpdate=true;
  const u={track:{value:track},head:{value:0},picture:{value:null},outgoing:{value:null},resolution:{value:new T.Vector2()},travel:{value:0},moving:{value:0},
    mount:{value:0},night:{value:0},phase:{value:0},distance:{value:0},seconds:{value:0},accent:{value:new T.Color()}};
  const scene=new T.Scene(),camera=new T.Camera();
  const material=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    // Both textures come directly from the display framebuffer, including each
    // scene's own colour transform. Compose in those display-referred values.
    fragmentShader:`varying vec2 p;uniform sampler2D picture,outgoing,track;uniform float head;uniform vec2 resolution;
      uniform float travel,moving,mount,night,phase,distance,seconds;uniform vec3 accent;
      float hash(vec2 v){return fract(52.9829189*fract(dot(v,vec2(.06711056,.00583715))));}
      float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      float mask(float d){float w=max(fwidth(d),.0005);return 1.-smoothstep(-w,w,d);}
      mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      vec3 exposure(vec2 uv,bool old,float velocity){
        vec2 delta=vec2(.014*velocity,0.);
        if(old)return .56*texture2D(outgoing,uv).rgb+.29*texture2D(outgoing,clamp(uv-delta,0.,1.)).rgb+.15*texture2D(outgoing,clamp(uv-delta*2.,0.,1.)).rgb;
        return .56*texture2D(picture,uv).rgb+.29*texture2D(picture,clamp(uv-delta,0.,1.)).rgb+.15*texture2D(picture,clamp(uv-delta*2.,0.,1.)).rgb;
      }
      vec3 lamplight(vec3 original,vec2 uv){
        float green=smoothstep(.035,.27,original.g-max(original.r,original.b));
        vec2 fromCRT=(uv-vec2(.72,.54))*vec2(2.2,1.7);float pool=exp(-dot(fromCRT,fromCRT));
        float left=smoothstep(.13,.71,uv.x);
        vec3 lamp=original*mix(vec3(.20,.31,.44),vec3(.76,.84,.84),pool*(.26+.74*left));
        lamp+=vec3(.028,.046,.073)*(1.-original);
        lamp=mix(lamp,vec3(.041,.075,.12),.28*(1.-smoothstep(.10,.50,uv.x)));
        return mix(original,mix(lamp,original,green*.92),night);
      }
      void main(){
        vec3 home=lamplight(texture2D(picture,p).rgb,p);
        if(mount<.0001&&moving<.0001){gl_FragColor=vec4(home,1.);return;}
        float gate=mount;vec2 aspect=vec2(1.77778,1.);
        vec2 centre=mix(vec2(.5),vec2(.685,.51),gate);
        float scale=mix(1.,.607,gate);
        vec2 q=rot(-.052*gate)*((p-centre)*aspect)/aspect/scale+.5;
        vec3 base=mix(vec3(.036,.077,.119),vec3(.080,.155,.175),smoothstep(-.4,1.2,p.y+.34*p.x));
        vec2 spindle=(p-vec2(-.15,.88))*aspect;float radius=length(spindle),angle=atan(spindle.y,spindle.x);
        base+=vec3(.040,.072,.074)*(1.-smoothstep(.18,.44,abs(fract(radius*15.)-.5)))*exp(-radius*1.1)*.50;
        base+=vec3(.022,.034,.037)*smoothstep(.52,.94,cos(5.*angle-.055*distance))*exp(-8.*abs(radius-.48));
        base+=(hash(floor(p*resolution))-.5)*.017;
        float air=1.-smoothstep(.575,.627,abs(q.y-.5));base*=1.-.39*air;
        float rail=mask(abs(q.y-.5)-.582);
        vec3 film=mix(vec3(.041,.085,.107),vec3(.108,.16,.169),.54+.32*cos(q.y*13.));
        float holes=mask(box(vec2(fract((q.x-travel-distance)*10.)-.5, (abs(q.y-.5)-.547)*10.),vec2(.204,.112),.041));
        film=mix(film,base*.79,holes);
        float trim=1.-smoothstep(.0008,.003,abs(abs(q.y-.5)-.508));
        film+=trim*mix(vec3(.33,.36,.30),accent,.32);
        float ticks=step(.91,fract((q.x-travel-distance)*40.))*(1.-smoothstep(.001,.003,abs(abs(q.y-.5)-.57)));
        film+=ticks*accent*.42;
        float amplitude=texture2D(track,vec2(clamp(head+(q.x-travel-.5)*.12,0.,1.),.5)).r;
        float stripe=abs(q.y+.025),width=.0012+.0068*amplitude;
        float trackInk=1.-smoothstep(width,width+fwidth(q.y),stripe);
        film=mix(film,vec3(.86,.72,.47),.58*trackInk);
        film+=vec3(.09,.11,.09)*(1.-smoothstep(.001,.003,abs(stripe-.014)));
        vec3 frame=mix(base,film,rail);
        float pad=.011*gate;
        float x=q.x-travel;
        // Only the lit gate is exposed. Its left neighbour is the incoming
        // memory, physically travelling to the right during a reverse splice.
        bool old=moving>.5&&x>=0.;float cell=moving>.5?(old?x:x+1.):q.x;
        vec2 uv=(vec2(cell,q.y)-pad)/(1.-2.*pad);
        float inside=mask(box(vec2(cell-.5,q.y-.5),vec2(.5-pad),.011*gate));
        float aperture=mask(box(q-.5,vec2(.5,.508),.009*gate));
        vec3 photo=exposure(clamp(uv,0.,1.),old,moving*sin(3.14159265*travel));
        photo=lamplight(photo,uv);
        float grain=(hash(floor(p*resolution)+mod(floor(seconds*24.),12.))-.5)*.018;
        photo+=gate*(grain+.012*vec3(1.,.4,-.4));
        frame=mix(frame,photo,aperture*inside);
        float rebate=1.-smoothstep(.0,.0026,abs(abs(q.x-.5)-.501));
        frame+=gate*rebate*accent*.56*mask(abs(q.y-.5)-.512);
        float shade=1.-smoothstep(.23,.45,p.x);
        frame=mix(frame,base*.85,shade*.94*gate);
        frame+=gate*vec3(.072,.048,.020)*exp(-abs(q.y-.995)*135.)*exp(-abs(q.x-(1.-phase))*2.7);
        gl_FragColor=vec4(frame,1.);
      }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;scene.add(quad);
  function resize(w,h){
    if(w===width&&h===height)return;
    front?.dispose();back?.dispose();width=w;height=h;
    function buffer(){const t=new T.FramebufferTexture(w,h);t.minFilter=t.magFilter=T.LinearFilter;return t;}
    front=buffer();back=buffer();u.picture.value=front;u.outgoing.value=back;u.resolution.value.set(w,h);
  }
  function sourceTime(index,t){
    const shot=takes[index],next=takes[index+1]?.cut??score.room;
    const f=clamp((t-shot.cut)/(next-shot.cut),0,1);
    return linear(shot.head,shot.tail,index===0?f*f*(2-f):f);
  }
  function draw(t,w,h,paint,room){
    resize(w,h);
    const beat=Math.max(0,beats.findLastIndex(b=>b<=t)),phase=clamp((t-beats[beat])/((beats[beat+1]??(beats[beat]+.588))-beats[beat]),0,1);
    const dock=smooth(t,score.room,score.settled-.45);
    u.phase.value=phase;u.seconds.value=t-score.start;
    u.mount.value=smooth(t,score.start+.05,beats[1])*(1-dock);
    u.night.value=smooth(t,score.room,score.settled);
    u.accent.value.setRGB(.86,.73+.09*Math.cos(.10*beat),.49+.23*Math.sin(.11*beat));
    let source;
    u.moving.value=0;u.travel.value=0;
    if(t>=score.room){
      room(t,score,phase,takes.at(-1).tail);
      source=takes.at(-1).tail*(1-dock);u.distance.value=takes.length-1+dock*.31;
    }else{
      const active=Math.max(0,takes.findLastIndex(take=>take.cut<=t));
      const next=takes[active+1],half=.105;
      const change=next&&t>=next.cut-half?active+1:active>0&&t<takes[active].cut+half?active:-1;
      const index=change<0?active:change;
      source=sourceTime(index,t);
      if(change>=0){
        const edge=takes[index].cut;
        paint(sourceTime(index-1,t));renderer.copyFramebufferToTexture(back);
        u.travel.value=smooth(t,edge-half,edge+half);u.moving.value=1;
      }
      // Whole frame pitches are carried by the splice itself; the fractional
      // drift gives the perforations a little play between sprocket impacts.
      u.distance.value=(change>=0?index-1:index)+.037*Math.sin(phase*Math.PI);
      paint(source);
      if(change>=0&&t<takes[index].cut)source=sourceTime(index-1,t);
    }
    u.head.value=source/score.end;
    renderer.copyFramebufferToTexture(front);
    renderer.setRenderTarget(null);renderer.render(scene,camera);
    return {source};
  }
  return {draw,dispose(){track.dispose();front?.dispose();back?.dispose();quad.geometry.dispose();material.dispose();}};
}

// The credits use the media clock too, so paused frames and the encoder get
// the same typography as playback, independently of the lyrics on/off switch.
function createEndTitles(stage,score){
  const root=document.createElement('div');root.className='end-titles';root.hidden=true;root.ariaHidden='true';stage.append(root);
  function element(parent,tag,cls,text){
    const e=document.createElement(tag);e.className=cls;if(text)e.textContent=text;parent.append(e);return e;
  }
  const credit=element(root,'div','end-credit'),stamp=element(root,'div','end-timecode');
  const title=element(root,'div','end-name');
  element(title,'span','end-title-first','从一条线');element(title,'span','end-title-last','到一个世界');
  element(title,'i','end-title-rule');
  let previous=null;
  function rebuild(card){
    credit.replaceChildren();credit.classList.toggle('end-director',!!card?.director);
    for(const [role,name] of card?.rows??[]){
      const row=element(credit,'div','end-byline');element(row,'span','end-role',role);element(row,'span','end-person',name);
    }
  }
  const smooth=(t,a,b)=>{const f=Math.max(0,Math.min(1,(t-a)/(b-a)));return f*f*(3-2*f);};
  function draw(t,source){
    root.hidden=false;
    const i=score.cards.findLastIndex(c=>c.at<=t),card=score.cards[i];
    if(previous!==card){rebuild(card);previous=card;}
    const finish=score.cards[i+1]?.at??score.settled+.16;
    const entry=card?smooth(t,card.at,card.at+.22):0,exit=1-smooth(t,finish-.14,finish);
    credit.style.opacity=entry*exit;
    credit.style.transform='translateY('+((1-entry)*.85-(1-exit)*.35)+'cqw)';
    const elapsed=Math.max(0,Math.round(source*30));
    const two=n=>String(n).padStart(2,'0');
    stamp.textContent=two(Math.floor(elapsed/1800))+':'+two(Math.floor(elapsed/30)%60)+':'+two(elapsed%30);
    stamp.style.opacity=smooth(t,score.beats[0],score.beats[1])*(1-smooth(t,score.room-.26,score.room));
    const reveal=smooth(t,score.title,score.title+.70);
    title.style.setProperty('--reveal',reveal.toFixed(4));
    title.style.setProperty('--second',smooth(t,score.title+.14,score.title+1.00).toFixed(4));
    title.style.opacity=smooth(t,score.title,score.title+.22);
  }
  return {draw,hide(){root.hidden=true;}};
}
