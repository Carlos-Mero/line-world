'use strict';

// Screen passes write linear colour. The verse compositor performs the single
// display transfer, just as it does for the rasterised sets.
function lightVersePass(T,uniforms,fragment){
  const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms,depthTest:false,depthWrite:false,
    vertexShader:'precision highp float;in vec3 position;out vec2 uv;void main(){uv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'precision highp float;precision highp int;in vec2 uv;out vec4 pixel;\n'+fragment});
  const scene=new T.Scene(),mesh=new T.Mesh(new T.PlaneGeometry(2,2),material),camera=new T.Camera();
  mesh.frustumCulled=false;scene.add(mesh);
  return {draw(renderer){renderer.render(scene,camera);},dispose(){mesh.geometry.dispose();material.dispose();}};
}

const lightVerseIntersections=`
  struct Hit{float t;vec3 n;int id;};
  Hit miss(){return Hit(10000.,vec3(0),0);}
  void ball(inout Hit h,vec3 o,vec3 d,vec3 c,float r,int id){
    vec3 q=o-c;float b=dot(q,d),disc=b*b-dot(q,q)+r*r;if(disc<=0.)return;
    float s=sqrt(disc),t=-b-s;if(t<=.0004)t=-b+s;
    if(t>.0004&&t<h.t)h=Hit(t,normalize(q+d*t),id);
  }
  vec3 reciprocal(vec3 d){return (step(vec3(0.),d)*2.-1.)/max(abs(d),vec3(.000001));}
  void block(inout Hit h,vec3 o,vec3 inv,vec3 c,vec3 halfSize,int id){
    vec3 a=(c-halfSize-o)*inv,b=(c+halfSize-o)*inv,lo=min(a,b),hi=max(a,b);
    float enter=max(lo.x,max(lo.y,lo.z)),exitT=min(hi.x,min(hi.y,hi.z));
    if(exitT<max(enter,.0004))return;
    bool inside=enter<=.0004;float t=inside?exitT:enter;if(t>=h.t)return;
    vec3 v=inside?-hi:lo;
    vec3 axis=v.x>=v.y&&v.x>=v.z?vec3(1,0,0):v.y>=v.z?vec3(0,1,0):vec3(0,0,1);
    h=Hit(t,axis*sign(inv)*(inside?1.:-1.),id);
  }
  vec3 cameraRay(vec3 eye,vec3 target,vec2 screen,float lens){
    vec3 f=normalize(target-eye),r=normalize(cross(f,vec3(0,1,0)));
    return normalize(f+lens*(screen.x*r+screen.y*cross(r,f)));
  }
  vec3 displayShoulder(vec3 L){return L/(1.+.68*max(0.,dot(L,vec3(.21,.72,.07))-.61));}
  float star(vec2 p){
    float angle=atan(p.x,p.y),radius=length(p);
    float a=mod(angle+.628319,1.256637)-.628319;
    return 1.-smoothstep(.0,.018,radius-.43/(cos(a)+2.24*abs(sin(a))));
  }
`;

// Camera-to-segment distance gives each explanatory ray a soft cross section
// in world units. Accumulating optical density keeps crossing strands legible.
const lightVerseBeams=`
  vec4 beamStroke(vec3 eye,vec3 view,float depth,vec3 a,vec3 b,vec3 tint,
                  float width,float gain,float front,float pulse,float falloff){
    vec3 axis=b-a;float len=length(axis);
    if(front<=0.||gain<=0.||len<.0002)return vec4(0.);
    axis/=len;vec3 delta=eye-a;float cosine=dot(view,axis);
    float along=clamp((dot(delta,axis)-dot(delta,view)*cosine)/max(.00001,1.-cosine*cosine),0.,min(front,len));
    vec3 point=a+along*axis;
    float t=dot(point-eye,view);
    if(t<0.||t>depth+.018)return vec4(0.);
    vec3 radial=eye+t*view-point;
    float rr=dot(radial,radial)/(width*width);
    if(rr>13.)return vec4(0.);
    float offset=(along-pulse)/(width*5.5);
    float glint=exp(-offset*offset);
    float haze=.27*exp(-.40*rr);
    float filament=.95*exp(-2.8*rr);
    float core=(.64+2.2*glint)*exp(-12.*rr);
    vec3 pigment=tint*(haze+filament)+mix(tint,vec3(1.8,1.66,1.34),.80)*core;
    float visible=gain*exp(-along*falloff)*(1.-smoothstep(depth+.001,depth+.018,t));
    return vec4(pigment,haze+filament+core)*visible;
  }
  vec3 exposeBeams(vec3 base,vec4 ink){
    return mix(base,ink.rgb/max(ink.a,.00001),1.-exp(-ink.a));
  }
`;

function createWhittedBench(T,art,cues){
  const benchMark=art.texture(840,160,c=>{
    c.fillStyle='#ece3c7';c.fillRect(0,0,840,160);
    c.fillStyle='#325a64';c.fillRect(12,12,816,5);c.fillRect(12,143,816,5);
    art.type(c,'WHITTED',35,103,68,'#355363',800);
    art.type(c,'1980',654,101,44,'#ba6d53',700);
    for(let i=0;i<18;i++)c.fillRect(402+i*11,75,i%3?2:4,i%3?12:22);
  });
  const u={eye:{value:new T.Vector3()},target:{value:new T.Vector3()},lens:{value:.68},
    marbleX:{value:0},beamHead:{value:0},beamAlpha:{value:0},packet:{value:0},branchAccent:{value:new T.Vector2()},mark:{value:benchMark}};
  const pass=lightVersePass(T,u,lightVerseIntersections+lightVerseBeams+`
    uniform vec3 eye,target;uniform vec2 branchAccent;uniform float lens,marbleX,beamHead,beamAlpha,packet;uniform sampler2D mark;
    const vec3 glassC=vec3(.79,1.22,-.10);const float glassR=.98;
    const float ior=1.51;
    const vec3 source=vec3(-2.935,1.30,.12),sun=vec3(-.46,.76,.46);
    vec3 marble(){return vec3(marbleX,.96,-3.58);}
    Hit world(vec3 o,vec3 d){
      Hit h=miss();vec3 inv=reciprocal(d);
      if(d.y<-.00001){float t=-o.y/d.y;if(t>.0004)h=Hit(t,vec3(0,1,0),1);}
      if(d.z<-.00001){float t=(-4.3-o.z)/d.z;if(t>.0004&&t<h.t)h=Hit(t,vec3(0,0,1),2);}
      ball(h,o,d,glassC,glassR,3);ball(h,o,d,vec3(-1.20,.89,-.73),.76,4);
      ball(h,o,d,marble(),.41,5);
      block(h,o,inv,vec3(.80,.095,-.10),vec3(1.23,.095,1.13),6);
      block(h,o,inv,vec3(.80,.211,-.10),vec3(.61,.027,.55),7);
      block(h,o,inv,vec3(-1.20,.068,-.73),vec3(.83,.068,.85),7);
      block(h,o,inv,vec3(1.45,.19,-3.58),vec3(1.36,.19,.34),6);
      block(h,o,inv,vec3(marbleX,.465,-3.58),vec3(.32,.085,.28),7);
      block(h,o,inv,vec3(-3.80,1.3,.12),vec3(.70,.28,.30),8);
      block(h,o,inv,vec3(-3.12,1.30,.12),vec3(.18,.17,.18),7);
      block(h,o,inv,vec3(-3.8,.55,.12),vec3(.16,.51,.17),7);
      block(h,o,inv,vec3(-3.8,.07,.12),vec3(.93,.07,.50),8);
      block(h,o,inv,vec3(-3.80,1.29,.443),vec3(.64,.115,.024),9);
      block(h,o,inv,vec3(-.28,.17,-3.64),vec3(3.50,.17,.22),8);
      return h;
    }
    vec3 sky(vec3 d){
      float w=smoothstep(-.2,.8,d.y);
      vec3 s=mix(vec3(.55,.77,.82),vec3(.85,.94,.94),w);
      float strip=smoothstep(.83,.86,dot(d,normalize(vec3(-.58,.63,.53))));
      return s+strip*vec3(1.1,.94,.64);
    }
    vec3 pigment(Hit h,vec3 p,float footprint){
      if(h.id==1){
        vec2 g=p.xz*.94;
        // Integrate the checker over a ray footprint at the mirror horizon.
        float width=clamp(footprint,.0008,8.);
        vec2 hi=g+width*.5,lo=g-width*.5;
        vec2 mean=(abs(mod(hi,2.)-1.)-abs(mod(lo,2.)-1.))/width;
        float tile=.5-.5*mean.x*mean.y;
        vec3 a=mix(vec3(.39,.66,.61),vec3(.73,.82,.66),tile);
        vec2 e=abs(fract(g+.5)-.5);
        float joint=1.-smoothstep(.006,.013,min(e.x,e.y));
        return mix(a,vec3(.33,.53,.52),joint*.60*(1.-smoothstep(.014,.14,width)));
      }
      if(h.id==2){
        float x=p.x+1.1,y=p.y;
        vec3 wall=mix(vec3(.57,.72,.67),vec3(.87,.84,.68),smoothstep(0.,4.9,y));
        if(y>.78&&y<4.65&&abs(x)<6.4){
          vec2 cell=abs(fract(vec2(x/2.18,(y-.8)/1.90)+.5)-.5);
          vec3 view=mix(vec3(.80,.89,.74),vec3(.34,.67,.79),smoothstep(.5,4.6,y));
          float ridge=1.91+.24*sin(x*.8)+.14*cos(x*2.);
          if(y<ridge)view=vec3(.52,.69,.66);
          float hills=.62+.23*sin(x*1.45)+.13*cos(x*3.);
          if(y<1.05+hills)view=vec3(.35,.57,.54);
          for(int j=0;j<2;j++){
            vec2 q=(vec2(x,y)-vec2(-3.48+float(j)*6.55,3.52+float(j)*.39));
            float cloud=min(length(q*vec2(.54,1.))-.15,length((q-vec2(.21,.06))*vec2(.78,1.))-.12);
            view=mix(view,vec3(.88,.90,.76),.83*(1.-smoothstep(-.008,.008,max(cloud,-q.y-.08))));
          }
          view=mix(view,vec3(.98,.82,.54),1.-smoothstep(.32,.34,distance(vec2(x,y),vec2(1.9,3.44))));
          return min(cell.x,cell.y)<.018?vec3(.28,.43,.43):view;
        }
        return wall;
      }
      if(h.id==5){
        vec3 n=h.n;vec3 base=vec3(.85,.19,.12);
        if(abs(n.y+.38)<.10)base=vec3(.99,.77,.38);
        float stamp=star(1.38*(n.xy-vec2(-.04,.08))/max(.4,abs(n.z)));return mix(base,vec3(1.,.82,.43),stamp);
      }
      if(h.id==6){
        float stripes=step(.68,fract((p.x+p.z)*3.2));
        return h.n.y>.5?vec3(.19,.35,.37):mix(vec3(.16,.29,.32),vec3(.54,.69,.62),stripes*.33);
      }
      if(h.id==7)return vec3(.76,.55,.25);
      if(h.id==9&&h.n.z>.5)return texture(mark,vec2((p.x+4.44)/1.28,(p.y-1.175)/.23)).rgb;
      if(h.id==8&&p.x<-3.0&&p.y>1.35&&h.n.z>.5)return mix(vec3(.10,.23,.27),vec3(.60,.75,.68),.42*step(.78,fract(p.x*13.)));
      return h.id==9?vec3(.83,.73,.53):vec3(.12,.28,.32);
    }
    vec3 visibility(vec3 p,vec3 d){
      Hit h=world(p,d);
      if(h.id==0||h.id==2)return vec3(1.);
      if(h.id!=3)return vec3(.065);
      Hit back=miss();ball(back,p+d*(h.t+.004),d,glassC,glassR,3);
      vec3 e=p+d*(h.t+back.t+.008);Hit after=world(e,d);
      return (after.id==0||after.id==2?vec3(.80):vec3(.065))*exp(-vec3(.16,.041,.027)*min(back.t,2.));
    }
    vec3 diffuse(Hit h,vec3 p,vec3 dir){
      vec3 L=normalize(sun),albedo=pigment(h,p,.0012*h.t/max(.006,abs(dot(dir,h.n))));
      float nl=max(0.,dot(h.n,L));
      return albedo*(vec3(.49,.57,.62)+vec3(.86,.70,.47)*nl*visibility(p+h.n*.003,L));
    }
    float fresnel(float c,float ratio){
      float st=ratio*ratio*(1.-c*c);if(st>=1.)return 1.;
      float ct=sqrt(1.-st);vec2 f=vec2((ratio*c-ct)/(ratio*c+ct),(c-ratio*ct)/(c+ratio*ct));return .5*dot(f,f);
    }
    struct Ray{vec3 o,d,power;int depth;};
    vec3 traceBench(vec3 origin,vec3 dir){
      Ray stack[8];int top=1;stack[0]=Ray(origin,dir,vec3(1),0);vec3 L=vec3(0);
      for(int run=0;run<23;run++){
        if(top==0)break;Ray r=stack[--top];Hit h=world(r.o,r.d);
        if(h.id==0){L+=r.power*sky(r.d);continue;}
        vec3 p=r.o+r.d*h.t;
        bool inside=dot(r.d,h.n)>0.;vec3 n=inside?-h.n:h.n;
        if(inside&&h.id==3)r.power*=exp(-h.t*vec3(.18,.045,.025));
        if(h.id!=3&&h.id!=4){L+=r.power*diffuse(h,p,r.d);continue;}
        if(r.depth>=5)continue;
        vec3 refl=reflect(r.d,n);
        if(h.id==4){
          stack[top++]=Ray(p+n*.002,refl,r.power*vec3(.88,.94,.96),r.depth+1);
        }else{
          float eta=inside?ior:1./ior,F=fresnel(clamp(-dot(r.d,n),0.,1.),eta);
          if(F>.002)stack[top++]=Ray(p+n*.002,refl,r.power*F,r.depth+1);
          if(F<.9999)stack[top++]=Ray(p-n*.002,refract(r.d,n,eta),r.power*(1.-F),r.depth+1);
        }
      }
      return L;
    }
    float diagramDepth(vec3 view){
      Hit first=world(eye,view);
      if(first.id!=3)return first.t;
      // The diagram shows the section inside clear glass. Opaque geometry on
      // either side of it still occludes the beams.
      vec3 inner=eye+(first.t+.002)*view;Hit farSide=miss();
      ball(farSide,inner,view,glassC,glassR,3);
      if(farSide.id==0)return first.t;
      float exitDepth=first.t+farSide.t+.004;
      return exitDepth+world(eye+exitDepth*view,view).t;
    }
    vec3 stoppedAt(vec3 origin,vec3 direction,float reach){
      Hit stop=world(origin+.003*direction,direction);
      return origin+direction*min(reach,stop.t+.003);
    }
    vec3 showBenchBeams(vec3 base,vec3 view){
      float depth=diagramDepth(view);vec4 ink=vec4(0.);
      for(int i=-2;i<=2;i++){
        float lane=float(i)*.5;
        vec3 start=source+vec3(0.,.132*lane,.026*lane);
        vec3 incident=normalize(glassC+vec3(0.,.37+.235*lane,.24+.05*lane)-start);
        Hit enter=miss();ball(enter,start,incident,glassC,glassR,3);
        if(enter.id!=3)continue;
        vec3 a=start+enter.t*incident,inside=refract(incident,enter.n,1./ior);
        Hit leave=miss();ball(leave,a+.002*inside,inside,glassC,glassR,3);
        vec3 b=a+(leave.t+.002)*inside,through=refract(inside,-leave.n,ior);
        vec3 reflected=reflect(incident,enter.n);
        float optical=(leave.t+.002)*ior;
        float accent=1.-.37*abs(lane);
        float F=fresnel(clamp(-dot(incident,enter.n),0.,1.),1./ior);
        // Compress the Fresnel weights so the weaker reflected branch reads in daylight.
        float reflectionGain=clamp(3.2*sqrt(F),.40,1.);
        float transmissionGain=1.-F;
        float head=beamHead-.11*abs(lane),flash=packet-.11*abs(lane);
        ink+=beamStroke(eye,view,depth,start,a,vec3(1.36,.55,.075),.050,accent,head,flash,.035);
        head-=enter.t;flash-=enter.t;
        ink+=beamStroke(eye,view,depth,a,stoppedAt(a,reflected,12.),vec3(1.10,.22,.12),
          .041,accent*reflectionGain*(.85+.52*branchAccent.x),head,flash,.32);
        ink+=beamStroke(eye,view,depth,a,b,vec3(.055,.85,.89),.052,
          accent*transmissionGain*(.80+.39*branchAccent.y),head/ior,flash/ior,.03);
        ink+=beamStroke(eye,view,depth,b,stoppedAt(b,through,12.),vec3(.048,.74,.82),.047,
          accent*transmissionGain*(.74+.46*branchAccent.y),head-optical,flash-optical,.18);
      }
      // At the central incidence point show the surface normal used by
      // both reflect() and refract(). It is clipped by opaque objects.
      vec3 incoming=normalize(glassC+vec3(0.,.37,.24)-source);
      Hit foot=miss();ball(foot,source,incoming,glassC,glassR,3);
      vec3 surface=source+foot.t*incoming;
      for(int j=0;j<5;j++){
        float v=.035+.114*float(j);
        ink+=beamStroke(eye,view,depth,surface+foot.n*v,surface+foot.n*(v+.060),
          vec3(.89,1.,.63),.024,.95,beamHead-foot.t,9.,.015);
      }
      return exposeBeams(base,ink*beamAlpha);
    }
    vec3 direction(vec2 field){return cameraRay(eye,target,(field*2.-1.)*vec2(1.777778,1.),lens);}
    void main(){
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      vec3 L=.25*(traceBench(eye,direction(uv+dx*.375+dy*.125))+traceBench(eye,direction(uv+dx*.125-dy*.375))
        +traceBench(eye,direction(uv-dx*.375-dy*.125))+traceBench(eye,direction(uv-dx*.125+dy*.375)));
      if(beamHead>0.&&beamAlpha>0.)L=showBenchBeams(L,direction(uv));
      pixel=vec4(displayShoulder(L),1.);
    }`);
  const vector=(v,a,b,t)=>v.set(...a.map((n,i)=>n+(b[i]-n)*t));
  return {draw(renderer,i,t){
    const c=cues[i],p=art.ease(art.phase(t,c.start,c.end)),q=art.ease(art.phase(t,cues[1].hits[4][1],cues[1].end));
    if(i===0){
      vector(u.eye.value,[3.55,2.18,6.45],[2.1,1.80,5.39],p);
      vector(u.target.value,[-.58,.90,0],[-.20,1.09,-.15],p);
    }else{
      vector(u.eye.value,[2.1,1.80,5.39],[.83,1.49,3.47],p);
      vector(u.target.value,[-.20,1.09,-.15],[.72,1.24,-.42],p);
    }
    u.lens.value=.37-.060*q;
    u.marbleX.value=2.05-1.27*art.ease(art.phase(t,cues[1].start,cues[1].hits[11][1]));
    const first=cues[0].hits,second=cues[1].hits;
    u.beamHead.value=9.55*Math.max(t-first[4][1],0)/(second[4][1]+.20-first[4][1]);
    u.packet.value=t<second[0][1]?u.beamHead.value:9.55*art.phase(t,second[0][1],second[7][1]);
    u.branchAccent.value.set(1-art.ease(art.phase(t,second[2][1],second[4][1])),
      art.ease(art.phase(t,second[2][1],second[4][1])));
    u.beamAlpha.value=1-art.ease(art.phase(t,second[7][1],second[11][1]));
    pass.draw(renderer);
  },dispose(){benchMark.dispose();pass.dispose();}};
}
