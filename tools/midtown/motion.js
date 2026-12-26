// Evaluated by verify.py over a running copy of the game.
()=>{
 const {xmas:x,player:s,study,scene,Vehicle,THREE:T,cars,renderer}=__game,F=s.colliders.contacts;
 const G=(e,n,y=0)=>new T.Vector3(465+e*.8746+n*.4848,y,-239.5+e*.4848-n*.8746),M=v=>[(v.x-465)*.8746+(v.z+239.5)*.4848,(v.x-465)*.4848-(v.z+239.5)*.8746,v.y].map(n=>+n.toFixed(3));
 const yaw=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
 const res={counts:F.counts,chimneys:F.chimneys.filter(c=>c.owner.visible).length,all:F.models.length,types:[...new Set(F.models.map(o=>o.name))],uncontactable:[],tests:[],street:[],drive:[],sky:[]};
 for(const o of [...F.models,...F.chimneys.filter(c=>c.owner.visible)]){
   const size=o.profile.n*o.profile.m;
   let n=0;
   for(let k=0;k<size;k++){
    const q=o.profile;if(!isFinite(q.lo[k])||!isFinite(o.y0)||!isFinite(o.y1)||o.k<.0001)continue;
    const y=o.y0+(Math.floor(k/q.n)+.5)*q.dy*o.k;
    let u=(q.left+(k%q.n+.5)*q.dx)*o.k,v=(q.lo[k]+q.hi[k])*.5*o.k;
    if(q.swap)[u,v]=[v,u];
    const x=o.x+u*o.c+v*o.s,z=o.z-u*o.s+v*o.c;
    const h=F.query(x,z,y-.01,y+.01,.03);
    if(h===o)n++;
    if(n>=5)break;
   }
   if(!n)res.uncontactable.push([o.name,o.id]);
 }
 const walk=(name,e0,n0,e,n,opts={})=>{
   const a=G(e0,n0,opts.alt??1.7),c=G(e,n,a.y),dt=opts.dt||1/60;
   s.active=true;s.thirdPerson=true;s.pos.copy(a);s.onGround=true;s.vel.set(0,0,0);s.mode=opts.mode||'walk';s.yaw=s.figure.h=yaw(a,c);s.pitch=0;
   s.keys.clear();s.keys.add('KeyW');s.keys.add('ShiftLeft');
   study.update(s.pos);
   const test=(p)=>F.query(p.x,p.z,p.y-1.69,p.y+.14,.339)?.name;
   let entry=test(a),frames=Math.ceil((a.distanceTo(c)/(s.mode==='walk'?8.5:45)+.15)/dt),hits=0,cam=0,max=0,first=null;
   for(let i=0;i<frames;i++){
     if(i===opts.jump)s.keys.add('Space');else s.keys.delete('Space');
     s.update(dt);
     const h=test(s.pos);if(h){hits++;first??=h;}
     const k=s.camera.position;
     if(F.hit(k.x,k.z,k.y-.03,k.y+.03,.03))cam++;
     max=Math.max(max,s.pos.y);
   }
   return {name,entry,end:M(s.pos),hits,first,cam,max:+max.toFixed(2)};
 };
 for(const dt of [1/60,1/20]){
  for(const [name,e0,n0,e,n,opts] of [
   ['mail',94,11,85,11],['mail rear',86,11,94,11],['mail jump',94,11,85,11,{jump:Math.round(.32/dt)}],['tower',90,-6.5,79,-6.5],
   ['arch safe',74,0,86,0],['arch side',74,5.35,86,5.35],['arch south',75,-5.35,86,-5.35],
   ['taxi',22,-25.5,12,-25.5],['train',7,-16.5,-4,-16.5],['market',11,17,11,27],
   ['tree',0,5,0,-3],['ginger',-12,9,-24,9],['guard',78,-6.5,89,-6.5],['clear',53,.2,17,.2],
   ['mail fly',95,11,83,11,{mode:'fly',alt:2.2}],['fly above',95,11,83,11,{mode:'fly',alt:6.2}]]){
    res.tests.push({fps:Math.round(1/dt),...walk(name,e0,n0,e,n,{...opts,dt})});
  }
 }
 for(const N of [46.5,47.83,48])res.street.push(walk('w50 '+N,-144,N,-35,N));
 s.mode='walk';s.ride=null;s.keys.clear();
 for(const [name,e0,n0,e,n] of [['mail',97,11,84,11],['arch',73,0,88,0],['train',8,-17,-5,-17],['stall',4,16,4,26],['tree',0,14,0,-12]]){
  const a=G(e0,n0),b=G(e,n),h=yaw(a,b),v=new Vehicle('sedan',[1,.5,.2],a.x,a.z,h);
  const overlap=()=>v._blocked(s.colliders,v.x,v.z);
  v.vx=Math.sin(h)*62;v.vz=-Math.cos(h)*62;const start=overlap();
  let hits=0,max=0;
  for(let j=0;j<6;j++){
    v.update(.05,{boost:true,r:0,f:1,handbrake:false},s.colliders,[],s.bounds,s.surfaces);
    if(overlap())hits++;max=Math.max(max,v.impact);
  }
  res.drive.push({name,start,hits,impact:+max.toFixed(1),end:M(v)});
 }
 const sleigh=x.sleigh,blocked=s._sleighBlocked(sleigh,Math.atan2(-.8746,.4848));
 res.reach=sleigh.reach;
 for(const hi of [10,48]){
   const pos=G(sleigh.reach+27,0,hi);const first=blocked(pos.x,pos.y,pos.z);
   s._sweep(-.8746*72,0,-.4848*72,blocked,pos);
   res.sky.push({hi,first,end:M(pos),hit:blocked(pos.x,pos.y,pos.z)});
 }
 for(const z of [11,-11]){
   s.keys.clear();const a=G(91,z,1.7);s.pos.copy(a);s.yaw=yaw(a,G(99,z,1.7));s.pitch=0;s.mode='walk';s.update(0);
   res.sky.push({camDist:s.camera.position.distanceTo(s.pos),inside:F.hit(s.camera.position.x,s.camera.position.z,s.camera.position.y-.15,s.camera.position.y+.15,.13)});
 }
 const t=F.chimneys.find(o=>o.owner.visible);s.mode='walk';s.keys.clear();s.pos.set(t.x,t.y1+5,t.z);s.vel.set(0,-10,0);s.onGround=false;
 for(let i=0;i<65;i++)s.update(.05);
 res.landing={top:t.y1,level:s.pos.y-1.7,on:s.onGround};
 return res;
 }
