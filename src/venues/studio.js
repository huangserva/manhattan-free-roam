import { M, brass, gold, black, steel, milk, walnut, cream, charcoal } from './parts.js';
import { tiles } from './prints.js';
import {panels,strip} from '../neighbours/lab.js';
import { PI, sides, surface as y, picture, sidePrint, nameBar, windowPair,
  sideRack, priceCard, bundle, colour } from './fixtures.js';

// Optics. The concentric aperture, focusing rings and housing project
// forward from the body. Each barrel is made from turned segments.
function lens(b,x,y,z,r,l){
  b.tube(x,y,z,x,y,z+l,r,black,M.steel,14);
  for(const f of [.125,.31,.43,.81,.94]){
    b.tube(x,y,z+l*f,x,y,z+l*f+.009,r*1.052,f===.43?brass:steel,M.steel,16);
  }
  b.tube(x,y,z+l,x,y,z+l+.005,r*.794,0x38475b,M.porcelain,16);
  b.tube(x,y,z+l+.004,x,y,z+l+.009,r*.495,0x101220,M.porcelain,16);
  b.ball(x-r*.316,y+r*.322,z+l+.011,r*.092,r*.065,.002,0xaadde7,M.neon);
}
function camera(b,x,y,z,twins=false){
  b.shadow(x,y,z+.049,.428,.388);
  if(twins){
    b.box(x,y+.167,z,.196,.334,.169,black,M.rubber);
    b.box(x,y+.173,z+.082,.191,.295,.032,steel,M.steel);
    for(const h of [.106,.248])lens(b,x,y+h,z+.094,.061,.066);
    for(const s of sides){
      b.box(x+s*.085,y+.376,z,.014,.091,.159,black,M.steel);
      b.tube(x+s*.091,y+.149,z,x+s*.133,y+.149,z,.05,steel,M.steel,12);
    }
    b.box(x,y+.376,z+.077,.177,.091,.015,black,M.steel);
    b.box(x,y+.373,z+.087,.082,.015,.005,milk);
  }else{
    b.box(x,y+.099,z,.334,.196,.138,black,M.rubber);
    b.box(x,y+.173,z,.338,.055,.149,steel,M.steel);
    b.box(x,y+.018,z,.336,.031,.143,steel,M.steel);
    b.box(x,y+.211,z,.126,.063,.146,black,M.steel);
    b.box(x,y+.211,z+.076,.075,.017,.006,milk);
    for(const s of sides)b.tube(x+s*.112,y+.198,z,x+s*.112,y+.232,z,.036,steel,M.steel,12);
    lens(b,x,y+.101,z+.072,.087,.136);
  }
}
function tripod(b,high,flash){
  for(let i=0;i<3;i++){
    const a=i*PI*2/3,x=.338*Math.sin(a),z=.339*Math.cos(a);
    b.tube(x,0,z,.12*x,.78*high,.12*z,.016,steel,M.steel);
    b.tube(x*.69,.266*high,z*.69,.12*x,.78*high,.12*z,.024,black,M.steel);
    b.tube(x*.62,.334*high,z*.62,0,.429*high,0,.009,brass,M.brass,6);
    b.shadow(x,0,z,.149,.15);
  }
  b.tube(0,.439*high,0,0,high-.02,0,.032,black,M.steel);
  b.tube(0,high-.049,0,0,high,0,.093,steel,M.steel,12);
  if(flash){
    b.box(0,.098+high,-.021,.196,.213,.343,black,M.steel);
    b.tube(0,.121+high,.12,0,.121+high,.319,.109,black,M.rubber,8,3.363);
    b.tube(0,.121+high,.318,0,.121+high,.322,.344,cream,M.neon,8);
    for(const s of sides)b.tube(.129*s,high,.108,.129*s,high+.135,.108,.015,steel,M.steel);
  }else camera(b,0,high,0,true);
}
function film(b,x,y,z,c){
  b.tube(x,y,z,x,y+.151,z,.057,c,M.paper,10);
  for(const t of [0,.146])b.tube(x,y+t,z,x,y+t+.014,z,.061,black,M.rubber,10);
  b.tube(x,y+.149,z,x,y+.178,z,.027,black,M.rubber,10);
  b.box(x,y+.093,z+.055,.061,.046,.006,milk,M.paper);
  b.box(x,y+.103,z+.061,.054,.013,.007,black);
}
// A walnut light box with a rolled brass edge, standing on the existing
// left plinth. All five prints are behind the sliding door's return path.
function lightBox(b){
  const green=0x123331;
  for(const s of sides){
    b.box(s*.561,.034,0,.112,.068,.484,black,M.steel);
    b.box(s*.561,.771,-.127,.056,1.42,.052,brass,M.brass);
    b.ball(s*.561,1.522,-.127,.036,.036,.036,gold,M.brass);
  }
  b.box(0,.816,-.056,1.56,1.508,.094,walnut,M.wood);
  b.box(0,.817,-.004,1.51,1.453,.022,green);
  for(const s of sides){
    b.box(s*.765,.817,.012,.037,1.508,.049,brass,M.brass);
    b.box(0,.817+.742*s,.012,1.529,.021,.049,brass,M.brass);
    b.box(0,1.497+.048*s,.017,1.477,.009,.018,gold,M.brass);
    for(const h of [.111,1.499])b.ball(s*.727,h,.026,.014,.014,.009,gold,M.brass);
  }
  b.plate(0,1.495,.016,.086,.973,strip,M.photo,[0,0,-PI/2]);
  b.box(0,.94,.019,1.461,.993,.021,milk,M.paper);
  b.plate(0,.944,.033,1.362,.94,panels[0],M.photo);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.365;
    b.box(x,.269,.018,.345,.263,.021,milk,M.paper);
    b.plate(x,.278,.032,.314,.216,panels[i+1],M.photo);
    b.box(x,.41,.036,.056,.052,.025,brass,M.brass);
  }
}

export function photo(b,h){
  nameBar(b);
  // A drying line of prints. The heights follow the two segments of wire.
  for(const s of sides){
    const Y=2.469+s*.394;
    for(const u of sides)b.tube(u*1.72,Y,-5.631,0,Y-.201,-5.631,.009,black,M.steel,5);
    for(let i=-3;i<=3;i++){
      const x=i*.459,yp=Y-.201+Math.abs(x)*.117;
      b.box(x,yp-.219,-5.612,.386,.453,.017,milk,M.paper);
      const print=[tiles.artwork,tiles.square,tiles.second,tiles.sleeve][(i+5+s)%4];
      if(b.exhibit&&s<0&&Math.abs(i)<=2){
        b.plate(x,yp-.211,-5.601,.354,.243,panels[i+2],M.photo);
        b.box(x,yp-.384,-5.598,.174,.009,.01,brass,M.brass);
      }else b.plate(x,yp-.193,-5.601,.336,.339,print);
      b.box(x,yp-.01,-5.585,.051,.141,.039,walnut,M.wood);
    }
    picture(b,s*2.538,2.246,-5.798,1.07,1.613,s<0?tiles.second:tiles.artwork,black);
  }
  const side=b.t.variation%2?1:-1;
  sideRack(b,side,(i)=>{
    for(let k=-3;k<=3;k++){
      const x=k*.337;
      if(i===1)camera(b,x,0,-.055,true);
      else if(i===3)bundle(b,x,0,.033,.271,.29,.204,colour(b));
      else for(let j=-.088;j<.111;j+=.177)film(b,x+j,0,.059,i===0?0xd5842a:colour(b));
    }
  },steel);
  sidePrint(b,-side,tiles.menu);
  for(const s of sides){
    b.frame(-2.61*side,.043,-2.763+s*.749,side*1.1+s*.28,()=>tripod(b,s<0?1.404:1.777,s>0));
    b.block(-side*2.592,-2.763+s*.749,.973,.99);
    for(let i=0;i<3;i++){
      camera(b,(1.072+.723*i)*s,y,-4.626,i%2===1);
      film(b,(1.365+.723*i)*s,y,-4.461,0xdd9029);
    }
  }
  b.frame(0,y,-4.675,.167,()=>camera(b,0,0,0,true),1.66);
  priceCard(b,.529,y,-4.406);
  for(let i=0;i<3;i++)film(b,-.42-i*.144,y,-4.412-i*.059,0xe09d33);
  windowPair(b,h,s=>{
    if(b.exhibit&&s<0)return b.frame(.041,0,.216,0,()=>lightBox(b));
    b.frame(0,0,-.088,-s*.236,()=>tripod(b,s<0?1.02:1.196,s>0));
    for(let i=0;i<3;i++)bundle(b,s*(.357+i*.144),0,.258,.118,.166,.146,0xc17029);
  });
}

function guitar(b,x,y,z,c){
  // The sound box is two unequal bouts with a waist, hollow rosette
  // and fretted neck. Front and rear wood are separate from the bindings.
  for(const [dx,h,r] of [[0,.238,.221],[0,.477,.178]]){
    b.tube(x+dx,y+h,z-.065,x+dx,y+h,z+.071,r,walnut,M.wood,18);
    b.tube(x+dx,y+h,z+.067,x+dx,y+h,z+.078,r,milk,M.wood,18);
    b.tube(x+dx,y+h,z+.079,x+dx,y+h,z+.084,r*.972,c,M.wood,18);
  }
  b.tube(x,y+.425,z+.073,x,y+.425,z+.09,.084,black,M.rubber,18);
  b.hoop(x,y+.425,z+.094,.089,.006,gold,M.brass,18);
  b.box(x,y+.246,z+.093,.198,.045,.018,charcoal,M.wood);
  b.box(x,y+.834,z+.058,.076,.62,.071,charcoal,M.wood);
  b.box(x,y+1.209,z+.057,.114,.19,.063,walnut,M.wood);
  for(let i=0;i<9;i++)b.box(x,y+.577+i*.057,z+.099,.08,.009,.005,steel,M.steel);
  for(let i=-2;i<=2;i++)b.box(x+i*.012,y+.688,z+.106,.003,.891,.004,milk,M.steel);
  for(let i=0;i<3;i++)b.tube(x-.084,y+1.158+i*.052,z+.054,x+.084,y+1.158+i*.052,z+.054,.011,gold,M.brass);
}
function piano(b){
  b.shadow(0,.042,.051,1.931,.922);
  b.box(0,.68,-.138,1.735,1.264,.338,black,M.wood);
  for(const s of sides){
    b.box(.826*s,.411,.084,.068,.73,.458,walnut,M.wood);
    b.box(.826*s,.723,.084,.074,.128,.496,black,M.wood);
    b.tube(.821*s,.061,.301,.821*s,.714,.301,.041,black,M.steel,8,.855);
  }
  for(const Y of [.338,.871,1.274])b.box(0,Y,.043,1.674,.012,.018,brass,M.brass);
  b.box(0,.693,.185,1.587,.061,.288,black,M.wood);
  b.box(0,1.33,-.133,1.77,.044,.404,black,M.wood);
  for(let i=0;i<52;i++){
    const x=(i-25.5)*.03;
    b.box(x,.735,.181,.028,.03,.274,milk,M.porcelain);
    if(i%7!==1&&i%7!==4)b.box(x+.015,.762,.131,.019,.026,.174,black,M.porcelain);
  }
  for(let i=-1;i<=1;i++)b.box(i*.069,.126,.129,.044,.034,.212,gold,M.brass);
  b.box(0,.96,.064,.218,.054,.016,gold,M.brass);
}
function drum(b){
  b.shadow(0,0,0,1.017,.519);
  b.tube(0,.306,-.182,0,.306,.179,.298,b.t.paint,M.wood,22);
  b.tube(0,.306,.179,0,.306,.188,.298,milk,M.paper,22);
  b.tube(0,.306,.188,0,.306,.194,.071,black,M.steel,16);
  b.hoop(0,.306,.185,.299,.018,steel,M.steel,22);
  for(const s of sides){
    const x=s*.401,Y=s>0?.781:.662;
    b.tube(x,0,0,x,Y+.211,0,.012,steel,M.steel);
    for(let j=0;j<3;j++)b.tube(x,.159,0,x+.187*Math.sin(j*2.094),0,.187*Math.cos(j*2.094),.012,steel,M.steel);
    b.tube(x,Y+.134,0,x,Y+.188,0,.201,gold,M.brass,16,.186);
    b.tube(x,Y+.186,0,x,Y+.191,0,.044,brass,M.brass);
    b.tube(s*.202,.595,0,s*.202,.763,0,.147,b.t.paint,M.wood,12);
    b.tube(s*.202,.762,0,s*.202,.775,0,.151,steel,M.steel,12);
    b.tube(s*.202,.559,0,0,.47,0,.022,steel,M.steel);
  }
}
function amplifier(b){
  b.shadow(0,0,0,.941,.574);
  b.box(0,.279,0,.791,.558,.341,black,M.rubber);
  b.box(0,.239,.171,.726,.393,.017,0x67544c,M.grill);
  b.box(0,.479,.167,.741,.085,.021,brass,M.brass);
  for(let k=-3;k<=3;k++)b.tube(k*.08,.481,.171,k*.08,.481,.205,.025,black,M.steel);
  for(const s of sides)b.box(.136*s,.588,0,.047,.072,.068,steel,M.steel);
  b.box(0,.627,0,.291,.041,.062,black,M.rubber);
}
export function music(b,h){
  nameBar(b);
  picture(b,0,2.181,-5.793,1.188,1.423,tiles.artwork);
  const side=b.t.variation%2?1:-1;
  for(const s of sides){
    b.box(s*2.126,2.655,-5.703,2.265,.087,.122,brass,M.brass);
    for(let j=-1;j<=1;j++){
      const x=2.126*s+j*.668;
      b.tube(x,2.68,-5.698,x,2.68,-5.479,.016,steel,M.steel);
      guitar(b,x,1.47,-5.512,[0x953820,0xecad55,0xc96d37][(j+1+b.t.variation)%3]);
    }
    b.frame(2.014*s,y,-4.639,-s*.169,()=>amplifier(b),.894);
    b.frame(s*2.794,.043,-2.767,-s*PI/2,()=>{
      if(s===side)piano(b);
      else drum(b);
    },s===side?1.03:1.33);
    b.block(s*2.794,-2.767,.742,s===side?1.875:1.711);
    sidePrint(b,s,s===side?tiles.menu:tiles.second);
  }
  b.frame(-.171,y,-4.629,0,()=>drum(b),.82);priceCard(b,.554,y,-4.43);
  windowPair(b,h,s=>{
    if(s===side)b.frame(0,0,-.008,-s*.097,()=>drum(b),1.23);
    else for(const u of sides){
      b.box(.325*u,.052,0,.371,.093,.344,walnut,M.wood);
      b.box(.325*u,.507,-.075,.044,.937,.053,brass,M.brass);
      guitar(b,.325*u,.08,0,u<0?0xe5ab5e:0x943828);
    }
  });
}
