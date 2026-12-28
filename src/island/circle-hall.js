// The glass façade is the front of a small, walkable public hall.
// The tinted upper levels carry the exposed escalators and cable stays.
import {cableNet} from './circle-glass.js';
import {Kit} from './icons-kit.js';

const frame=0x40535b,silver=0xcbdbde,rim=0x939d9e,ink=0x26353d,
  face=0x77634e,gold=0xebbc6c,lamp=0xffdda0,oak=0x68442b;
function flight(k,x){
  const y=5.83,rise=y/35;
  const front=-3.96,back=-15.86;
  k.box(x,.106,-9.85,2.61,.206,12,ink);
  k.panel([[x-1.1,.195,front],[x+1.1,.195,front],[x+1.1,y,back],[x-1.1,y,back]],0x363c3d,.09,.35);
  for(let j=0;j<35;j++){
    const z=front-(j+.5)*.34;
    k.box(x,(j+.5)*rise+.045,z,2.056,rise+.076,.35,0x526165,.052,.46);
    k.box(x,(j+1)*rise+.086,z+.145,2.04,.013,.034,gold,.27,.33);
  }
  for(const i of [-1,1]){
    const a=x+i*1.2;
    k.panel([[a,0,front+.03],[a,1.03,front+.03],[a,y+1.04,back],[a,0,back]],ink,.11,.41);
    k.close(()=>{
      for(let j=0;j<15;j++){
        const z=front-.78*(j+.5),h=(front-z)*.49+.85;
        k.box(a,.515*h,z,.028,h,.721,j%2?frame:0x343d43,.15,.42);
        k.box(a,.362,z,.04,.025,.748,gold,.372,.43);
        k.box(a,h-.105,z,.046,.067,.669,silver,.42,.48);
      }
      k.box(a,.186,-9.954,.082,.221,11.28,frame,.192,.368);
      k.box(a,.154,-9.96,.095,.028,11.26,lamp,.828,.19);
    });
    for(const off of [.38,.97,1.091]){
      k.pipe([a,off,front],[a,y+off,back],off>1?.087:.034,off>1?frame:lamp,off>1?.1:1,.53,6);
    }
    k.round(a,0,front,.104,1.08,silver,.16,.33,8);
  }
}
function net(k,w){
  for(let i=-5;i<=5;i++){
    const x=w*i/11;
    const low=Math.abs(i)>1?0:4.12;
    k.box(x,(low+32.6)*.5,.009,.056,32.6-low,.108,frame,.032,.65);
    k.box(x,(low+32.6)*.5,-.273,.02,32.6-low,.018,silver,.17,.36);
    for(let j=0;j<12;j++)
      k.box(x,4.16+j*2.35,-.085,.123,.123,.46,rim,.1,.49);
  }
  for(let i=0;i<=12;i++){
    const h=4.16+i*2.35;
    k.box(0,h,.058,w,.041,.06,frame,.041,.48);
    k.box(0,h-.054,-.32,w,.016,.021,silver,.16,.46);
  }
  for(const a of [-1,1]){
    k.box(a*2.52,2,0,.156,4,.23,silver,.16,.65);
    k.box(a*(w/2-.21),16.2,.093,.45,32.4,1.2,rim,.13,.43);
    const x=a*(w/4+1.25);
    k.box(x,1.11,.082,w/2-2.52,.13,.085,frame);
    k.box(x,.14,0,w/2-2.52,.28,.33,rim,.05,.31);
    k.box(x,2.84,.115,w/2-2.52,.066,.126,gold,.34,.27);
    for(let i=0;i<5;i++)k.box(a*(3.51+2.134*i),1.41,.099,.33,.024,.013,lamp,.31);
  }
  // The 5 m clear opening under the awning matches the collision outline.
  k.box(0,4.59,.84,w-.8,.81,2.77,frame,.08,.31);
  k.box(0,4.166,.88,w-.64,.068,2.84,lamp,1.41,.06);
  k.box(0,4.7,2.204,w-.64,.58,.12,ink,.06,.28);
  k.label(0,4.74,2.285,15.51,.563,'T H E   C I R C L E    /    B R O A D W A Y','#ffecc0','#18262b');
  for(let i=-3;i<=3;i++){
    const x=i*3.85;
    k.pipe([x,4.92,2.175],[x,8.856,0],.041,silver,.16,.76,7);
    k.box(x,4.4,2.236,.084,.16,.18,rim,.166,.59);
  }
}
function hall(k,span){
  const w=span.w, half=w*.5;
  // Central hall is tall and clear. Horizontal landings are set away from
  // the street; seen from below they reflect a row of suspended lights.
  k.box(0,16.65,-17.12,w+.16,33.48,.59,0x384754,.27);
  k.box(0,32.51,-8.41,w+.65,.26,17,frame,.11,.29);
  k.box(0,34.04,-8.51,w+.17,2.08,17.06,rim,.24,.37);
  for(let j=0;j<7;j++)k.box(0,32.326,-1.4-2.39*j,w-.4,.054,.28,j%2?gold:silver,1.21,.24);
  for(const s of [-1,1]){
    k.box(s*(half-.81),16.31,-8.39,1.64,32.8,16.86,face,.29,.063);
    k.box(s*11.82,16.15,-8.58,.232,32.5,16.983,ink,.203,.127);
    k.close(()=>{
      flight(k,s*7.6);
      k.box(s*11.423,.29,-8.94,.704,.53,10.99,oak,.34);
      for(let i=0;i<5;i++){
        k.box(s*11.448,.578,-13.314+i*2.186,.75,.092,2.12,face,.39,.11);
        k.box(s*11.62,1.28,-13.314+i*2.186,.136,1.37,1.72,0xcda873,.24,.12);
      }
      k.box(s*12.26,1.567,-1.887,.66,3.12,2.86,lamp,.59);
    });
    for(let level=0;level<5;level++){
      const y=5.9+level*5.27;
      k.box(s*10.38,y,-8.532,3.616,.526,16.22,silver,.385,.29);
      k.box(s*8.52,y,-8.52,.167,.173,16.119,lamp,.88,.21);
      k.box(s*8.47,y+1.35,-8.48,.085,.087,16,silver,.37,.4);
      for(let j=0;j<=8;j++)k.box(s*8.53,y+.64,-.54-j*1.975,.081,1.32,.081,rim,.19,.376);
      for(let j=0;j<5;j++){
        const z=-2.06-3.06*j;
        k.box(s*11.557,y+2.69,z,.24,4.32,2.755,0x886947,.61,.091);
        k.box(s*11.405,y+3.36,z,.08,.177,2.916,light(level),.839,.13);
        k.box(s*11.384,y+2.19,z,.096,1.88,2.486,0x293b3f,.236,.215);
        k.box(s*11.32,y+2.19,z,.105,2.02,.142,rim,.252,.34);
        k.box(s*11.38,y+1.21,z,.114,.16,2.694,frame,.141,.31);
      }
    }
  }
  for(let level=0;level<=5;level++){
    const y=level?5.9+(level-1)*5.27:0;
    const wide=level===1?11.98:22.68;
    if(level){
      k.box(0,y,-15.76,wide,.471,2.258,rim,.26,.32);
      k.box(0,y-.182,-14.62,wide,.084,.107,lamp,1.63,.07);
      k.box(0,y+1.4,-14.62,wide,.095,.16,silver,.35,.4);
      for(let j=-8;j<=8;j++)k.box(j*(wide/16-.012),y+.76,-14.62,.065,1.17,.089,rim,.293,.31);
    }
    for(let i=-4;i<=4;i++){
      const x=i*2.52;
      k.box(x,y+2.68,-16.838,2.4,4.383,.16,0x293944,.07,11);
      k.box(x,y+4.52,-16.712,2.43,.086,.15,lamp,1.785,.13);
      k.box(x,y+3.415,-16.63,2.48,.092,.21,frame,.063,.52);
      k.box(x-1.22,y+2.67,-16.61,.119,4.82,.17,rim,.26,.44);
    }
  }
  k.close(()=>{
    net(k,w);
    // Offset the tile joints from the stair base and the glazed portal.
    k.box(0,.006,-8.44,23.78,.012,16.91,0xc5b79c,.31,.24);
    for(let i=-9;i<=9;i++)k.box(i*1.215,.014,-8.44,.024,.003,16.88,frame,.084);
    for(let i=1;i<=13;i++)k.box(0,.0146,-i*1.212,23.6,.003,.024,frame,.084);
    for(let i=-2;i<=2;i++)k.box(i*1.215,.017,-8.44,.037,.005,16.88,0xf7cc7c,.68,.22);
  });
}
const light=i=>[0xe1c490,0xd3ddde,0xffd58d,0xeecf99,0xfff9de][i];

// Cut from two shallow brass pyramids, each star has five folded faces.
// Each swivel turns about its own suspension wire.
function star(r,material){
  const k=new Kit({id:'peg',x:0,z:0,angle:0,n:'Folded lantern'},null,material,null);
  const corners=Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5,s=i%2?.448:1;
    return [r*s*Math.sin(a),r*s*Math.cos(a),0];
  });
  for(let i=0;i<10;i++){
    const a=corners[i],b=corners[(i+1)%10];
    for(const s of [-1,1])k.panel([a,b,[0,0,s*r*.32]],i%2?lamp:gold,i%2?1.688:.545,.215);
    k.pipe(a,b,.03*r,rim,.59,.32,4);
  }
  return k.build().root.getObjectByName('Structure');
}
export function arcade(k,span){
  const [x,z]=span.at(span.w/2);
  const lights=[];
  const suspension=[[-8.2,19.6,-6.7,1.5],[7.4,21.6,-5.4,2.12],[-5.53,13.2,-8.5,2.34],
    [5.68,11.42,-10.3,1.618],[.06,16.98,-7.16,3.01],[1.93,24.59,-8.3,1.27],[-1.81,8.165,-8.55,1.41]];
  k.at(x,z,span.angle,()=>{
    hall(k,span);
    for(const [u,h,v,r] of suspension){
      k.round(u,h,v,.029,32.41-h,frame,.22,.64,5);
      const m=star(r,k.material);
      m.name='Swivel lantern';m.position.set(...k.pos(u,h,v));
      lights.push(m);
    }
  });
  const glass=cableNet(span);
  return {glass,lights,move(t){
    for(let i=0;i<lights.length;i++)
      lights[i].rotation.y=span.angle+Math.sin(t*.36+i*1.37)*.39;
  }};
}
