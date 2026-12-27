// Narrow-body New York local, designed for the game's station.
// Body, glazing, wheelsets, trucks, sliding leaves and cab ends are
// separate parts. Local X is forward, Z is the platform side.
import {Kit} from '../island/icons-kit.js';
import {half,axle,wheel} from './timetable.js';
import {gauge} from './alignment.js';
import {beam,iron,shade,cream,bolt,sides} from './steel.js';

const silver=0xb5bcc0,top=0x898d8a,bright=0xd4dada,alloy=0x757f84;
const seal=0x182022,black=0x171e24,red=0xb72d23,vinyl=0x227790,rail=0x9aa5ac;
const sill=1.877,header=2.978,deck=1.114,hatch=1.404;
const doors=[-5.238,0,5.238];

function sidewall(k,s,express){
  const paint=express?0xc53b2e:silver,base=express?0x70221e:alloy;
  const wall=1.273*s;
  const b=(x,y,l,h,color,m=.211,off=0)=>k.box(x,y,wall+s*off,l,h,.064,color,0,m);
  b(0,3.083,14.867,.254,paint);
  b(0,3.195,14.878,.044,bright,.35,.026);
  b(0,.871,14.894,.39,base);
  // Stainless fluting below the window belt and thin weather strip above.
  for(const y of [.743,.851,1.019,3.132])b(0,y,14.904,.035,bright,.286,.044);
  for(const dir of sides){
    const x=dir*2.619;
    b(x,1.468,3.841,.819,paint);
    b(x,1.815,3.84,.086,express?cream:bright,.341,.04);
    for(let i=0;i<4;i++)b(x,1.198+i*.127,3.817,.032,express?0xe66246:alloy,.267,.02);
    for(const d of sides){
      const seat=x+.932*d;
      b(seat,2.417,1.811,1.112,seal,.019);
      k.box(seat,2.432,wall+s*.041,1.681,.937,.016,0x5a8593,.061,.304);
      // Lighting on the inner edges of the clerestory and its blind.
      k.box(seat,2.691,wall+s*.055,1.663,.315,.014,0xf8e1af,.524,.127);
      k.box(seat-.068,2.432,wall+s*.07,.032,.955,.028,alloy,0,.246);
      k.box(seat,2.605,wall+s*.06,1.683,.046,.039,alloy,0,.324);
    }
    for(const t of [-1,0,1])b(x+t*1.884,2.418,.081,1.147,paint);
    const e=dir*6.694;
    b(e,1.466,1.503,.804,paint);
    b(e,2.41,1.49,1.097,paint);
    b(e,2.425,1.2,.944,black,.04,.033);
    k.box(e,2.427,wall+s*.082,1.063,.807,.046,0x496275,.091,.33);
    k.box(e,2.76,wall+s*.11,1.011,.078,.03,cream,.66);
    b(dir*7.313,2.122,.108,2.031,red,.042,.041);
  }
  for(const x of doors){
    for(const t of sides)b(x+t*.721,2.026,.057,1.964,iron,.064,.042);
    k.box(x,1.088,s*1.282,1.524,.063,.146,bright,0,.321);
  }
}

export function saloon(k,express=false){
  k.box(0,.976,0,14.858,.276,2.55,alloy,0,.204);
  // A shallow bolster clears the wheel flanges above the axle boxes.
  k.box(0,.8,0,14.796,.075,2.428,black);
  k.box(.1,.455,0,5.824,.477,1.815,0x3b4143);
  for(const s of sides){
    k.box(-1.232,.452,s*.982,2.256,.446,.217,shade);
    k.box(1.748,.46,s*.946,1.659,.339,.165,alloy);
    k.box(s*7.485,.693,0,.512,.195,.259,iron);
    sidewall(k,s,express);
    // Curved eaves and shallow pressed ribs along the roof.
    for(let i=0;i<4;i++){
      const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
      const row=(x,q)=>[x,3.205+.293*Math.sin(q),s*(.961+.339*Math.cos(q))];
      k.panel([row(-7.415,a),row(7.415,a),row(7.415,b),row(-7.415,b)],top,0,.236);
    }
    k.box(s*7.394,2.128,0,.121,2.384,2.544,alloy,0,.19);
    k.box(s*7.391,3.347,0,.17,.265,2.177,top,0,.134);
    k.box(s*7.464,2.115,0,.077,2.122,.681,seal);
    k.box(s*7.471,2.271,0,.083,1.814,.552,alloy);
    k.box(s*7.515,2.485,0,.039,.789,.45,0x385063,.068,.21);
    for(const t of sides){
      k.box(s*2.622,1.423,t*.977,3.402,.125,.462,vinyl);
      k.box(s*2.622,1.741,t*1.141,3.4,.621,.099,vinyl);
      k.box(s*2.622,2.953,t*.844,6.612,.082,.17,0xffedbf,1.675);
      for(const x of [1.081,4.26])k.round(s*x,1.122,t*.634,.023,1.974,bright,0,.335,6);
    }
  }
  k.box(0,3.446,0,14.866,.104,1.926,top,0,.21);
  k.box(0,3.196,0,14.826,.078,2.517,cream,.228);
  for(const s of sides){
    k.box(3.798*s,3.563,0,3.017,.16,1.323,alloy,0,.157);
    for(let i=0;i<8;i++)k.box((2.687+.324*i)*s,3.654,0,.186,.036,1,iron);
  }
}

export function leaves(k,side,dir){
  for(const door of doors){
    const x=door+.347*dir,z=side*1.242;
    k.box(x,2.026,z,hatch*.5-.027,1.865,.048,silver,0,.214);
    k.box(x,2.377,z+side*.033,.491,.933,.034,seal);
    k.box(x,2.379,z+side*.056,.424,.834,.026,0x6e9196,.187,.281);
    k.box(x,2.658,z+side*.073,.408,.218,.01,0xffeac7,.578,.039);
    k.box(x-.324*dir,2.046,z+side*.037,.025,1.863,.039,seal);
    k.box(x,1.399,z+side*.031,.615,.495,.032,alloy,0,.287);
  }
}

export function cab(k,dir){
  // Front and rear marker lamps are not shared with the middle cars.
  const hood=half*dir,x=(d)=>hood+d*dir;
  k.box(x(.035),2.33,0,.159,1.991,2.575,black,0,.074);
  k.box(x(.169),2.22,0,.127,1.934,.607,alloy,0,.129);
  k.box(x(.243),2.412,0,.027,.909,.501,0x274358,.099,.197);
  k.box(x(.087),1.225,0,.124,.223,2.49,silver,0,.143);
  k.box(x(.035),.82,0,.209,.418,2.513,seal);
  for(const s of sides){
    k.box(x(.127),2.442,s*.794,.045,.944,.81,0x375263,.077,.31);
    k.box(x(.155),2.898,s*.794,.039,.041,.827,rail,0,.197);
    for(const t of sides){
      const z=s*(.919+t*.151);
      k.pipe([x(.103),1.627,z],[x(.157),1.627,z],.121,silver,0,.18,12);
      k.pipe([x(.157),1.627,z],[x(.17),1.627,z],.09,dir>0?0xffe6a4:0xf02113,dir>0?3.1:2.12,.03,12);
    }
  }
  k.pipe([x(.132),3.131,-.09],[x(.269),3.131,-.09],.238,red,.691,0,24);
  k.box(x(.28),3.131,-.09,.018,.298,.056,0xfff0d3,1.36);
}

export function truck(k){
  k.box(0,.554,0,1.348,.159,1.877,iron);
  k.box(0,.69,0,.571,.158,1.66,shade);
  for(const t of sides){
    k.box(0,.419,.862*t,2.527,.223,.137,shade);
    for(const d of sides){
      k.box(d*axle,.374,.918*t,.314,.319,.128,alloy);
      k.box(d*.626,.434,.89*t,.241,.223,.295,rusty);
      beam(k,[d*.419,.577,.888*t],[d*.759,.292,.888*t],.078,.114,bolt);
    }
  }
}
const rusty=0x7e6854;
export function wheelset(k){
  k.pipe([0,0,-.929],[0,0,.929],.077,iron,0,.23,8);
  for(const t of sides){
    const z=gauge*.5*t;
    k.pipe([0,0,z-.074],[0,0,z+.074],wheel,0x343538,0,.187,16);
    k.pipe([0,0,z-.096*t],[0,0,z-.066*t],wheel+.021,alloy,0,.19,16);
    k.pipe([0,0,z+.074*t],[0,0,z+.094*t],wheel*.67,rail,0,.17,12);
    k.box(0,.152,z+.094*t,.035,.074,.034,bright);
  }
}
