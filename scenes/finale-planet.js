'use strict';

// The poured star starts a travelling front on the welded geodesic graph.
// An edge can be reached from either end. Its middle closes only when the two
// fronts have actually covered the remaining distance.
function createFinaleGraticule(T,k,globe,radius){
  const {v,keep}=k,geometry=keep(new T.IcosahedronGeometry(radius,2));
  const positions=geometry.attributes.position,nodes=[],links=[],keyToIndex=new Map(),edges=new Set(),p=v();
  function indexAt(i){
    p.fromBufferAttribute(positions,i);
    const key=[p.x,p.y,p.z].map(x=>Math.round(x*1e4)).join(',');
    if(!keyToIndex.has(key)){keyToIndex.set(key,nodes.length);nodes.push({p:p.clone(),neighbours:[],distance:Infinity});}
    return keyToIndex.get(key);
  }
  for(let i=0;i<positions.count;i+=3){
    const ids=[indexAt(i),indexAt(i+1),indexAt(i+2)];
    ids.forEach((a,j)=>{
      const b=ids[(j+1)%3],key=Math.min(a,b)+'/'+Math.max(a,b);
      if(edges.has(key))return;
      edges.add(key);const span=nodes[a].p.distanceTo(nodes[b].p);
      nodes[a].neighbours.push([b,span]);nodes[b].neighbours.push([a,span]);links.push([a,b,span]);
    });
  }
  const direction=v(-.77,.58,.43),seed=nodes.reduce((best,n)=>n.p.dot(direction)>best.p.dot(direction)?n:best);
  seed.distance=0;
  const pending=new Set(nodes);
  while(pending.size){
    let current;
    for(const n of pending)if(!current||n.distance<current.distance)current=n;
    pending.delete(current);
    for(const [id,length] of current.neighbours)nodes[id].distance=Math.min(nodes[id].distance,current.distance+length);
  }
  const ends=[],other=[],sides=[],travel=[],indices=[];
  let far=0;
  for(const [a,b,length] of links){
    const A=nodes[a],B=nodes[b],start=ends.length/3;
    for(const [n,to,f,side] of [[A,B,0,-1],[A,B,0,1],[B,A,1,1],[B,A,1,-1]]){
      ends.push(...n.p.toArray());other.push(...to.p.toArray());sides.push(side);
      travel.push(A.distance,B.distance,length,f);
    }
    indices.push(start,start+1,start+2,start+1,start+3,start+2);
    far=Math.max(far,(A.distance+B.distance+length)/2);
  }
  const g=keep(new T.BufferGeometry());g.setIndex(indices);
  for(const [key,data,size] of [['position',ends,3],['other',other,3],['sideDir',sides,1],['travel',travel,4]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  const u={front:{value:0},opacity:{value:1},viewport:{value:new T.Vector2()}};
  const ribs=k.mesh(globe,g,keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 other;attribute vec4 travel;attribute float sideDir;uniform vec2 viewport;varying vec4 path;varying float crosswise;
      void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.),b=projectionMatrix*modelViewMatrix*vec4(other,1.);
        vec2 d=(b.xy/b.w-a.xy/a.w)*viewport;d/=max(length(d),.0001);
        float width=max(1.15,viewport.y*.00145);
        a.xy+=vec2(-d.y,d.x)*sideDir*width*2./viewport*a.w;
        crosswise=sideDir*(travel.w>.5?-1.:1.);path=travel;gl_Position=a;}`,
    fragmentShader:`varying vec4 path;varying float crosswise;uniform float front,opacity;
      void main(){float lag=front-min(path.x+path.w*path.z,path.y+(1.-path.w)*path.z);
        if(lag<0.)discard;float head=1.-smoothstep(.02,.64,lag);
        vec3 color=mix(vec3(.62,.38,.17),vec3(1.,.91,.55),head);
        gl_FragColor=vec4(color,opacity*mix(.60,1.,head)*(1.-smoothstep(.45,1.,abs(crosswise))));}` })));
  const pins=new T.InstancedMesh(keep(new T.OctahedronGeometry(1)),k.mat.ice,nodes.length);
  pins.instanceMatrix.setUsage(T.DynamicDrawUsage);pins.frustumCulled=false;ribs.add(pins);
  const matrix=new T.Matrix4();
  return {origin:seed.p,ribs,update(progress,fade,w,h){
    u.viewport.value.set(w,h);u.front.value=progress*far;u.opacity.value=1-fade;ribs.visible=progress>0&&fade<1;
    if(!ribs.visible)return;
    nodes.forEach(({distance,p},i)=>{
      const lag=u.front.value-distance,r=lag<0?0:(1-fade)*(.018+.041*Math.exp(-lag*4));
      matrix.makeScale(r,r,r).setPosition(p);pins.setMatrixAt(i,matrix);
    });pins.instanceMatrix.needsUpdate=true;
  }};
}

function createFinalePlanet(T,k){
  const {v,mat,keep,group,mesh,ball}=k,world=group(),globe=group(world),R=1.47,TAU=Math.PI*2;
  function noise(x,y,z){
    const i=Math.floor(x),j=Math.floor(y),l=Math.floor(z),smooth=f=>f*f*(3-2*f);
    const a=smooth(x-i),b=smooth(y-j),c=smooth(z-l);
    let sum=0;
    for(let u=0;u<2;u++)for(let w=0;w<2;w++)for(let h=0;h<2;h++){
      let n=Math.imul(i+u,374761393)+Math.imul(j+w,668265263)+Math.imul(l+h,1597334677);
      n=Math.imul(n^(n>>>13),1274126177);
      sum+=((n^(n>>>16))>>>0)/4294967295*(u?a:1-a)*(w?b:1-b)*(h?c:1-c);
    }return sum;
  }
  function survey(p){
    const {x,y,z}=p;
    return .68*noise(2.8*x+5,2.8*y+2,2.8*z+3)+.22*noise(x*6.7,y*6.7+9,z*6.7)+.1*noise(16*x,16*y,16*z);
  }
  const graticule=createFinaleGraticule(T,k,globe,R),source=graticule.origin.clone().normalize();
  const terrain=keep(new T.IcosahedronGeometry(1,19)),position=terrain.attributes.position;
  // The fine terrain triangles stay on twenty rigid spherical panels. Fold
  // each from the edge nearest the incoming light and ink its actual border.
  const base=keep(new T.IcosahedronGeometry(1,0)).attributes.position,panels=[];
  for(let i=0;i<base.count;i+=3){
    const corners=[0,1,2].map(j=>v().fromBufferAttribute(base,i+j)),face=new T.Triangle(...corners);
    const centre=face.getMidpoint(v()),normal=face.getNormal(v());
    const hinges=corners.map((a,j)=>a.clone().lerp(corners[(j+1)%3],.5));
    const edge=hinges.reduce((best,p,j)=>p.dot(source)>hinges[best].dot(source)?j:best,0);
    const pivot=hinges[edge],axis=corners[(edge+1)%3].clone().sub(corners[edge]).normalize();
    if(v().crossVectors(axis,centre.clone().sub(pivot)).dot(normal)<0)axis.negate();
    panels.push({face,normal,plane:normal.dot(corners[0]),pivot:pivot.multiplyScalar(R),axis,
      delay:.65*Math.acos(T.MathUtils.clamp(source.dot(centre.normalize()),-1,1))/Math.PI});
  }
  // Reserve the camera-facing tile as a keystone. Its last coast joins the
  // atlas on the held word “状” instead of closing on the hidden hemisphere.
  const front=v(.24,.20,.95);
  const keystone=panels.reduce((best,p)=>p.normal.dot(front)>best.normal.dot(front)?p:best);
  keystone.delay=.75;
  const elevations=[],pivots=[],axes=[],bary=[],times=[],a=v(),uv=v();
  for(let i=0;i<position.count;i+=3){
    const panel=panels[Math.floor(i*panels.length/position.count)];
    for(let j=0;j<3;j++){
      a.fromBufferAttribute(position,i+j).normalize();const elevation=survey(a);
      panel.face.getBarycoord(uv.copy(a).multiplyScalar(panel.plane/panel.normal.dot(a)),uv);
      bary.push(...uv.toArray());pivots.push(...panel.pivot.toArray());axes.push(...panel.axis.toArray());times.push(panel.delay);
      elevations.push(elevation);a.multiplyScalar(R+.36*Math.max(0,elevation-.48)+.25*Math.max(0,elevation-.59));
      position.setXYZ(i+j,a.x,a.y,a.z);
    }
  }
  terrain.computeVertexNormals();
  // Adjacent plates have separate vertices during assembly. Average their
  // final normals at the common geographic position for continuous sunlight.
  const normals=terrain.attributes.normal,shared=new Map(),keys=[];
  for(let i=0;i<position.count;i++){
    a.fromBufferAttribute(position,i);const key=[a.x,a.y,a.z].map(x=>Math.round(x*100000)).join(',');
    keys.push(key);if(!shared.has(key))shared.set(key,v());shared.get(key).add(a.fromBufferAttribute(normals,i));
  }
  shared.forEach(n=>n.normalize());keys.forEach((key,i)=>{const n=shared.get(key);normals.setXYZ(i,n.x,n.y,n.z);});
  for(const [key,data,size] of [['heightField',elevations,1],['pivot',pivots,3],['hinge',axes,3],['bary',bary,3],['lag',times,1]])
    terrain.setAttribute(key,new T.Float32BufferAttribute(data,size));
  const u={form:{value:0},night:{value:0},lamp:{value:v()},moon:{value:v()},time:{value:0},meshInk:{value:1}};
  const planetaryNoise=`
    float hash3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yxz+19.19);return fract((p.x+p.y)*p.z);}
    float atlasNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+1.),f.x),f.y),f.z);}
    float relief(vec3 p){return .54*atlasNoise(p)+.28*atlasNoise(p*2.05+7.1)+.13*atlasNoise(p*4.15+3.7)+.05*atlasNoise(p*8.5+11.);}
  `;
  const land=keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,
    vertexShader:`attribute vec3 pivot,hinge,bary;attribute float heightField,lag;uniform float form;
      varying vec3 P,N,B,dir;varying float H,F;
      vec3 rotateHinge(vec3 p,float a){return p*cos(a)+cross(hinge,p)*sin(a)+hinge*dot(hinge,p)*(1.-cos(a));}
      void main(){F=smoothstep(lag,min(lag+.33,.995),form);H=heightField;B=bary;dir=normalize(position);
        vec3 delta=position-pivot,along=hinge*dot(hinge,delta);float angle=1.12*(1.-F);
        vec3 p=pivot+along+rotateHinge(delta-along,angle)*F;
        vec4 wp=modelMatrix*vec4(p,1.);P=wp.xyz;N=mat3(modelMatrix)*rotateHinge(normal,angle);
        gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`varying vec3 P,N,B,dir;varying float H,F;uniform float night,time,meshInk;uniform vec3 lamp,moon;
      ${planetaryNoise}
      void main(){if(F<.025)discard;vec3 V=normalize(cameraPosition-P),rad=normalize(P),d0=normalize(dir);
        vec3 n=normalize(mix(rad,normalize(N),.43));
        vec3 l=normalize(lamp-P);float nd=dot(n,l),vis=1.;
        // Integrate the overlap of the apparent solar and lunar discs. The
        // penumbra remains continuous as the moon grazes the edge of the sun.
        vec3 q=moon-P;float nearD=length(q),farD=length(lamp-P);
        if(nearD<farD&&dot(l,q)>0.){
          float sun=asin(min(.999,.49/farD)),occ=asin(min(.999,.282/nearD));
          float d=acos(clamp(dot(l,q/nearD),-1.,1.)),s2=sun*sun,m2=occ*occ;
          if(d<=abs(sun-occ))vis=1.-min(1.,m2/s2);
          else if(d<sun+occ){
            float x=(d*d+s2-m2)/(2.*d),y=sqrt(max(0.,s2-x*x));
            float overlap=s2*acos(clamp(x/sun,-1.,1.))+m2*acos(clamp((d-x)/occ,-1.,1.))-d*y;
            vis=clamp(1.-overlap/(3.14159265*s2),0.,1.);
          }
        }
        float detail=relief(23.*d0+4.7),e=H+.103*(detail-.5),land=smoothstep(.483,.489,e);
        float shoal=smoothstep(.405,.486,e);vec3 sea=mix(vec3(.016,.075,.21),vec3(.017,.43,.49),shoal);
        float shelf=abs(fract(e*114.)-.5);sea+=vec3(.059,.13,.11)*shoal*(1.-smoothstep(.035,.13,shelf));
        float surf=sin(dir.y*117.+7.*detail+2.*sin(dir.x*18.))+.5*cos(dir.z*157.+time*.55);
        sea+=vec3(.020,.063,.070)*smoothstep(1.24,1.38,surf);
        vec3 field=mix(vec3(.37,.61,.33),vec3(.07,.37,.24),smoothstep(.49,.56,e));
        field=mix(field,vec3(.62,.43,.22),smoothstep(.56,.65,e));
        float spine=1.-abs(2.*atlasNoise(d0*37.+detail*2.)-1.);
        field*=.72+.28*smoothstep(.32,.73,spine);
        field=mix(field,vec3(.88,.87,.73),smoothstep(.61,.69,e+.055*(spine-.51)));
        vec3 albedo=mix(sea,field,land);albedo=mix(albedo,vec3(.85,.82,.54),1.-smoothstep(.0015,.006,abs(e-.486)));
        float frost=smoothstep(.84,.97,abs(d0.y)+.093*(detail-.5));albedo=mix(albedo,vec3(.67,.85,.89),frost);
        vec3 air=d0*vec3(3.8,8.,4.)+vec3(.047*time,0.,0.);
        float weather=relief(air+1.5*relief(air*1.63)),curl=relief(air*6.+weather*5.);
        float clouds=smoothstep(.568,.637,weather+.103*(curl-.5))*.87;
        // Contour lines follow the very height field that displaces each folding panel.
        float level=e*32.,width=clamp(fwidth(level),.018,.13);
        float isoline=1.-smoothstep(width*.35,width*1.35,abs(fract(level+.5)-.5));
        albedo=mix(albedo,vec3(.86,.76,.41),.67*isoline*land*meshInk);
        albedo=mix(albedo,vec3(.77,.89,.87),clouds);
        float band=smoothstep(-.11,.26,nd);vec3 dusk=vec3(.083,.14,.27);
        vec3 daylight=dusk+vis*(.39*band+.86*max(nd,0.))*vec3(1.20,1.01,.83);
        vec3 c=albedo*mix(vec3(.54+.48*max(0.,dot(n,normalize(vec3(-.5,.7,.6))))),daylight,night);
        vec2 cell=vec2(atan(d0.z,d0.x),asin(d0.y))*82.;float id=hash3(vec3(floor(cell),3.));
        float town=(1.-smoothstep(.045,.17,length(fract(cell)-.5)))*step(.78,id)*land*(1.-clouds)*(1.-smoothstep(.53,.59,e));
        c+=vec3(1.,.57,.19)*town*night*(1.-band*vis)*1.35;
        float spec=pow(max(0.,dot(n,normalize(V+l))),42.)*(1.-land);
        c+=night*vis*(vec3(.95,.68,.31)*spec*(1.-clouds)+vec3(.30,.095,.039)*exp(-abs(nd)*8.));
        float rim=pow(1.-max(.0,dot(rad,V)),3.2);c+=rim*mix(vec3(.10,.30,.38),vec3(.90,.46,.16),max(nd,0.))*(.55+.3*night);
        vec3 edge=smoothstep(vec3(0.),1.55*fwidth(B),B);float stroke=1.-min(edge.x,min(edge.y,edge.z));
        c=mix(mix(vec3(.035,.22,.28),vec3(.13,.49,.48),H),c,smoothstep(.18,.90,F));
        c=mix(c,mix(vec3(.34,.91,.91),vec3(1.,.70,.29),F),stroke*max(meshInk,1.-smoothstep(.90,1.,F)));
        if(!gl_FrontFacing){
          vec2 grid=vec2(atan(d0.z,d0.x)*12.,asin(clamp(d0.y,-1.,1.))*16.);
          float lathe=1.-smoothstep(.025,.12,min(abs(sin(grid.x)),abs(sin(grid.y))));
          c=mix(vec3(.012,.045,.069)+lathe*vec3(.019,.056,.059),vec3(.13,.31,.31),stroke);
        }
        gl_FragColor=vec4(c,1.);}`}));
  const shell=mesh(globe,terrain,land);shell.frustumCulled=false;
  const airMat=keep(new T.ShaderMaterial({uniforms:{lamp:u.lamp,night:u.night,time:u.time},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec3 P;void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec3 P;uniform vec3 lamp;uniform float night,time;
      void main(){vec3 eye=cameraPosition,d=normalize(P-eye);float t=-dot(eye,d),r2=dot(eye,eye)-t*t;
        float span=sqrt(max(0.,1.66*1.66-r2)),a=t-span,b=t+span;
        if(r2<1.475*1.475)b=t-sqrt(1.475*1.475-r2);
        float ds=(b-a)/8.,blue=0.,amber=0.,aurora=0.;
        for(int i=0;i<8;i++){vec3 p=eye+d*(a+(float(i)+.5)*ds);float h=max(0.,length(p)-1.47),mu=dot(normalize(p),normalize(lamp-p));
          float density=exp(-h/.036)*ds;blue+=density*mix(.65,.13+.87*smoothstep(-.23,.55,mu),night);
          amber+=density*night*exp(-abs(mu)*4.)*.8;
          vec3 axis=normalize(p);float lon=atan(axis.z,axis.x);
          float oval=axis.y-.62-.062*sin(3.*lon+.35*time)-.028*cos(9.*lon-.21*time);
          aurora+=ds*exp(-abs(oval)*48.-abs(h-.077)*30.)*(.46+.54*pow(cos(16.*lon+.5*time),2.))
            *night*(1.-smoothstep(-.24,.10,mu));}
        vec3 radiance=vec3(.078,.33,.65)*blue+vec3(.90,.32,.075)*amber+vec3(.15,1.06,.72)*aurora;
        gl_FragColor=vec4(radiance,1.);
      }`}));
  const atmosphere=ball(world,airMat,0,0,0,1.66);
  const seed=ball(globe,mat.lamp,...graticule.origin.toArray(),.07),landing=v();
  const surfaceVertex=`varying vec3 P,D;void main(){D=position;vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const craters=[];
  for(let j=0;j<18;j++){const y=-1+2*(j+.5)/18,lon=j*2.4;craters.push(new T.Vector4(Math.sqrt(1-y*y)*Math.cos(lon),y,Math.sqrt(1-y*y)*Math.sin(lon),.07+.14*(.5+.5*Math.cos(j*7.3))));}
  const moon=ball(k.scene,keep(new T.ShaderMaterial({uniforms:{lamp:u.lamp,pits:{value:craters}},vertexShader:surfaceVertex,
    fragmentShader:`varying vec3 P,D;uniform vec3 lamp;uniform vec4 pits[18];${planetaryNoise}
      void main(){vec3 n=normalize(D);float rock=relief(n*4.2),rel=0.;
        for(int i=0;i<18;i++){vec3 q=n-pits[i].xyz;float d=length(q)/pits[i].w;
          rel+=.23*exp(-pow((d-.93)*8.,2.))-.26*(1.-smoothstep(.60,.94,d))+.19*dot(q,vec3(.8,.4,.1))/pits[i].w*exp(-pow((d-.79)*5.,2.));}
        vec3 col=mix(vec3(.24,.24,.35),vec3(.74,.75,.74),smoothstep(.30,.66,rock)+rel);
        vec3 norm=normalize(mat3(viewMatrix)*n),l=normalize(mat3(viewMatrix)*(lamp-P));
        gl_FragColor=vec4(col*(.25+.79*max(0.,dot(norm,l)))+vec3(.09,.055,.028)*rel,1.);}` })),0,0,0,.282);
  const sun=ball(k.scene,keep(new T.ShaderMaterial({uniforms:{time:u.time},vertexShader:surfaceVertex,
    fragmentShader:`varying vec3 P,D;uniform float time;${planetaryNoise}
      void main(){vec3 n=normalize(D);float g=relief(n*9.+vec3(.09*time,0,0));float lane=relief(n*4.4+3.*g);
        float fil=abs(sin(n.y*38.+g*18.+lane*9.));vec3 c=mix(vec3(1.,.40,.10),vec3(1.,.86,.44),smoothstep(.29,.66,lane));
        c+=vec3(.18,.11,.041)*smoothstep(.72,.9,fil);float limb=pow(1.-max(0.,dot(n,normalize(cameraPosition-P))),2.);
        gl_FragColor=vec4(c+vec3(.44,.29,.16)*limb,1.);}` })),0,0,0,.49);
  const haloMat=keep(new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{strength:{value:0}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}',
    fragmentShader:`varying vec2 p;uniform float strength;void main(){float r=length(p),a=atan(p.y,p.x);
      float halo=exp(-r*6.5)+.13*exp(-abs(r-.28)*30.);
      float ray=pow(max(0.,cos(8.*a+.24*sin(a*5.))),24.)*.18*exp(-r*4.);
      gl_FragColor=vec4(vec3(1.,.53,.18),(halo+ray)*strength*(1.-smoothstep(.70,1.,r)));}`}));
  const halo=mesh(k.scene,keep(new T.PlaneGeometry(4.8,4.8)),haloMat);halo.frustumCulled=false;
  const contactMat=keep(new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{intensity:{value:0}},vertexShader:haloMat.vertexShader,
    fragmentShader:`varying vec2 p;uniform float intensity;
      void main(){vec2 q=mat2(.968,-.25,.25,.968)*p;float radius=length(q);
        float flare=exp(-13.*radius)+exp(-abs(q.y)*111.-abs(q.x)*4.3)+.70*exp(-abs(q.x)*121.-abs(q.y)*8.);
        gl_FragColor=vec4(mix(vec3(1.,.61,.28),vec3(1.,.98,.80),exp(-26.*radius)),
          intensity*flare*(1.-smoothstep(.7,1.,radius)));}`}));
  const contact=mesh(k.scene,keep(new T.PlaneGeometry(2.8,2.8)),contactMat);contact.frustumCulled=false;
  const solarRay=v(),planetRay=v(),moonRay=v(),limb=v(),right=v(),up=v();
  const photosphere=Array.from({length:64},(_,i)=>{
    const r=Math.sqrt((i+.5)/64),angle=i*Math.PI*(3-Math.sqrt(5));return [r*Math.cos(angle),r*Math.sin(angle)];
  });
  function sunrise(camera,dawn){
    // The first pearly glint belongs to the exposed solar limb. Place it on
    // that tangent as seen from this camera, then let it decay into the corona.
    contact.visible=false;
    if(!sun.visible)return;
    solarRay.subVectors(sun.position,camera.position);planetRay.copy(camera.position).negate();
    const ds=solarRay.length(),dp=planetRay.length();solarRay.divideScalar(ds);planetRay.divideScalar(dp);
    const solar=Math.asin(sun.scale.x/ds),earth=Math.asin(R/dp);
    const separation=solarRay.angleTo(planetRay);
    const chord=dp<ds?(separation-earth)/Math.max(.00001,solar):1;
    moonRay.subVectors(moon.position,camera.position);
    const dm=moonRay.length();moonRay.divideScalar(dm);
    right.setFromMatrixColumn(camera.matrixWorld,0);up.crossVectors(solarRay,right).normalize();right.crossVectors(up,solarRay).normalize();
    function disc(ray,radius,distance){
      const depth=distance*ray.dot(solarRay);
      if(depth<=0||depth>=ds)return null;
      const distanceScale=ds/depth;
      return [ray.dot(right)*distance*distanceScale,ray.dot(up)*distance*distanceScale,radius*distanceScale];
    }
    const masks=[disc(planetRay,R,dp),disc(moonRay,moon.scale.x,dm)].filter(Boolean);
    let visible=0;
    // Smooth disc quadrature handles the moment when the moon and the planet
    // cover overlapping pieces of the same apparent photosphere.
    for(const [x,y] of photosphere){
      let transmission=1;
      for(const [cx,cy,r] of masks){
        const d=Math.hypot(x*sun.scale.x-cx,y*sun.scale.x-cy)-r,edge=sun.scale.x*.13;
        transmission*=T.MathUtils.smoothstep(d,-edge,edge);
      }
      visible+=transmission/photosphere.length;
    }
    haloMat.uniforms.strength.value=dawn*(.25+1.55*visible);
    if(chord<=-.99||chord>=.52)return;
    limb.copy(solarRay).multiplyScalar(solarRay.dot(planetRay)).sub(planetRay).normalize();
    contact.position.copy(sun.position).addScaledVector(limb,sun.scale.x*.91).addScaledVector(solarRay,-sun.scale.x*.38);
    contactMat.uniforms.intensity.value=1.45*Math.exp(-Math.pow((chord+.48)/.40,2));
    contact.visible=true;
  }
  function update(t,embryo,form,night,dawn,engine,weave,w,h,camera){
    world.visible=embryo>.001;world.scale.setScalar(.008+.992*embryo);seed.scale.setScalar(.09*(1-form));
    globe.rotation.y=-.42+.12*t+.72*engine;globe.rotation.z=.15;
    graticule.update(weave,T.MathUtils.smoothstep(form,.52,.95),w,h);
    globe.localToWorld(landing.copy(graticule.origin));
    u.meshInk.value=1-T.MathUtils.smoothstep(form,.67,1);u.form.value=form;u.night.value=night;u.time.value=t;
    shell.visible=form>.001;
    atmosphere.visible=form>.95;
    const apparent=T.MathUtils.smoothstep(dawn,0,.9);
    u.lamp.value.set(-.46-3.05*apparent,-.27+1.90*dawn,-4.1+5.24*dawn);
    const transit=-1.86+.79*dawn+.65*engine;
    u.moon.value.set(2.00*Math.sin(transit),.90-.29*dawn,2.00*Math.cos(transit));
    moon.position.copy(u.moon.value);moon.visible=form>.95;moon.scale.setScalar(.282*T.MathUtils.smoothstep(form,.95,1));
    sun.position.copy(u.lamp.value);halo.position.copy(sun.position);
    sun.visible=halo.visible=dawn>.001;sun.scale.setScalar(.49*T.MathUtils.smoothstep(dawn,0,.25));
    sunrise(camera,dawn);
  }
  return {update,landing};
}
