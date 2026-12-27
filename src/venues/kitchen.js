import { M, brass, black, gold, walnut, milk, steel, charcoal, cream } from './parts.js';
import { tiles } from './prints.js';
import { PI, picture, clock, nameBar, sidePrint, backRacks, sides, windowPair, surface,
  stool, bundle, bottle, cup, plant, priceCard, bell } from './fixtures.js';

function booth(b,side,chrome=false){
  const x=side*2.6,z=-2.754;
  b.frame(x,.043,z,0,()=>{
    if(chrome){
      for(const dir of sides){
        b.box(0,.249,dir*.781,1.379,.472,.42,b.t.paint);
        b.box(0,.504,dir*.781,1.413,.126,.482,0xaf352d,M.cloth);
        b.ball(0,.922,dir*.963,.695,.483,.101,0xae322b,M.cloth,12);
        for(let j=-2;j<=2;j++)b.box(j*.202,.888,dir*.866,.015,.632,.02,milk,M.cloth);
      }
    }else{
      for(const dir of sides)stool(b,0,dir*.702,b.t.paint);
    }
    b.shadow(0,0,0,1.13,1.28);
    b.tube(0,0,0,0,.087,0,.347,steel,M.steel,12,.41);
    b.tube(0,.048,0,0,.756,0,.06,chrome?steel:brass,M.brass);
    b.tube(0,.754,0,0,.812,0,.438,chrome?milk:walnut,chrome?M.terrazzo:M.wood,24);
    b.hoop(0,.78,0,.433,.01,brass,M.brass,24,[PI/2,0,0]);
    cup(b,-.112,.813,-.128);cup(b,.123,.813,.17);
    if(chrome){
      bottle(b,-.214,.813,.061,0xb82c26,.216,.044);
      bottle(b,-.069,.813,.087,0xe2ab29,.197,.04);
    }else b.box(0,.823,.089,.149,.022,.073,0xccab7c,M.paper,.49);
  });
  b.block(x,z,chrome?1.435:.912,chrome?2.141:1.851);
}

function espresso(b){
  b.shadow(0,0,0,1.33,.805);
  b.box(0,.052,0,.962,.104,.548,black,M.steel);
  b.box(0,.103,.102,.861,.032,.336,steel,M.grill);
  b.box(0,.326,-.165,.921,.441,.173,b.t.paint,M.porcelain);
  for(const s of sides){
    b.box(s*.434,.322,.024,.048,.486,.428,steel,M.steel);
    b.tube(s*.222,.221,.016,s*.222,.395,.016,.048,brass,M.brass,12,1.38);
    b.tube(s*.222,.256,.015,s*.31,.261,.218,.021,black,M.rubber);
    cup(b,s*.222,.119,.039);
    b.tube(s*.352,.41,.133,s*.352,.195,.111,.012,steel,M.steel);
  }
  b.box(0,.455,0,.989,.168,.498,b.t.paint,M.porcelain);
  b.box(0,.564,0,.976,.047,.471,steel,M.steel);
  for(let i=-4;i<=4;i++)if(i!==0){
    const k=Math.abs(i)===4;
    b.tube(i*.099,.464,.248,i*.099,.464,.27,k?.046:.023,k?brass:cream,k?M.brass:M.neon);
  }
  clock(b,0,.459,.236,.078);
  for(let k=-2;k<=2;k++)cup(b,k*.18,.588,0);
}

function loaf(b,x,z,length){
  const colour=[0xbd662a,0xe1994c,0xc78a53][Math.floor(b.t.rng()*3)];
  b.ball(x,.072,z,length*.51,.076,.084,colour,M.paper,10);
  for(let i=-1;i<=1;i++)b.ball(x+i*length*.171,.138,z,.018,.011,.049,milk,M.paper,5,.43);
}

function cake(b,tall=false){
  b.shadow(0,0,0,.642,.72);
  b.tube(0,0,0,0,.053,0,.208,brass,M.brass,12,.49);
  b.tube(0,.046,0,0,.209,0,.047,brass,M.brass,12,.73);
  b.tube(0,.179,0,0,.242,0,.071,brass,M.brass,12,4.04);
  b.tube(0,.238,0,0,.262,0,.301,milk,M.porcelain,24);
  const n=tall?3:1;
  for(let i=0;i<n;i++){
    const y=.262+i*.141,r=.237-i*.055;
    b.tube(0,y,0,0,y+.131,0,r,i%2?0xf09192:0xffd8a8,M.paint,20);
    b.tube(0,y+.056,0,0,y+.073,0,r+.003,0x732e26,M.paint,20);
    b.tube(0,y+.115,0,0,y+.141,0,r+.008,milk,M.paint,20);
    const count=12-i*3;
    for(let j=0;j<count;j++){
      const a=2*PI*j/count;
      b.ball(Math.cos(a)*(r-.027),y+.153,Math.sin(a)*(r-.027),.021,.031,.022,j%2?milk:0xbd2b3c,M.porcelain,6);
    }
  }
}

function warmRack(b,i,w,s){
  for(let j=-2;j<=2;j++){
    const x=j*w/5,h=.272+.136*b.t.rng();
    if(i===2&&s<0)cup(b,x,0,0);
    else if(i%2===1)bundle(b,x,0,0,.194,h,.151,j%2?b.t.paint:0xc2945f);
    else bottle(b,x,0,.01,j%2?0x59412f:0x395043,h,.076,true);
  }
}
export function cafe(b,h){
  for(const s of sides){
    booth(b,s);
    sidePrint(b,s,s>0?tiles.second:tiles.artwork);
  }
  backRacks(b,(...args)=>warmRack(b,...args));
  picture(b,0,1.97,-5.735,1.292,1.651,tiles.menu,walnut);
  nameBar(b,0,3.243,-5.739,2.596);
  for(const s of sides){
    b.tube(s*1.037,2.683,-5.744,s*1.037,2.683,-5.192,.011,brass,M.brass);
    b.tube(s*1.037,2.468,-5.207,s*1.037,2.68,-5.207,.113,brass,M.brass,12,.44);
    b.ball(s*1.037,2.477,-5.207,.084,.093,.084,cream,M.bulb);
  }
  b.frame(-.754,surface,-4.681,.087,()=>espresso(b));
  b.frame(1.114,surface,-4.579,0,()=>cake(b));
  cup(b,.246,surface,-4.512);bell(b,-.033,surface,-4.429);priceCard(b,.592,surface,-4.466);
  for(const s of sides)plant(b,s*2.868,surface,-4.629);
  windowPair(b,h,s=>{
    if(s<0){
      b.frame(-.175,0,0,0,()=>espresso(b),1.085);
      bundle(b,.554,0,-.046,.243,.419,.247,0xc69258);
    }else{
      b.frame(.051,0,0,0,()=>cake(b,true),1.193);
      for(const d of sides)cup(b,d*.51,0,.129);
    }
  });
}

function breadShelf(b,side){
  const x=side*2.876;
  b.frame(x,0,-2.769,-side*PI/2,()=>{
    b.box(0,.36,0,2.229,.637,.696,b.t.paint,M.wood);
    for(let j=0;j<3;j++){
      const y=.742+j*.546;
      b.box(0,y-.054,0,2.316,.108,.782,walnut,M.wood);
      b.box(0,y+.046,.368,2.309,.126,.031,brass,M.brass);
      for(const s of sides)b.box(s*1.104,y+.213,0,.061,.613,.704,b.t.paint,M.wood);
      b.frame(0,y,0,0,()=>{
        for(let i=-2;i<=2;i++)for(let k=-1;k<=1;k++)loaf(b,i*.399,k*.203,.283+b.t.rng()*.103);
      });
    }
    b.box(0,2.301,0,2.343,.104,.833,b.t.paint,M.wood);
    b.box(0,2.238,.358,2.187,.039,.043,cream,M.neon);
  });
  b.block(x,-2.77,.85,2.367);
}
export function bakery(b,h){
  breadShelf(b,-1);booth(b,1);sidePrint(b,1,tiles.menu);
  backRacks(b,(i,w,s)=>{
    if(s<0&&i===1)return warmRack(b,i,w,s);
    for(const k of [-1,0,1]){
      b.frame(k*.531,0,0,0,()=>{loaf(b,0,.058,.43);loaf(b,0,-.09,.409);});
    }
  });
  for(const s of sides)picture(b,s*.644,2.038,-5.736,1.056,1.497,s===1?tiles.menu:tiles.artwork,walnut);
  nameBar(b,0,3.228,-5.719,2.726);
  for(let i=-2;i<=2;i++){
    b.frame(i*.788,surface,-4.63,0,()=>cake(b,!(i%2)));
  }
  priceCard(b,.453,surface,-4.419);bell(b,-.437,surface,-4.427);
  windowPair(b,h,s=>{
    if(s<0){
      for(const d of sides)b.frame(.362*d,0,.019,0,()=>cake(b,d===-1));
    }else{
      for(let j=0;j<3;j++){
        const y=j*.351;
        b.box(0,y+.037,0,1.48,.074,.714,b.t.paint,M.wood);
        for(const d of sides)b.box(.711*d,y+.19,0,.043,.381,.68,brass,M.brass);
        b.frame(0,y+.076,0,0,()=>{
          for(const i of [-1,0,1])for(const k of sides)loaf(b,i*.421,k*.165,.37);
        });
      }
    }
  });
}

function burger(b){
  b.shadow(0,0,0,.515,.514);
  const sesame=0xe3a14a,leaf=0x4e782b;
  b.tube(0,0,0,0,.018,0,.193,milk,M.porcelain,16);
  b.tube(0,.018,0,0,.061,0,.118,sesame,0,16);
  b.tube(0,.06,0,0,.102,0,.126,0x572f21,0,16);
  b.box(0,.106,0,.211,.013,.204,0xf7b531,0,.412);
  b.tube(0,.113,0,0,.134,0,.112,0xca3623,0,14);
  for(let k=0;k<7;k++)b.ball(.092*Math.cos(k*.897),.135,.092*Math.sin(k*.897),.044,.015,.053,leaf,0,5);
  b.ball(0,.153,0,.121,.072,.12,sesame,M.paint,12);
  for(let i=-2;i<=2;i++)b.ball(.028*i,.221-.001*i*i,.03*(i%2),.014,.004,.007,milk,M.paper,5);
}
function fries(b){
  b.shadow(0,0,0,.209,.158);
  b.box(0,.063,0,.157,.126,.092,0xb72c26,M.paper);
  b.box(0,.111,0,.161,.018,.095,milk,M.paper);
  for(let j=-3;j<=3;j++)for(const s of sides){
    const top=.174+b.t.rng()*.084;
    b.tube(.019*j,.113,s*.021,j*.026,top,s*.036,.014,0xf5ba4f,0,4);
  }
}
function shake(b){
  b.shadow(0,0,0,.144,.143);
  b.tube(0,0,0,0,.255,0,.048,[0xdc7270,0x709f85,0x986147][Math.floor(b.t.rng()*3)],M.porcelain,12,1.49);
  b.tube(0,.19,0,0,.208,0,.068,milk,M.paint,12,1.03);
  b.tube(0,.249,0,0,.268,0,.075,steel,M.steel,12);
  b.ball(0,.267,0,.07,.082,.069,milk,M.paint);
  b.ball(.012,.34,.01,.024,.021,.021,0xba1d2d,M.porcelain);
  b.tube(-.024,.272,0,-.082,.433,0,.009,0xffbc91,M.paint,6);
}
export function diner(b,h){
  for(const s of sides){booth(b,s,true);sidePrint(b,s,s>0?tiles.second:tiles.artwork);}
  for(let i=-2;i<=2;i++){
    const x=i*1.203;
    const wide=Math.abs(i)===2;
    picture(b,x,2.239,-5.757,.997,wide?.997:1.291,
      [tiles.square,tiles.artwork,tiles.menu,tiles.second,tiles.sleeve][i+2],steel,true);
    b.box(x,1.39,-5.612,1.154,.073,.461,steel,M.steel);
    for(let j=-2;j<=2;j++)cup(b,x+j*.196,1.426,-5.574,b.t.paint);
  }
  nameBar(b,0,3.342,-5.681,3.794);
  for(const s of sides){
    b.tube(s*1.944,3.35,-5.674,s*3.287,3.35,-5.674,.032,0xb8ffff,M.neon);
    b.tube(s*1.944,3.226,-5.674,s*3.287,3.226,-5.674,.017,0xf64a37,M.neon);
    bottle(b,s*1.405,surface,-4.579,0xda3924,.243,.044);
    bottle(b,s*1.55,surface,-4.579,0xdaa428,.209,.044);
  }
  for(let i=-2;i<=2;i++){
    const side=i<0?-1:1;
    if(i%2)b.frame(i*.917-.102*side,surface,-4.6,.085*i,()=>fries(b));
    else b.frame(i*.917-.134*side,surface,-4.603,.265*i,()=>burger(b));
    b.frame(i*.917+.168*side,surface,-4.618+.069*(i%2),.162*i,()=>shake(b));
  }
  windowPair(b,h,s=>{
    b.frame(s*.175,0,0,.163,()=>burger(b),2.17);
    b.frame(-s*.464,0,-.019,0,()=>shake(b),2.04);
  });
}
