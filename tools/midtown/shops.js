// Evaluated by verify.py over a running copy of the game.
()=>{
 const {player:s,study,env,scene,cars,camera:cam,renderer}=__game,F=s.colliders.contacts,R=study.avenue.mesh.userData;
 let all=[];
 function test(id,start,end,pass,u=0,third=false,dt=1/30){
   const item=R.sites.find(q=>q.id===id),{x:X,z:Z,heading:h}=item;
   const c=Math.cos(h),n=Math.sin(h);
   s.pos.set(X+c*u+n*start,1.7,Z-n*u+c*start);
   s.active=true;s.thirdPerson=third;s.mode='walk';s.vel.set(0,0,0);s.yaw=s.figure.h=-h;s.pitch=.01;s.onGround=true;
   s.keys.clear();s.keys.add('KeyW');s._follow=null;
   study.update(s.pos);
   let path=[],frames=Math.round(Math.abs(start-end)/4.2/dt)+15;
   let threshold=1e5,hit=0,maxFeet=0,camHits=0,camCar=0,wall=0;
   const depth=()=>(s.pos.x-X)*n+(s.pos.z-Z)*c;
   for(let j=0;j<frames*2+20;j++){
    if(j===frames){s.keys.clear();s.keys.add('KeyS');}
    env.uTime.value+=dt;
    s.update(dt);study.update(cam.position);
    threshold=Math.min(threshold,depth());maxFeet=Math.max(maxFeet,s.pos.y-1.7);
    const a=F.query(s.pos.x,s.pos.z,s.pos.y-1.687,s.pos.y+.14,.331);
    if(a)hit++;
    let p=cam.position;
    if(F.hit(p.x,p.z,p.y-.06,p.y+.06,.052))camHits++;
    if(s._carTest(p.x,p.z,p.y-.04,p.y+.04))camCar++;
    if(s.colliders.hitPoint(p.x,p.z,p.y-.04,p.y+.04))wall++;
    if(j%4===0)path.push([+depth().toFixed(2),+(R.doors.find(q=>q.room.id===id)?.room.progress||0).toFixed(2)]);
   }
   s.keys.clear();
   all.push({id,third,u,hit,camHits,camCar,wall,low:+threshold.toFixed(2),last:+depth().toFixed(2),maxFeet:+maxFeet.toFixed(2),pass,path});
 }
 for(const {id,doorX,doorW} of R.sites){
   test(id,2.343,-2.71,true,doorX);test(id,2.343,-2.71,true,doorX,true);
   // Aim beyond the Mercury ticket queue. At the inner pane a shoulder
   // can legitimately slide the visitor through the neighbouring doorway.
   test(id,1.457,-1.7,false,id===7?3.43:doorX+doorW*.5+.6,true);
 }
 return {all, K:R.sites.map(o=>[o.id,o.x,o.z,o.width,o.heading]),n:R.sites.length,doors:R.doors.length};
}
