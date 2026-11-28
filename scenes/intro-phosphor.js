'use strict';

// The luminous shapes share the trajectory of one electron beam. Positions are
// in tube radii, so the circle at (0, 0) has radius 1 regardless of zoom.
function createIntroPhosphor(THREE, timeline) {
  const powerCue = timeline.cues[0];
  const gameCue = timeline.cues[1];
  const floorY = -0.34;
  const courtHalf = 0.77;
  const traceAges = [0, 0.018, 0.043, 0.078, 0.124, 0.185, 0.265, 0.365, 0.49];
  const history = traceAges.map(() => new THREE.Vector2());
  const secondBeat = timeline.beats.findIndex(time => time > gameCue.start);
  const beatAfter = offset => timeline.beats[secondBeat + offset];
  const word = index => gameCue.hits[index][1];
  const netDrawn = word(1);
  const leftDrawn = word(2);
  const service = word(3);

  // Each knot is a real sung attack or a measured drum beat. A positive arch
  // produces a gravity parabola. A low hop connects a court bounce to a return.
  const rally = [
    {time: service,       x:  courtHalf, y: floorY, arch: 0.86},
    {time: word(6),       x: -0.51, y: floorY, arch: 0.095},
    {time: beatAfter(4),  x: -0.73, y: -0.17,  arch: 0.70},
    {time: word(9),       x:  0.48, y: floorY, arch: 0.11},
    {time: word(11),      x:  0.74, y: -0.12,  arch: 0.66},
    {time: beatAfter(9),  x: -0.48, y: floorY, arch: 0.13},
    {time: beatAfter(10), x: -0.73, y: -0.16,  arch: 0.76},
    {time: beatAfter(12), x:  0.51, y: floorY, arch: 0.12},
    {time: beatAfter(13), x:  0.73, y: -0.14,  arch: 0.63},
    {time: beatAfter(15), x: -0.45, y: floorY, arch: 0.10},
    {time: beatAfter(16), x: -0.75, y: -0.13,  arch: 0.74},
    {time: beatAfter(18), x:  0.50, y: floorY, arch: 0}
  ];

  const fraction = (time, a, b) => Math.min(1, Math.max(0, (time - a) / (b - a)));
  const smooth = k => k * k * (3 - 2 * k);
  function locateBeam(time, point) {
    if (time <= netDrawn) {
      return point.set(0, floorY * smooth(fraction(time, gameCue.start, netDrawn)));
    }
    if (time < leftDrawn) {
      return point.set(-courtHalf * smooth(fraction(time, netDrawn, leftDrawn)), floorY);
    }
    if (time < service) {
      const sweep = smooth(fraction(time, leftDrawn, service));
      return point.set(courtHalf * (2 * sweep - 1), floorY);
    }
    for (let i = 1; i < rally.length; i++) {
      const a = rally[i - 1], b = rally[i];
      if (time <= b.time) {
        const k = fraction(time, a.time, b.time);
        return point.set(a.x + (b.x - a.x) * k,
          a.y + (b.y - a.y) * k + 4 * a.arch * k * (1 - k));
      }
    }
    const last = rally[rally.length - 1];
    return point.set(last.x, last.y);
  }

  const uniforms = {
    uHistory: {value: history},
    uPortal:{value:null}, uBlend:{value:0}, uFrame:{value:new THREE.Vector2(1,1)},
    uAge: {value: -1},
    uTrail: {value: 0}, uAfterglow:{value:0},uSignature:{value:0},
    uAccent: {value: 0},
    uImpact: {value:new THREE.Vector2(0,-10)},
    uCourt: {value: new THREE.Vector3()}
  };
  const material = new THREE.ShaderMaterial({
    name: 'Oscilloscope glass and green P1 phosphor',
    uniforms,
    vertexShader: `
      varying vec2 vTubeUv;
      varying vec3 vEye;
      void main() {
        vTubeUv = uv;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 eye = cameraPosition - world.xyz;
        vEye = vec3(dot(eye, normalize(modelMatrix[0].xyz)),
                    dot(eye, normalize(modelMatrix[1].xyz)),
                    dot(eye, normalize(modelMatrix[2].xyz)));
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      varying vec2 vTubeUv;
      varying vec3 vEye;
      uniform vec2 uHistory[9];
      uniform float uAge,uBlend;uniform vec2 uFrame;uniform sampler2D uPortal;
      uniform float uTrail,uAfterglow,uSignature;
      uniform float uAccent;
      uniform vec3 uCourt;uniform vec2 uImpact;

      float segmentDistance(vec2 p, vec2 a, vec2 b) {
        vec2 v = b - a;
        float t = clamp(dot(p - a, v) / max(dot(v, v), 0.0000001), 0.0, 1.0);
        return length(p - a - t * v);
      }
      float softBox(vec2 p, vec2 halfSize, float feather) {
        vec2 q = abs(p) - halfSize;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
        return 1.0 - smoothstep(-feather, feather, d);
      }
      void main() {
        vec2 p = 2.0 * vTubeUv - 1.0;
        float r2 = dot(p, p);
        float radius = sqrt(r2);
        if (radius > 1.0) discard;
        float pixel = max(0.00045, 0.5 * (fwidth(p.x) + fwidth(p.y)));
        vec3 normal = normalize(vec3(0.46 * p, 1.0 - 0.1 * r2));
        vec3 eye = normalize(vEye);
        vec3 reflected = reflect(-eye, normal);
        vec2 room = reflected.xy / max(0.40, reflected.z);

        // Non-emissive painted graticule, curved glass and oblique reflections
        // from the laboratory windows. All surface detail is fixed to the tube.
        vec3 glass = mix(vec3(.012,.030,.052), vec3(.020,.052,.069),
                         (1.0 - r2) * (.82 + .15*p.y));
        vec2 cell = abs(fract(p * 5.0 + 0.5) - 0.5) * 0.2;
        float grid = 1.0 - smoothstep(0.0006, 0.0008 + pixel, min(cell.x, cell.y));
        vec2 tick = abs(fract(p * 25.0 + 0.5) - 0.5) * 0.04;
        float ticks = max((1.0 - smoothstep(0.009, 0.014, abs(p.y))) *
                          (1.0 - smoothstep(0.0009, 0.001 + pixel, tick.x)),
                          (1.0 - smoothstep(0.009, 0.014, abs(p.x))) *
                          (1.0 - smoothstep(0.0009, 0.001 + pixel, tick.y)));
        glass += vec3(0.006, 0.010, 0.008) * (grid + 0.60 * ticks) *
                 (1.0 - smoothstep(0.73, 0.92, radius)) * clamp(0.007 / pixel, 0.0, 1.0);

        vec2 pane = room - vec2(-0.64, 0.47);
        pane.x += 0.18 * pane.y;
        float window = softBox(pane, vec2(0.36, 0.105), 0.009 + pixel);
        float mullions = smoothstep(0.030, 0.085, abs(fract(pane.x * 3.2 + 0.5) - 0.5));
        glass += vec3(0.041, 0.083, 0.094) * window * (0.32 + 0.68 * mullions);
        vec2 lamp = room - vec2(0.53, 0.77);
        lamp.y += 0.10 * lamp.x;
        glass += vec3(0.044, 0.028, 0.014) * softBox(lamp, vec2(0.29, 0.013), 0.008 + pixel);
        float rim = 1.0 - smoothstep(0.0, 0.045, abs(radius - 0.962));
        glass += vec3(0.014, 0.021, 0.019) * rim * (0.53 + 0.36 * p.y - 0.19 * p.x);
        glass *= mix(1.0, 0.46, smoothstep(0.96, 1.0, radius));

        vec3 color = glass;
        if (uAge >= 0.0) {
          vec3 green = vec3(0.080, 1.08, 0.23);
          float ignition = exp(-uAge * 7.5);
          float energize = 0.94 + 0.34 * ignition + 0.11 * uAccent;
          // A brief unfocused spot sharpens as the electron gun comes up.
          float spot = length(p - uHistory[0]);
          float coreRadius = 0.012 + 0.013 * ignition;
          float core = 1.0 - smoothstep(coreRadius * 0.70,
                             coreRadius + max(0.004, pixel * 0.9), spot);
          float halo = exp2(-spot * 80.0) + 0.24 * exp2(-spot * 24.0);
          color += vec3(0.88, 2.15, 1.02) * core * energize;
          color += green * (1.16 + ignition) * halo * energize;
          color += vec3(0.001, 0.006, 0.002) * (1.0 - r2);

          float warm=exp(-uAge*3.4);
          float focus=exp(-abs(spot-(.055+.16*warm))*110.);
          color+=green*.36*warm*focus;
          // A briefly re-excited strip of phosphor marks the actual landing point.
          if(uImpact.y>=0. && uImpact.y<.46){
            float age=uImpact.y,dx=abs(p.x-uImpact.x);
            float trace=exp(-abs(dx-age*.36)*54.)*exp(-abs(p.y+.34)*106.);
            color+=vec3(.35,1.,.42)*trace*exp(-6.*age);
          }
          if (uTrail > 0.0) {
            float tail = 0.0, mist = 0.0;
            for (int i = 0; i < 8; i++) {
              float d = segmentDistance(p, uHistory[i], uHistory[i + 1]);
              float weight = exp2(-float(i) * 0.49);
              tail = max(tail, weight * exp2(-d / max(0.006, 0.58 * pixel)));
              mist = max(mist, weight * exp2(-d * 40.0));
            }
            color += green * (0.85 * tail + 0.20 * mist) * uTrail;
          }

          if (uCourt.x > 0.0) {
            const float ground = -0.34;
            float net = segmentDistance(p, vec2(0.0), vec2(0.0, ground * uCourt.x));
            float line = net;
            if (uCourt.y > 0.0) {
              float baseline = segmentDistance(p, vec2(-0.77 * uCourt.y, ground),
                                                vec2(0.77 * uCourt.z, ground));
              line = min(line, baseline);
            }
            float wire = 1.0 - smoothstep(0.002, 0.0045 + 0.62 * pixel, line);
            float scatter = exp2(-line * 85.0) * 0.20;
            color += green * (0.68 * wire + scatter);
          }
        }
        if(uAfterglow>0.){
          float spot=length(p-uHistory[0]);
          float scatter=exp(-3.1*spot)+.37*exp(-.84*r2);
          float phosphor=1.-.12*smoothstep(.1,.69,abs(sin(p.y*132.)))*clamp(.008/pixel,0.,1.);
          color+=vec3(.044,.71,.18)*uAfterglow*scatter*phosphor;
          color+=vec3(.29,1.06,.41)*uAfterglow*exp(-spot*33.);
          float returnRing=exp(-abs(spot-.062-.26*uAfterglow)*33.);
          color+=vec3(.012,.16,.043)*returnRing*uAfterglow;
          // One last horizontal deflection accompanies the writing of the title.
          vec2 tip=vec2(-.73*smoothstep(0.,1.,uSignature),0.);
          float trace=segmentDistance(p,vec2(0.),tip);
          float beam=sin(3.14159265*uSignature)*exp(-length(p-tip)*4.);
          color+=vec3(.10,.89,.27)*beam*(exp(-trace*72.)+.29*exp(-trace*22.));
        }
        if(uBlend>0.){
          vec2 frame=gl_FragCoord.xy/uFrame;
          float radius=length((frame-vec2(.53,.49))*vec2(1.7778,1.));
          float aperture=1.-smoothstep(-.14, .14,radius-mix(-.15,1.40,uBlend));
          color=mix(color,texture2D(uPortal,frame).rgb,aperture);
        }
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  function update(time,afterglow=0,signature=0) {
    uniforms.uSignature.value=signature;
    uniforms.uAfterglow.value=afterglow;
    uniforms.uAge.value = time - powerCue.start;
    const secondAge = time - gameCue.start;
    uniforms.uTrail.value = smooth(fraction(secondAge, 0, 0.12));
    const attack = powerCue.hits[6][1];
    uniforms.uAccent.value = time < attack ? 0 : Math.exp(-5 * (time - attack));
    const bounce=rally.findLast(k=>k.time<=time && k.y===floorY);
    uniforms.uImpact.value.set(bounce?.x??0,bounce?time-bounce.time:-1);
    const net = smooth(fraction(time, gameCue.start, netDrawn));
    const left = smooth(fraction(time, netDrawn, leftDrawn));
    const sweep = smooth(fraction(time, leftDrawn, service));
    uniforms.uCourt.value.set(net, left, Math.max(0, 2 * sweep - 1));
    for (let i = 0; i < history.length; i++) locateBeam(time - traceAges[i], history[i]);
  }
  update(0);
  return {material, update, portal(texture,blend,w,h){
    uniforms.uPortal.value=texture??null;uniforms.uBlend.value=blend;uniforms.uFrame.value.set(w,h);
  }};
}
