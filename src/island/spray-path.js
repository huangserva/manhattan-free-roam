// Distances in metres, local +Z across the road. The standpipe is the
// origin. A crossing must intersect the live part of the spray in 3D.
export const gravity=9.81;
export const outlet={y:.465,z:.296};
export const opening=.5;
export const hold=9.6;
export const finish=hold+2.6;
export const lane=4.43;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
export function valve(age){
  return ease(clamp(age/opening))*(1-ease(clamp((age-hold)/.61)));
}
// The fan, rather than the base of the standpipe, rises with pressure.
// Solve the launch velocity from its intended landing point.
export function stream(p){
  const up=2.79+4.87*p;
  const time=(up+Math.sqrt(up*up+2*gravity*outlet.y))/gravity;
  const range=2.54+4.51*p;
  return {up,time,range,out:(range-outlet.z)/time};
}
export function level(p,z){
  const {up,time,out}=stream(p);
  const t=(z-outlet.z)/out;
  return t<0||t>time?0:Math.max(0,outlet.y+t*(up-.5*gravity*t));
}
export function spot(pipe,side,depth){
  return {x:pipe.x+pipe.c*side+pipe.s*depth,z:pipe.z-pipe.s*side+pipe.c*depth};
}
export function local(pipe,p){
  const x=p.x-pipe.x,z=p.z-pipe.z;
  return {u:x*pipe.c-z*pipe.s,v:x*pipe.s+z*pipe.c};
}
export function approach(pipe){
  const {dir,length}=pipe;
  return {...spot(pipe,dir*length,lane),yaw:Math.atan2(-dir*pipe.c,-dir*pipe.s),opening:48};
}
export function facePipe(pipe,pos,yaw){
  const {u,v}=local(pipe,pos);
  const forward=pipe.c*Math.sin(yaw)+pipe.s*Math.cos(yaw);
  const right=pipe.s*Math.sin(yaw)-pipe.c*Math.cos(yaw);
  // Aim down the street, not at the actor on the pavement. A projected
  // line through the fan also permits cyclists arriving from the rear.
  const lead=-u/forward;
  const ahead=v+right*lead;
  const asking=Math.abs(forward)>.537&&lead>1.6&&lead<33&&v>1.19&&v<9.65&&ahead>.22&&ahead<8.6;
  return {u,v,ahead,lead,asking};
}
export function underArch(previous,now,age){
  if(!previous||!Number.isFinite(age))return false;
  const step=now.u-previous.u;
  if(Math.abs(step)<1e-6||Math.hypot(step,now.v-previous.v)>1.85)return false;
  const pass=-previous.u/step;
  if(pass<=0||pass>1)return false;
  const z=previous.v+(now.v-previous.v)*pass;
  if(z<1.77||z>6.33)return false;
  const flight=(z-outlet.z)/stream(1).out;
  // A cyclist crossing as the cap first lifts shouldn't get credit for
  // water that hasn't arrived. The last drops can still count on closing.
  const power=valve(age-flight);
  return power>.64&&level(power,z)>1.84;
}
