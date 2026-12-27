import {TorusGeometry} from 'three';
import {properties,shade,pulse,white,ink,red,glass,gold,tau,smooth} from './props.js';

const seam=new TorusGeometry(.12,.00194,5,38);
export function leather(b){
  b.orb(0,0,0,.12,.12,.12,0xc75723,.016,.09,24);
  for(const a of [0,Math.PI*.5])b.solid(seam,0,0,0,1,1,1,ink,0,0,a);
  b.solid(seam,0,0,0,1,1,1,ink,0,0,[Math.PI*.5,0,0]);
  for(const s of [-1,1]){
    for(let i=0;i<32;i++){
      const pt=a=>{
        const z=.046+.022*Math.cos(a*2);
        const r=Math.sqrt(.1201**2-z*z);
        return [Math.cos(a)*r,Math.sin(a)*r,s*z];
      };
      b.tube(...pt(i*tau/32),...pt((i+1)*tau/32),.00183,ink,0,0,4);
    }
  }
}

// A free flight between two palm heights under a constant downward
// acceleration. Tweak the interval, not the shape of the trajectory.
export const arc=(a,b,s,duration)=>a+(b-a)*s+4.905*duration**2*s*(1-s);
export function court(root,site,body){
  const prop=properties(root,'Half court');
  const ball=prop(leather),dot=shade(root,0,0,.21,.16);
  const bag=prop(b=>{
    b.orb(0,.113,0,.198,.148,.119,site.paint,0,.02,14);
    b.box(0,.064,0,.379,.107,.232,ink);
    for(const x of [-.086,.086]){
      b.box(x,.13,.116,.024,.19,.015,white);
      b.tube(x,.21,.093,x,.298,-.011,.013,ink);
      b.tube(x,.301,-.01,x,.179,-.096,.013,ink);
    }
    b.tube(.272,.001,0,.272,.26,0,.044,white,.035,.54,12);
    b.tube(.272,.26,0,.272,.295,0,.033,red);
  });
  bag.position.set(-.38,.025,-.32);shade(root,-.33,-.32,.41,.218);
  const right=.329,left=-.334;
  const peak=body.height*.581;
  // Contact at the bottom of a parabolic bounce, 8 cm of wrist follow-through.
  const bounce=Math.sqrt((peak-.12)/4.905);
  let clock=0,catchAt=0,showAt=-8,last=-2;
  return function play({t,dt,age,gaze,sound}){
    if(age>=0&&age<.3&&t-last>1.28){
      last=t;catchAt=Math.ceil(clock/(2*bounce))*2*bounce;
    }
    const old=clock;
    clock+=dt;
    if(catchAt && clock>=catchAt){showAt=t;catchAt=0;}
    const a=t-showAt,spin=pulse(a,.49,1.74,.55);
    if(a>=0&&a<2.29)clock=old;
    const step=clock/(2*bounce),phase=step%1;
    const s=2*Math.min(phase,1-phase);
    const base=peak-(peak-.12)*s*s;
    if(Math.floor(step+.5)>Math.floor(old/(2*bounce)+.5))sound('ball',1);
    const z=.263+.055*spin,x=right+.052*spin;
    const y=base+(body.height*.973-base)*spin;
    const compression=.128*(1.-smooth((y-.119)/.069));
    ball.position.set(x,y-.118*compression,z);
    ball.scale.set(1+.63*compression,1-compression,1+.63*compression);
    ball.rotation.set(.602*clock,1.15*clock+Math.max(0,Math.min(a,2.29))*tau*2.65,.4*spin);
    dot.position.x=x;dot.position.z=z;dot.scale.set(.239-.044*y,.201-.041*y,1);
    const follow=Math.max(peak+.104-.109*s,base+.135);
    // Roll the hand under the rising ball rather than passing through it.
    const palmX=x-.149*Math.sin(spin*Math.PI);
    const palmY=follow*(1-spin)+(y-.164)*spin;
    body.pose(t,{turn:-.087+.156*spin,gaze:gaze*(.33+spin*.73),nod:.28-.432*spin,
      bend:.045*s*(1-spin),lean:.049*(1-spin),
      left:[palmX,palmY,z,.24,.29*spin,1],
      right:[left-.084*spin,body.height*(.532+.254*spin),.193,-.14,-.39+1.08*spin,.84]});
    return {spin,ball:y,peak};
  };
}

// Three tangerines in an alternating cascade. A bell gives the next throws
// more air; release and catch remain in phase with the hands.
export function cascade(root,site,body){
  const prop=properties(root,'Street juggler'),balls=[];
  for(const col of [0xff7721,0xffb02b,0xf35e16]){
    balls.push(prop(b=>{
      b.orb(0,0,0,.068,.061,.068,col,.158,.135,16);
      b.tube(0,.054,0,.007,.077,0,.006,0x6f5328,0,0,5);
      b.orb(.026,.067,0,.027,.007,.012,0x619335,.044,.1,9);
    }));
  }
  const caseBox=prop(b=>{
    b.box(0,.075,0,.422,.15,.232,glass);
    b.box(0,.144,0,.428,.016,.238,white);
    b.box(0,.158,0,.406,.018,.22,ink);
    for(const x of [-.124,.124])b.box(x,.116,.121,.049,.052,.014,gold);
  });
  caseBox.position.set(.323,.002,-.264);shade(root,.32,-.261,.359,.235);
  const beat=.297,base=body.height*.642;
  let step=0;
  return function play({t,dt,age,gaze,pace,sound}){
    const flourish=pulse(age,.46,1.93,.88);
    const old=step;
    step+=dt/(beat+.081*flourish);
    if(Math.floor(old)<Math.floor(step))sound('catch',.39);
    const depth=.262,inside=.165,outside=.345;
    for(let i=0;i<3;i++){
      const turn=step+6-i,sign=Math.floor(turn/3)%2?1:-1;
      const s=turn%3;
      if(s<2.54){
        const u=s/2.54;
        balls[i].position.set(sign*(inside-(outside+inside)*u),
          arc(base,base,u,2.54*(beat+.081*flourish)),
          depth+Math.sin(u*Math.PI)*.093);
      }else{
        const f=(s-2.54)/.46;
        balls[i].position.set(-sign*(outside-(outside-inside)*smooth(f)),base-.061*Math.sin(f*Math.PI),depth);
      }
      balls[i].rotation.z=sign*(-step+i)*2.07;
    }
    const hand=side=>{
      const s=(step+(side>0?1:0))%2;
      const f=Math.max(0,(s-1.54)/.46);
      const x=inside+(outside-inside)*(s<1.54?smooth(s/1.54):1-smooth(f));
      const y=base-.068-(s<1.54?.006:.048*Math.sin(f*Math.PI));
      return [x*side,y,depth,0,.23,1];
    };
    body.pose(t,{right:hand(-1),left:hand(1),nod:-.235-.174*flourish,
      turn:.078*Math.sin(step*Math.PI),lean:.038*Math.cos(step*Math.PI),gaze:gaze*(.4+.19*pace)});
    return {flourish};
  };
}
