import { M, brass, gold, steel, walnut, milk, charcoal, black, glass } from './parts.js';
import { tiles } from './prints.js';
import { PI, picture, nameBar, sidePrint, sideRack, backRacks, sides, windowPair,
  surface, bundle, bottle, plant, priceCard, bell, colour } from './fixtures.js';

function flowers(b,col){
  b.shadow(0,0,0,.47,.44);
  b.tube(0,0,0,0,.342,0,.119,0x63706d,M.steel,10,1.33);
  b.tube(0,.301,0,0,.357,0,.166,brass,M.brass,10);
  b.tube(0,.353,0,0,.361,0,.146,charcoal,M.paint,10);
  const spin=b.t.rng()*PI;
  for(let i=0;i<7;i++){
    const a=spin+i*2.39996, c=Math.cos(a),s=Math.sin(a),r=.061+i*.025;
    const x=r*c,z=r*s,y=.962-i*.057+.106*b.t.rng();
    b.tube(0,.286,0,x,y,z,.013,0x205431,0,4);
    b.leaf(x+.03*c,y-.106,z+.03*s,.073,.172,.037,i%2?0x295e33:0x518248,[.69,1.57-a,.11]);
    const petal=i%3?col:0xffe7af;
    for(let j=0;j<5;j++){
      const t=j*PI/2.5;
      b.leaf(x+.048*Math.cos(t),y+.052,z+.048*Math.sin(t),.05,.081,.035,petal,[.656,1.57-t,0]);
    }
    b.ball(x,y+.106,z,.039,.039,.04,0xffb545,M.paint,5);
  }
}
function wateringCan(b){
  b.shadow(0,0,0,.44,.411);
  b.tube(0,0,0,0,.237,0,.139,0x38716b,M.steel,12,.85);
  b.tube(.073,.053,0,.36,.33,0,.043,0x38716b,M.steel,8,.42);
  b.tube(.352,.32,0,.392,.361,0,.023,gold,M.brass,8,2.73);
  b.hoop(-.164,.134,0,.116,.018,0x38716b,M.steel,12);
  b.hoop(0,.24,0,.132,.014,gold,M.brass,12,0,PI);
}
export function florist(b,h){
  const colors=[0xc33e55,0xff9674,0xf2b6c3,0xad70c2];
  nameBar(b,0,3.15,-5.664,2.73);
  picture(b,0,2.064,-5.717,1.231,1.484,tiles.second,walnut);
  for(const s of sides){
    sidePrint(b,s,s===-1?tiles.artwork:tiles.menu);
    b.box(s*2.673,.352,-2.726,1.326,.608,2.461,walnut,M.wood);
    b.box(s*2.673,.656,-2.726,1.342,.073,2.517,b.t.paint,M.wood);
    b.block(s*2.687,-2.716,1.38,2.578);
    for(let i=-1;i<=1;i++){
      b.frame(2.49*s,.693,-2.752+i*.763,0,()=>flowers(b,colors[(i+s+3)%4]));
      plant(b,3.044*s,.693,-2.726+i*.756,b.t.paint);
      const x=s*(2.33+.708*i),z=-5.522;
      b.box(x,1.198,z,.701,.074,.538,walnut,M.wood);
      b.frame(x,1.235,z,0,()=>flowers(b,colors[i+1]));
      b.frame(x,2.423,z,0,()=>plant(b,0,0,0),.917);
      b.box(x,2.391,z,.701,.064,.546,walnut,M.wood);
      b.tube(x,1.234,z-.242,x,2.365,z-.242,.013,brass,M.brass);
    }
    for(const z of [-1.68,-3.584]){
      const x=2.94*s;
      b.tube(x,3.14,z,x,4.056,z,.014,brass,M.brass);
      b.tube(x,2.789,z,x,3.131,z,.256,walnut,M.wood,12,.89);
      for(let i=0;i<15;i++){
        const a=.41888*i;
        b.leaf(x+.278*Math.cos(a),2.839+.16*b.t.rng(),z+.278*Math.sin(a),.097,.217,.039,0x396e40,[-.58,1.57-a,.109]);
      }
    }
  }
  windowPair(b,h,s=>{
    for(const k of [-1,1])b.frame(.336*k,0,.068,0,()=>flowers(b,colors[(k+s+3)%4]),1.184);
  });
  for(const s of sides){
    b.frame(s*1.177,surface,-4.655,0,()=>flowers(b,colors[s+1]));
    b.frame(s*2.468,surface,-4.65,.32*s,()=>plant(b,0,0,0),1.1);
  }
  b.frame(-.337,surface,-4.589,.125,()=>wateringCan(b));
  priceCard(b,.367,surface,-4.441);
}
function cross(b,x,y,z,s){
  b.box(x,y,z,.291*s,.891*s,.068,0x6ed7b2,M.neon);
  b.box(x,y,z,.891*s,.291*s,.06,0x6ed7b2,M.neon);
}
function balance(b){
  b.shadow(0,0,0,.92,.291);
  b.box(0,.032,0,.733,.062,.174,walnut,M.wood);
  b.tube(0,.063,0,0,.109,0,.118,brass,M.brass,12,.45);
  b.tube(0,.109,0,0,.621,0,.018,brass,M.brass);
  b.ball(0,.633,0,.041,.041,.041,gold,M.brass);
  b.tube(-.417,.559,0,.417,.615,0,.018,brass,M.brass);
  for(const s of sides){
    const x=s*.384,y=.587+s*.026;
    for(let k=0;k<3;k++)b.tube(x,y,0,x+.14*Math.cos(k*PI/1.5),y-.32,.141*Math.sin(k*PI/1.5),.005,steel,M.steel,4);
    b.tube(x,y-.392,0,x,y-.32,0,.066,gold,M.brass,14,2.21);
    if(s<0)b.tube(x,y-.317,0,x,y-.235,0,.046,steel,M.steel,12,.803);
  }
}
function drawers(b){
  for(let j=0;j<6;j++)for(let i=0;i<5;i++){
    const x=(j-2.5)*.38,y=1.039+i*.331;
    b.box(x,y,0,.363,.316,.213,walnut,M.wood);
    b.box(x,y,.113,.145,.085,.014,brass,M.brass);
    b.box(x,y,.123,.118,.058,.01,milk,M.paper);
    b.ball(x,y-.086,.132,.026,.023,.025,brass,M.brass);
  }
}
export function pharmacy(b,h){
  const medicines=(i,w,s)=>{
    for(let j=0;j<6;j++){
      const x=(j-2.5)*w/6,h=.238+.111*Math.cos(j*1.29+i*.87);
      if((i+j)%4===0)bundle(b,x,0,0,.168,.29,.179,b.t.paint);
      else bottle(b,x,0,0,j%2?glass:0x653721,Math.max(.223,h),.068,true);
    }
  };
  backRacks(b,medicines);
  sideRack(b,-1,medicines);sidePrint(b,1,tiles.artwork);
  b.frame(0,.077,-5.712,0,()=>drawers(b));
  cross(b,0,2.962,-5.647,.828);
  for(const s of sides){
    b.frame(2.487*s,surface,-4.622,-s*.326,()=>plant(b,0,0,0));
    for(let i=0;i<3;i++)bottle(b,s*(.893+i*.171),surface,-4.675,0x733e21,.256+.048*i,.061,true);
  }
  b.frame(-.061,surface,-4.636,.028,()=>balance(b));
  priceCard(b,.691,surface,-4.438);
  windowPair(b,h,s=>{
    if(s===-1)b.frame(0,0,.055,.061,()=>balance(b),1.34);
    else{
      for(let i=-2;i<=2;i++)bottle(b,.259*i,0,.222,i%2?glass:0x724022,.34,.079,true);
      cross(b,0,.824,-.068,.815);
      b.box(0,.419,-.013,.052,.847,.044,brass,M.brass);
    }
  });
}

const red=0xb82b29,blue=0x20496e;
function train(b){
  b.shadow(0,0,0,1.54,.547);
  b.box(0,.027,0,1.34,.054,.377,walnut,M.wood);
  b.box(0,.224,0,1.22,.079,.293,red);
  for(const s of sides){
    b.box(0,.069,.133*s,1.341,.031,.036,brass,M.brass);
    for(let k=-2;k<=2;k++){
      b.tube(k*.231,.171,.11*s,k*.231,.171,.176*s,.102,black,M.rubber,12);
      b.tube(k*.231,.171,.174*s,k*.231,.171,.194*s,.067,gold,M.brass,12);
      b.tube(k*.231,.171,.192*s,k*.231,.171,.207*s,.023,red);
    }
    b.tube(-.475,.138,.213*s,.486,.138,.213*s,.014,steel,M.steel);
  }
  b.tube(-.132,.36,0,.482,.36,0,.151,blue,M.porcelain,16);
  for(let i=0;i<3;i++)b.tube(i*.227,.36,0,i*.227+.028,.36,0,.161,brass,M.brass,16);
  b.tube(.344,.452,0,.344,.69,0,.064,red,M.paint,12,1.31);
  b.tube(.344,.683,0,.344,.744,0,.102,gold,M.brass,12);
  b.box(-.362,.457,0,.366,.405,.29,b.t.paint);
  b.box(-.362,.735,0,.469,.081,.382,red);
  for(const s of sides){
    b.box(-.362,.537,.154*s,.243,.194,.023,milk,M.neon);
    b.box(-.362,.537,.175*s,.023,.198,.019,gold,M.brass);
  }
}
function rocket(b,x,y,z,r,c){
  b.shadow(x,y,z,r*2.91,r*2.71);
  b.frame(x,y,z,0,()=>{
    b.tube(0,.172,0,0,.594,0,.139,milk,M.porcelain,14);
    b.tube(0,.594,0,0,.857,0,.141,c,M.paint,14,.042);
    b.tube(0,.439,.12,0,.439,.145,.078,brass,M.brass,12);
    b.tube(0,.439,.144,0,.439,.15,.057,blue,M.porcelain,12);
    for(let i=0;i<3;i++)b.frame(0,0,0,i*PI/1.5,()=>{
      b.box(0,.162,-.138,.053,.323,.113,c,M.paint,[.446,0,0]);
    });
  },r/.139);
}
export function toys(b,h){
  backRacks(b,(i,w,s)=>{
    for(let k=-2;k<=2;k++){
      if((i+k+s)%2===0)rocket(b,k*.308,0,0,.069,colour(b));
      else bundle(b,k*.308,0,0,.226,.279,.228,colour(b));
    }
  });
  picture(b,0,2.114,-5.721,1.426,1.473,tiles.artwork,brass);
  nameBar(b,0,3.207,-5.704,2.827);
  for(const s of sides){
    sidePrint(b,s,s===-1?tiles.sleeve:tiles.second);
    const x=s*2.541;
    b.tube(x,.044,-2.774,x,.767,-2.774,.572,b.t.paint,M.wood,20,1);
    b.tube(x,.763,-2.774,x,.831,-2.774,.624,gold,M.brass,20);
    b.block(x,-2.774,1.274,1.274);
    b.frame(x,.831,-2.774,-s*PI/2,()=>train(b),.884);
    for(const k of [-1,0,1])rocket(b,s*(1.459+k*.36),surface,-4.728,.139,k===0?red:blue);
  }
  b.frame(-.065,surface,-4.616,0,()=>train(b),.883);
  bell(b,.727,surface,-4.436);
  windowPair(b,h,s=>{
    if(s===-1)b.frame(0,0,0,0,()=>train(b),1.14);
    else for(const k of [-1,0,1])rocket(b,.429*k,0,0,k===0?.215:.127,k===0?red:blue);
  });
}
