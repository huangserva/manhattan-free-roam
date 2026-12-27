import { M, brass, black, gold, walnut, milk, steel, charcoal, cream } from './parts.js';
import { tiles } from './prints.js';

export const goods=[0x89332b,0x1c4945,0x283044,0xd3b48d,0x69888c,0xb0643c,0xe19939,0x6e4051];
export const sides=[-1,1],PI=Math.PI;
export const surface=.964;
export const colour=(b)=>goods[Math.floor(b.t.rng()*goods.length)];

export function picture(b,x,y,z,w,h,print,trim=brass,lit=false){
  b.box(x,y,z,w+.094,h+.094,.048,trim,M.brass);
  b.box(x,y,z+.024,w+.025,h+.025,.023,black);
  b.plate(x,y,z+.041,w,h,print,lit?M.lightbox:M.print);
}
export function sidePrint(b,side,print,lit=false){
  const y=2,bias=side<0?1:-1;
  b.block(3.358*side,-2.768,.25,1.218);
  b.frame(side*3.285,y,-2.768,bias*PI/2,()=>{
    picture(b,0,0,0,1.114,1.724,print,brass,lit);
    b.tube(0,.95,-.206,0,.95,.238,.018,brass,M.brass);
    b.tube(-.412,.945,.233,.412,.945,.233,.031,gold,M.brass);
    b.box(0,.912,.228,.764,.016,.021,cream,M.neon);
  });
}
export function nameBar(b,x=0,y=3.203,z=-5.746,w=3.1){
  b.box(x,y,z,w,.491,.102,b.t.paint,M.wood);
  for(const s of sides)b.box(x,y+s*.22,z+.054,w-.076,.015,.012,gold,M.brass);
  b.plate(x,y,z+.056,w-.298,.34,tiles.mast,M.letters);
}
export function windowPair(b,height,arrange){
  for(const s of sides)b.frame(s*2.515,height,-.694,0,()=>arrange(s));
}

// A rack has a backing, end grain, apron, edge lights and a single
// walkable collision envelope. Stock is laid directly on the shelves.
function rack(b,width,levels,arrange,rail){
  const top=levels.at(-1)+.542, wood=rail===steel?M.steel:M.wood;
  b.box(0,(top+.04)*.5,-.205,width,top-.04,.064,rail===steel?black:charcoal,wood);
  b.box(0,levels[0]*.5+.016,.013,width,levels[0]-.047,.431,b.t.paint,wood);
  for(const s of sides){
    b.box((width/2-.029)*s,top*.5+.012,.028,.058,top-.016,.447,rail,wood);
    b.box((width/2-.029)*s,top*.5+.013,.251,.012,top-.054,.011,brass,M.brass);
  }
  b.box(0,top-.016,0,width,.059,.504,rail,wood);
  for(let i=0;i<levels.length;i++){
    const y=levels[i];
    b.box(0,y-.021,.016,width-.11,.042,.422,rail,wood);
    b.box(0,y-.022,.23,width-.076,.014,.018,rail===steel?steel:brass,M.brass);
    b.box(0,(levels[i+1]??top)-.061,.186,width-.16,.014,.028,cream,M.neon);
    b.frame(0,y,0,0,()=>arrange(i,width-.193));
  }
}
export function backRacks(b,arrange,rail=walnut){
  for(const s of sides){
    b.frame(2.427*s,0,-5.591,0,()=>{
      rack(b,1.847,[1.142,1.682,2.222,2.762],(i,w)=>arrange(i,w,s),rail);
    });
  }
}
export function sideRack(b,s,arrange,rail=walnut){
  b.frame(s*3.129,0,-2.764,-s*PI/2,()=>{
    rack(b,2.696,[.622,1.162,1.702,2.242],(i,w)=>arrange(i,w,s),rail);
  });
  b.block(s*3.113,-2.765,.542,2.713);
}

export function stool(b,x,z,c,tall=.574){
  b.shadow(x,.043,z,.62,.558);
  b.tube(x,.043,z,x,.087,z,.195,steel,M.steel,12,.57);
  b.tube(x,.083,z,x,tall-.062,z,.035,steel,M.steel);
  b.hoop(x,.235,z,.138,.012,steel,M.steel,12,[PI/2,0,0]);
  b.tube(x,tall-.088,z,x,tall-.053,z,.182,steel,M.steel,12,1.08);
  b.tube(x,tall-.055,z,x,tall,z,.193,c,M.cloth,12,.99);
}
export function clock(b,x,y,z,r){
  b.tube(x,y,z,x,y,z+.084,r,gold,M.brass,28);
  b.tube(x,y,z+.083,x,y,z+.099,r*.912,milk,M.paper,28);
  for(let i=0;i<12;i++){
    const a=PI*i/6;
    b.box(x+Math.sin(a)*r*.731,y+Math.cos(a)*r*.731,z+.105,
      r*.073,r*(i%3===0?.28:.135),.01,black,0,[0,0,-a]);
  }
  b.tube(x,y,z+.115,x-r*.39,y+r*.22,z+.115,r*.048,black);
  b.tube(x,y,z+.121,x+r*.223,y+.577*r,z+.121,r*.029,black);
  b.ball(x,y,z+.126,.023,.023,.022,brass,M.brass);
}

export function cup(b,x,y,z,c=milk){
  b.shadow(x,y,z,.325,.319);
  b.tube(x,y,z,x,y+.012,z,.119,c,M.porcelain,14);
  b.tube(x,y+.013,z,x,y+.111,z,.051,c,M.porcelain,12,1.31);
  b.tube(x,y+.111,z,x,y+.113,z,.059,0x592b17,M.porcelain,12);
  b.hoop(x+.066,y+.069,z,.031,.008,c,M.porcelain,9);
}
export function bottle(b,x,y,z,c,h=.295,r=.062,glass=false){
  b.shadow(x,y,z,r*3,r*3);
  const gloss=glass?M.porcelain:M.paint;
  b.tube(x,y,z,x,y+h*.672,z,r,c,gloss);
  b.tube(x,y+h*.669,z,x,y+h*.824,z,r,c,gloss,8,.47);
  b.tube(x,y+h*.82,z,x,y+h*.942,z,r*.48,c,gloss);
  b.tube(x,y+h*.891,z,x,y+h,z,r*.565,brass,M.brass);
  b.tube(x,y+h*.21,z,x,y+h*.53,z,r*1.016,milk,M.paper);
}
export function bundle(b,x,y,z,w,h,d,c){
  b.shadow(x,y,z,w*1.51,d*1.5);
  b.box(x,y+h*.5,z,w,h,d,c,M.paper);
  b.box(x,y+h*.465,z+d*.502,w*.728,h*.299,.004,milk,M.paper);
  b.box(x,y+h*.477,z+d*.514,w*.44,h*.066,.005,black,M.paper);
}

export function plant(b,x,y,z,potc=0xa85a37){
  b.shadow(x,y,z,.45,.421);
  b.tube(x,y,z,x,y+.26,z,.129,potc,M.porcelain,9,1.286);
  b.tube(x,y+.24,z,x,y+.295,z,.174,potc,M.porcelain,9);
  b.tube(x,y+.294,z,x,y+.296,z,.154,charcoal);
  for(let i=0;i<9;i++){
    const a=i*2.39996,r=.128+(i%3)*.051,h=.441+.09*(i%4);
    const dx=Math.sin(a)*r,dz=Math.cos(a)*r;
    b.tube(x,y+.276,z,x+dx,y+h,z+dz,.008,0x23482f,0,4);
    b.ball(x+dx,y+h,z+dz,.066,.165,.027,i%2?0x437649:0x285236,M.paint,6,[.696,a,0]);
  }
}

export function bell(b,x,y,z){
  b.shadow(x,y,z,.295,.28);
  b.tube(x,y,z,x,y+.037,z,.101,black,M.rubber,16);
  b.tube(x,y+.032,z,x,y+.042,z,.093,brass,M.brass,16);
  b.ball(x,y+.058,z,.083,.068,.083,gold,M.brass,14);
  b.tube(x,y+.123,z,x,y+.154,z,.008,black,M.steel);
  b.tube(x,y+.149,z,x,y+.162,z,.024,gold,M.brass,10);
}
export function priceCard(b,x,y,z){
  b.shadow(x,y,z,.41,.193);
  b.box(x,y+.015,z,.262,.03,.114,walnut,M.wood);
  b.box(x,y+.099,z,.013,.171,.015,gold,M.brass);
  b.box(x,y+.174,z,.317,.121,.021,brass,M.brass);
  b.plate(x,y+.174,z+.013,.302,.111,tiles.card);
}
