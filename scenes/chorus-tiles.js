'use strict';

// 16-texel painted tiles. Each material has a top and a side, with four fixed
// variants. Array layers keep the mip chains of neighbouring materials separate.
function createChorusTiles(T) {
  const palettes=[
    [],
    ['80b985','91c993','add698','609a79'], // lawn
    ['a7c885','bfd78d','dae2a4','83ae7d'],
    ['967663','aa896c','bb9777','7b6562'],
    ['8c97a0','a4a8a6','b5bab0','748397'],
    ['677e91','7e90a2','94a3ac','576d85'],
    ['ffe7ba','fff0d0','fff4db','d4c4ae'],
    ['d9bc91','eed3a4','f5dfb1','b9a58d'],
    ['926957','aa7d61','bd9771','704f4c'],
    ['40877d','559e84','77b496','34716f'],
    ['76b389','99c582','bad48f','589c80'],
    ['ea9298','f2a3aa','ffc4b5','c7798a'],
    ['ffb8ac','ffccb7','ffe1c2','e997a0'],
    ['408b91','66aca0','8ac4ae','336d7d'],
    ['eeb85e','ffd887','ffeba2','c89354'],
    ['69c6c1','85d5c3','b2e6d2','52b3ba'],
    ['8eddd4','afe8d7','d3f4dd','63bfc7'],
    ['dcba95','efd0a1','ffe0b4','b5a18e'],
    ['e77d78','f89880','ffbc8d','bd666c'],
    ['83b985','f6b2ac','ffe5a1','69a583'],
    ['b89b88','cdb29b','dfc4a8','a88b7e'],
    ['516f80','739097','93a8a0','405969'],
    ['ffe897','fff2ba','fff9d1','eac177'],
    ['b1a4df','c2b5e6','d6c9f6','9685bf'],
    ['c9c5a4','e1d9b6','f3e9cc','999f93'],
    ['398d91','60b8b0','b2e1c8','296b79'], // standing-seam verdigris
    ['c3704c','e59962','ffc189','975754'], // hammered copper
    ['346180','4b86a5','b7dbe0','294e70'], // fired cobalt and white slip
    ['907eb9','af92cf','e5b9e1','637f72'], // lavender planted in rows
    ['92d2c3','bce8cf','e6f5ce','598f94'], // mint panes
    ['d65d60','ed8070','ffd49b','ae4c5e']  // woven pennants
  ].map(p=>p.map(hex=>parseInt(hex,16)));
  const res=16, layers=palettes.length*8, data=new Uint8Array(res*res*layers*4);
  function noise(seed){let n=seed|0;return ()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};}
  for(let id=1;id<palettes.length;id++)for(let face=0;face<2;face++)for(let v=0;v<4;v++){
    const top=face===0, p=palettes[id],rand=noise(379*id+419*v+29*face);
    const layer=(id*2+face)*4+v,base=layer*res*res*4;
    function fill(x,y,w,h,c){
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
        const k=base+4*((i&15)+16*(j&15));data[k]=c>>>16;data[k+1]=c>>>8;data[k+2]=c;data[k+3]=255;
      }
    }
    const patches=(n,w,h,c)=>{for(let j=0;j<n;j++)fill(rand()*16|0,rand()*16|0,1+(rand()*w|0),1+(rand()*h|0),c);};
    fill(0,0,16,16,p[0]);
    if(id===1||id===2||id===19){
      if(top){
        patches(12,4,2,id===19?palettes[1][1]:p[1]);patches(10,2,1,id===19?palettes[1][3]:p[3]);
        if(id===19){
          for(let j=0;j<5;j++){const x=rand()*16|0,y=rand()*16|0;
            fill(x-1,y,3,1,p[1]);fill(x,y-1,1,3,p[1]);fill(x,y,1,1,p[2]);}
        }else{
          for(let j=0;j<4;j++){const x=rand()*16|0,y=rand()*16|0;fill(x,y,2,1,p[2]);fill(x+1,y+1,1,1,p[1]);}
        }
      }else{
        const soil=palettes[3];fill(0,0,16,16,soil[0]);patches(11,4,2,soil[1]);patches(5,3,1,soil[3]);
        for(let x=0;x<16;x+=2){const h=3+(rand()*4|0);fill(x,16-h,2,h,p[0]);fill(x,15-h,2,1,p[3]);}
        fill(0,14,16,2,id===19?palettes[1][1]:p[1]);
      }
    }else if(id===3||id===4||id===5){
      patches(8,6,3,p[1]);patches(3,3,1,p[2]);patches(4,4,2,p[3]);
      if(!top){const y=3+v;fill(1,y,5,1,p[3]);fill(5,y+1,4,1,p[3]);}
    }else if(id===6||id===7||id===17||id===20||id===21){
      patches(7,3,1,p[1]);
      if(id===7){fill(0,2,16,1,p[3]);fill(0,3,16,2,p[2]);fill(0,12,16,1,p[1]);}
      else if((id===17&&top)||id===20){fill(0,0,16,1,p[3]);fill(0,8,16,1,p[3]);fill(7+v,1,1,7,p[3]);fill(v,9,1,7,p[3]);}
      else {fill(1,13,4,1,p[1]);fill(4,12,3,1,p[1]);fill(14,4,1,3,p[1]);}
    }else if(id===8){
      if(top){for(let j=1;j<8;j+=3){fill(j,j,16-2*j,1,p[3]);fill(j,j,1,16-2*j,p[3]);fill(j,15-j,16-2*j,1,p[1]);fill(15-j,j,1,16-2*j,p[1]);}}
      else{patches(16,2,6,p[1]);patches(9,1,8,p[3]);fill(5,3,2,5,p[2]);}
    }else if(id>=9&&id<=12){
      patches(9,6,4,p[1]);patches(6,4,2,p[3]);
      for(let j=0;j<5;j++){const x=rand()*16|0,y=rand()*16|0;fill(x,y,2,1,p[2]);fill(x,y+1,1,1,p[2]);}
    }else if(id===13){
      for(let y=0;y<16;y+=4){fill(0,y,16,1,p[3]);for(let x=(y%8);x<16;x+=8){fill(x,y+1,1,3,p[1]);fill(x+1,y+2,2,1,p[2]);}}
    }else if(id===15||id===16){
      if(top){patches(5,5,1,p[1]);patches(3,2,1,p[2]);}
      else{patches(9,2,7,p[1]);patches(5,1,6,p[2]);}
    }else if(id===25||id===26){
      patches(9,5,3,p[1]);patches(4,4,2,p[0]);
      fill(0,0,1,16,p[3]);fill(1,0,1,16,p[1]);fill(2,2+v,14,1,p[3]);fill(4,3+v,7,1,p[2]);
    }else if(id===27){
      fill(0,0,16,1,p[3]);fill(0,0,1,16,p[3]);
      for(let j=-3;j<=3;j++){const w=3-Math.abs(j);fill(8-w,8+j,w*2+1,1,p[Math.abs(j)===3?2:1]);}
      fill(7,7,3,3,p[2]);fill(2,13,2,1,p[1]);
    }else if(id===28){
      patches(10,3,3,p[3]);
      for(let j=0;j<15;j++){const x=rand()*16|0,y=rand()*16|0;fill(x,y,1,3,p[1]);fill(x,y+2,2,1,p[2]);}
    }else if(id===29){
      fill(0,0,16,1,p[3]);fill(0,0,1,16,p[3]);
      for(let j=0;j<16;j++){fill(j-4,j,2,1,p[1]);fill(j-8,j,1,1,p[2]);}
    }else if(id===30){
      patches(8,1,5,p[1]);fill(1,0,1,16,p[2]);fill(14,0,1,16,p[2]);fill(3,1,11,1,p[1]);
    }else if(id===24){
      patches(12,3,2,p[1]);
      for(let j=0;j<5;j++){
        const x=rand()*16|0,y=rand()*16|0;
        fill(x,y,3,2,p[3]);fill(x,y+1,3,1,p[1]);fill(x+1,y+2,2,1,p[2]);
      }
    }else{patches(8,3,2,p[1]);fill(2,12,5,1,p[2]);fill(2,10,1,3,p[2]);}
  }
  const atlas=new T.DataArrayTexture(data,res,res,layers);
  atlas.magFilter=T.NearestFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
  atlas.generateMipmaps=true;atlas.needsUpdate=true;return atlas;
}
