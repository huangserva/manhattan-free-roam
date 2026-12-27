import {mixSeed} from './stonework.js';

// The original curb survey and trunk positions are unchanged. All the
// planted area is inside the pre-existing guard, never on a walking line.
export function wellGarden(g,key,height){
  const pattern=mixSeed(key^0x397d1);
  const full=(pattern%11===0)?0:1+pattern%3,red=pattern%7;
  if(!full)return 0;
  const soil=(pattern&128)?0x46362b:0x382d24;
  g.top(0,.026,0,1.19,1.19,soil,251);
  // Vary the mass of the planting, leaving a bare area around the bark.
  let count=0;
  for(let side=0;side<4;side++){
    const s=mixSeed(key+side*23571);
    if(full===1&&side%2===(pattern&1))continue;
    const ux=[1,0,-1,0][side],uz=[0,1,0,-1][side];
    for(let i=0;i<4;i++){
      const k=mixSeed(s+i*1933);
      if(full===2&&k%8<2)continue;
      const d=.43+(k%7)*.007,t=(i-1.5)*.237+((k>>>13)%11-5)*.008;
      const x=ux*t-uz*d,z=uz*t+ux*d;
      const size=(.76+((k>>>5)%35)*.01)*height;
      const w=.26+((s>>>9)%13)*.006;
      // The leaves share the living wall cutouts and seasonal response.
      for(let j=0;j<5;j++){
        const a=j*1.256637+((k>>>15)%293)*.022;
        const dx=Math.cos(a),dz=Math.sin(a),lean=.024-.028*j;
        const v=mixSeed(k+j*133),h=size*(.88-.071*j);
        const colour=((red<2?121:28)+((v>>>7)%92))<<16|((v%134)+54)<<8;
        g.quad(x-dx*w/2,.025,z-dz*w/2,dx*w,0,dz*w,-dz*lean,h,dx*lean,colour,108+v%4);
      }
      count++;
    }
  }
  return count;
}

// Alternate cast railings: a cross brace, a peaked loop or a straight
// picket with a collar. All share four corners and two continuous rails.
export function hoop(g,key,h,arm,ink,cap){
  const design=(key>>>9)%3;
  const depth=arm+.012;
  if(!design){
    for(let i=-2;i<=2;i++){
      const t=i*.255;
      g.beam(t-.106,.134,depth,t,h,.016,ink);
      g.beam(t,h,depth,t+.106,.134,.016,ink);
    }
  }else if(design===1){
    for(let i=-3;i<=3;i++){
      const t=i*.179;
      g.box(t,(h+.108)*.5,depth,.021,h-.108,.021,ink,0,true);
      g.box(t,h-.006,depth+.006,.034,.029,.034,cap,0,true);
    }
  }else{
    for(let i=-1;i<=1;i++){
      const t=i*.44;
      g.beam(t-.201,.121,depth,t+.201,h-.065,.02,ink);
      g.beam(t-.201,h-.065,depth-.018,t+.201,.121,.02,ink);
      g.box(t,(.121+h-.065)*.5,depth+.008,.052,.052,.048,cap,0,true);
    }
  }
}
