import {wrap,bearing} from './turns.js';
import {LENGTH,AXLE} from '../cycle/motion.js';

// Steering for the untimed ride. No input synthesis, pose corrections,
// speed boosts or collision exceptions. Pedalling and braking stay manual.
// Keep a short tail of the preceding leg after entering a checkpoint, so
// the bar doesn't snap towards a turn still on the far side of the gate.
export function makeCoach(plan){
  const path=[],ends=[0];
  let length=0;
  for(const {pts} of plan.legs){
    for(let i=0;i+3<pts.length;i+=2){
      const x=pts[i],z=pts[i+1],dx=pts[i+2]-x,dz=pts[i+3]-z;
      const span=Math.hypot(dx,dz);
      if(span<.001)continue;
      path.push({x,z,u:dx/span,v:dz/span,at:length,span});
      length+=span;
    }
    ends.push(path.length);
  }
  function ahead(i,s){
    while(i+1<path.length&&path[i+1].at<s)i++;
    const {x,z,u,v,at}=path[i];
    return {x:x+u*(s-at),z:z+v*(s-at)};
  }
  return function aim(p,yaw,speed,index){
    const x=p.x-Math.sin(yaw)*AXLE,z=p.z+Math.cos(yaw)*AXLE;
    const start=ends[index-1],stop=ends[index];
    if(stop==null||!path[start])return;
    const low=path[start].at-21;
    let i=start;
    while(i>0&&path[i].at>low)i--;
    let near=-1,s=0,dist2=8*8;
    for(;i<stop;i++){
      const {x:a,z:b,u,v,span,at}=path[i];
      const t=Math.min(span,Math.max(0,(x-a)*u+(z-b)*v));
      const d=(x-a-t*u)**2+(z-b-t*v)**2;
      if(d>=dist2)continue;
      near=i;s=at+t;dist2=d;
    }
    if(near<0)return;
    const to=d=>ahead(near,s+d);
    const far=to(3.1+.34*speed);
    const a=wrap(bearing(far.x-x,far.z-z)-yaw);
    if(Math.abs(a)>1.55)return;
    const steer=Math.atan2(2*LENGTH*Math.sin(a),Math.max(1,Math.hypot(far.x-x,far.z-z)));
    // Slow for the bend in front of the rider, not after reaching it.
    const q=to(4),w=to(10),e=to(17);
    const forward=bearing(q.x-x,q.z-z),mid=bearing(w.x-q.x,w.z-q.z);
    const bend=Math.max(Math.abs(a),Math.abs(wrap(mid-forward)),Math.abs(wrap(bearing(e.x-w.x,e.z-w.z)-mid))*.72);
    const pace=Math.max(3.6,9.3-bend*6.1);
    return {steer,pace,offset:Math.sqrt(dist2)};
  };
}
