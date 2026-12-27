// Small, repeatable street surprises. They never create a passport entry.
// A fixed palette per corner keeps them recognisable on a return trip.
import {P,pair,PI,turn,ease,lift} from './kit.js';
import {curls} from './clouds.js';
const {sin,cos}=Math;

function chimney(k,c){
  k.solid(.688,1.907,.688);
  k.box(0,.123,0,.669,.246,.669,P.iron);
  for(let i=0;i<7;i++)k.rod(0,.245+i*.225,0,0,.48+i*.225,0,.259,i%2?P.cream:c,.356,.28,12);
  k.rod(0,1.81,0,0,1.92,0,.293,P.ink);
  curls(k,0,1.924,0,1.04);
}

function fountains(k,c){
  k.post(1.059,c,.17);
  k.solid(1.366,.38,1.366,.804);
  k.rod(0,.823,0,0,1.16,0,.343,P.iron,.11,.62,16,1.971);
  k.rod(0,1.162,0,0,1.185,0,.632,P.sky,.42,.44,18);
  for(let i=0;i<14;i++){
    const theta=i*turn/14;
    k.joint((at,t,a,r,b)=>{
      const f=(t*.648+i*.31)%1;
      const s=.247+r*1.623, u=f*.534;
      at(u*cos(theta),1.219+s*f*(1-f)*4,u*sin(theta),0,0,0,.38+.62*r);
    });
    k.ball(0,0,0,.068,.13,.068,i%2?P.sky:P.white,.46,.64,7);
  }
}

function vendor(k,c){
  k.plinth(c,1.089,.948,.639);
  k.solid(.91,.561,.645,1.074);
  for(const h of pair)k.rod(.297*h,1.091,0,.297*h,1.601,0,.098,P.gold,.322);
  for(let i=0;i<3;i++){
    k.joint((at,t,a,r,b)=>{
      const phase=Math.max(0,a*.75+i/3)%2;
      const f=phase%1,x=phase>1?.31-f*.62:-.31+f*.62;
      at(x,1.738+4*f*(1-f)*r*(1.32+.163*i),sin(i*turn/3)*.192,0,0,t*4,.28+.72*r);
    });
    k.ball(0,0,0,.159,.159,.159,[P.orange,P.teal,P.pink][i],.49,.41,8);
    k.coin(0,0,.126,.065,.056,P.cream,.52);
  }
}

function barber(k,c){
  k.post(1.16,P.iron,.104);
  k.solid(.539,1.786,.539,1.109);
  for(const y of [1.109,2.654])k.ball(0,y,0,.297,.208,.297,P.gold,.51,.68,10);
  k.joint((at,t,a,r,b)=>at(0,1.201,0,turn*4*ease(a/4.436)+t*.283));
  k.rod(0,0,0,0,1.363,0,.206,P.cream,.54,.43,12);
  for(let i=0;i<26;i++){
    for(const s of pair){
      const a=turn*i/12,b=turn*(i+1)/12;
      k.rod(.194*s*cos(a),i*.051,.194*s*sin(a),.194*s*cos(b),
            (i+1)*.051,.194*s*sin(b),.072,s<0?c:P.blue,.409,.56,6);
    }
  }
}

function bunting(k,c){
  k.post(3.141);
  k.rod(-.802,3.045,0,.802,3.045,0,.043,P.iron);
  k.solid(1.641,.928,.6,2.171);
  for(let i=-1;i<=1;i++){
    k.joint((at,t,a,r,b)=>{
      const f=lift(a,(i+1)*.125,.519,3.78);
      at(i*.508,3.054,0,-.26+.28*sin(t*3+i)*r,0,.18*sin(t*4+i)*r,1,.164+f*.835,1);
    });
    k.box(0,-.307,0,.433,.626,.069,i?c:P.cream,.52);
    k.tri([-.211,-.602,0],[.211,-.602,0],[0,-.812,0],i?c:P.cream,.52);
    k.coin(0,-.348,0,.12,.081,i?P.lemon:c,.47);
  }
}

function parcels(k,c){
  k.plinth(c,1.29,.953,.712);
  for(let i=0;i<7;i++){
    k.joint((at,t,a,r,b)=>{
      const f=ease((a-.16*i)/3.41),u=sin(f*PI);
      at(.614*u*sin(t*2+i),1.269+u*(1.813+.187*i),1.137*u*cos(i),
         f*9,i,t*.62,ease(u*3));
    });
    k.box(0,0,0,.411,.283,.026,i%2?P.white:P.sky,.65);
    for(const s of pair)k.rod(s*.191,.126,0,0,-.044,0,.021,c,.43,.14,5);
    k.coin(0,-.039,0,.048,.053,P.red,.55);
  }
}

function canopy(k,c){
  k.post(2.91,P.iron,.047);
  k.solid(1.702,.75,1.702,2.164);
  k.joint((at,t,a,r,b)=>at(0,2.859,0,0,t*.144+turn*ease(a/4.783),0,.26+.734*r,1,.26+.734*r));
  for(let i=0;i<12;i++){
    const u=turn*i/12,v=turn*(i+1)/12;
    k.tri([0,0,0],[.841*cos(u),-.407,.841*sin(u)],[.841*cos(v),-.407,.841*sin(v)],i%2?P.white:c,.45);
    k.rod(0,0,0,.84*cos(u),-.419,.84*sin(u),.022,P.gold,.23,.38,5);
  }
  k.ball(0,.05,0,.097,.122,.097,P.lemon,.41);
}

function spinner(k,c){
  k.post(2.376);
  k.solid(1.518,1.562,.426,1.597);
  k.joint((at,t,a,r,b)=>at(0,2.391,.106,0,0,turn*2.93*ease(a/4.52)+t*.274));
  for(let j=0;j<8;j++){
    const p=j*PI/4;
    const x=.637*cos(p),y=.637*sin(p);
    k.rod(0,0,0,x,y,0,.044,P.gold,.35);
    k.coin(x,y,0,.13,.14,j%2?c:P.cream,.61,.52,10);
  }
  k.coin(0,0,.04,.223,.181,c,.51);
}
export const casual=[chimney,fountains,vendor,barber,bunting,parcels,canopy,spinner];
export const colors=[P.orange,P.green,P.red,P.pink,P.teal,P.blue,P.gold,P.ruby];
