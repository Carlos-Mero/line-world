'use strict';

function createFirstVerse(T,renderer,timeline) {
  const cues=timeline.cues.filter(c=>c.section===1);
  const art=createVerseArt(T),camera=art.camera(),scene=new T.Scene();
  scene.background=new T.Color(0x173748);
  const shots=[...createDraftingShots(art,cues),...createCoastalShots(art,cues),...createCeramicShots(art,cues)];
  const sets=[...new Set(shots.map(shot=>shot.group))];
  for(const set of sets){scene.add(set);set.visible=false;}
  // Position of the carried detail in the 1600 × 900 field, and the length
  // of its overlap in seconds. Shared-set shots already join in world space.
  const handoffs={
    1:{x:230,y:621,seconds:.40}, 2:{x:672,y:486,seconds:.55},
    4:{x:1370,y:185,seconds:.38}, 5:{x:484,y:405,seconds:.32},
    6:{x:1070,y:395,seconds:.40}
  };
  const target=new T.WebGLRenderTarget(16,9,{depthBuffer:true});
  target.samples=Math.min(4,renderer.capabilities.maxSamples);
  target.depthTexture=new T.DepthTexture(16,9,T.UnsignedIntType);
  const outgoing=new T.WebGLRenderTarget(16,9,{depthBuffer:true});
  outgoing.samples=target.samples;
  let cachedCut=-1;
  const transition={value:1},origin={value:new T.Vector2()};
  const uniforms={edit:{value:0},previous:{value:outgoing.texture},transition,origin,image:{value:target.texture},depth:{value:target.depthTexture},
    depthSweep:{value:-1},iris:{value:0}};
  const post=new T.Scene(), postCamera=new T.Camera();
  const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 coord;uniform sampler2D image,depth,previous;uniform float depthSweep,iris,transition;uniform vec2 origin;uniform int edit;
      void main(){
        vec3 c=texture2D(image,coord).rgb;
        if(depthSweep>=0.){
          // Read the resolved hardware depth buffer. The strip moves across
          // the same pixels the foreground tower and the flying mesh share.
          float z=1300.-mix(.1,5000.,texture2D(depth,coord).x);
          float s=coord.x-.12*(coord.y-.5)-mix(-.18,1.18,depthSweep);
          float strip=1.-smoothstep(.102,.105,abs(s));
          vec3 map=mix(vec3(.035,.10,.18),vec3(.67,.88,.77),clamp((z+320.)/445.,0.,1.));
          c=mix(c,map,.96*strip);
          c=mix(c,vec3(1.,.73,.38),1.-smoothstep(.001,.003,abs(abs(s)-.105)));
        }
        if(edit==2 && transition<1.){
          // Pull out of the plotting image through the actual TX-2 glass.
          // Outside the bezel only the incoming set is visible.
          vec2 lo=vec2(540./1600.,321./900.),size=vec2(664./1600.,412./900.);
          float dolly=smoothstep(0.,1.,transition);
          vec2 desk=mix(lo+coord*size,coord,dolly),glass=(desk-lo)/size;
          c=texture2D(image,desk).rgb;
          if(all(greaterThanEqual(glass,vec2(0.)))&&all(lessThanEqual(glass,vec2(1.)))){
            vec3 paper=texture2D(previous,glass).rgb;
            float develop=smoothstep(0.,.86,transition);
            vec3 phosphor=vec3(.025,.071,.079)+vec3(.18,.57,.38)*(1.-dot(paper,vec3(.21,.72,.07)));
            c=mix(mix(paper,phosphor,develop),c,smoothstep(.18,1.,transition));
          }
        }else if(transition<1.){
          vec2 aspect=vec2(1.7778,1.);
          float extent=length(max(origin,1.-origin)*aspect);
          float radius=length((coord-origin)*aspect)/extent;
          float reveal;
          if(edit==4){
            vec2 cell=(floor(coord*vec2(60.,34.))+.5)/vec2(60.,34.);
            float row=(1.-cell.x)*.73+(1.-cell.y)*.27;
            reveal=smoothstep(row-.065,row+.065,mix(-.08,1.08,transition));
          }else if(edit==1){
            float wave=mix(-.10,1.10,transition)-radius;
            reveal=smoothstep(-.085,.085,wave);
            c+=vec3(.096,.16,.085)*exp(-abs(wave)*74.);
          }else{
            float feather=edit==6?.105:.23;
            reveal=smoothstep(radius-feather,radius+feather,mix(-feather,1.+feather,transition));
          }
          c=mix(texture2D(previous,coord).rgb,c,reveal);
        }
        if(iris>0.){
          float r=length((coord-vec2(.566,.51))*vec2(1.7778,1.));
          float rad=mix(1.4,0.,iris);
          c=mix(vec3(0.),c,1.-smoothstep(rad,rad+.009,r));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  function paint(shot,time,buffer){
    for(const set of sets)set.visible=set===shot.group;
    shot.update(time);
    renderer.setRenderTarget(buffer);renderer.render(scene,camera);
  }
  function renderCel(time) {
    const i=Math.max(0,cues.findLastIndex(c=>time>=c.start));
    const cut=cues[i].start,handoff=handoffs[i];
    uniforms.edit.value=i;
    transition.value=handoff?art.phase(time,cut,cut+handoff.seconds):1;
    if(transition.value<1){
      origin.value.set(handoff.x/1600,1-handoff.y/900);
      if(cachedCut!==i){paint(shots[i-1],cut,outgoing);cachedCut=i;}
    }
    paint(shots[i],time,target);renderer.setRenderTarget(null);
    const depth=cues[5],last=cues[7];
    uniforms.depthSweep.value=i===5?art.phase(time,depth.hits[2][1],depth.hits.at(-1)[1]+.19):-1;
    uniforms.iris.value=i===7?art.ease(art.phase(time,last.hits.at(-1)[1]+.12,last.end)):0;
  }
  return {texture:target.texture,resize(w,h){target.setSize(w,h);outgoing.setSize(w,h);cachedCut=-1;},renderCel,
    present:()=>renderer.render(post,postCamera)};
}
