// Street level for tall buildings. One order per parcel, never chosen by
// the tile or the shop nearest the camera. shop doors and row homes are
// resolved separately. The relief stays within the display's collision skin.
import {houseKey,muted,wedge} from './stonework.js';
import {districtAt} from './boroughs.js';

const banks=new Set(['wall','battery','wtc','seaport','flatiron','union']);
const towers=new Set(['yards','fifty','turtle','lincoln','murray']);
const colours=[
  // dressed stone, frame, inlay, plinth
  [0xcdbaa0,0x29373a,0xab8551,0x514e47],
  [0xa89b8a,0x392f28,0xdaaa68,0x4b453f],
  [0x958574,0x1f3134,0xdbb474,0x3e3b38],
  [0xdbc9ab,0x3f3732,0x9e753f,0x695950],
  [0x625d57,0x191d25,0xb99e6d,0x272830],
  [0x384349,0x1e2527,0xa7aa9f,0x1c252b],
  [0x48565b,0x1f272f,0xceac7a,0x28292b],
  [0x837965,0x171923,0xebd59a,0x39383b],
];

export function courtStyle(b,district){
  if(b.lm!=null||b.wtc||b.ts||b.cr||b.m||b.nr||b.h<8)return 0;
  const h=Math.max(b.h,b.t||0);
  if(h<29&&!b.terraced)return 0;
  const key=houseKey(b),st=b.st||0;
  const d=district??districtAt(b.p[0],b.p[1]).id,bank=banks.has(d);
  // Retain shopping streets, in particular low blocks and narrow terraces.
  if(!b.terraced&&key%12>=(bank?10:towers.has(d)?8:5))return 0;
  if(!bank&&!b.terraced&&h<(towers.has(d)?39:53))return 0;
  if(st===3||st===5||b.g)return 3;
  if(st===4||st===2)return (key&8)?2:3;
  return ((key>>>9)%5<(bank?3:2))?1:2;
}

function arch(g,x,y,a,r,wall,frame,gold,fine){
  // The glass mask in arcade-glass.js shares the same spring and rise.
  const n=13,t=Math.PI/n;
  for(let i=0;i<n;i++){
    const b=t*i,c=b+t,keystone=i===6;
    wedge(g,x,y,.074,0,a-.047,r-.047,.062,b,c,frame);
    wedge(g,x,y,keystone?.138:.123,.069,a+.008,r+.008,
      keystone?.22:.148,b+.002,c-.002,i%3?wall:muted(wall,.926),true);
  }
  const count=fine?8:6;
  for(let i=1;i<count;i++){
    const u=Math.PI*i/count;
    g.beam(x,y,.055,x+(a-.018)*Math.cos(u),y+(r-.022)*Math.sin(u),.026,frame);
    if(fine)g.beam(x,y,.058,x+(a-.12)*Math.cos(u),y+(r-.107)*Math.sin(u),.011,gold);
  }
  for(let i=0;i<8;i++)wedge(g,x,y,.061,0,a*.27,r*.32,.03,i*Math.PI/8,(i+1)*Math.PI/8,gold);
  g.face(x,y,.078,2*a,.087,frame);
  g.face(x,y+.021,.08,2*a,.017,gold);
}

// Process one bay module in the same frame as the upper floor. Trims never
// cross a lease line, including the ends next to a playable room.
// Consecutive windows use different furnishing and print indices. Anchor
// the sequence to the footprint edge, not to a transient draw or camera.
// At most four bays fit into a 9.6 m unit; a stride of four keeps neighbours
// distinct both on adjacent units and at the 240-variant wrap.
export function arrangement(seed,edge,unit,i){
  return ((seed>>>2)+edge*41+(unit*4+i)*7)%240;
}

export function court(B,b,w,H,order,idx,edge=0){
  const g=B.g,seed=houseKey(b),round=order===1,mullion=order===3;
  const [wall,frame,gold,plinth]=colours[(mullion?4:0)+((seed>>>11)%4)];
  const spring=round?.32:.22;
  const n=Math.max(1,Math.round(w/(round?3.82:mullion?5.24:4.66)));
  const span=w/n,side=Math.min(span*.147,mullion?.197:round?.288:.467);
  const sill=mullion?.171:round?.502:.369,crown=round?.517:mullion?.272:.656;
  const W=span-2*side,h=H-sill-crown,top=H-crown,y=sill+.5*h;
  const low=top-h*spring;
  g.face(0,H/2,.017,w,H,wall,15);
  g.box(0,sill*.5,.131,w,sill,.127,plinth,15);
  g.box(0,sill,.138,w,.061,.125,mullion?frame:wall,15);
  g.face(0,sill*.24,.134,w,.025,frame);
  g.box(0,H-.08,.129,w,.156,.122,mullion?frame:wall,15);
  g.face(0,H-.165,.038,w,.036,plinth);
  if(!mullion){
    g.box(0,top+.119,.094,w,.063,.083,wall,15);
    if(!round){
      g.face(0,top+.063,.041,w,.062,frame);
      g.face(0,top+.315,.043,w,.045,gold,1);
    }
  }
  for(let i=0;i<n;i++){
    const x=-w*.5+span*(i+.5);
    // Sub-centimetre variation in the ground module has no effect on
    // perspective. Encode the pane dimensions and enamel in vertex colour.
    const dye=(Math.round(W*16)<<16)|(Math.round(h*32)<<8)|
      arrangement(seed,edge,idx,i);
    g.face(x,y,.032,W,h,dye,251+order);
    if(round)arch(g,x,low,W/2,h*spring,wall,frame,gold,seed%3===0);
    else{
      g.box(x,low,.082,W,.072,.064,frame);
      g.face(x,low-.018,.084,W,.019,gold,1);
      if(!mullion){
        const nGrille=Math.round(W/.115);
        for(let k=0;k<nGrille;k++)
          g.face(x+W*((k+.5)/nGrille-.5),(low+top)*.5,.065,.032,top-low,frame);
        g.face(x,top-.063,.067,W,.021,gold,1);
      }
    }
    // Two lights behind the weatherproof cover share one stone pier.
    const head=round?low:top;
    const lights=mullion?Math.max(2,Math.round(W/1.61)):3;
    for(let j=0;j<=lights;j++){
      const u=x+W*(j/lights-.5),edge=!j||j===lights;
      g.box(u,sill+(head-sill)*.5,.076,edge?.072:.048,head-sill,.056,frame);
      if(!mullion)g.face(u-.012,sill+(head-sill)*.5,.079,.012,head-sill,gold,1);
    }
    if(!mullion){
      g.face(x,sill+.291,.096,W,.055,frame);
      g.face(x,sill+.314,.098,W,.012,gold,1);
    }
    for(const s of [-1,1]){
      const mid=x+s*(span-side)/2;
      g.box(mid,y,.116,side-.011,h+.031,.11,wall,15);
      if(mullion){
        g.box(mid,y,.134,.048,h,.061,frame,1);
        g.face(mid+.012,y,.138,.019,h,gold,1);
      }else{
        const cap=round?low:top-.109;
        g.box(mid,cap-.018,.13,side,.172,.052,wall,15);
        g.face(mid,cap-.082,.132,side,.028,plinth);
        for(let j=1;j<=3;j++)
          g.face(mid+s*side*(j-2)*.21,(cap+sill+.07)*.5,.119,
            .021,cap-sill-.46,muted(wall,.675));
        if(!round){
          g.box(mid,y-.132,.134,.119,1.02,.044,frame);
          g.face(mid,y-.132,.136,.064,.871,0xffdea6,2);
          for(const e of [-1,1])g.face(mid,y-.132+.39*e,.138,.103,.029,gold,1);
        }
      }
    }
  }
  B.solid('shop front',0,0,.069,w,H,.138);
  B.stats.halls=(B.stats.halls||0)+1;
}
