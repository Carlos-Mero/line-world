'use strict';

// Flat art uses a 1600 × 900 animation field. All layers have real positions
// in an orthographic Three.js scene, including the moving props and cels.
function createVerseArt(T) {
  const palette = {ink:'#263b54', navy:'#254e67', blue:'#4e869b', teal:'#52aba9',
    mint:'#a8ddd1', paper:'#fff0cd', sun:'#ffc875', coral:'#ef816a', pink:'#dc9d9d'};
  const unit = x => Math.max(0,Math.min(1,x));
  const phase = (t,a,b) => unit((t-a)/(b-a));
  const ease = x => x*x*(3-2*x);
  const between = (a,b,u) => a+(b-a)*u;
  function texture(w,h,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  function place(obj,x,y,z) { obj.position.set(x-800,450-y,z);return obj; }
  function plane(parent,w,h,mat,x=800,y=450,z=0) {
    const obj=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    parent.add(obj);return place(obj,x,y,z);
  }
  function cel(parent,w,h,draw,x=800,y=450,z=0,transparent=false) {
    const mat=new T.MeshBasicMaterial({map:texture(w,h,draw),transparent,alphaTest:transparent?.025:0,side:T.DoubleSide});
    return plane(parent,w,h,mat,x,y,z);
  }
  function path(c,d,fill,stroke,width=2) {
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p);}
  }
  function line(c,points,color,width=2) {
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
  }
  function circle(c,x,y,r,fill,stroke,width=2) {
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function type(c,word,x,y,size,color,weight=600,face='monospace') {
    c.font=weight+' '+size+'px '+face;c.fillStyle=color;c.fillText(word,x,y);
  }
  function grid(c,w,h,step,color) {
    c.strokeStyle=color;c.lineWidth=1;c.beginPath();
    for(let x=0;x<=w;x+=step){c.moveTo(x,0);c.lineTo(x,h);}
    for(let y=0;y<=h;y+=step){c.moveTo(0,y);c.lineTo(w,y);}c.stroke();
  }
  function shader(uniforms,fragment,transparent=false) {
    return new T.ShaderMaterial({uniforms,transparent,depthWrite:!transparent,side:T.DoubleSide,
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 vUv;
        float seg(vec2 p,vec2 a,vec2 b){vec2 v=b-a;return length(p-a-clamp(dot(p-a,v)/max(.00001,dot(v,v)),0.,1.)*v);}
        `+fragment.replace('/* output */',
        '#include <colorspace_fragment>')});
  }
  function camera(){
    const cam=new T.OrthographicCamera(-800,800,450,-450,.1,5000);
    cam.position.z=1300;return cam;
  }
  // A folded dart, built from four faces, returns as the ceramic maker's mark.
  const vertices=[[112,-24],[-100,-45],[-46,1],[-76,51],[-13,21]];
  function glider(parent,size=1) {
    const g=new T.Group();parent.add(g);
    for(const [ids,col] of [[[0,1,2],palette.paper],[[0,2,3],'#76c5bd'],[[0,3,4],'#39798c'],[[0,4,2],palette.coral]]) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(ids.flatMap(i=>[vertices[i][0],-vertices[i][1],0]),3));
      const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));g.add(m);
    }
    const edges=[[1,0],[0,3],[3,2],[2,1],[2,0],[3,4],[4,0]];
    for(const [a,b] of edges){
      const p=vertices[a],q=vertices[b],len=Math.hypot(q[0]-p[0],q[1]-p[1]);
      const m=new T.Mesh(new T.PlaneGeometry(len,2.1),new T.MeshBasicMaterial({color:palette.ink}));
      m.position.set((p[0]+q[0])/2,-(p[1]+q[1])/2,.5);m.rotation.z=Math.atan2(p[1]-q[1],q[0]-p[0]);g.add(m);
    }
    g.scale.setScalar(size);return g;
  }
  const wing={tail:[370,282],nose:[1370,185],heel:[565,676],fold:[668,491]};
  return {T,wing,palette,phase,ease,between,texture,place,plane,cel,path,line,circle,type,grid,shader,camera,glider};
}
