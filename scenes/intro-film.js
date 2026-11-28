'use strict';

// Each edit is placed on a measured beat. The last take is uninterrupted: the
// glass stays in place on screen while the single phosphor dot becomes the ball.
function createIntroCamera(T, timeline) {
  const [power, game] = timeline.cues;
  const b = timeline.beats;
  const end = timeline.sections[1].start;
  const v = (time, eye, target, fov) => [time, ...eye, ...target, fov];
  const shots = [
    [
      v(0,     [2.95,2.21,4.68], [-.04,1.41,-1.23], 43),
      v(b[4],  [2.35,2.04,4.16], [-.02,1.43,-1.16], 42)
    ],
    [
      v(b[4],  [-3.05,1.81,-.02], [-2.34,1.59,-1.22], 39),
      v(b[8],  [-2.82,1.76,-.18], [-2.21,1.58,-1.23], 39)
    ],
    [
      v(b[8],  [1.84,1.86,-1.48], [2.64,1.87,-2.35], 30),
      v(b[11], [2.12,1.91,-1.56], [2.84,1.85,-2.35], 30)
    ],
    [
      v(b[11],       [-1.08,1.98,2.70], [.31,1.51,-.12], 43),
      v(power.start, [-.34,1.86,2.10], [.41,1.61,.14], 40),
      v(power.hits[6][1], [.04,1.80,1.82], [.48,1.64,.20], 38.5),
      v(game.start,  [.37,1.76,1.59], [.52,1.65,.23], 38),
      v(game.end,    [.63,1.73,1.43], [.56,1.65,.25], 41),
      v(b[35],       [.69,1.73,1.35], [.61,1.66,.25], 41),
      v(b[38],       [.738,1.707,.90], [.728,1.695,.252], 40),
      v(b[39],       [.747,1.703,.70], [.747,1.70,.253], 39),
      v(end,         [.75,1.70,.609], [.75,1.70,.252], 39)
    ]
  ].map(keys => ({
    start: keys[0][0],
    path: new T.CubicInterpolant(new Float32Array(keys.map(k=>k[0])),
      new Float32Array(keys.flatMap(k=>k.slice(1))), 7)
  }));
  const camera = new T.PerspectiveCamera(40,16/9,.045,32);
  const target = new T.Vector3();
  const edits=[
    {time:b[4],from:new T.Vector3(-2.70,1.70,-1.06),to:new T.Vector3(-2.70,1.70,-1.06)},
    {time:b[8],from:new T.Vector3(-1.90,1.70,-1.06),to:new T.Vector3(2.96,1.89,-2.31)},
    {time:b[11],from:new T.Vector3(2.96,1.89,-2.31),to:new T.Vector3(.75,1.70,.25)}
  ];
  function place(time,forced) {
    let n = shots.length-1;
    while (n > 0 && time < shots[n].start) n--;
    const p = shots[forced??n].path.evaluate(time);
    camera.position.set(p[0],p[1],p[2]);
    target.set(p[3],p[4],p[5]);
    camera.lookAt(target);
    camera.fov = p[6];
    camera.updateProjectionMatrix();
  }
  return {camera,place,edits};
}

function createLabLens(T, renderer, camera) {
  const target = new T.WebGLRenderTarget(16, 9, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthBuffer:true, stencilBuffer:false
  });
  target.samples = Math.min(4,renderer.capabilities.maxSamples);
  target.depthTexture = new T.DepthTexture(16,9,T.UnsignedIntType);
  let previous;
  const uniforms = {
    prior:{value:null},cut:{value:1},kind:{value:0},anchors:{value:new T.Vector4()},
    uImage:{value:target.texture}, uDepth:{value:target.depthTexture},
    uClip:{value:new T.Vector2(camera.near,camera.far)}, uPixel:{value:new T.Vector2()}
  };
  const material = new T.ShaderMaterial({
    uniforms, depthWrite:false, depthTest:false,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D uImage, uDepth, prior;
      uniform vec4 anchors;uniform float cut;uniform int kind;
      uniform vec2 uPixel, uClip;
      varying vec2 vUv;
      float eyeDepth(vec2 uv){
        float z = texture2D(uDepth,uv).x;
        return uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x));
      }
      void main(){
        // The second depth difference rejects a continuous sloped surface.
        // Apply the ink to the nearer side to preserve fine interior decals.
        float z = eyeDepth(vUv);
        vec2 pen = uPixel*clamp(.00112/uPixel.y,.82,1.65);
        float l=eyeDepth(vUv-vec2(pen.x,0.)), r=eyeDepth(vUv+vec2(pen.x,0.));
        float b=eyeDepth(vUv-vec2(0.,pen.y)), t=eyeDepth(vUv+vec2(0.,pen.y));
        float contour = max(l+r-2.*z,b+t-2.*z)/max(.32,z);
        float ink = smoothstep(.0028,.017,contour);
        vec3 colour = texture2D(uImage,vUv).rgb;
        vec3 line = vec3(.019,.029,.072) + colour * .085;
        gl_FragColor=vec4(mix(colour,line,ink*.79),1.);
        #include <colorspace_fragment>
        if(cut<1.){
          vec2 centre=mix(anchors.xy,anchors.zw,cut);
          vec2 q=(vUv-centre)*vec2(1.77778,1.);
          float reach=length(max(centre,1.-centre)*vec2(1.77778,1.));
          float field=length(q)/reach;
          // The reel opens through its hub, the moving tape carries a splice
          // leftwards, and the warm valve glass hands off to the round CRT.
          if(kind==1)field=1.-vUv.x+.16*(vUv.y-centre.y);
          float wipe=smoothstep(field-.14,field+.14,mix(-.26,1.26,cut));
          vec2 oldUV=mix(vUv,anchors.xy,.18*cut);
          gl_FragColor.rgb=mix(texture2D(prior,oldUV).rgb,gl_FragColor.rgb,wipe);
        }
      }
    `
  });
  const post = new T.Scene();
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  const lensCamera = new T.Camera();
  return {
    uniforms,
    save(w,h){
      if(!previous||previous.image.width!==w||previous.image.height!==h){
        previous?.dispose();previous=new T.FramebufferTexture(w,h);
        previous.minFilter=previous.magFilter=T.LinearFilter;uniforms.prior.value=previous;
      }
      renderer.copyFramebufferToTexture(previous);
    },
    dispose(){previous?.dispose();target.depthTexture.dispose();target.dispose();post.children[0].geometry.dispose();material.dispose();},
    resize(w,h) { target.setSize(w,h); uniforms.uPixel.value.set(1/w,1/h); },
    draw(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(post,lensCamera);
    }
  };
}

function createMVFilm(canvas, timeline, sequence) {
  const T = THREE;
  const renderer = new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const device = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  renderer.debug.onShaderError = (context, program, vertex, fragment) => {
    throw new Error(['场景着色器编译失败', context.getProgramInfoLog(program),
      context.getShaderInfoLog(vertex), context.getShaderInfoLog(fragment)].filter(Boolean).join('\n'));
  };
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  try {
    const scene = new T.Scene();
    scene.background = new T.Color(0xcbe5e9);
    scene.fog = new T.Fog(0xcde4ec,6.8,18);
    const kit = createLabKit(T);
    const room = createIntroRoom(T,kit);
    dressIntroLaboratory(T,kit,room);
    // Motes are only illuminated inside the window projection used by the cel materials.
    const daylightTime={value:0};
    const dustGeometry=new T.BufferGeometry(),dust=[];
    for(let i=0;i<310;i++){
      dust.push(-4.65+7.1*((i*.61803399)%1),.4+2.8*((i*.41421356)%1),-2.7+6.2*((i*.75487767)%1));
    }
    dustGeometry.setAttribute('position',new T.Float32BufferAttribute(dust,3));
    const motes=new T.Points(dustGeometry,new T.ShaderMaterial({
      uniforms:{seconds:daylightTime,pixels:{value:720}},transparent:true,depthWrite:false,
      vertexShader:`uniform float seconds,pixels;varying float glint;
        void main(){vec3 p=position;float phase=dot(p,vec3(9.,5.,2.));
          p+=vec3(.08*sin(phase+seconds*.54),.09*cos(phase*.6+seconds*.43),.06*sin(phase-seconds*.3));
          vec2 pane=p.yz+(p.x+4.74)*vec2(.36,.42);
          glint=smoothstep(1.48,1.85,pane.x)*(1.-smoothstep(3.21,3.6,pane.x))*(1.-smoothstep(2.4,2.7,abs(pane.y+.30)));
          glint*=.20+.52*pow(.5+.5*sin(seconds*1.2+phase),3.);
          vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
          gl_PointSize=clamp(pixels*.009/max(.6,-eye.z),1.3,pixels*.006);}`,
      fragmentShader:`varying float glint;void main(){vec2 p=2.*gl_PointCoord-1.;
        gl_FragColor=vec4(1.,.90,.62,glint*(1.-smoothstep(.18,1.,dot(p,p))));}`
    }));
    motes.frustumCulled=false;scene.add(motes);
    const screen = createIntroPhosphor(T,timeline);
    const console = createIntroConsole(T,kit,screen.material).group;
    console.position.set(.75,0,.20);
    const reels = room.userData.reels || [];
    batchLabGeometry(T,room,[...reels,room.userData.splice]);
    batchLabGeometry(T,console,[console.userData.beamMeter]);
    reels.forEach(reel => batchLabGeometry(T,reel));
    scene.add(room,console);
    lightLab(T,scene);
    const director = createIntroCamera(T,timeline);
    const lens = createLabLens(T,renderer,director.camera);
    const end = timeline.sections[1].start;
    const focus=new T.Vector3();
    const rapStart=rapRange(timeline).start;
    const portalStart = timeline.beats[39];
    const portalEnd = end-.08;
    let verse, chorus, secondVerse, rap, bridge, finale, credits;
    let previousScene='', lastTime=-1, width=0, height=0, result={};
    function renderTake(take,w,h,lyricLight=true) {
      const time=take.time;
      switch(take.scene){
        case 'garden':
          chorus ??= createChorusFilm(T,renderer,timeline);
          return chorus.draw(time,w,h);
        case 'outro':
        case 'finale':
          finale ??= createFinaleFilm(T,renderer,timeline);
          return finale.draw(time,w,h,lyricLight);
        case 'bridge':
          bridge ??= createBridgeFilm(T,renderer,timeline);
          return bridge.draw(time,w,h);
        case 'rap':
          rap ??= createRapFilm(T,renderer,timeline);
          if(time<rapStart+.48){
            secondVerse??=createSecondVerse(T,renderer,timeline);
            return rap.draw(time,w,h,secondVerse.chipPlate(time,w,h));
          }
          return rap.draw(time,w,h);
        case 'verse2':
          secondVerse ??= createSecondVerse(T,renderer,timeline);
          secondVerse.draw(time,w,h);
          return;
      }
      if(time >= portalStart){
        if(!verse){verse=createFirstVerse(T,renderer,timeline);verse.resize(w,h);}
        verse.renderCel(time);
        if(time>=end){verse.present();return;}
      }
      const blend=T.MathUtils.smoothstep(time,portalStart,portalEnd);
      screen.portal(verse?.texture,blend,w,h);
      screen.update(time);
      const cut=director.edits.findIndex(s=>time>=s.time-.14 && time<s.time+.17);
      lens.uniforms.cut.value=1;
      if(cut>=0){
        const edit=director.edits[cut],origin=lens.uniforms.anchors.value;
        director.place(time,cut);paintRoom(time);lens.save(w,h);
        focus.copy(edit.from).project(director.camera);origin.setX(.5+.5*focus.x);origin.setY(.5+.5*focus.y);
        director.place(time,cut+1);director.camera.updateMatrixWorld();
        focus.copy(edit.to).project(director.camera);origin.setZ(.5+.5*focus.x);origin.setW(.5+.5*focus.y);
        lens.uniforms.kind.value=cut;
        lens.uniforms.cut.value=T.MathUtils.smoothstep(time,edit.time-.14,edit.time+.17);
      }else director.place(time);
      paintRoom(time);
    }
    function paintRoom(time,glow=0){
      room.userData.feedTape(time);
      daylightTime.value=time;
      motes.material.uniforms.pixels.value=height;
      room.userData.heaters.forEach((m,i)=>{
        const phase=.5+.5*Math.cos(2.35*time+i*1.68);
        m.color.setRGB(1.,.20+.27*phase,.045+.08*phase);
      });
      const age=Math.max(0,time-timeline.cues[0].start);
      console.userData.beamMeter.rotation.z=1.02-1.29*(1-Math.exp(-age*3.7)*Math.cos(age*7.8));
      kit.beamLight.value=.65*T.MathUtils.smoothstep(time,timeline.cues[0].start,timeline.cues[0].start+.35)+.29*glow;
      reels.forEach((reel,i)=>{reel.rotation.z=reel.userData.restAngle-time*(i%2 ? .91 : 1.14);});
      lens.draw(scene);
    }
    const restEye=new T.Vector3(.04,2.00,2.43),restAim=new T.Vector3(.17,1.55,-.17);
    const restOrientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(restEye,restAim,new T.Vector3(0,1,0)));
    function returnToRoom(t,score,phase,lastSource){
      const eased=T.MathUtils.smoothstep(t,score.room,score.settled);
      const rewind=T.MathUtils.lerp(lastSource,timeline.cues[1].start-.09,eased);
      director.place(rewind);
      director.camera.position.lerp(restEye,eased);
      director.camera.quaternion.slerp(restOrientation,eased);
      director.camera.fov=T.MathUtils.lerp(director.camera.fov,39,eased);
      director.camera.updateProjectionMatrix();
      const age=t-score.room;
      const glow=eased*(.38+.37*Math.exp(-4.5*phase)+.13*Math.cos(age*4.9)+.055*Math.cos(age*12.3));
      screen.portal(null,0,width,height);screen.update(rewind,glow,T.MathUtils.clamp((t-score.title)/.92,0,1));
      lens.uniforms.cut.value=1;paintRoom(rewind,glow);
    }
    function draw(take,cssWidth,cssHeight){
      const dpr=Math.min(window.devicePixelRatio||1,1.75,1920/cssWidth);
      const w=Math.max(2,Math.round(cssWidth*dpr)),h=Math.max(2,Math.round(cssHeight*dpr));
      if(previousScene===take.scene&&lastTime===take.time&&width===w&&height===h)return result;
      if(width!==w||height!==h){
        width=w;height=h;renderer.setSize(w,h,false);director.camera.aspect=w/h;
        lens.resize(w,h);verse?.resize(w,h);
      }
      previousScene=take.scene;lastTime=take.time;
      if(take.scene==='credits'){
        credits??=createCreditsFilm(T,renderer,sequence.credits);
        result=credits.draw(take.time,w,h,t=>renderTake(sequence.at(t),w,h,false),returnToRoom);
      }else result={fade:renderTake(take,w,h)};
      return result;
    }
    return {draw,device,dispose(){dustGeometry.dispose();motes.material.dispose();lens.dispose();credits?.dispose();chorus?.dispose();secondVerse?.dispose();rap?.dispose();bridge?.dispose();finale?.dispose();renderer.dispose();}};
  } catch (error) {
    renderer.dispose();
    throw error;
  }
}
