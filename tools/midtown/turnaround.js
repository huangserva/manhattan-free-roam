// Five observed positions at the hotel. Replay the approach, the turn,
// and the follow-on queue independently. Do not relocate anyone mid-run.
({rates=[20,30,60],duration=60}={})=>{
 const g=window.__game,s=g.player,f=s.colliders.contacts;
 const point=(e,n)=>new g.THREE.Vector3(465+.8746*e+.4848*n,1.7,-239.5+.4848*e-.8746*n);
 const eye=point(73,47.54);
 const people=g.study.avenue.mesh.userData.sidewalk.filter(a=>a.side===2);
 const cases=[
   [[81.582,48.304,1],[30.123,47.277,1],[80.928,48.3,1],[79.995,47.712,1],[80.283,48.295,1]],
   [[82.014,49.065,-1,.62],[32.214,47.29,1],[82.036,48.398,-1,1.17],[82.025,47.803,-1,1.77],[81.404,48.303,1]],
   [[80.284,48.295,1],[80.881,48.299,1],[80.074,47.742,1],[82.025,48.106,-1],[81.47,48.303,1]],
   [[80.879,48.242,1],[81.658,47.633,1],[81.043,47.628,1],[82.025,48.106,-1],[81.47,48.303,1]]
 ];
 const round=x=>Math.round(x*10000)/10000;
 const report={rates,duration,runs:[],errors:[]};
 s.mode='walk';s.vehicle=null;s.keys.clear();
 for(const rate of rates)for(const [kind,initial]of cases.entries()){
   s.pos.copy(point(86.1,46.9));
   for(const [i,p] of people.entries()){
     const [e,n,way,pause=0]=initial[i],{x,z}=point(e,n);
     Object.assign(p,{x,z,e,n,way,pause,next:e+way*19});
   }
   let gap=99,longest=0,step=0,touches=0,overlaps=0;
   const extent=people.map(p=>({lo:p.e,hi:p.e,wait:0}));
   for(let j=0;j<duration*rate;j++){
     if(j===rate*11)s.pos.copy(point(86.1,44.2));
     const before=people.map(p=>[p.e,p.n]);
     g.env.uTime.value+=1/rate;g.study.update(eye);
     for(const [i,p]of people.entries()){
       const b=extent[i];
       const d=Math.hypot(before[i][0]-p.e,before[i][1]-p.n);
       step=Math.max(step,d);
       b.lo=Math.min(b.lo,p.e);b.hi=Math.max(b.hi,p.e);
       b.wait=d<.0001?b.wait+1:0;
       longest=Math.max(longest,b.wait/rate);
       if(f.hit(p.x,p.z,.18,1.742,.26)||s.colliders.hit(p.x,p.z,.55,1.76,.268))touches++;
       for(const a of s.visitors)if(a!==p){
         const dist=Math.hypot(a.x-p.x,a.z-p.z);
         if(dist<.57)overlaps++;
         gap=Math.min(gap,dist);
       }
     }
   }
   const progress=extent.map(b=>round(b.hi-b.lo));
   const end=people.map(p=>[round(p.e),round(p.n),p.way]);
   const row={rate,kind,touches,overlaps,progress,step:round(step),gap:round(gap),longest:round(longest),end};
   if(touches||overlaps||Math.min(...progress)<16||longest>14||step*rate>2.6)report.errors.push([kind,rate]);
   report.runs.push(row);
 }
 return report;
}
