()=>{
  const g=__game,s=g.player,field=s.colliders.contacts;
  const grid=o=>[(o.x-465)*.8746+(o.z+239.5)*.4848,(o.x-465)*.4848-(o.z+239.5)*.8746];
  const place=(e,n)=>s.pos.set(465+e*.8746+n*.4848,1.7,-239.5+e*.4848-n*.8746);
  const result={samples:0,worst:[],guests:[],passes:[]}, seen=new Set();
  let global=1;
  for(const rate of [20,30,60])for(const run of [false,true])for(const side of [1,-1]){
    const dt=1/rate, e0=side===1?-144:-36;
    s.keys.clear();s.mode='walk';s.active=true;s.yaw=s.figure.h=Math.atan2(side*.8746,-side*.4848);s.pitch=.027;
    s.thirdPerson=true;s._follow=null;s.vel.set(0,0,0);s.onGround=true;
    place(e0,47.26);g.study.update(s.pos);
    const tick=()=>{g.env.uTime.value+=dt;s.update(dt);g.study.update(s.pos);};
    for(let j=0;j<rate*.68;j++)tick();
    s.keys.add('KeyW');if(run)s.keys.add('ShiftLeft');
    const q={rate,side,run,time:0,min:60,hits:0,cam:0,behind:[],e:e0,success:false};
    for(let j=0;j<rate*(run?16:30);j++){
      tick();result.samples++;
      const [e,n]=grid(s.pos);q.e=+e.toFixed(3);q.time=(j+1)*dt;
      const p=s.pos,k=g.camera.position;
      if(field.hit(p.x,p.z,p.y-1.686,p.y+.13,.326))q.hits++;
      if(field.hit(k.x,k.z,k.y-.1,k.y+.1,.1)||s._carTest(k.x,k.z,k.y-.04,k.y+.04))q.cam++;
      for (const a of s.visitors){
        const r=Math.hypot(a.x-p.x,a.z-p.z);q.min=Math.min(q.min,r);
        if(r<global){global=r;result.worst=[rate,run,side,e,n,a.kind,a.group,a.e,a.n];}
        if(a.group&&!seen.has(a)){seen.add(a);result.guests.push([a.group,a.e,a.n]);}
        if(r<.8 && q.behind.length<2)q.behind.push([a.kind,a.group,a.e,a.n]);
      }
      if((e-e0)*side>=107.65){q.success=q.min>.464&&!q.hits&&!q.cam;break;}
    }
    q.min=+q.min.toFixed(4);
    q.behind=s.visitors.filter(a=>Math.hypot(a.x-s.pos.x,a.z-s.pos.z)<1).map(o=>[o.kind,o.e,o.n,o.group]);
    result.passes.push(q);
  }
  s.keys.clear();
  return result;
}
