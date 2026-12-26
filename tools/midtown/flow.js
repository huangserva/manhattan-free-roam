// Hold the player across the street and follow every ambulatory visitor
// (not the staff, seated displays or queues). Check net motion, not just
// nonzero animation speed. An oscillating step doesn't get down a block.
({seconds=480,hz=20}={})=>{
  const g=window.__game,{player,study,env}=g;
  const f=player.colliders.contacts;
  const xyz=(e,n)=>new g.THREE.Vector3(465+.8746*e+.4848*n,1.7,-239.5+.4848*e-.8746*n);
  const focus=xyz(-94,47.26);
  const loc=v=>[(v.x-465)*.8746+(v.z+239.5)*.4848,(v.x-465)*.4848-(v.z+239.5)*.8746];
  player.pos.copy(xyz(-94,35));player.mode='walk';player.keys.clear();
  study.update(focus);
  const walkers=study.avenue.mesh.userData.sidewalk;
  const records=walkers.map(p=>({side:p.side,start:p.e,min:p.e,max:p.e,way:p.way,turns:0,minutes:[]}));
  let overlaps=0,touches=0,samples=0,minSeparation=10,unplaced=0;
  const fails=[];
  const round=v=>Math.round(v*1000)/1000;
  const times=seconds/60;
  for(let m=0;m<times;m++){
    const mins=walkers.map(p=>p.e),maxs=mins.slice();
    for(let k=0;k<60*hz;k++){
      env.uTime.value+=1/hz;study.update(focus);
      for(const [i,p] of walkers.entries()){
        const r=records[i];samples++;
        if(!Number.isFinite(p.n)||!Number.isFinite(p.x)){unplaced++;continue;}
        mins[i]=Math.min(mins[i],p.e);maxs[i]=Math.max(maxs[i],p.e);
        if(r.way!==p.way){r.turns++;r.way=p.way;}
        for(let j=i+1;j<walkers.length;j++){
          const a=walkers[j],gap=(a.x-p.x)**2+(a.z-p.z)**2;
          if(gap<.57*.57)overlaps++;
          if(gap<minSeparation**2)minSeparation=Math.sqrt(gap);
        }
        if(f.hit(p.x,p.z,.182,1.742,.26))touches++;
      }
    }
    for(const [i,r]of records.entries()){
      r.min=Math.min(r.min,mins[i]);r.max=Math.max(r.max,maxs[i]);
      r.minutes.push(round(maxs[i]-mins[i]));
      if(r.minutes.at(-1)<8)fails.push([i,m+1,'motion',r.minutes.at(-1)]);
    }
  }
  const bends=[];
  // Compare the clear width past the pair of planters. Probe both direct
  // hits on the box and a family of offset straight paths from each side.
  const near=xyz(-66.69,46.055);
  const box=f.query(near.x,near.z,.02,1.82,.25);
  const hits=[];
  for(const side of [-1,1]){
    for(const n of [46.78,46.83,46.88,46.93,47,47.09,47.16,47.26]){
      for(const hz of [20,30,60]){
        const offset=side===1?-68.5:-63.6;
        const step=.92*8.5/hz;
        for(let d=0;d<4.9;d+=step){
          const pt=xyz(offset+side*d,n);
          const hit=f.query(pt.x,pt.z,.012,1.83,.34,0,.255);
          if(hit===box){hits.push([side,n,hz]);break;}
        }
      }
    }
    const at=xyz(-66.69,46.05);
    for(let d=0;d<2;d+=.04){
      at.copy(xyz(-66.69+side*(2-d),46.05));
      if(f.query(at.x,at.z,.02,1.82,.34)===box){bends.push(round(loc(at)[0]));break;}
    }
  }
  return {hz,seconds,samples,minSeparation:round(minSeparation),overlaps,touches,unplaced,
    planter:{name:box?.name,at:box&&loc(box).map(round),obstructed:hits,headOn:bends},
    records:records.map(r=>({...r,start:round(r.start),min:round(r.min),max:round(r.max)})),fails};
}
