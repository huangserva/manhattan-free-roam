import {head,track,bores,stop} from './alignment.js';

// This is an in-game timetable, not transit information. Distances are
// measured along the projection of the tracks. Only the centre track runs
// through the station. The two outside services brake, dwell, then start.
export const services=4,consists=5,spacing=15.38,half=7.496,pivot=5.34,axle=1.04,wheel=.364;
export const dwell=6.8,period=60;
const rate=1.39,speed=16.66,run=speed/rate;
// The platforms straddle the arch, at opposite ends of the intersection.
// The offset places both wraps beyond the portals, even for the last axle.
const before=(period-dwell)*.5-stop/speed;
export const phase=t=>((t+before)%period+period)%period-before;
export function local(t){
  const delta=t<0?t:Math.max(0,t-dwell);
  const q=Math.abs(delta),v=Math.min(speed,rate*q);
  const x=q<run?v*q*.5:speed*(q-.5*run);
  const a=Math.min(1,Math.max(0,Math.min(t-.62,dwell-.82-t)/.96));
  return {x:x*Math.sign(delta),v,door:a*a*(3-2*a)};
}
export function timetable(t,index){
  if(index>=2){
    // One working track, alternating directions. The last truck must
    // clear the tunnel before a train can enter from the same end.
    const q=((t-14.64+30*(3-index))%60+60)%60-30;
    const dir=index===2?-1:1;
    return {x:20.65*q*dir,z:0,v:20.65,door:0,dir,t:q,express:true};
  }
  const dir=index?-1:1,a=phase(t+index*30),p=local(a);
  return {...p,x:(p.x-stop)*dir,z:dir*track,dir,t:a};
}
// Orient the sprung body on its two pivots, each frame on its two axles.
// This prevents the end wheels from hanging above the vertical easement.
export function frame(x,dir){
  const f=head(x+dir*axle),r=head(x-dir*axle);
  return {x,y:(f+r)*.5,pitch:Math.atan2(f-r,2*axle)};
}
export function pose(service,index){
  const {dir,z}=service,x=service.x+dir*spacing*((consists-1)/2-index);
  if(x+half+.19<bores[0]||x-half-.19>bores[1])return null;
  const a=frame(x+dir*pivot,dir),b=frame(x-dir*pivot,dir);
  return {x,y:(a.y+b.y)*.5,z,dir,pitch:Math.atan2(a.y-b.y,2*pivot),a,b};
}
