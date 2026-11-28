'use strict';

function createCoastalShots(a,cues) {
  const {T,cel,plane,place,shader,path,line,circle,type,grid,phase,ease,between}=a;
  const raster=new T.Group();
  cel(raster,1600,900,(c,w,h)=>{
    c.fillStyle='#ffe8bd';c.fillRect(0,0,w,h);grid(c,w,h,36,'#af8e7950');
    path(c,'M0 0 H1600 V62 L0 170Z','#f4bd93');
    type(c,'RASTER  /  XY',72,81,19,'#714f55');
    // Marginal registration ticks belong to the exposure sheet.
    for(let i=0;i<38;i++){const x=i*44;line(c,[[x,865],[x,865-(i%4?7:18)]],'#9c8173',2);}
    for(const [x,y] of [[94,211],[1472,164],[1472,748]]){
      circle(c,x,y,13,null,'#9b7974',2);line(c,[[x-21,y],[x+21,y]],'#9b7974',1.5);
      line(c,[[x,y-21],[x,y+21]],'#9b7974',1.5);
    }
  });
  const u={scan:{value:0},cellSize:{value:27},enlarge:{value:1},fold:{value:0}};
  plane(raster,1600,900,shader(u,`
    uniform float scan,cellSize,enlarge,fold;
    float edge(vec2 a,vec2 b,vec2 p){return (p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x);}
    bool inside(vec2 p,vec2 a,vec2 b,vec2 c){vec3 e=vec3(edge(a,b,p),edge(b,c,p),edge(c,a,p));return min(min(e.x,e.y),e.z)>=0.||max(max(e.x,e.y),e.z)<=0.;}
    void main(){
      vec2 p=(vec2(vUv.x*1600.,(1.-vUv.y)*900.)-mix(vec2(845.,435.),vec2(484.,405.),fold))/enlarge+vec2(845.,435.);
      vec2 a=vec2(${a.wing.tail}),b=vec2(${a.wing.nose}),c=vec2(${a.wing.heel}),d=vec2(${a.wing.fold});
      vec2 q=(floor(p/cellSize)+.5)*cellSize;
      float stroke=min(min(seg(p,a,b),seg(p,b,c)),min(seg(p,c,d),min(seg(p,d,a),seg(p,d,b))));
      bool upper=inside(q,a,b,d),lower=inside(q,b,c,d);
      float limit=mix(158.,735.,scan);
      vec3 col=vec3(.11,.24,.32);float alpha=0.;
      if(inside(p,a,b,d)||inside(p,b,c,d)){col=vec3(.93,.72,.46);alpha=.34;}
      if((upper||lower)&&q.y<=limit){
        vec2 f=abs(fract(p/cellSize)-.5);float seam=smoothstep(.44,.49,max(f.x,f.y));
        col=mix(upper?vec3(.97,.32,.19):vec3(.08,.48,.52),vec3(.96,.76,.49),.40*seam);alpha=1.;
        float tested=1.-smoothstep(0.,3.4*cellSize,limit-q.y);
        float centre=1.-smoothstep(1.8,3.6,length(p-q));
        col=mix(col,vec3(1.,.94,.64),tested*centre);
      }
      float outline=(1.-smoothstep(2.,3.6,stroke))*(1.-.7*scan);
      col=mix(col,vec3(.053,.15,.20),outline);alpha=max(alpha,outline);
      float point=min(length(p-a),min(length(p-b),length(p-c)));
      if(point<8.){col=vec3(.98,.91,.59);alpha=1.;}
      if(abs(p.y-limit)<2.3 && p.x>292.&& p.x<1435.){col=vec3(.91,.29,.15);alpha=.86*(1.-smoothstep(.89,1.,scan));}
      gl_FragColor=vec4(col,alpha);
      /* output */
    }`,true),800,450,2);
  const rasterShot={group:raster,update(t){
    const c=cues[4];u.scan.value=ease(phase(t,c.hits[4][1]-.16,c.hits.at(-1)[1]+.15));
    u.fold.value=ease(phase(t,c.hits.at(-1)[1],c.end));
    u.enlarge.value=between(1+.09*phase(t,c.start,c.end),.205,u.fold.value);
  }};

  const coast=new T.Group();
  cel(coast,1760,960,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,710);sky.addColorStop(0,'#72bdd0');sky.addColorStop(.73,'#c9e7dc');sky.addColorStop(1,'#ffe4b8');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    circle(c,1238,215,91,'#ffe6ac');
    function cloud(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      path(c,'M0 0 Q13 -13 48 -12 Q58 -38 88 -29 Q114 -78 154 -54 Q170 -72 189 -54 Q209 -52 212 -31 Q232 -33 248 -18 Q279 -19 303 -4 L326 0Z','#fff0ce');
      path(c,'M23 2 L290 2 242 10 98 12Z','#bedbd7');c.restore();
    }
    cloud(115,176,1.23);cloud(391,218,.52);cloud(1337,291,1.34);cloud(754,116,.62);
    c.fillStyle='#86c5c5';c.fillRect(0,548,w,h-548);
    for(let i=0;i<95;i++){
      const x=(i*367)%w,y=560+(i*47)%320;
      line(c,[[x,y],[x+12+(i%8)*9,y]],i%3?'#b7dcd1':'#e9eac6',1.5+i%3);
    }
  },800,450,-320);
  const far=cel(coast,1850,900,(c)=>{
    path(c,'M0 453 L144 398 198 409 303 358 374 402 437 398 550 456 680 502 788 515 870 500 975 476 1043 480 1136 431 1245 397 1293 424 1340 418 1431 463 1517 445 1632 362 1720 386 1850 344 V540 H0Z','#88b2b5');
    path(c,'M0 475 L145 414 100 451 195 432 304 372 267 420 214 455 333 441 425 473 549 465 669 506 739 516 388 510 241 517 0 506Z','#b3d1c6');
    path(c,'M1060 490 L1243 406 1221 437 1150 475 1290 457 1415 487 1551 459 1641 387 1592 452 1770 405 1850 380 V534Z','#a6ccc3');
    for(let i=0;i<17;i++){const x=310+i*17,y=478+Math.sin(i*.25)*5;c.fillStyle='#e6d8ae';c.fillRect(x,y,10,7);path(c,`M${x-2} ${y}l7 -5 7 5z`,'#c08978');}
  },800,450,-205,true);
  const cape=cel(coast,1850,900,(c)=>{
    path(c,'M0 620 Q147 573 267 581 L385 550 441 532 500 528 576 546 649 552 697 571 741 587 827 594 888 608 931 625 986 635 L905 650 680 646 490 661 0 667Z','#558d96');
    path(c,'M0 601 L134 569 258 573 382 545 449 515 501 515 570 537 642 543 716 574 797 587 867 595 914 613 818 605 683 593 634 577 524 567 420 569 277 608 0 630Z','#a5bf9e');
    path(c,'M991 635 L862 647 677 648 561 658',null,'#e5e9c6',4);
    for(let i=0;i<23;i++){const x=300+i*12,y=548-18*Math.sin(i/9);path(c,`M${x} ${y}l4 -13 5 13z`,'#568887');}
    // Sandstone strata and the surf follow the silhouette at a different depth from the tower.
    for(let j=0;j<5;j++){
      const x=170+j*116,y=594-42*Math.sin(j*.69);
      path(c,`M${x} ${y}q25 -12 48 -8t44 -5m-74 18q19 -8 35 -5`,null,'#d8d5ad',2.4);
    }
    // A lateen-rigged boat sets the scale of the bay.
    path(c,'M1320 575 L1359 575 1351 582 1326 581Z','#486a7a');path(c,'M1337 573 V541 L1355 573Z','#fff0c7');
    line(c,[[1335,580],[1368,581]],'#dce7ca',2);
  },800,450,-95,true);
  const jet=a.glider(coast);
  const tower=cel(coast,680,900,(c)=>{
    // The lighthouse is an opaque cutout mesh: its opaque texels participate
    // in depth testing while the transparent sea around it does not.
    path(c,'M0 824 L80 760 176 756 227 720 312 708 397 729 449 715 527 742 615 776 673 797 662 814 601 828 484 839 384 839 306 855 209 850 123 859 52 848 7 839Z','#526e80');
    path(c,'M13 823 L109 758 195 757 239 726 327 708 394 723 452 713 516 734 544 752 407 744 296 755 224 774 102 786Z','#9cb193');
    path(c,'M264 718 L285 341 H365 L400 717 Q332 738 264 718Z','#fff0ca','#3b606f',4);
    path(c,'M344 343 H365 L400 717 366 724Z','#bdbdad');
    path(c,'M279 452 L374 449 383 544 274 550Z','#eb836a','#b97468',2);
    path(c,'M352 451 L374 449 383 544 358 546Z','#b47272');
    path(c,'M256 335 H390 L379 353 H268Z','#50788a','#37576c',4);
    path(c,'M280 321 V264 H368 V321Z','#ffe1a0','#31546a',4);
    path(c,'M283 269 L303 269 312 317 H284Z','#b5ddd1');path(c,'M336 269 H365 V318 H353Z','#97c5ca');
    for(const x of [281,305,338,367])line(c,[[x,264],[x,322]],'#39647b',5);
    path(c,'M266 264 L320 218 380 262Z','#eb856d','#3b5e6d',4);
    path(c,'M321 218 L380 262 347 260Z','#ab6970');
    line(c,[[321,218],[321,198]],'#466779',4);circle(c,321,195,5,'#e9b66c');
    for(const x of [257,281,308,338,366,390])line(c,[[x,316],[x,336]],'#426779',3);
    line(c,[[255,316],[392,316]],'#426779',4);
    for(const [x,y] of [[320,388],[325,503],[323,608]]){path(c,`M${x} ${y+15}v-17q6 -10 12 0v17z`,'#436d7c');}
    path(c,'M308 723 V680 Q321 660 334 679 V726Z','#54747a');
    path(c,'M397 701 V650 L465 643 518 667 V719Z','#f1dfbc','#547680',3);
    path(c,'M381 654 L442 617 535 659 514 668 462 644Z','#cc7e6e','#63777a',3);
    for(const x of [419,445,473]){c.fillStyle='#649099';c.fillRect(x,672,12,17);}
    path(c,'M13 848 Q97 875 169 862 T295 864 M384 849 Q480 850 524 839 M571 842 L637 830',null,'#d7e7ca',4);
    for(let i=0;i<12;i++){const x=65+i*43,y=790+17*Math.sin(i);line(c,[[x,y],[x+15,y-8],[x+27,y-7]],'#809596',2);}
  },1065,450,114,true);
  // Keep this depth-writing silhouette ahead of the glider even when moving backwards in time.
  tower.material.transparent=false;tower.material.alphaTest=.48;
  far.material.transparent=false;cape.material.transparent=false;
  const depthKey=cel(coast,152,73,c=>{
    path(c,'M0 0H152L142 73H0Z','#37586a');
    type(c,'Z',11,29,22,'#ffe2a3');
    for(const [i,swatch] of ['#375c77','#71a19f','#c2ddbd'].entries()){
      c.fillStyle=swatch;c.fillRect(44+i*32,16,24,12);
    }
    type(c,'FAR    NEAR',17,56,13,'#daf1de');
  },0,86,355,true);
  depthKey.material.depthWrite=false;
  const coastShot={group:coast,update(t){
    const c=cues[5],u=phase(t,c.start,c.end),k=ease(u);
    const sweep=phase(t,c.hits[2][1],c.hits.at(-1)[1]+.19);
    place(depthKey,(between(-.18,1.18,sweep)+.05)*1600+96,95,355);
    depthKey.visible=sweep>0&&sweep<1;
    place(far,between(814,786,u),450,-205);place(cape,between(847,758,u),450,-95);
    place(tower,between(1162,952,u),450,114);
    const lift=ease(phase(t,c.hits[8][1]+.12,c.end));
    place(jet,between(between(484,1285,k),1158,lift),between(405-91*Math.sin(Math.PI*u)+13*u,185,lift),35);
    const zoom=1+.97*lift;
    coast.scale.set(zoom,zoom,1);
    // The painted sun arrives at precisely the position and size of the right
    // specimen in the next shot. The incoming light carries the match cut.
    coast.position.set((270-358*zoom)*lift,(55-265*zoom)*lift,0);
    jet.rotation.z=.12+.13*Math.cos(Math.PI*u);jet.scale.setScalar((1.02+.23*u)*(1-.99*lift));
  }};
  return [rasterShot,coastShot];
}
