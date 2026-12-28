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

// A long body merging from the next lane can catch the rider between
// its front corner and the curb even when its centre is still behind.
// Look down the rider's axis. Only yield for a closing angle, on this
// level, from alongside or behind. The brake cap falls with lateral
// clearance. The actual swept-body checks remain in force as well.
export function mergeRoom(car,rider,width){
  const p=rider.pos,dx=p.x-car.x,dz=p.z-car.z;
  if(dx*dx+dz*dz>(car.half+12)**2||Math.abs(p.y-1.7-car.y)>1.54)return Infinity;
  const yaw=rider.yaw;
  if(Math.cos(car.h-yaw)<.87)return Infinity;
  const across=Math.sin(car.h-yaw);
  if(Math.abs(across)<.052)return Infinity;
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const ahead=dx*s-dz*c,side=dx*c+dz*s;
  if(ahead<0||ahead>car.half+7||side*across<=0)return Infinity;
  const room=(Math.abs(side)-width*.5-.82)/Math.abs(across)-car.half;
  if(room>Math.max(2,car.v*.92))return Infinity;
  return Math.max(0,room-1.4);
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
    if(along<=0)continue;
    const side=c*dx+s*dz;
    let merge=false;
    if(Math.abs(side)>1.34){
      // When the next lane feeds into ours, do not try to pass the
      // nose of a turning bus. Otherwise it stops for our rear wheel
      // just as our front wheel stops for it. Parallel traffic and
      // drivers already waiting to turn are free to stay alongside.
      const across=Math.sin(a.h-yaw);
      if(a.yieldBike||side*across>=0||Math.abs(across)<.055)continue;
      const horizon=a.half+Math.min(7,2+.78*(a.v||0));
      if(Math.abs(side)>1.51+Math.abs(across)*horizon)continue;
      merge=true;
    }
    const gap=Math.max(0,along-a.half-1.84);
    const v=Math.max(0,(a.v||0)*facing);
    // A cab can be ahead with its rear axle still level with us.
    // Matching its speed immediately would pin our wheel to its flank.
    if(merge&&!gap)cap=Math.min(cap,v*along/(a.half+1.84));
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
