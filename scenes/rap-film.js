'use strict';

function rapRange(timeline){
  const section=timeline.sections.findIndex(s=>s.en==='Rap');
  return {section,start:timeline.sections[section].start,end:timeline.sections[section+1].start};
}

function createRapFilm(T,renderer,timeline){
  const range=rapRange(timeline),cues=timeline.cues.filter(c=>c.section===range.section);
  const art=createVerseArt(T),kit=createRapObjects(T,art);
  let print,exhibit,harbour;
  const target=()=>new T.WebGLRenderTarget(16,9,{samples:Math.min(4,renderer.capabilities.maxSamples),depthBuffer:true});
  const current=target(),previous=target();
  const u={now:{value:current.texture},then:{value:previous.texture},cut:{value:1},kind:{value:0},entry:{value:1},board:{value:null},shutter:{value:0}};
  const m=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 pos;void main(){pos=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 pos;uniform sampler2D now,then,board;uniform float cut,kind,entry,shutter;
      void main(){
        vec3 color=texture2D(now,pos).rgb;
        if(cut<1.){
          float blend=cut;
          if(kind==1.){vec2 grid=vec2(24,12),id=floor(pos*grid),cell=fract(pos*grid)-.5;
            float order=.56*id.x/grid.x+.12*(1.-id.y/grid.y)+.29*max(abs(cell.x),abs(cell.y))*2.;
            blend=smoothstep(order-.065,order+.065,mix(-.10,1.09,cut));}
          if(kind==2.){float d=pos.x+.13*(pos.y-.5);blend=smoothstep(d-.062,d+.062,mix(-.15,1.16,cut));}

          if(kind==4.){vec2 q=(pos-.5)*vec2(1.77778,1.);float r=length(q);
            blend=1.-smoothstep(1.28*cut-.058,1.28*cut+.058,r);}
          if(kind==3.){
            // The right corner of the proof lifts. Its reverse carries a faint
            // reversed impression while the moving lip casts a shadow on stage.
            float along=pos.x+.15*(pos.y-.5)-.04*pos.y*pos.y;
            float d=along-mix(1.22,-.20,cut),width=.075*sin(3.141593*cut);
            vec3 old=texture2D(then,pos).rgb;
            if(d<0.) color=old;
            else if(d<width){
              float v=d/max(width,.0001);vec2 reflected=clamp(pos-vec2(1.84*d,.18*d),0.,1.);
              float ink=dot(texture2D(then,reflected).rgb,vec3(.21,.72,.07));
              color=vec3(.96,.83,.60)*(.70+.23*sin(2.2*v)+.10*ink);
            }else color*=1.-.28*sin(3.141593*cut)*exp(-max(0.,d-width)*45.);
          }else color=mix(texture2D(then,pos).rgb,color,blend);
        }
        if(shutter>0.){
          vec2 centre=mix(vec2(.55,.46),vec2(.5),shutter);
          vec2 q=abs((pos-centre)*vec2(1.777778,1.));float d=max(q.x,q.y);
          float radius=mix(1.21,-.025,shutter);
          color*=1.-smoothstep(radius-.008,radius+.008,d);
        }
        if(entry<1.){
          // The last GPU scan-out becomes the first pull of the shader press.
          float address=pos.x+.10*(1.-pos.y)+.021*fract((1.-pos.y)*14.);
          float delta=mix(-.06,1.18,entry)-address;
          color=mix(texture2D(board,pos).rgb,color,smoothstep(-.034,.034,delta));
          color+=vec3(.22,.30,.13)*exp(-abs(delta)*120.)*sin(entry*3.141593);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`});
  const scene=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),m),cam=new T.Camera();quad.frustumCulled=false;scene.add(quad);
  // Within each set the two lenses share the physical prop and a continuous take.
  const edits=[{to:2,kind:1,lead:.105,tail:.22},{to:3,kind:2,lead:.11,tail:.20},
    {to:4,kind:3,lead:.15,tail:.25},{to:6,kind:4,lead:.10,tail:.19}];
  function paint(buffer,i,t,w,h){
    renderer.setRenderTarget(buffer);
    if(i<4){print??=createRapPrint(T,art,cues);print.draw(renderer,i,t);}
    else if(i<6){exhibit??=createRapExhibit(kit,art,cues,renderer);exhibit.draw(renderer,i,t);}
    else{harbour??=createRapHarbour(kit,cues,art);harbour.draw(renderer,i,t,w,h);}
  }
  return {draw(t,w,h,board=null){
    if(current.width!==w||current.height!==h){current.setSize(w,h);previous.setSize(w,h);}
    let i=Math.max(0,cues.findLastIndex(c=>c.start<=t));
    const edit=edits.find(e=>t>=cues[e.to].start-e.lead&&t<cues[e.to].start+e.tail);
    let cut=1;
    if(edit){i=edit.to;cut=art.ease(art.phase(t,cues[i].start-edit.lead,cues[i].start+edit.tail));paint(previous,i-1,t,w,h);}
    paint(current,i,t,w,h);
    u.cut.value=cut;u.kind.value=edit?.kind||0;u.board.value=board;u.entry.value=board?art.ease(art.phase(t,range.start,range.start+.48)):1;
    u.shutter.value=art.ease(art.phase(t,cues[7].hits.at(-1)[1]+.32,range.end-.04));
    renderer.setRenderTarget(null);renderer.render(scene,cam);
    return 1-art.ease(art.phase(u.shutter.value,.22,.91));
  },dispose(){print?.dispose();harbour?.dispose();kit.dispose();current.dispose();previous.dispose();quad.geometry.dispose();m.dispose();}};
}
