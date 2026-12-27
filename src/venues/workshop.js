import { M, brass, gold, black, steel, milk, charcoal } from './parts.js';
import { PI, sides, surface as top, nameBar, windowPair,
  clock, priceCard, bell, bottle } from './fixtures.js';

const alloy=0xc7c6be, red=0xbd3228, blue=0x2c8794;
function pegboard(b,x,y,z,width){
  b.box(x,y,z,width,1.258,.103,black,M.grill);
  for(const s of sides){
    b.box(x+s*(width*.5-.025),y,z+.034,.052,1.265,.061,steel,M.steel);
    b.box(x,y+s*.609,z+.044,width,.045,.074,steel,M.steel);
    b.box(x,y+s*.568,z+.059,width-.061,.018,.076,gold,M.neon);
  }
  const n=Math.floor((width-.145)/.253),step=(width-.145)/n;
  for(let i=0;i<n;i++){
    const a=x+(i-(n-1)*.5)*step;
    const base=y+.265-i*.022;
    const length=.573-i*.023;
    b.tube(a,base,z+.042,a,base,z+.158,.019,brass,M.brass);
    b.hoop(a,base-.043,z+.115,.066,.016,alloy,M.steel,12);
    b.tube(a,base-.097,z+.115,a,base-length+.049,z+.115,.022,alloy,M.steel);
    b.hoop(a,base-length,z+.115,.074,.019,alloy,M.steel,12,[0,0,-.792],PI*1.46);
    if(i%3===1)b.tube(a,base-.143,z+.115,a,base-length+.105,z+.115,.034,red,M.rubber);
  }
}
function chest(b,x,y,z,c){
  b.shadow(x,y,z,1.23,.775);
  b.box(x,y+.479,z,.926,.693,.512,c,M.steel);
  for(const s of sides)for(const u of sides){
    const ox=x+s*.348,oz=z+u*.211;
    b.tube(ox,y+.082,oz-.028,ox,y+.082,oz+.027,.082,black,M.rubber,12);
    b.tube(ox,y+.082,oz-.031,ox,y+.082,oz+.031,.041,steel,M.steel,10);
  }
  b.box(x,y+.839,z,1.015,.049,.573,steel,M.steel);
  b.box(x,y+.862,z,.941,.014,.522,black,M.rubber);
  for(let i=0;i<5;i++){
    const py=y+.217+.128*i;
    b.box(x,py,z+.26,.853,.119,.017,black,M.steel);
    b.box(x,py,z+.27,.831,.108,.027,c,M.steel);
    b.box(x,py+.031,z+.294,.755,.024,.032,alloy,M.steel);
  }
}
function floorPump(b,x,y,z,c){
  b.shadow(x,y,z,.412,.266);
  b.box(x,y+.021,z,.315,.042,.159,black,M.rubber);
  b.tube(x,y+.036,z,x,y+.49,z,.036,c,M.steel,10);
  b.tube(x,y+.488,z,x,y+.712,z,.018,steel,M.steel);
  b.tube(x-.137,y+.703,z,x+.137,y+.703,z,.021,black,M.rubber);
  b.tube(x,y+.161,z+.016,x,y+.161,z+.068,.071,steel,M.steel,12);
  b.tube(x,y+.161,z+.067,x,y+.161,z+.071,.059,milk,0,12);
  b.tube(x,y+.161,z+.074,x+.032,y+.198,z+.074,.006,red);
  b.hoop(x+.065,y+.423,z-.022,.077,.01,black,M.rubber,10,0,PI);
  b.tube(x+.142,y+.423,z-.022,x+.127,y+.059,z,.011,black,M.rubber);
}
function rim(b,x,y,z){
  b.hoop(x,y,z,.321,.023,black,M.rubber,28);
  b.hoop(x,y,z,.301,.013,steel,M.steel,28);
  b.tube(x,y,z-.062,x,y,z+.062,.021,steel,M.steel);
  for(let i=0;i<16;i++){
    const angle=(i+.13)*PI/8;
    b.tube(x,y,z+(i%2?.032:-.032),x+.301*Math.cos(angle),y+.301*Math.sin(angle),z,.0036,alloy,M.steel,4);
  }
}
// Stationary road bike for the windows only. Wheel centres are 1.04m apart,
// with the two forks straddling the rims. The chain sits on the right crank.
function bicycle(b,c){
  for(const s of sides){
    b.shadow(s*.52,0,0,.388,.118);
    rim(b,s*.52,.344,0);
    b.tube(-.52,.344,s*.059,-.118,.295,s*.046,.016,c,M.steel);
    b.tube(-.52,.344,s*.059,-.233,.794,s*.025,.015,c,M.steel);
    b.tube(.52,.344,s*.059,.391,.688,s*.04,.018,c,M.steel);
    b.tube(.391,.688,s*.04,.391,.703,0,.018,c,M.steel);
  }
  b.tube(-.118,.295,0,.391,.697,0,.024,c,M.steel);
  b.tube(-.118,.295,0,-.239,.826,0,.021,c,M.steel);
  b.tube(-.231,.793,0,.363,.813,0,.021,c,M.steel);
  b.tube(.394,.68,0,.344,.881,0,.024,c,M.steel);
  b.tube(.348,.862,0,.331,.937,0,.018,steel,M.steel);
  b.tube(.331,.937,0,.461,.941,0,.021,steel,M.steel);
  b.tube(.457,.941,-.19,.457,.941,.19,.014,steel,M.steel);
  for(const s of sides){
    b.hoop(.468,.873,.19*s,.068,.016,black,M.rubber,10,[0,0,-PI/2],PI);
    b.tube(.467,.805,.19*s,.371,.805,.19*s,.016,black,M.rubber);
    b.tube(.498,.896,.188*s,.478,.848,.188*s,.009,steel,M.steel);
  }
  b.tube(-.235,.807,0,-.269,.933,0,.016,steel,M.steel);
  b.ball(-.255,.952,0,.118,.027,.075,black,M.rubber,10);
  b.hoop(-.118,.295,.088,.104,.012,steel,M.steel,16);
  b.hoop(-.52,.344,.088,.043,.009,alloy,M.steel,12);
  b.tube(-.118,.399,.087,-.52,.386,.087,.009,charcoal,M.steel);
  b.tube(-.118,.191,.087,-.526,.301,.087,.009,charcoal,M.steel);
  b.tube(-.118,.295,-.089,-.118,.295,.098,.034,steel,M.steel);
  for(const s of sides){
    b.tube(-.118,.295,.098*s,-.118+.158*s,.295,.098*s,.013,alloy,M.steel);
    b.box(-.118+.158*s,.295,.142*s,.07,.028,.084,black,M.rubber);
    b.tube(-.52,.344,.076*s,-.51,.02,.133*s,.014,steel,M.steel);
  }
  b.box(-.512,.015,0,.179,.03,.329,black,M.rubber);
  b.tube(.392,.738,0,.422,.731,0,.019,milk,M.neon);
}
export function bikes(b,h){
  const side=b.t.variation%2?1:-1;
  nameBar(b);
  b.box(0,1.483,-5.537,2.212,.069,.622,steel,M.steel);
  b.frame(0,1.517,-5.55,0,()=>bicycle(b,b.t.accent),1.19);
  for(const s of sides){
    pegboard(b,2.421*s,2.14,-5.759,1.926);
    b.frame(2.873*s,.043,-2.737,-s*PI/2,()=>{
      if(s===side){
        b.box(0,.168,0,2.217,.252,.59,b.t.paint,M.wood);
        b.box(0,.294,0,2.246,.023,.62,steel,M.steel);
        b.frame(0,.306,0,0,()=>bicycle(b,red),1.044);
      }else{
        chest(b,-.318,0,0,red);
        floorPump(b,.444,0,0,blue);
        floorPump(b,.836,0,0,red);
      }
      for(const u of sides){
        b.tube(.532*u,2.686,-.601,.532*u,2.686,.025,.021,steel,M.steel);
        rim(b,.532*u,2.39,0);
      }
    });
    b.block(s*2.873,-2.737,.692,2.268);
    floorPump(b,s*1.606,top,-4.648,s<0?blue:red);
    for(let i=0;i<3;i++)bottle(b,s*(2.062+i*.299),top,-4.591,i===1?red:gold);
  }
  // Counter wheel is held on a truing stand.
  const stand=-1.006;
  b.box(stand,top+.035,-4.607,.617,.07,.322,black,M.rubber);
  for(const s of sides)b.tube(stand,top+.064,-4.607+s*.116,stand,top+.452,-4.607+s*.055,.023,red,M.steel);
  rim(b,stand,top+.452,-4.607);
  bell(b,-.098,top,-4.516);
  priceCard(b,.425,top,-4.521);
  windowPair(b,h,s=>b.frame(0,0,-.019,-s*.115,()=>bicycle(b,s===side?red:gold),.903));
}

// Display tyre. Outer rubber, wheel lip, hub, studs and spokes are separate
// solids. The showroom stand locates the bottom of each tyre at local y=0.
function tyre(b,x,y,z,c){
  const Y=y+.367;
  b.hoop(x,Y,z,.293,.074,black,M.rubber,22);
  b.hoop(x,Y,z+.047,.285,.038,black,M.rubber,22);
  b.hoop(x,Y,z+.063,.238,.021,steel,M.steel,22);
  b.tube(x,Y,z-.061,x,Y,z+.086,.075,steel,M.steel,12);
  b.tube(x,Y,z+.086,x,Y,z+.101,.039,c,M.steel,10);
  for(let j=0;j<6;j++){
    const a=j*PI/3,dx=Math.sin(a),dy=Math.cos(a);
    b.tube(x+.046*dx,Y+.046*dy,z+.063,x+.24*dx,Y+.24*dy,z+.059,.026,alloy,M.steel,6,.517);
    b.tube(x+.059*dx,Y+.059*dy,z+.085,x+.059*dx,Y+.059*dy,z+.099,.008,black,M.steel,6);
  }
  b.shadow(x,y,z,.732,.272);
}
function hazard(b,x,y,z,len){
  b.box(x,y,z,len,.092,.028,black,M.rubber);
  const n=Math.floor((len-.15)/.121);
  for(let i=0;i<n;i++)b.box(x+(i-(n-1)*.5)*.123,y,z+.019,.062,.105,.013,0xe8a338,0,[0,0,-.517]);
}
function vice(b,x,y,z){
  b.shadow(x,y,z,.711,.491);
  b.tube(x,y,z,x,y+.047,z,.187,black,M.steel,16);
  b.tube(x,y+.046,z,x,y+.118,z,.156,red,M.steel,14,.648);
  b.box(x,y+.165,z,.446,.132,.144,red,M.steel);
  b.tube(x-.27,y+.167,z,x+.257,y+.167,z,.034,alloy,M.steel);
  b.tube(x-.26,y+.022,z,x-.26,y+.279,z,.016,steel,M.steel);
  for(const s of sides){
    b.box(x+s*.118,y+.266,z,.094,.114,.132,red,M.steel);
    b.box(x+s*.118,y+.329,z,.126,.046,.175,steel,M.steel);
    b.ball(x-.26,y+.148+s*.129,z,.024,.024,.024,alloy,M.steel);
  }
}
export function garage(b,h){
  const side=b.t.variation%2?1:-1;
  nameBar(b);clock(b,0,2.237,-5.797,.424);
  b.box(0,1.364,-5.711,1.236,.084,.262,black,M.steel);
  hazard(b,0,1.374,-5.582,1.241);
  for(const s of sides){
    pegboard(b,2.074*s,2.212,-5.784,2.277);
    b.frame(s*2.932,.043,-2.726,-s*PI/2,()=>{
      if(s===side){
        for(let j=-1;j<=1;j++)tyre(b,.758*j,1.384,-.167,blue);
        b.box(0,1.357,-.172,2.442,.054,.371,steel,M.steel);
        hazard(b,0,1.364,.022,2.462);
        for(const t of sides)chest(b,.536*t,0,.027,t<0?red:b.t.paint);
      }else{
        for(let j=0;j<3;j++){
          const y=.047+j*.835;
          b.box(0,y,-.009,2.579,.056,.527,steel,M.steel);
          for(let i=-1;i<=1;i++)tyre(b,.79*i,y+.028,-.017,red);
        }
        for(const t of sides)b.box(t*1.238,1.254,-.217,.078,2.508,.074,black,M.steel);
      }
    });
    b.block(2.932*s,-2.726,.72,2.63);
    tyre(b,1.477*s,top,-4.712,red);
    for(let j=0;j<3;j++)bottle(b,s*(2.065+j*.284),top,-4.612,j===2?blue:red,.326,.104);
  }
  vice(b,-.118,top,-4.633);priceCard(b,.421,top,-4.497);
  windowPair(b,h,s=>{
    if(s===side){
      chest(b,0,0,-.026,red);
      vice(b,0,.869,-.041);
    }else{
      b.box(0,.138,0,1.569,.277,.532,black,M.rubber);
      hazard(b,0,.137,.271,1.553);
      for(const u of sides)tyre(b,.384*u,.278,0,red);
    }
  });
}
