// One controlled fifth-avenue approach on the actual road graph. Tests pass
// in a private scene. In Chrome run this last, before closing the test page.
export function cycleCrossing({player:p,graph,traffic}) {
  const edge=graph.edges.find(e=>e.name==='5th Avenue' &&
    Math.abs(e.fwd.from.x-419.7)<.5 && Math.abs(e.fwd.from.z-51.2)<.5);
  if(!edge || graph.laneCount(edge)<3)throw Error('Missing 5th Avenue test lane');
  const de=edge.fwd,lat=graph.laneOffset(edge,2),mid=edge.len*.52;
  const point=graph.pose(de,mid,lat,{}),cs=Math.cos(point.h),sn=Math.sin(point.h);
  const report=[],k=p.cycle;
  for(const old of traffic.cars)traffic._leave(old);
  traffic.cars.length=0;
  for(const rate of [20,30,60])for(const gap of [11,16]){
    const dt=1/rate;
    const car={de,s:mid-gap,lat,v:11,half:2.3,hit:0,pace:1,lane:2,type:'sedan',stuck:0,next:null,done:false};
    graph.pose(de,car.s,lat,car);
    de.cars.push(car);traffic.cars.push(car);
    p.stopCycle();p.mode='walk';p.active=p.onGround=true;p.keys.clear();
    p.pos.set(point.x-cs*4.3,1.7,point.z-sn*4.3);
    p.yaw=point.h+Math.PI/2;
    if(!p.startCycle())throw Error('Cannot start at test lane: '+k.reason);
    let minGap=Infinity,bikeYielded=false,carYielded=false,resumed=false;
    const start=k.distance;
    for(let i=0;i<rate*7.5;i++){
      // In the second case the rider brakes and waits in the marked lane.
      const pause=gap===16 && i/rate>=1.27 && i/rate<4.9;
      p.keys.clear();p.keys.add(pause||k.distance-start>7.6?'Space':'KeyW');
      p.update(dt);
      traffic._drive(car,dt,[{x:p.pos.x,y:0,z:p.pos.z},...k.wheels]);
      const x=p.pos.x-car.x,z=p.pos.z-car.z;
      const along=x*sn-z*cs,side=Math.abs(x*cs+z*sn);
      const separation=Math.hypot(Math.max(0,Math.abs(along)-car.half-.35),
        Math.max(0,side-p.carTypes.sedan.w*.5-.912));
      minGap=Math.min(minGap,separation);
      if(k.reason==='car'&&!k.speed && side>2.65)bikeYielded=true;
      if(car.v<.21 && side<2.5 && along>car.half)carYielded=true;
      if(side>2.9 && car.v>2 && k.distance-start>7)resumed=true;
    }
    traffic._leave(car);traffic.cars.length=0;
    report.push({rate,gap,bikeYielded,carYielded,resumed,minGap:+minGap.toFixed(3)});
  }
  p.stopCycle();p.keys.clear();
  return report;
}
