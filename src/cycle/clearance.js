export const AXLE=.555;
export const RIDER_SAMPLES=Object.freeze([0,.34,-.34,.65,-.65]);

// The centre may have crossed the node while the rear is still turning.
// Use the actual terminal segments, not a line joining two distant nodes.
function direction(edge,end){
  const pts=edge.edge.pts,reverse=end===edge.forward;
  const a=reverse?pts.length-3:0,b=reverse?a-3:3;
  return end ? Math.atan2(pts[a]-pts[b],pts[b+1]-pts[a+1])
             : Math.atan2(pts[b]-pts[a],pts[a+1]-pts[b+1]);
}

// A cyclist already at the mouth of the destination lane gets through
// first. Check the axis of that lane, not the direction of the car's cab.
// The approach must still have room to stop short of the intersection.
export function bikeInExit(car,rider,offset){
  const out=car.next,p=rider.pos;
  const x=p.x-out.from.x,z=p.z-out.from.z;
  if(x*x+z*z>225||Math.abs(p.y-1.7-(car.y||0))>1.56)return false;
  const exit=direction(out,false);
  if(Math.cos(exit-rider.yaw)<.8||Math.abs(Math.cos(direction(car.de,true)-exit))>.8)return false;
  const c=Math.cos(exit),s=Math.sin(exit);
  const along=x*s-z*c,side=x*c+z*s-offset;
  return Math.abs(side)<1.85&&along>-(car.half+1.4)&&along<car.half+4.5;
}

// Signed room to the tail of a vehicle turning across the bike into
// its lane. A queue behind a line doesn't claim the junction. A car
// already inside it can halt for a crossing pedestrian halfway round
// the bend. The rider must still leave space for its rear to swing.
export function rearGap(car,p,yaw){
  if(!car.de||!car.half||car.yieldBike)return Infinity;
  const leaving=car.enteredFrom&&car.s<car.half+1.5;
  const incoming=leaving?car.enteredFrom:car.de,outgoing=leaving?car.de:car.next;
  if(!outgoing)return Infinity;
  const t=leaving?car.s:car.s-car.de.edge.len;
  // Once the bumper is within the turn envelope the same gap applies
  // down to a standstill. Before that point leave the exit unclaimed.
  const speed=Math.max(0,car.v||0);
  if(t<-(car.half+speed*.62+1.4))return Infinity;
  const exit=direction(outgoing,false);
  if(Math.cos(exit-yaw)<.8||Math.abs(Math.cos(direction(incoming,true)-exit))>.8)return Infinity;
  const s=Math.sin(exit),c=Math.cos(exit),x=p.x-outgoing.from.x,z=p.z-outgoing.from.z;
  const before=z*c-x*s;
  if(before<0||Math.abs(x*c+z*s)>2.32+Math.abs(car.lat))return Infinity;
  return before-car.half-1.38+Math.max(0,t-.16*speed);
}

// When following traffic, leave room for the front tyre and match the
// car's speed before reaching it. This is a speed ceiling, never steering.
// Cross traffic is handled separately by the yielding and contact tests.
export function queueSpeed(cars,p,yaw,room){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  let cap=Math.sqrt(12*Math.max(0,room-.1));
  for(const a of cars){
    if(!a.de||!a.half)continue;
    const facing=Math.cos(yaw-a.h);
    if(facing<.93)continue;
    const dx=a.x-p.x,dz=a.z-p.z,along=s*dx-c*dz;
    if(along<=0||Math.abs(c*dx+s*dz)>1.34)continue;
    const gap=Math.max(0,along-a.half-1.84);
    const v=Math.max(0,(a.v||0)*facing);
    cap=Math.min(cap,v+gap*1.67,Math.sqrt(v*v+11*gap));
  }
  return cap<.135 ? 0 : cap;
}

// Both participants in a crossing reserve the same physical space: 34 cm
// for a walker, 35 for the rider and 31 at either wheel. Negative values
// mean the two bodies intersect. Compare squared distances in metres so
// a tiny frame can still make measurable progress away from an overlap.
export function walkingGap(x,z,s,c){
  const r2=x*x+z*z;
  const nearestWheel=r2+AXLE*AXLE-2*AXLE*Math.abs(x*s-z*c);
  return Math.min(r2-.69**2,nearestWheel-.65**2);
}
