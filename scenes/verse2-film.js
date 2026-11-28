'use strict';

function secondVerseRange(timeline){
  const section=timeline.sections.findIndex(s=>s.en==='Verse 2');
  return {section,start:timeline.sections[section].start,end:timeline.sections[section+1].start};
}

function createSecondVerse(T,renderer,timeline){
  const range=secondVerseRange(timeline),cues=timeline.cues.filter(c=>c.section===range.section);
  const art=createVerseArt(T);
  let bench,book,workshop;
  function buffer(){
    return new T.WebGLRenderTarget(16,9,{depthBuffer:true,samples:Math.min(4,renderer.capabilities.maxSamples)});
  }
  const frame=buffer(),last=buffer();
  const uniforms={current:{value:frame.texture},outgoing:{value:last.texture},cut:{value:1},mode:{value:0},
    grid:{value:new T.Vector2()},light:{value:1}};
  const composite=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 uv2d;void main(){uv2d=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 uv2d;uniform sampler2D current,outgoing;uniform float cut,mode,light;uniform vec2 grid;
      vec2 gameUV(vec2 p,float on){vec2 size=vec2(512.,288.);return mix(p,(floor(p*size)+.5)/size,on);}
      void main(){
        vec2 p=uv2d;vec3 c=texture2D(current,gameUV(p,grid.x)).rgb;
        if(cut<1.){
          vec3 prior=texture2D(outgoing,gameUV(p,grid.y)).rgb;
          if(mode==1.){
            // The leading edge of the cream sheet sweeps across the glass.
            float edge=mix(1.13,-.13,cut)+.11*(p.y-.5)+.024*sin(p.y*3.14);
            float d=p.x-edge;
            prior*=1.-.20*exp(-abs(d+.012)*53.);
            c=mix(prior,c,smoothstep(-.006,.006,d));
            c=mix(c,vec3(.97,.87,.69),.68*(1.-smoothstep(.002,.009,abs(d))));
          }else if(mode==2.){
            vec2 q=(p-vec2(.485,.51))*vec2(1.77778,1.);
            float arch=max(-q.y-.31,length(vec2(q.x,max(q.y,0.))));
            float r=mix(-.09,1.17,cut);
            c=mix(prior,c,1.-smoothstep(r-.075,r+.075,arch));
          }else if(mode==3.){
            // The two perspective cameras register the star to the same size.
            c=mix(prior,c,cut);
          }else{
            vec2 q=(p-.5)*vec2(1.77778,1.);
            float blade=length(q)+.12*sin(2.*atan(q.y,q.x)+cut*2.)*smoothstep(0.,.27,length(q));
            float r=mix(-.13,1.29,cut);
            c=mix(prior,c,1.-smoothstep(r-.11,r+.11,blade));
          }
        }
        if(light<1.){
          vec2 fromLamp=(p-vec2(.20,.53))*vec2(1.77778,1.);
          float distance=length(fromLamp*vec2(.77,1.18));
          float exposure=smoothstep(distance-.21,distance+.21,mix(-.23,1.68,light));
          c*=exposure;
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  const screen=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),composite),cam=new T.Camera();
  quad.frustumCulled=false;screen.add(quad);
  function paint(target,i,t){
    renderer.setRenderTarget(target);
    if(i<2){bench??=createWhittedBench(T,art,cues);bench.draw(renderer,i,t);}
    else if(i<4){book??=createTransportNotebook(T,art,cues,renderer);book.draw(renderer,i,t);}
    else{workshop??=createVerseWorkshop(T,art,cues);workshop.draw(renderer,i,t);}
  }
  // Each overlap straddles the vocal onset. Both sets are evaluated at
  // song time during the overlap so doors, hands and wheels keep moving.
  const edits=[{to:2,mode:1,lead:.10,tail:.23},{to:4,mode:2,lead:.12,tail:.24},
    {to:6,mode:3,lead:.067,tail:.083},{to:7,mode:4,lead:.10,tail:.18}];
  function chipPlate(t,w,h){
    if(frame.width!==w||frame.height!==h)frame.setSize(w,h);
    paint(frame,7,t);
    return frame.texture;
  }
  return {chipPlate,draw(t,w,h){
    if(frame.width!==w||frame.height!==h){frame.setSize(w,h);last.setSize(w,h);}
    let i=cues.length-1;while(i>0&&t<cues[i].start)i--;
    if(i<2){book??=createTransportNotebook(T,art,cues,renderer);book.prepare(false);}
    const edit=edits.find(e=>t>=cues[e.to].start-e.lead&&t<cues[e.to].start+e.tail);
    let fade=1;
    if(edit){
      i=edit.to;
      const boundary=cues[i].start;
      fade=art.ease(art.phase(t,boundary-edit.lead,boundary+edit.tail));
      paint(last,i-1,t);
    }
    paint(frame,i,t);
    uniforms.cut.value=fade;uniforms.mode.value=edit?.mode||0;
    uniforms.grid.value.set(i===5?art.ease(art.phase(t,cues[5].start,cues[5].hits[2][1])):0,edit?.to===6?1:0);
    uniforms.light.value=art.ease(art.phase(t,range.start,range.start+.43));
    renderer.setRenderTarget(null);renderer.render(screen,cam);
  },dispose(){bench?.dispose();book?.dispose();workshop?.dispose();frame.dispose();last.dispose();composite.dispose();quad.geometry.dispose();}};
}
