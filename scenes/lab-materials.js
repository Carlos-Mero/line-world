/* Shared modelling tools for the early computing laboratory. Dimensions are in metres. */
function createLabKit(T) {
  const materials = new Map();
  const geometries = new Map();

  function geometry(key, build) {
    if (!geometries.has(key)) geometries.set(key, build());
    return geometries.get(key);
  }
  // Two cel boundaries: reflected skylight, local colour and a warm key.
  // Evaluate the ramp on the surface so it follows the reels and the camera.
  const beamLight = {value: 0};
  function cel(options, sheen = 0, spunMetal = false) {
    const material = new T.MeshToonMaterial(options);
    if (spunMetal) material.defines = {...material.defines, SPUN_METAL: 1};
    material.onBeforeCompile = shader => {
      shader.uniforms.uSheen = {value: sheen};
      shader.uniforms.uBeamLight = beamLight;
      shader.vertexShader = `
        varying vec3 labPosition;
        #ifdef SPUN_METAL
          varying vec2 dialRadius;
        #endif
      ` + shader.vertexShader.replace('#include <worldpos_vertex>', `
        #include <worldpos_vertex>
        labPosition = (modelMatrix * vec4(transformed, 1.)).xyz;
        #ifdef SPUN_METAL
          dialRadius = (modelMatrix * vec4(position.xy, 0., 0.)).xy;
        #endif
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>', `
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        varying vec3 labPosition;
        #ifdef SPUN_METAL
        varying vec2 dialRadius;
        #endif
        uniform float uSheen, uBeamLight;
        float band(float x, float threshold) {
          float width = clamp(fwidth(x), .008, .07);
          return smoothstep(threshold-width, threshold+width, x);
        }
      `).replace(/#include <lights_toon_fragment>[\s\S]*?vec3 outgoingLight = [^;]*;/, `
        vec3 key = directionalLights[0].direction;
        float facing = dot(normal,key);
        float lit = getShadowMask();
        vec3 base = diffuseColor.rgb;
        vec3 cool = base * vec3(.36,.49,.74) + vec3(.012,.016,.040);
        vec3 middle = base * vec3(.72,.82,.96) + vec3(.007,.010,.020);
        vec3 sun = base * vec3(1.05,1.00,.91) + vec3(.017,.014,.005);
        vec3 outgoingLight = mix(cool,middle,band(facing + .45*lit,.20));
        outgoingLight = mix(outgoingLight,sun,band(facing,.48) * lit);

        // Project the leaded window across the set in world space. The
        // mullions split the sunlight into broad, stable blocks of colour.
        float reach = labPosition.x+4.74;
        vec2 pane = labPosition.yz + reach * vec2(.36,.42);
        float aperture = smoothstep(1.45,1.49,pane.x)*(1.-smoothstep(3.58,3.61,pane.x))
                       *(1.-smoothstep(2.70,2.75,abs(pane.y+.30)));
        float bars = smoothstep(.023,.054,abs(fract((pane.y+.30)/.688+.5)-.5));
        float sunlight = aperture * bars * lit * smoothstep(.05,.47,facing);
        outgoingLight = mix(outgoingLight,base*vec3(1.09,1.03,.87)+vec3(.157,.104,.032),.84*sunlight);

        vec3 eye = normalize(vViewPosition);
        float glint = dot(normal,normalize(eye+key));
        outgoingLight += (band(glint,.925)*.175 + band(glint,.987)*.29) * uSheen * vec3(.87,.97,1.);
        #ifdef SPUN_METAL
        // Room reflections on turned aluminium spread into fans around the hub.
        vec2 axis=normalize(vec2(-.63,.77) + .26*eye.xy);
        float fan=abs(dot(normalize(dialRadius+vec2(.00001)),axis));
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.63,.79,.97),1.-band(fan,.42));
        outgoingLight=mix(outgoingLight,vec3(.97,.98,.88),.80*band(fan,.78));
        outgoingLight+=vec3(.11,.13,.15)*band(fan,.987);
        #endif

        // Printed dots sit in the blue shadow ink. Filtering fades the pattern
        // into its mean coverage as it becomes smaller than a screen pixel.
        vec3 worldNormal=abs(inverseTransformDirection(normal,viewMatrix));
        vec2 paper=worldNormal.x>worldNormal.z?labPosition.zy:labPosition.xy;
        if(worldNormal.y>max(worldNormal.x,worldNormal.z)) paper=labPosition.xz;
        paper=mat2(.94,.342,-.342,.94)*paper*92.;
        float footprint=max(fwidth(paper).x,fwidth(paper).y);
        float dotDistance=length(fract(paper)-.5);
        float dotInk=(1.-smoothstep(.155,.155+max(.025,footprint),dotDistance))*(1.-smoothstep(.22,.62,footprint));
        outgoingLight*=1.-.14*dotInk*(1.-band(facing,.45))*smoothstep(.08,.24,uSheen);
        outgoingLight *= mix(vec3(.83,.90,1.),vec3(1.),smoothstep(.24,1.75,labPosition.y));
        outgoingLight += vec3(.015,.16,.079) * uBeamLight * (1.-smoothstep(.29,.78,distance(labPosition,vec3(.75,1.70,.27))));
        outgoingLight += totalEmissiveRadiance;
      `);
    };
    return material;
  }
  function mat(color, roughness = .65, metalness = .15) {
    const key = [color, roughness, metalness].join('/');
    if (!materials.has(key)) materials.set(key, cel({color}, metalness * (1.3 - roughness)));
    return materials.get(key);
  }
  function mesh(parent, shape, material, x, y, z) {
    const part = new T.Mesh(shape, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function box(parent, x, y, z, w, h, d, material, bevel = 0) {
    if (bevel <= 0) {
      const part = mesh(parent, geometry('unit-box', () => new T.BoxGeometry()), material, x, y, z);
      part.scale.set(w, h, d);
      return part;
    }
    const key = ['round', w, h, d, bevel].join('/');
    const shape = geometry(key, () => new T.RoundedBoxGeometry(w, h, d, bevel < .018 ? 1 : 3, bevel));
    return mesh(parent, shape, material, x, y, z);
  }
  function cyl(parent, x, y, z, top, bottom, height, material, segments = 24) {
    const key = ['cyl', top, bottom, height, segments].join('/');
    return mesh(parent, geometry(key, () => new T.CylinderGeometry(top, bottom, height, segments)), material, x, y, z);
  }
  function pipe(parent, points, radius, material) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return mesh(parent, new T.TubeGeometry(curve, Math.max(12, 5 * points.length), radius, 8, false), material, 0, 0, 0);
  }
  function canvasTexture(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d'), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  return {mat, cel, beamLight, box, cyl, pipe, canvasTexture};
}

// Keep moving assemblies in their own local space. Most of the laboratory is
// stationary, so a material gets one draw call instead of one per screw or fin.
function batchLabGeometry(T, root, moving = []) {
  const batches = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const movable = new Set();
  for (const assembly of moving) assembly.traverse(part => movable.add(part));
  root.traverse(part => {
    if (!part.isMesh || Array.isArray(part.material)) return;
    const surface = part.material;
    if (surface.isMeshToonMaterial && !surface.transparent) {
      part.castShadow = !surface.emissive?.getHex() && surface.side !== T.DoubleSide && part.geometry.type !== 'PlaneGeometry';
      part.receiveShadow = true;
    }
    if (part.children.length || surface.isShaderMaterial || surface.transparent ||
        movable.has(part) || part.isInstancedMesh) return;
    const layout = Object.keys(part.geometry.attributes).sort().join(',');
    const key = [surface.uuid, layout, part.castShadow, part.receiveShadow, part.renderOrder].join('/');
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(part);
  });
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const template = parts[0];
    const transform = new T.Matrix4();
    const geometries = parts.map(part => {
      const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
      return g.applyMatrix4(transform.multiplyMatrices(inverse, part.matrixWorld));
    });
    const joined = T.mergeGeometries(geometries);
    geometries.forEach(g => g.dispose());
    if (!joined) continue;
    const batch = new T.Mesh(joined, template.material);
    batch.castShadow = template.castShadow;
    batch.receiveShadow = template.receiveShadow;
    batch.renderOrder = template.renderOrder;
    parts.forEach(part => part.removeFromParent());
    root.add(batch);
  }
}

// One key supplies a consistent shadow direction across the full sequence.
function lightLab(T, scene) {
  const key = new T.DirectionalLight(0xffefd0, 1);
  key.position.set(-3.8,6.3,4.4);
  key.target.position.set(.4,.4,-1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{near:.2,far:19,left:-6.1,right:6.1,top:4.7,bottom:-4.2});
  key.shadow.normalBias = .009;
  key.shadow.bias = -.00015;
  scene.add(key,key.target);
}
