import { M, brass, gold, black, walnut, milk, charcoal, steel, cream } from './parts.js';
import { tiles } from './prints.js';
import { PI, picture, nameBar, sidePrint, backRacks, sideRack, sides, windowPair,
  surface, colour, priceCard, bell } from './fixtures.js';

function library(b,i,w){
  const n=Math.floor(w/.093),pitch=w/n;
  for(let k=0;k<n;k++){
    const x=(k+.5)*pitch-w*.5;
    const h=.24+b.t.rng()*.203,depth=.197+b.t.rng()*.087;
    b.box(x,h*.5,0,pitch-.007,h,depth,colour(b),M.cloth);
    b.box(x,h*.65,depth*.5,pitch*.76,.037,.006,k%3?milk:gold,M.paper);
    b.box(x,.051,depth*.5,pitch*.93,.013,.006,brass,M.brass);
  }
}
function readingLamp(b){
  b.shadow(0,0,0,.442,.344);
  b.tube(0,0,0,0,.051,0,.119,brass,M.brass,16,.68);
  b.tube(0,.04,0,0,.369,0,.019,gold,M.brass);
  b.tube(-.193,.414,0,.192,.414,0,.086,0x0d6852,M.porcelain,16);
  b.tube(-.155,.365,0,.155,.365,0,.064,cream,M.bulb,12);
  for(const s of sides){
    b.tube(0,.31,0,.184*s,.396,0,.012,brass,M.brass);
    b.ball(s*.188,.414,0,.026,.037,.037,gold,M.brass);
  }
}
function stack(b,n){
  b.shadow(0,0,0,.632,.552);
  for(let i=0;i<n;i++){
    const h=.053,z=.082*b.t.rng()-.041, rot=(b.t.rng()-.5)*.32;
    b.box(0,h*(i+.5),z,.348,h,.247,colour(b),M.cloth,rot);
    b.box(.01,h*(i+.5),z,.336,.036,.254,milk,M.paper,rot);
  }
}
export function books(b,h){
  const shelve=(i,w)=>library(b,i,w);
  backRacks(b,shelve);sideRack(b,-1,shelve);sideRack(b,1,shelve);
  for(const s of sides)picture(b,s*.631,2.024,-5.751,1.026,1.576,s>0?tiles.second:tiles.artwork,brass);
  nameBar(b,0,3.28,-5.649,2.693);
  b.frame(-2.402,.044,-2.742,PI/2,()=>{
    for(const s of sides)b.tube(s*.273,0,.113,s*.273,2.842,-.407,.027,walnut,M.wood);
    for(let k=0;k<9;k++){
      const y=.221+k*.308;
      b.box(0,y,.113-.183*y,.561,.038,.109,walnut,M.wood);
      b.box(0,y-.012,.167-.183*y,.539,.031,.014,brass,M.brass);
    }
  });
  b.block(-2.508,-2.741,.582,.641);
  for(const s of sides){
    b.frame(s*1.047,surface,-4.624,-s*.11,()=>readingLamp(b));
    b.frame(s*2.197,surface,-4.657,0,()=>stack(b,7));
  }
  b.frame(-.592,surface,-4.644,0,()=>stack(b,4));
  bell(b,.474,surface,-4.448);
  // An open volume with slightly raised fore edges.
  b.shadow(0,surface,-4.61,.715,.528);
  for(const s of sides){
    for(const [y,c,w] of [[0,0x712e2a,.273],[.024,milk,.255]]){
      b.box(s*.136,surface+.047+y,-4.622,w,.028,.336,c,M.paper,[0,0,.145*s]);
    }
    for(let i=0;i<12;i++){
      b.box(s*.136,surface+.087,-4.726+i*.021,.166,.002,.003,0x7c694e,M.paper,[0,0,.145*s]);
    }
  }
  windowPair(b,h,s=>{
    b.frame(.36*s,0,.078,0,()=>stack(b,8));
    b.frame(-.287*s,0,.01,0,()=>readingLamp(b),1.441);
    b.box(0,.608,-.369,1.432,1.218,.094,b.t.paint,M.wood);
    picture(b,0,.604,-.312,.644,.993,s>0?tiles.second:tiles.artwork);
  });
}

function vinyl(b,x,y,z,r,col){
  b.tube(x,y,z,x,y,z+.018,r,0x18171e,M.porcelain,28);
  for(const k of [.52,.771,.949])b.hoop(x,y,z+.019,k*r,.004,0x383039,M.steel,24);
  b.tube(x,y,z+.019,x,y,z+.024,r*.305,col,M.paper,24);
  b.tube(x,y,z+.024,x,y,z+.026,r*.094,milk,M.paper,10);
}
function turntable(b){
  b.shadow(0,0,0,.681,.584);
  b.box(0,.044,0,.536,.089,.411,0x33363c,M.steel);
  b.tube(-.049,.089,0,-.049,.118,0,.19,steel,M.steel,28);
  b.frame(-.049,.118,0,0,()=>{
    b.tube(0,0,0,0,.013,0,.174,black,M.porcelain,28);
    b.hoop(0,.013,0,.136,.003,0x3a3b3d,M.steel,24,[PI/2,0,0]);
    b.tube(0,.013,0,0,.017,0,.048,0xd54b22,M.paper,16);
    b.tube(0,.017,0,0,.035,0,.006,steel,M.steel,6);
  });
  b.tube(.213,.087,-.11,.213,.17,-.11,.041,steel,M.steel,12);
  b.tube(.213,.171,-.11,.139,.169,.055,.009,steel,M.steel);
  b.tube(.139,.169,.055,.058,.146,.092,.009,steel,M.steel);
  b.box(.063,.141,.092,.028,.025,.023,black);
  b.box(.201,.095,.114,.041,.011,.042,b.t.accent,M.neon);
}
function speaker(b,w,h){
  b.shadow(0,0,0,w*1.47,w*1.25);
  b.box(0,h*.5,0,w,h,w*.75,walnut,M.wood);
  b.box(0,h*.5,w*.38,w*.913,h*.944,.027,black,M.grill);
  for(const k of [0,1]){
    const y=h*(k?.761:.324),r=w*(k?.176:.355);
    b.tube(0,y,w*.39,0,y,w*.458,r,k?black:0xb1975a,M.paint,20,.653);
    b.hoop(0,y,w*.417,r,.016,steel,M.steel,18);
    b.ball(0,y,w*.457,r*.391,r*.391,r*.16,black,M.rubber,12);
  }
}
function crate(b,i,w){
  const n=Math.floor(w/.406);
  for(let j=0;j<n;j++){
    const x=(j+.5)*w/n-w*.5;
    for(let k=0;k<3;k++){
      const z=k*.065-.094;
      b.box(x,.221-k*.019,z,.342,.334,.029,colour(b),M.paper);
    }
    b.plate(x,.184,.053,.324,.325,(i+j)%2===0?tiles.square:tiles.sleeve);
  }
}
export function records(b,h){
  nameBar(b,0,3.241,-5.654,2.768);
  vinyl(b,0,2.011,-5.688,.888,b.t.accent);
  backRacks(b,(i,w)=>crate(b,i,w),black);
  sidePrint(b,-1,tiles.menu);sideRack(b,1,(i,w)=>crate(b,i,w),black);
  for(const s of sides){
    b.frame(.627*s,surface,-4.626,0,()=>turntable(b),1.249);
    b.frame(s*1.562,surface,-4.637,-.194*s,()=>speaker(b,.53,.89));
    b.frame(-2.547,.043,-2.728+.605*s,PI/2,()=>speaker(b,.926,1.57));
    b.block(-2.493,-2.728+.605*s,.897,1.019);
  }
  b.shadow(0,surface,-4.605,.466,.619);
  b.box(0,1.016,-4.602,.371,.104,.534,black,M.steel);
  for(let i=-2;i<=2;i++){
    for(let j=0;j<4;j++){
      const x=i*.063,z=-4.802+j*.051;
      b.tube(x,1.066,z,x,1.113,z,.017,i===1?b.t.accent:steel,M.steel);
      b.box(x,1.072,-4.451,.011,.01,.133,0x441e15);
    }
    b.box(i*.063,1.084,-4.488+.06*b.t.rng(),.046,.026,.017,milk,M.porcelain);
  }
  windowPair(b,h,s=>{
    b.frame(-s*.327,0,-.092,0,()=>speaker(b,.481,.871));
    b.frame(s*.353,0,.061,0,()=>turntable(b),1.219);
    b.box(s*.344,.387,-.316,.563,.621,.055,black,M.steel);
    vinyl(b,s*.344,.443,-.271,.237,b.t.accent);
  });
}

function sculpture(b,i){
  b.shadow(0,0,0,.641,.547);
  b.tube(0,0,0,0,.085,0,.236,black,M.terrazzo,24);
  for(let k=0;k<3;k++){
    const y=.336+k*.199,a=.943*k+.345*i;
    b.hoop(0,y,0,.251,.025,[gold,0xb34332,0x226565][(i+k)%3],M.brass,26,[.373,a,.19]);
  }
  b.tube(0,.07,0,0,.758,0,.012,brass,M.brass);
  b.ball(0,.507,0,.124,.124,.124,0xbe4627,M.porcelain,16);
}
export function gallery(b,h){
  const prints=[tiles.artwork,tiles.sleeve,tiles.second];
  for(let i=0;i<3;i++){
    const x=(i-1)*1.891,print=prints[i];
    picture(b,x,2.131,-5.792,1.408,i===1?1.412:2.162,print,black);
    b.box(x+.687,1.05,-5.712,.182,.084,.017,milk,M.paper);
  }
  for(const s of sides){
    sidePrint(b,s,s===1?tiles.artwork:tiles.second);
    b.box(s*2.501,.546,-2.844,.961,1.013,.936,milk,M.stone);
    b.block(s*2.501,-2.844,.987,.961);
    b.frame(s*2.501,1.057,-2.844,0,()=>sculpture(b,s+1),1.716);
  }
  windowPair(b,h,s=>{
    b.frame(0,0,0,0,()=>sculpture(b,s===-1?2:1),1.291);
    priceCard(b,s*.522,0,.214);
  });
  b.frame(-.646,surface,-4.641,0,()=>sculpture(b,0),.746);
  for(let i=0;i<4;i++)b.box(.437,surface+.056*i+.028,-4.65,.448,.055,.261,colour(b),M.paper,i*.056);
  priceCard(b,.114,surface,-4.438);
}

function curtain(b,x,y,z,height,w){
  for(let k=0;k<9;k++){
    const tx=(k-4)*w/9;
    b.tube(x+tx,y,z,x+tx*.903,y+height,z,w*.087,k%2?0x781827:0x97293a,M.cloth,8);
  }
  b.box(x,y+height*.487,z+w*.072,w,.101,.039,gold,M.brass);
  b.tube(x-w*.5,y+height,z,x+w*.5,y+height,z,.134,0x941c2d,M.cloth,12);
}
function stanchions(b,s){
  const x=2.383*s;
  for(const z of [-3.788,-2.758,-1.726]){
    b.shadow(x,.044,z,.457,.448);
    b.tube(x,.044,z,x,.113,z,.183,brass,M.brass,12,.46);
    b.tube(x,.113,z,x,1.026,z,.027,brass,M.brass);
    b.ball(x,1.025,z,.077,.077,.077,brass,M.brass);
    if(z< -1.75)for(let i=0;i<8;i++){
      const height=k=>.916-.198*Math.sin(k*PI/8);
      b.tube(x,height(i),z+i*.129,x,height(i+1),z+(i+1)*.129,.034,0xc5363b,M.cloth);
    }
  }
  b.block(x,-2.75,.397,2.481);
}
export function theatre(b,h){
  nameBar(b,0,3.321,-5.519,3.218);
  for(const s of sides){
    curtain(b,s*2.933,.844,-5.481,2.688,.957);
    sidePrint(b,s,s>0?tiles.artwork:tiles.second,true);
    stanchions(b,s);
    picture(b,s*1.812,1.988,-5.741,.818,1.325,s>0?tiles.second:tiles.artwork,brass,true);
    for(const k of [1.155,2.413]){
      b.tube(k*s,surface,-4.736,k*s,3.383,-4.736,.028,brass,M.brass,10);
      b.box(k*s,3.259,-4.736,.083,.084,.069,gold,M.brass);
    }
  }
  clockOrStar(b);
  windowPair(b,h,s=>{
    b.box(0,.751,-.245,1.46,1.504,.116,b.t.paint,M.wood);
    picture(b,0,.735,-.161,.792,1.27,s>0?tiles.second:tiles.artwork,gold,true);
    for(const d of sides){
      curtain(b,d*.605,.004,-.094,1.463,.311);
      for(let i=0;i<10;i++)b.ball(d*.411,.075+i*.148,.014,.024,.024,.024,cream,M.bulb,6);
    }
  });
  priceCard(b,-.526,surface,-4.428);
  bell(b,.554,surface,-4.442);
  for(let i=0;i<5;i++){
    b.box(-.022,surface+.018*i+.009,-4.583,.297,.018,.135,milk,M.paper,.046*i);
    b.box(.086,surface+.018*i+.011,-4.581,.027,.018,.136,0x9b3141,M.paper,.046*i);
  }
}
function clockOrStar(b){
  picture(b,0,2.069,-5.738,1.464,1.551,tiles.menu,black,true);
  for(const s of sides){
    b.box(s*.913,2.072,-5.601,.161,1.815,.131,brass,M.brass);
    for(let i=0;i<11;i++)b.ball(s*.913,1.301+i*.151,-5.517,.052,.052,.052,cream,M.bulb,7);
  }
}
