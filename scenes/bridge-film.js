'use strict';

function bridgeRange(timeline){
  const section=timeline.sections.findIndex(s=>s.en==='Bridge');
  return {section,start:timeline.sections[section].start,end:timeline.sections[section+1].start};
}

function createBridgeFilm(T,renderer,timeline){
  const range=bridgeRange(timeline),cues=timeline.cues.filter(c=>c.section===range.section);
  const art=createVerseArt(T),world=createBridgeMill(T,art);
  const images=createBridgeImages(T,renderer,world),bench=createBridgeBench(T,art,images,cues),stage=createBridgeStage(T,renderer,art,world,images,cues);
  const buffer=()=>new T.WebGLRenderTarget(16,9,{depthBuffer:true,samples:Math.min(4,renderer.capabilities.maxSamples)});
  const current=buffer(),previous=buffer();
  const u={front:{value:current.texture},back:{value:previous.texture},amount:{value:1},cut:{value:0},
    light:{value:0},close:{value:0},seed:{value:stage.closePoint},print:{value:new T.Vector4()},printAspect:{value:1}};
  const material=new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 p;uniform sampler2D front,back;uniform float amount,cut,light,close,printAspect;uniform vec2 seed;uniform vec4 print;
      mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      vec3 photograph(vec3 frontColor){
        vec2 frame=vec2(1.77778,1.),full=frame*.5;
        float shrink=cut==1.?amount:1.-amount;
        vec2 centre=mix(vec2(.5),print.xy,shrink);
        vec2 halfSize=mix(full,vec2(print.z,print.z*printAspect),shrink);
        vec2 local=turn(-print.w*shrink)*((p-centre)*frame);
        vec2 uv=.5+.5*local/halfSize;
        float dist=max(abs(local.x)-halfSize.x,abs(local.y)-halfSize.y);
        if(cut==1.){
          float border=.008*shrink,shadow=1.-smoothstep(border,border+.018,dist);
          vec3 table=mix(frontColor,frontColor*.70,shadow*(1.-smoothstep(.76,1.,shrink)));
          vec3 edge=mix(table,vec3(.95,.84,.63),1.-smoothstep(border-.001,border+.001,dist));
          vec3 card=mix(edge,texture2D(back,clamp(uv,0.,1.)).rgb,1.-smoothstep(-.001,.001,dist));
          return mix(card,frontColor,smoothstep(.92,1.,amount));
        }
        vec2 source=print.xy+turn(print.w)*((uv-.5)*2.*vec2(print.z,print.z*printAspect))/frame;
        vec3 paper=texture2D(back,source).rgb;
        float inside=1.-smoothstep(-.006,0.,dist);
        return mix(paper,frontColor,inside*smoothstep(.32,.99,amount));
      }
      void main(){vec3 c=texture2D(front,p).rgb;
        if(amount<1.&&(cut==1.||cut==2.)) c=photograph(c);
        else if(amount<1.){
          vec3 prev=texture2D(back,p).rgb;
          vec2 q=(p-vec2(.56,.55))*vec2(1.77778,1.);
          float field=p.x+.16*(p.y-.5),edge=.038;
          if(cut==3.){field=.40+.16*sin(4.*p.x+3.*p.y)+.17*(1.-p.y);edge=.32;}
          if(cut==4.){field=length(q)*.65+.13*sin(4.*atan(q.y,q.x)+amount*1.35)*smoothstep(.03,.35,length(q));}
          if(cut==5.)field=1.-p.x+.17*(p.y-.5);
          if(cut==6.)field=length(q)*.82;
          float delta=mix(-.25,1.40,amount)-field;
          c=mix(prev,c,smoothstep(-edge,edge,delta));
          if(cut==5.)c+=vec3(.16,.11,.047)*(1.-smoothstep(.002,.017,abs(delta)));
        }
        if(close>0.){
          float dist=length((p-seed)*vec2(1.77778,1.)),rad=mix(1.54,-.014,close);
          c*=1.-smoothstep(rad-.019,rad+.008,dist);
          c+=vec3(.95,.64,.27)*smoothstep(.65,.91,close)*(1.-smoothstep(.001,.006,dist))*(1.-smoothstep(.93,1.,close));
        }
        if(light<1.){
          // A six-blade camera iris takes the first exposure of the miniature.
          // Work around the hub so the subject appears before the tripods.
          vec2 d=(p-vec2(.53,.59))*vec2(1.77778,1.);
          float theta=atan(d.y,d.x),blade=cos(mod(theta+.27*light+.523599,1.047198)-.523599);
          float edge=mix(-.085,1.26,light)-length(d)*blade;
          c*=smoothstep(-.067,.067,edge);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  const screen=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),material),cam=new T.Camera();quad.frustumCulled=false;screen.add(quad);
  const cuts=[{to:1,lead:.16,tail:.35},{to:2,lead:.33,tail:.33},{to:3,lead:.13,tail:.31},
    {to:4,lead:.11,tail:.20},{to:5,lead:.14,tail:.21},{to:6,lead:.13,tail:.28}];
  function paint(dst,i,t,w,h){
    renderer.setRenderTarget(dst);
    if(i===1||i===4)bench.draw(renderer,i,t);else stage.draw(renderer,i,t,w,h);
  }
  return {draw(t,w,h){
    if(current.width!==w||current.height!==h){current.setSize(w,h);previous.setSize(w,h);}
    const edit=cuts.find(e=>t>=cues[e.to].start-e.lead&&t<cues[e.to].start+e.tail);
    const i=edit?edit.to:Math.max(0,cues.findLastIndex(c=>c.start<=t));
    if(edit)paint(previous,i-1,t,w,h);paint(current,i,t,w,h);
    if(edit&&(i===1||i===2))u.printAspect.value=bench.printRect(i===1,u.print.value);
    u.cut.value=edit?.to||0;u.amount.value=edit?art.ease(art.phase(t,cues[i].start-edit.lead,cues[i].start+edit.tail)):1;
    u.close.value=art.ease(art.phase(t,cues[7].hits.at(-1)[1]+.11,range.end-.055));
    u.light.value=art.ease(art.phase(t,range.start,range.start+.43));
    renderer.setRenderTarget(null);renderer.render(screen,cam);
    return 1-art.ease(art.phase(u.close.value,.20,.93));
  },dispose(){stage.dispose();bench.dispose();images.dispose();world.dispose();current.dispose();previous.dispose();quad.geometry.dispose();material.dispose();}};
}
