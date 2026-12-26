// In the running winter game, choose clear spawn points around contact surfaces.
// Each trial approaches a prop obliquely with real Player.update(), backs up,
// and when necessary tries walking sideways or turning towards its start.
// Do not translate, reset physics or change obstruction visibility during a trial.
async ({rates=[20,30,60],rays=10}={})=>{
 const g=window.__game,s=g.player,f=s.colliders.contacts,vec=g.THREE.Vector3;
 const choose=[...f.models.filter(o=>o.y0<1.84 && o.y1>.3)], extra=[];
 const seen=new Set(), ntypes={};
 for (const group of f.grid.values())for(const o of group){
   if(seen.has(o)||o.profile||o.y1<.3||o.y0>1.8)continue;
   seen.add(o);
   if(!/rail|fence|street stand|news|post|kiosk|basket|bin|bench|hydrant|box|planter|terrace|lamp|bollard/i.test(o.name))continue;
   const n=ntypes[o.name]||0;if(n>=4)continue;
   extra.push(o);ntypes[o.name]=n+1;
 }
 const a=[...choose,...extra],fail=[],summary=[],ground=new Set();
 const stats={angles:rays,visitorSpawns:0,visitorHits:0,meshObjects:choose.length,extras:ntypes,attempted:0,physical:0,recoil:0,sidestep:0,adjusted:0,skippedEntry:0,paths:0,steps:0,largest:0,horizontal:0,stepUp:0,stepDown:0,cam:0,body:0,skippedFar:0};
 s.active=true;s.mode='walk';s.thirdPerson=true;s.ride=null;
 const snap=v=>[v.x,v.y,v.z].map(q=>+q.toFixed(4));
 const xz=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
 for (let k=0;k<a.length;k++){
  const o=a[k],one=new f.constructor();one._add(o);
  // The previous trial may be a kilometre away. Activate the district before
  // asking which local level-of-detail (and matching contacts) is visible.
  if(k>=choose.length)g.study.update(new vec(o.x,1.7,o.z));
  if(o.owner?.visible===false)continue;
  const row={idx:k,model:o.name,id:o.id,attempts:0,touched:0,other:0,fallback:0};
  for(let i=0;i<rays;i++){
    const phi=(i+.078*k)*Math.PI*2/rays,dx=Math.cos(phi),dz=Math.sin(phi);
    let d=o.radius+.5;
    for(;d>=-.05;d-=.085)if(one.hit(o.x+d*dx,o.z+d*dz,.002,1.84,.34))break;
    if(d<-.05){stats.skippedFar++;continue;}
    const start=new vec(o.x+(d+1)*dx,1.7,o.z+(d+1)*dz);
    const rate=rates[(k+i)%rates.length],dt=1/rate;
    const yaw=Math.atan2(-dx,dz)+[-.27,0,.22,.08,-.14][i%5];
    s.keys.clear();s.yaw=s.figure.h=yaw;s.pitch=-.105;s.pos.copy(start);
    s.onGround=true;s.vel.set(0,0,0);s._follow=null;
    g.study.update(s.pos);
    const byGuest=!!s._crowdHit(start.x,0,start.z)&&!f.hit(start.x,start.z,.001,1.85,.34)
        &&!s.colliders.hit(start.x,start.z,.7,1.85,.35)&&!s._carTest(start.x,start.z,.255,1.85);
    s.update(0);
    if(byGuest){
      stats.visitorSpawns++;
      // Keep the redirected route under test, including the two readers at
      // the bookstore window. Ignore no guest, even on the initial step.
      if(xz(s.pos,start)>1.1||s._crowdHit(s.pos.x,0,s.pos.z)||Math.abs(s.pos.y-1.7)>.01)
          fail.push({k,i,rate,spawn:snap(start),recovered:snap(s.pos),name:o.name});
    }else if(xz(s.pos,start)>.025||Math.abs(s.pos.y-1.7)>.01||f.hit(start.x,start.z,.01,1.84,.33)){stats.skippedEntry++;continue;}
    stats.attempted++;row.attempts++;
    let body=0,cam=0,contact=0,largest=0,horizontal=0,stepUp=0,stepDown=0,started=s.pos.clone(),target=0,first=null;
    const at=new vec(),pos=s.pos;
    const tick=(checking=false)=>{
      at.copy(pos);s.update(dt);stats.steps++;
      largest=Math.max(largest,at.distanceTo(pos));
      // Walking speed limits horizontal travel. The stair solver separately
      // permits a rise of 0.255 m and a drop under gravity in one update.
      horizontal=Math.max(horizontal,xz(at,pos));
      stepUp=Math.max(stepUp,pos.y-at.y);
      stepDown=Math.max(stepDown,at.y-pos.y);
      const h=f.query(pos.x,pos.z,pos.y-1.687,pos.y+.126,.328);
      const z=g.camera.position,ch=f.query(z.x,z.z,z.y-.1,z.y+.1,.1);
      const carLens=s._carTest(z.x,z.z,z.y-.04,z.y+.04);
      if(h){body++;first??=['body',h.name,snap(pos)];}
      if(s._crowdHit(pos.x,pos.y-1.7,pos.z)){
        stats.visitorHits++;body++;first??=['visitor',o.name,snap(pos)];
      }
      if(ch||carLens){cam++;first??=['camera',ch?.name??'vehicle',snap(z)];}
      if(checking){
        const test=f.query(pos.x+.138*Math.sin(yaw),pos.z-.138*Math.cos(yaw),pos.y-1.697,pos.y+.15,.34);
        if(test){contact++;if(test===o)target++;}
      }
    };
    s.keys.add('KeyW');if((k+i)%2)s.keys.add('ShiftLeft');
    for(let b=0;b<Math.ceil(.46*rate);b++)tick(true);
    const end=pos.clone();s.keys.clear();s.keys.add('KeyS');let away=0;
    for(let b=0;b<Math.ceil(.68*rate);b++){tick();away=Math.max(away,xz(end,pos));}
    const back=away;
    if(away<.46){
      row.fallback++;
      for(const key of ['KeyA','KeyD','KeyW','KeyS']){
        s.keys.clear();s.keys.add(key);
        for(let b=0;b<Math.ceil(.42*rate);b++){tick();away=Math.max(away,xz(end,pos));}
        if(away>=.46)break;
      }
    }
    if(away<.46){
       s.keys.clear();s.keys.add('KeyW');
       for(let b=0;b<10&&away<.46;b++){
         s.yaw=Math.atan2(started.x-pos.x,pos.z-started.z)+[0,.5,-.5,-.85,.85,1.2,-1.2,1.57,-1.57,0][b];
         for(let q=0;q<Math.ceil(.33*rate);q++){tick();away=Math.max(away,xz(end,pos));}
       }
       if(away>=.46)stats.adjusted++;
    }else if(back<.46)stats.sidestep++;
    else stats.recoil++;
    stats.horizontal=Math.max(stats.horizontal,horizontal);stats.stepUp=Math.max(stats.stepUp,stepUp);stats.stepDown=Math.max(stats.stepDown,stepDown);
    stats.largest=Math.max(stats.largest,largest);stats.cam+=cam;stats.body+=body;
    if(contact){stats.physical++;row.touched++;if(!target)row.other++;}
    if(target)ground.add(k);
    if(away<.46||body||cam||horizontal>8.51*dt||stepUp>.25501||stepDown>dt*8.5)
       fail.push({k,i,rate,name:o.name,yaw,start:snap(started),end:snap(end),finish:snap(pos),away,back,first,body,cam,largest,horizontal,stepUp,stepDown,contact,target});
    if(away>=.46)stats.paths++;
    s.keys.clear();
  }
  summary.push(row);
  if(k%6===0)await new Promise(res=>setTimeout(res,0));
 }
 stats.targets=ground.size;
 const used=summary.filter(row=>row.attempts!==0);
 stats.testedMesh=used.filter(row=>row.idx<choose.length).length;
 stats.testedExtra=used.length-stats.testedMesh;
 stats.candidates=summary.length;
 return {stats,summary,fail};
}
