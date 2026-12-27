// Utility bikes locked to steel Sheffield stands. These are street
// furniture. All parts use the pavement batch's local axes, in metres.
import {mixSeed} from './stonework.js';

const rubber=0x222327,brake=0x343439,leather=0x76482c,alloy=0xa49d91;
const enamel=[0xe8b84b,0x2c7781,0xbc4530,0x3d6355,0x282c35,0xefe3cf,0x934141];
const tau=Math.PI*2;
function wheel(g,x,z,r,colour,shield){
  for(let i=0;i<20;i++){
    const a=i*tau/20,b=(i+1)*tau/20;
    const u=Math.sin(a),v=Math.cos(a),U=Math.sin(b),V=Math.cos(b);
    const arc=(off,w,col)=>g.beam(x+u*off,r+v*off+.019,z+w*.5,x+U*off,r+V*off+.019,w,col);
    arc(r-.022,.044,rubber);
    arc(r-.051,.018,alloy);
    if(shield&&(i<4||i>=16))arc(r+.027,.02,colour);
    if(i%2===0)g.beam(x,r+.019,z+.004,x+u*(r-.047),r+v*(r-.047)+.019,.008,alloy);
  }
  g.box(x,r+.019,z+.073,.064,.06,.146,alloy,1,true);
}

function basket(g,x,y,z,ink){
  g.box(x,y,z+.157,.275,.035,.314,brake,0,true);
  for(const dir of [-1,1]){
    for(const h of [.082,.194]){
      g.box(x,y+h,z+dir*.15+.009,.295,.019,.018,ink,0,true);
      g.box(x+dir*.138,y+h,z+.161,.018,.019,.322,ink,0,true);
    }
    for(let i=-2;i<=2;i++){
      g.box(x+i*.064,y+.1,z+dir*.148+.006,.013,.2,.012,ink,0,true);
      g.box(x+dir*.136,y+.1,z+i*.071+.006,.013,.2,.012,ink,0,true);
    }
  }
}
export function lockedBicycle(g,seed){
  const c=enamel[seed%enamel.length],beach=seed%3===0;
  const r=beach?.321:.342,hub=.019+r;
  const rear=-.532,front=.543,leatherTone=(seed&4)?leather:rubber;
  wheel(g,rear,0,r,c,true);
  wheel(g,front,0,r,c,beach);
  const tube=(x,y,X,Y,d,col,z=0)=>g.beam(x,y,z+d*.5,X,Y,d,col);
  // Frame, stays, seatpost and saddle.
  const seat=-.212,bottom=-.083,H=.816,bb=.313;
  tube(rear,hub,bottom,bb,.027,c);
  tube(rear,hub,seat,H,.024,c);
  tube(bottom,bb,seat,H,.038,c);
  tube(bottom,bb,.321,.728,.048,c);
  tube(seat,beach?.47:H,.299,.811,.035,c);
  tube(seat,H,-.237,.948,.029,alloy);
  g.box(-.257,.946,.082,.216,.053,.164,leatherTone,0,true);
  g.box(-.133,.949,.032,.105,.042,.064,leatherTone,0,true);
  // Fork blades, headset, stem, brake lever and rubber grips.
  tube(.321,.728,.277,.868,.052,c);
  for(const j of [-1,1]){
    tube(front,hub,.323,.731,.028,c,j*.044);
    tube(.277,.992,.244,1.012,.028,alloy,j*.147);
    g.box(.227,1.012,.207*j+.069,.04,.042,.138,rubber,0,true);
    g.box(.256,.976,.187*j+.058,.014,.017,.116,brake,1,true);
    tube(bottom,bb,bottom-.106*j,bb+j*.102,.022,alloy,j*.064);
    g.box(bottom-.106*j,bb+j*.102,j*.114+.05,.116,.034,.1,rubber,0,true);
    g.box(bottom-.106*j,bb+j*.102,j*.114+.052,.119,.014,.086,0xbd7c2b,1,true);
  }
  tube(.277,.862,.266,.977,.024,alloy);
  g.box(.267,.994,.157,.034,.04,.314,alloy,0,true);
  g.box(.306,.836,.038,.066,.074,.076,0xf4e3c5,1,true);
  // Chain, crank and rear carrier.
  tube(rear,hub+.042,bottom,bb+.09,.017,brake,-.05);
  tube(rear,hub-.042,bottom,bb-.09,.013,brake,-.05);
  for(let i=0;i<10;i++){
    const a=i*tau/10,b=(i+1)*tau/10;
    tube(bottom+.096*Math.cos(a),bb+.096*Math.sin(a),bottom+.096*Math.cos(b),bb+.096*Math.sin(b),.015,brake,-.05);
  }
  for(const x of [-.709,-.344])tube(rear,hub,x,.775,.019,brake,.054);
  g.box(-.55,.77,.075,.419,.029,.15,brake,1,true);
  g.box(-.768,.746,.043,.03,.045,.086,0xca3627,1,true);
  if((seed&3)!==1)basket(g,.475,.821,0,(seed&2)?0x99643a:brake);
}

export function stand(B,s,d,dir,seed,pair=seed%4!==0){
  const {g}=B;
  // Align the stand with the kerb, whichever way the source street runs.
  const offset=dir*(s.half+(pair?.592:.469));
  const X=s.x+s.ux*d-s.uz*offset,Z=s.z+s.uz*d+s.ux*offset;
  const a=dir*s.ux,b=dir*s.uz;
  const inset=pair?0:.146;
  g.frame(X-b*inset,Z+a*inset,a,b);
  const steel=(seed&16)?0x596367:0x394841;
  for(const j of [-1,1]){
    g.lathe(j*.322,0,8,[[.01,.083,steel],[.041,.083,brake],[.066,.036,steel],[.734,.036,steel],[.78,.021,steel],[.79,0,0]]);
    g.beam(.322*j,.734,.031,.267*j,.792,.063,steel);
  }
  g.box(0,.794,.031,.563,.064,.062,steel,1,true);
  g.box(0,.54,.017,.63,.038,.034,steel,1,true);
  for(const n of pair?[-1,1]:[-1]){
    // The handlebars are staggered. The loop crosses the down tube
    // and the steel by the front post, away from the turning crank.
    const x=(pair?.06:0)*n,z=n*.171+inset;
    g.frame(X+x*a-z*b,Z+x*b+z*a,n*a,n*b);
    lockedBicycle(g,mixSeed(seed+(n+2)*7));
    g.box(.255,.671,.039,.037,.031,.252,rubber,0,true);
    g.box(.221,.666,.038,.095,.043,.022,0xb89544,1,true);
  }
  g.frame(X,Z,a,b);
  B.solid('locked cycles',0,.014,0,1.99,1.041,pair?.903:.644);
  B.stats.stands=(B.stats.stands||0)+1;
  B.stats.locked=(B.stats.locked||0)+(pair?2:1);
}


// Use named road segments, including all their traffic and cycle lanes.
// The feet of the stand occupy the street-furniture band. Check the
// remaining walking strip independently, including inset entrances.
export function stands(B,roads,trees,toKerb,street,sites,restricted){
  if(!toKerb)return;
  const world=B.colliders,blocked=world.contacts;
  const {g}=B;
  for(const s of roads){
    if(!s.named||s.length<38||s.half<3.41||s.half>11.3)continue;
    const X=s.x,Z=s.z,a=s.ux,b=s.uz;
    const key=mixSeed(Math.imul(Math.round(X*4),941)^Math.round(Z*4));
    const village=s.name==='Perry Street';
    if(!village&&key%5===0)continue;
    const ran=village?18.29:18.94+(key%152)*.067;
    for(let d=ran;d<s.length-16;d+=55.6){
      const seed=mixSeed(key^Math.round(d*10));
      const dir=village&&d===ran?1:seed&4?-1:1;
      const pair=!village&&seed%4!==0;
      const t=(s.half+(pair?.592:.469))*dir;
      const x=X+a*d-b*t,z=Z+b*d+a*t;
      if(!B.inside(x-1.52,z-1.52)||!B.inside(x+1.52,z+1.52)||restricted(x,z))continue;
      if(trees.some(([tx,tz])=>(x-tx)**2+(z-tz)**2<2.17**2))continue;
      if(sites.some(e=>(e.tx-x)**2+(e.tz-z)**2<3.6**2))continue;
      if(world.venues?.reserved(x,z,1.63)||street?.near(x,z,1.98).length)continue;
      const clear=u=>{
        const px=x+a*u,pz=z+b*u;
        const R=pair?.521:.411;
        if(toKerb(px,pz,0,true)<R+.024||world.hit(px,pz,.06,1.34,R))return false;
        if(B.pending(px,pz,R)||blocked?.hit(px,pz,.051,1.28,R))return false;
        const bypass=pair?1.101:.875;
        const wx=px-b*dir*bypass,wz=pz+a*dir*bypass;
        return !world.hit(wx,wz,.06,1.938,.494)&&!B.pending(wx,wz,.491)&&
          !blocked?.hit(wx,wz,.06,1.94,.49)&&!world.venues?.reserved(wx,wz,.69);
      };
      if(![-.901,-.445,0,.445,.901].every(clear))continue;
      g.frame(X,Z,a,b);
      stand(B,s,d,dir,seed,pair);
    }
  }
}
