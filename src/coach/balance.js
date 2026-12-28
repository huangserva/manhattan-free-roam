// A critically damped, short-travel body above a rigid road chassis.
// Derive the traffic brake cue from the speed actually supplied by the
// traffic solver. Never use an instance index for a persistent state.
const clamp=(x,n)=>Math.max(-n,Math.min(n,x));
const history=new WeakMap();
export function balance(attr,i,c,running,time){
  if(!running){
    history.delete(c);
    attr.setXYZW(i,0,0,0,0);
    return;
  }
  const v=c.speed??c.v??0;
  let s=history.get(c);
  if(!s || time-s.time>.32 || time<s.time){
    s={v,time,h:c.h,x:0,y:0,dx:0,dy:0,brake:0,blink:0,direction:0};
    history.set(c,s);
  }
  const dt=time-s.time;
  if(dt>.0001){
    const acc=(v-s.v)/dt;
    const yaw=Math.atan2(Math.sin(c.h-s.h),Math.cos(c.h-s.h))/dt;
    const x=clamp(acc*.00107,.0108);
    const y=clamp(v*yaw*.002,.016);
    // Analytical step for a damped spring. Both angles decay at rest.
    const k=13, e=Math.exp(-k*dt);
    const ax=s.dx+k*(s.x-x),ay=s.dy+k*(s.y-y);
    s.x=clamp(x+((s.x-x)+ax*dt)*e,.0108);
    s.y=clamp(y+((s.y-y)+ay*dt)*e,.016);
    s.dx=(s.dx-k*ax*dt)*e;s.dy=(s.dy-k*ay*dt)*e;
    if((v>0 && acc < -2.61)||c.braking)s.brake=time+.194;
    if(Math.abs(yaw)>.236 && Math.abs(v)>1.6){
      s.blink=time+.732;s.direction=Math.sign(yaw*v);
    }
    s.v=v;s.h=c.h;s.time=time;
  }
  attr.setXYZW(i,s.x,s.y,(s.brake>time||c.braking)?1:0,s.blink>time?s.direction:0);
}
