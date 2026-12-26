// Repeat the approach to the hotel with moving pedestrians. Alternate starting
// times by keeping the same crowd alive. Each run starts well before the boxes.
({rates=[20,30,60],runs=6}={})=>{
  const g=__game,s=g.player,f=s.colliders.contacts,results=[];
  const local=v=>[(v.x-465)*.8746+(v.z+239.5)*.4848,(v.x-465)*.4848-(v.z+239.5)*.8746];
  const e0=61.5;
  s.active=true;s.mode='walk';s.thirdPerson=false;s.pitch=.032;
  for (const fps of rates)for(let j=0;j<runs;j++){
    const n=[47.32,47.45,47.75][j%3],dt=1/fps;
    s.pos.set(465+e0*.8746+n*.4848,1.7,-239.5+e0*.4848-n*.8746);
    s.vel.set(0,0,0);s.onGround=true;s.yaw=Math.atan2(.8746,-.4848);s.keys.clear();
    let contacts=0,people=0,t=0,min=90;
    const tick=()=>{
      g.env.uTime.value+=dt;
      s.update(dt);
      g.study.update(s.pos);
    };
    for(let i=0;i<(j*.39+.133)*fps;i++)tick();
    s.keys.add('KeyW');if(j%2===0)s.keys.add('ShiftLeft');
    const cap=fps*(j%2===0?5.69:9.6);
    for(;t<cap;t++){
      tick();
      const q=s.pos,k=g.camera.position;
      if(f.hit(q.x,q.z,q.y-1.68,q.y+.12,.326)||f.hit(k.x,k.z,k.y-.064,k.y+.064,.06))contacts++;
      for(const person of s.visitors){
        const dx=Math.hypot(q.x-person.x,q.z-person.z);
        min=Math.min(dx,min);if(dx<.47)people++;
      }
      if(local(q)[0]>=86.5)break;
    }
    const [e1,n1]=local(s.pos);
    results.push({fps,run:j,runFast:j%2===0,n,e1,n1,sec:(t+1)*dt,min,contacts,people});
    s.keys.clear();
  }
  return results;
}
