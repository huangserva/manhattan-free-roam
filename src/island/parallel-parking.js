// Vary the gaps on residential streets while keeping every car in its
// own bay. The road generator's random sequence is left intact. A slot
// never borrows a crossing, an empty bike lane, or the mouth of a junction.
function range(a){
  a=Math.imul(a^(a>>>16),0x45d9f3b);
  a=Math.imul(a^(a>>>16),0x45d9f3b);
  return ((a^(a>>>16))>>>0)/4294967296;
}
const maxHalf=body=>Math.hypot(body.len,body.w)*.5;
const pad=(s,a,b)=>Math.max(0,Math.min(1.18,(s-maxHalf(a)-maxHalf(b)-.46)*.49));

export function settleKerb(row,de,graph,types,side,opposite){
  if(!row.length)return;
  const edge=de.edge;
  const line={},tail={},nose={};
  const seed=Math.imul(Math.round(edge.pts[0]*13),134775813)^Math.imul(Math.round(edge.pts[1]*17),69069);
  const first=side===1?'right':'left';
  const envelope=kind=>kind==='sedan'?types.suv:types[kind];
  if(edge.bikeway==='both'||edge.bikeway===first)return;
  for(let i=0;i<row.length;i++){
    const {car,s}=row[i],a=row[i-1],b=row[i+1];
    const t=seed^Math.imul(Math.round(s*163),73856093)^side;
    const close=a&&s-a.s<32,old=car.type;
    let type=old;
    const twin=close&&a.car.type===old;
    if(!i&&opposite?.type===old&&old==='suv')type='sedan';
    if(twin&&(row[i-2]?.car.type===old||(a.car.tint===car.tint&&b?.car.type!==old))){
      if(old==='suv')type='sedan';
      if(old==='sedan'&&s-a.s>6.08&&(!b||b.s-s>6.08))type='suv';
    }
    const body=types[type];
    // Reserve enough room for either the factory or the suggested shape.
    // A neighbour that fails the safety check stays in its original space.
    const shell=envelope(old);
    const before=a?pad(s-a.s,envelope(a.car.type),shell):Math.min(1.18,s-13);
    const after=b?pad(b.s-s,envelope(b.car.type),shell):Math.min(1.18,edge.len-13-s);
    const at=s-before+range(t)*(before+after);
    // Budget both bumpers at the actual parked angle. A longer vehicle
    // has a smaller angle range than a compact four-door.
    const turn=(2*range(t^831)-1)*Math.min(.052,(2.153-body.w)/body.len);
    const span=.5*(body.w*Math.cos(turn)+body.len*Math.abs(Math.sin(turn)));
    const fromKerb=span+.043+range(t^993317)*(2.25-.086-2*span);
    const lat=side*(edge.w*.5-fromKerb);
    graph.pose(de,at,lat,line);
    graph.pose(de,at-body.len*.5,lat,tail);
    graph.pose(de,at+body.len*.5,lat,nose);
    // On a bend the end of the real car wouldn't follow the centreline.
    // Keep the previous position at such a joint.
    if(Math.abs(line.h-tail.h)>.002||Math.abs(line.h-nose.h)>.002)continue;
    const pose={x:line.x,z:line.z,h:line.h+turn,type};
    if(graph.onCrossing?.(pose,body))continue;
    Object.assign(car,pose);
  }
}

// Different OSM edges can describe the same stretch of kerb, or meet at
// an acute angle. Test all four separating axes in world space. Leave a
// hand's breadth on either side, with more space between bumpers.
function overlaps(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  const cos=Math.abs(a.c*b.c+a.s*b.s),sin=Math.abs(a.c*b.s-a.s*b.c);
  return Math.abs(a.c*x+a.s*z)<a.w+b.w*cos+b.l*sin
      && Math.abs(a.s*x-a.c*z)<a.l+b.l*cos+b.w*sin
      && Math.abs(b.c*x+b.s*z)<b.w+a.w*cos+a.l*sin
      && Math.abs(b.s*x-b.c*z)<b.l+a.l*cos+a.w*sin;
}

export function distinctSpaces(cars,types){
  // A 7 m cell exceeds the sum of two pickup half-diagonals.
  const grid=new Map(),out=[];
  nextCar: for(const car of cars){
    const {x,z,h}=car,body=types[car.type];
    const w=body.w*.5+.067,l=body.len*.5+.184;
    const key=Math.floor(x/7)*8192+Math.floor(z/7);
    const slot={x,z,w,l,c:Math.cos(h),s:Math.sin(h),next:grid.get(key)};
    for(let i=key-8192;i<=key+8192;i+=8192){
      for(let j=i-1;j<=i+1;j++){
        for(let other=grid.get(j);other;other=other.next){
          if(overlaps(slot,other))continue nextCar;
        }
      }
    }
    grid.set(key,slot);
    out.push(car);
  }
  return out;
}
