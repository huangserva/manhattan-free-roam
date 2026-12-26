// Run last. Use the actual map graph and vehicle integration with known
// arrivals. No cuts, pose corrections or repositioning during a crossing.
() => {
  const g=window.__game,{player:s,traffic,graph,study,env}=g;
  const pt=(e,n,y=1.7)=>new g.THREE.Vector3(465+.8746*e+.4848*n,y,-239.5+.4848*e-.8746*n);
  const eye=pt(94,42),field=s.colliders.contacts;
  s.mode='walk';s.pos.copy(pt(86.1,46.9));s.keys.clear();
  g.loose.length=0;s.vehicle=null;
  for(const car of traffic.cars)traffic._leave(car);
  traffic.cars.length=0;
  study.update(eye);
  const {walkers}=study.avenue.mesh.userData.crossing;
  const approaches=graph.edges.flatMap(e=>[e.fwd,e.rev]).filter(d=>d?.light);
  if(approaches.length!==2||walkers.length!==14)throw Error('Missing Fifth Avenue approaches or walkers');
  const red=(t,axis)=>(t+25*axis)%50>=22;
  const stats=[],issues=[];
  let errors=0;
  const problem=(...args)=>{errors++;if(issues.length<12)issues.push(args);};
  const spawn=(axis,report)=>{
    const de=approaches.find(d=>d.light.axis===axis),e=de.edge;
    const next=de.to.out.find(d=>d.edge.name===e.name)??de.to.out.find(d=>{
      const k={},l={};graph.pose(de,e.len,0,k);graph.pose(d,0,0,l);
      return Math.cos(k.h-l.h)>.95;
    });
    if(!next)throw Error('No straight exit for '+e.name);
    const c={de,s:e.len-42,lat:graph.laneOffset(e,0),v:10,half:s.carTypes.sedan.len/2,
      hit:0,pace:1,lane:0,type:'sedan',stuck:0,next,done:false,
      log:{name:e.name,axis,stop:null,line:null,release:null,cleared:null}};
    graph.pose(de,c.s,c.lat,c);de.cars.push(c);traffic.cars.push(c);report.push(c.log);
  };
  const round=v=>Math.round(v*1000)/1000;
  let base=Math.ceil((env.uTime.value+50)/50)*50;
  for(const rate of [20,30,60]){
    const dt=1/rate;
    const r={rate,vehicles:[],starts:0,arrivals:0,latest:[0,0],steps:0,minGap:10};
    const last=walkers.map(p=>p.crossing);
    // Give the arriving pedestrians from an earlier view a complete cycle
    // to settle before measuring two consecutive cycles in opposite directions.
    for(let k=-50*rate;k<108*rate;k++){
      const t=k/rate,now=base+t;
      env.uTime.value=traffic.clock=now;
      if(k===rate||k===51*rate)spawn(1,r.vehicles);
      if(k===26*rate||k===76*rate)spawn(0,r.vehicles);
      const movers=walkers.filter(w=>w.crossing);
      for(const c of traffic.cars.slice()){
        traffic._drive(c,dt,movers);
        const log=c.log;
        if(c.de.light){
          const gap=c.de.edge.len-c.s-c.de.light.bar-c.half;
          if(red(now,log.axis)&&gap<-.02)problem(rate,t,'red',log.name,gap);
          if(c.v<.08&&log.stop==null){log.stop=round(t);log.line=round(gap);}
          if(c.v>.25&&log.stop!=null&&log.release==null){
            log.release=round(t);if(red(now,log.axis))problem(rate,t,'released early');
          }
        }else if(c.s>17){
          log.cleared=round(t);traffic._leave(c);traffic.cars.splice(traffic.cars.indexOf(c),1);
        }
      }
      study.update(eye);
      for(const [i,p] of walkers.entries()){
        if(k>=0&&k<100*rate){
          r.steps++;
          const ph=(now+25*p.axis)%50;
          if(p.crossing&&!last[i]){
            if(ph>=22)problem(rate,t,i,'late start');
            r.starts++;
          }
          if(!p.crossing&&last[i]){
            r.arrivals++;r.latest[p.axis]=Math.max(r.latest[p.axis],round(ph));
          }
          if(p.crossing&&ph>=22)problem(rate,t,i,'on road');
          if(s._carTest(p.x,p.z,.084,1.87))problem(rate,t,i,'car');
          if(field.hit(p.x,p.z,.08,1.82,.27))problem(rate,t,i,'prop');
          let gap=10;
          for(const a of s.visitors)if(a!==p)gap=Math.min(gap,(p.x-a.x)**2+(p.z-a.z)**2);
          r.minGap=Math.min(r.minGap,Math.sqrt(gap));
          if(gap<.535**2)problem(rate,t,i,'person',round(Math.sqrt(gap)));
        }
        last[i]=p.crossing;
      }
    }
    r.minGap=round(r.minGap);
    if(r.starts!==28||r.arrivals!==28)problem(rate,'incomplete',walkers.map(p=>[p.group,p.d,p.crossing]));
    for(const c of r.vehicles)if(c.stop===null||c.release===null||!c.cleared||c.line<-.02||c.line>.3)problem(rate,'stop line',c);
    stats.push(r);base+=200;
  }
  return {stats,errors,issues};
}
