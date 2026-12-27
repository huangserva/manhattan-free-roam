import {Vector3,MathUtils,Quaternion,Euler} from 'three';
import {smooth} from '../neighbours/props.js';
import {handTime,rackTime} from './stage-door.js';

const clamp=MathUtils.clamp;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const aim=new Vector3(),turn=new Quaternion(),rot=new Euler();
const reduction=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

// One physical cup, with its centre evaluated in the same world frame
// as the solved hand and the steered handlebar. Clear the brass band
// vertically before carrying, and lower the cup only when over the base.
export function transfer(i,t){
  const a=rackTime[i],b=handTime[i];
  const u=(t-a)/(b-a);
  const reach=smooth((t-Math.min(a,b)+.49)/.426)*(1-smooth((t-Math.max(a,b)-.062)/.462));
  const closed=smooth((t-Math.min(a,b)+.12)/.138)*(1-smooth((t-Math.max(a,b)-.047)/.164));
  const from=smooth((u-.236)/.764);
  const lift=.157*smooth(u/.246)*(1-smooth((u-.331)/.669));
  return {from,lift,reach,closed};
}
export function passCup(i,t,cycle,actor,cup,carry){
  const {from,lift,reach,closed}=transfer(i,t);
  const rig=cycle.rig;
  if(from===0&&lift===0)cup.seat(rig);
  else{
    cup.root.position.copy(cup.target(rig)).lerp(actor.target,from);
    cup.root.position.y+=lift;
    // The lid's slot and the printed seam follow the rotation too.
    turn.setFromEuler(rot.set(-.045,actor.root.rotation.y,-.029));
    rig.stem.getWorldQuaternion(cup.root.quaternion).slerp(turn,from);
  }
  if(reach>0){
    carry.amount=reach;carry.close=closed;
    carry.point.copy(cup.root.position);
    rig.bank.worldToLocal(carry.point);
    cycle.cupGrip=carry;
  }else cycle.cupGrip=null;
}

// A soft glance to the right, always from the existing eye point.
// Dragging, changing view or turning the handlebars cancels the cue.
export function atTheKerb({cycle:b,player:p}){
  let key='',manual=false,head=0,up=0;
  const clear=()=>{
    if(key&&!manual){b.orbit=0;b.pitch=.12;}
    key='';manual=false;
  };
  function frame(i,actor,dt,end,age,cup){
    if(!actor){clear();return;}
    if(!key){key='cue';head=b.orbit;up=b.pitch;manual=reduction();}
    if(p.thirdPerson||Math.abs(b.orbit-head)>.014||Math.abs(b.pitch-up)>.016)manual=true;
    if(manual)return;
    b.lookAge=0;
    const pos=p.camera.position;
    const hold=actor.target;
    aim.copy(hold);
    aim.y+=i&&age<0?.453:.148;
    aim.x=aim.x*.51+actor.root.position.x*.49;
    aim.z=aim.z*.51+actor.root.position.z*.49;
    if(age>=0&&cup){
      const q=smooth(age/.395)*(1-smooth((age-1.42)/.641));
      aim.lerp(cup.root.position,q*.69);
      aim.y+=.053*q+.299*i*(1-smooth(age/.452));
    }
    const x=aim.x-pos.x,z=aim.z-pos.z;
    let yaw=clamp(wrap(Math.atan2(x,-z)-p.yaw),-.1,1.45);
    let pitch=Math.atan2(pos.y-aim.y,Math.hypot(x,z))-.039+b.slope;
    // After the exchange, follow the offered tickets up to the lights.
    // Holding the pedals takes us back to the road immediately.
    const light=i&&(end?age<2.16&&b.speed<.32:age>3.48);
    if(light){
      const tilt=end?1:smooth((age-3.48)/.98);
      yaw=MathUtils.lerp(yaw,1.34,tilt);
      pitch=MathUtils.lerp(pitch,-.371,tilt);
      end=false;
    }
    const k=1-Math.exp(-(end?6.2:8.12)*dt);
    b.orbit=head=MathUtils.lerp(head,end?0:yaw,k);
    b.pitch=up=MathUtils.lerp(up,end?.132:pitch,k);
  }
  return {frame,clear};
}
