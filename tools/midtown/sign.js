// First walk intentionally into the sign. Then step to the side and continue
// to the mailbox. No position change or disabling of contacts between legs.
()=>{
  const {player:p,study,camera:k}=window.__game;
  const f=p.colliders.contacts,checks=[];
  const c=.8746,s=.4848;
  const location=()=>[(p.pos.x-465)*c+(p.pos.z+239.5)*s,(p.pos.x-465)*s-(p.pos.z+239.5)*c];
  for(const fps of [20,30,60]){
    let body=0,cam=0,blockedBy='',length=0;
    const tick=()=>{
      const prev=p.pos.clone();
      p.update(1/fps);
      const a=p.pos;
      if(f.hit(a.x,a.z,a.y-1.688,a.y+.132,.327))body++;
      if(f.hit(k.position.x,k.position.z,k.position.y-.06,k.position.y+.06,.055))cam++;
      length+=prev.distanceTo(a);
    };
    p.pos.set(465+89*c+28*s,1.7,-239.5+89*s-28*c);
    p.mode='walk';p.thirdPerson=true;p.active=true;p.yaw=Math.atan2(-s,-c);p.pitch=0;
    p.keys.clear();p.vel.set(0,0,0);p._follow=null;p.onGround=true;study.update(p.pos);
    p.keys.add('KeyW');
    for(let j=0;j<fps*2;j++)tick();
    const [e,n]=location(),speed=p.speed;
    for(let d=.02;d<.55;d+=.015){
      const obj=f.query(p.pos.x-s*d,p.pos.z+c*d,.005,1.85,.34);
      if(obj){blockedBy=obj.name;break;}
    }
    p.keys.clear();p.keys.add('KeyD');
    for(let j=0;j<fps && location()[0]>87.71;j++)tick();
    p.keys.clear();
    for(let j=0;j<fps*.35;j++)tick();
    const bypass=location()[0];
    p.keys.add('KeyW');
    for(let j=0;j<fps*4 && location()[1]>13.25;j++)tick();
    p.keys.clear();
    for(let j=0;j<fps*.35;j++)tick();
    const [x,z]=location();
    checks.push({fps,e,n,speed,blockedBy,bypass,x,z,length,body,cam,mail:Math.hypot(x-89,z-11)<2.975});
  }
  return checks;
}
