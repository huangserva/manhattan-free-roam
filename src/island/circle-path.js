// One revolution on the inside of the three pools. An unwrapped angle
// measures progress, so reversing over the seam cannot earn a second lap.
import {polarAngle,polarRadius,radial} from './circle-plan.js';
import {AXLE,LENGTH} from '../cycle/motion.js';

const turn=2*Math.PI;
const wrap=a=>a-turn*Math.round(a/turn);
export const radius=10.4;
export const start=2.642;
export const tangent=t=>Math.PI/2-t+Math.asin(AXLE/radius);
export function launchPoint(a=start){
  const [x,z]=radial(a,radius);
  return {x,z,yaw:tangent(a),opening:42};
}
export function islandPoint(span,t=10,u=0){
  const [x,z]=span.at(span.w*.5+u,t);
  return {x,z,yaw:-span.angle,opening:38};
}
export function locate({x,z},h){
  const a=polarAngle(x,z);
  return {a,across:polarRadius(x,z)-radius,aim:wrap(tangent(a)-h),from:wrap(a-start)};
}
export function mayJoin(s){
  return Math.abs(s.across)<1.51&&Math.abs(s.from)<.35&&Math.abs(s.aim)<1.1;
}

export function lap(spot,pools){
  let last=spot.a,arc=spot.from,stamp=0;
  let lost=false;
  const gates=pools.map(o=>o.theta-start+(o.theta<start?turn:0)).sort((a,b)=>a-b);
  const left=()=>(turn-arc)*radius;
  function tick(pos,yaw,ds){
    if(lost)return false;
    const {a,across}=locate(pos,yaw);
    const delta=wrap(a-last);
    last=a;
    // Steering in place and changing direction do not add distance. Do
    // not count a jump between map markers, a shortcut or a lost focus.
    if(Math.abs(across)>3.17||Math.abs(delta)>.38||
      Math.abs(delta)*(radius-3.17)>Math.abs(ds)+.18){
      lost=true;
      return false;
    }
    arc+=delta;
    while(stamp<gates.length&&arc>=gates[stamp])stamp++;
    return stamp===gates.length&&left()<.21;
  }
  function coach(pos,h,speed,brake=false){
    if(lost)return;
    const q=locate(pos,h);
    if(Math.abs(q.aim)>1.27||Math.abs(q.across)>3.17)return;
    const hold=brake||left()<=.113;
    const pace=hold?0:Math.min(6.78,Math.sqrt(8.03*Math.max(0,left()-.06)));
    const steer=-Math.asin(LENGTH/radius)+.74*q.aim-(.172-.044*Math.min(1,Math.abs(speed)/6))*q.across;
    return {pace,steer:hold?0:Math.max(-.466,Math.min(.466,steer)),hold};
  }
  return {tick,coach,gates,left,get stamp(){return stamp;},get lost(){return lost;}};
}

// On the plaza walkers can see around the bend. They take a short step
// out of the rider's line, always through the regular swept collision test.
// Do not treat a whole circle, an entire footway or a stopped bike as busy.
export function courtesy(span,phase,bike,person,step,x=person.x,z=person.z){
  if(!phase||person.y>1.83||Math.abs(bike.x-person.x)>11||Math.abs(bike.z-person.z)>11)return;
  let side,dx,dz,ahead;
  if(phase==='ride'){
    const theta=polarAngle(person.x,person.z);
    ahead=wrap(theta-polarAngle(bike.x,bike.z))*radius;
    if(ahead< -1.46||ahead>9.66)return;
    side=polarRadius(person.x,person.z)-radius;
    dx=Math.sin(theta);dz=Math.cos(theta);
  }else if(phase==='hall'){
    const [u,v]=span.toLocal(person.x,person.z);
    ahead=span.toLocal(bike.x,bike.z)[1]-v;
    if(ahead< -1.46||ahead>10.67)return;
    side=u-span.w/2;
    dx=Math.cos(span.angle);dz=-Math.sin(span.angle);
  }else return;
  const normal=Math.sign(side||1);
  const gap=1.321-Math.abs(side);
  if(gap<=0){
    // Someone reaching the edge may continue along it or move further
    // away. Do not oscillate across the same painted line every tick.
    const toward=((x-person.x)*dx+(z-person.z)*dz)*normal;
    if(toward>=gap)return;
    return {x:x+normal*dx*(gap-toward),z:z+normal*dz*(gap-toward)};
  }
  const shift=normal*Math.min(step,gap);
  return {x:person.x+dx*shift,z:person.z+dz*shift};
}

// Keep the display in view with room for a full turn. The guided ride
// releases on manual steering; the physical barriers are always present.
export function pierCoach(span,pos,yaw){
  const [u,v]=span.toLocal(pos.x,pos.z);
  if(Math.abs(wrap(yaw+span.angle))>.18||Math.abs(u-span.w*.5)>.72||v< -9.7||v>14)return;
  return {steer:0,hold:v< -7.37,pace:Math.min(5.77,Math.sqrt(8*Math.max(0,v+7.42)))};
}
