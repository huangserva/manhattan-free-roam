// The drivable road network and the cars that drive on it by themselves.
//
// RoadGraph cuts the road polylines at every shared point into edges between junction nodes.
// Traffic keeps a pool of cars alive around the player: each follows its lane, keeps a gap to the car
// ahead, and takes turns at junctions (one approach gets a short green at a time).

import { touchesBody } from './coach/clearance.js';
import { RIDER_SAMPLES, bikeInExit, mergeRoom } from './cycle/clearance.js';
import { clearViews } from './island/parking-rows.js';
import { crossingTest } from './island/crosswalks.js';
import { phase } from './midtown/crossing.js';
import { CAR_TYPES, paintFor } from './cars.js';

const KEY = (x, z) => Math.round(x * 10) * 400009 + Math.round(z * 10);
const GRID = 150;
const PARK = 2.25; // kerbside strip kept free for parked cars

export class RoadGraph {
  constructor(roads) {
    this.onCrossing=crossingTest(roads,clearViews());
    const list = roads.filter((r) => r.k === 0 && r.c <= 2 && r.p.length >= 4);
    const use = new Map();
    for (const r of list)
      for (let i = 0; i < r.p.length; i += 2) {
        const k = KEY(r.p[i], r.p[i + 1]);
        use.set(k, (use.get(k) || 0) + (i === 0 || i === r.p.length - 2 ? 2 : 1));
      }
    this.nodes = [];
    this.edges = [];
    this.cells = new Map();
    const nodeAt = new Map();
    const node = (x, z) => {
      const k = KEY(x, z);
      let n = nodeAt.get(k);
      // out: directed edges a car may take; adj: every edge either way (for routes on foot or by air)
      if (!n) nodeAt.set(k, (n = { id: this.nodes.length, x, z, out: [], adj: [], deg: 0, phase: -1, until: 0 })), this.nodes.push(n);
      return n;
    };
    for (const r of list) {
      const n = r.p.length / 2;
      let start = 0;
      for (let i = 1; i < n; i++) {
        if (i < n - 1 && use.get(KEY(r.p[2 * i], r.p[2 * i + 1])) < 2) continue;
        this._edge(r, start, i, node);
        start = i;
      }
    }
  }

  _edge(r, i0, i1, node) {
    const count = i1 - i0 + 1;
    const pts = new Float32Array(count * 3), cum = new Float32Array(count);
    let elevated = false;
    for (let i = 0; i < count; i++) {
      const j = i0 + i;
      pts[3 * i] = r.p[2 * j];
      pts[3 * i + 1] = r.p[2 * j + 1];
      pts[3 * i + 2] = r.y ? r.y[j] : 0;
      if (pts[3 * i + 2] > 0.3) elevated = true;
      if (i) cum[i] = cum[i - 1] + Math.hypot(pts[3 * i] - pts[3 * i - 3], pts[3 * i + 1] - pts[3 * i - 2]);
    }
    const len = cum[count - 1];
    if (len < 1) return;
    const a = node(pts[0], pts[1]), b = node(pts[3 * count - 3], pts[3 * count - 2]);
    const e = { id: this.edges.length, pts, cum, len, w: r.w, cls: r.c, lanes: r.l || 1, oneway: !!r.o, elevated, name: r.n, bikeway:r.bk };
    e.fwd = { id: e.id * 2, edge: e, forward: true, from: a, to: b, cars: [] };
    a.out.push(e.fwd);
    if (!e.oneway) {
      e.rev = { id: e.id * 2 + 1, edge: e, forward: false, from: b, to: a, cars: [] };
      b.out.push(e.rev);
    }
    a.adj.push({ edge: e, forward: true, to: b });
    b.adj.push({ edge: e, forward: false, to: a });
    a.deg++;
    b.deg++;
    this.edges.push(e);
    const mid = Math.floor(count / 2) * 3;
    const k = Math.floor(pts[mid] / GRID) * 4096 + Math.floor(pts[mid + 1] / GRID);
    let cell = this.cells.get(k);
    if (!cell) this.cells.set(k, (cell = []));
    cell.push(e);
  }

  // Lanes available in one direction of travel, and their sideways offset (positive = to the right).
  laneCount(e) {
    return e.oneway ? e.lanes : Math.max(1, Math.floor(e.lanes / 2));
  }
  laneOffset(e, lane) {
    const park = e.cls === 0 ? 0 : PARK;
    const n = this.laneCount(e);
    if (e.oneway) {
      const lw = Math.min(3.4, (e.w - 2 * park) / n);
      return (lane - (n - 1) / 2) * lw;
    }
    const lw = Math.min(3.4, (e.w / 2 - park) / n);
    return (lane + 0.5) * lw;
  }

  // Position and heading s metres along a directed edge, lat metres to the right of its centre line.
  pose(de, s, lat, out) {
    const e = de.edge, cum = e.cum, p = e.pts;
    const d = Math.max(0, Math.min(e.len, de.forward ? s : e.len - s));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const t = (d - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-6);
    const a = 3 * (i - 1), b = 3 * i;
    let dx = p[b] - p[a], dz = p[b + 1] - p[a + 1];
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    if (!de.forward) { dx = -dx; dz = -dz; }
    out.x = p[a] + (p[b] - p[a]) * t - dz * lat;
    out.z = p[a + 1] + (p[b + 1] - p[a + 1]) * t + dx * lat;
    out.y = p[a + 2] + (p[b + 2] - p[a + 2]) * t;
    out.h = Math.atan2(dx, -dz);
    return out;
  }
}

const SPEED = [20, 11.5, 8.5]; // m/s by road class
const MIX = [['sedan', 34], ['suv', 24], ['taxi', 22], ['van', 9], ['truck', 6], ['bus', 5]];
// rarer vehicles, which join the mix only when their model has been loaded
const EXTRA_MIX = [['pickup', 8], ['police', 2.5], ['schoolbus', 1.5], ['ambulance', 1], ['firetruck', 1]];
const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const tmp = { x: 0, y: 0, z: 0, h: 0 };

// The same five body contacts and .34 m vehicle clearance as the
// rider's collision test in Cycle.obstacle and Player._carTest.
function crossesBike(p,car,x,y,z,h){
  const model=p.carTypes?.[car.type]||CAR_TYPES[car.type];
  const feet=p.pos.y-1.7;
  if(!model||y+model.h<=feet+.12||y>=feet+1.85)return false;
  const c=Math.cos(h),s=Math.sin(h),u=Math.sin(p.yaw),v=Math.cos(p.yaw);
  for(const d of RIDER_SAMPLES){
    if(Math.abs(d)>.5&&y>=feet+.82)continue;
    const dx=p.pos.x+d*u-x,dz=p.pos.z-d*v-z;
    const high=feet-y+(Math.abs(d)>.5?.82:1.85);
    if(touchesBody(model,Math.abs(dx*c+dz*s),dz*c-dx*s,feet-y+.12,high))return true;
  }
  return false;
}

const cross={x:0,z:0,h:0},after={x:0,z:0,h:0};
// Fit a turn in lane space. A 21 m avenue can have its outside lane
// almost 7 m from the graph node. Easing between two signed lane offsets
// at that node would swing a van across the perpendicular cycle lane.
function corner(graph,c){
  const into=c.de,out=c.next;
  if(!out)return null;
  graph.pose(into,into.edge.len,c.lat,cross);
  const lane=Math.min(c.lane,graph.laneCount(out.edge)-1);
  graph.pose(out,0,graph.laneOffset(out.edge,lane),after);
  const sin=Math.sin(cross.h),cos=Math.cos(cross.h),u=Math.sin(after.h),v=Math.cos(after.h);
  const det=cos*u-sin*v;
  if(Math.abs(det)<.57)return null;
  const x=after.x-cross.x,z=after.z-cross.z;
  const a=-(x*v+z*u)/det,b=-(x*cos+z*sin)/det;
  const R=Math.max(4.8+c.half*.57,Math.max(Math.abs(a),Math.abs(b))+1.91);
  const start=Math.min(into.edge.len*.46,R-a),end=Math.min(out.edge.len*.46,R+b);
  if(Math.min(start,end,start+a,end-b)<.51)return null;
  return {start,end,heading:cross.h,sign:Math.sign(det),x:cross.x-start*sin,z:cross.z+start*cos,
    u:after.x+end*u,v:after.z-end*v,
    mx:cross.x+a*sin,mz:cross.z-a*cos};
}
function bend(turn,d,out){
  const {start,end,x,z,mx,mz,u,v}=turn;
  if(d<=-start||d>=end)return;
  const t=(d+start)/(start+end),s=1-t;
  const ax=s*x+t*mx,az=s*z+t*mz,bx=s*mx+t*u,bz=s*mz+t*v;
  out.x=s*ax+t*bx;out.z=s*az+t*bz;out.h=Math.atan2(bx-ax,az-bz);
}

export class Traffic {
  constructor(graph, available = []) {
    this.graph = graph;
    this.cars = [];
    this.requests = new WeakMap();
    this.time = 0;
    this.filled = false;
    this.mix = MIX.concat(EXTRA_MIX.filter((m) => available.includes(m[0])));
    this.mixTotal = this.mix.reduce((s, m) => s + m[1], 0);
  }

  _pickType() {
    let t = Math.random() * this.mixTotal;
    for (const [type, w] of this.mix) if ((t -= w) < 0) return type;
    return 'sedan';
  }

  // A district jump can be kilometres long. Fill its road graph at once
  // without changing the ordinary offscreen-only spawn rule while riding.
  arrive(dest,runway=0) {
    this._arrival={x:dest.x,z:dest.z,s:Math.sin(dest.yaw||0),c:Math.cos(dest.yaw||0),runway};
  }
  // Remove only the initial parallel queue at a fresh bike start. Later
  // turns and cross traffic are live and can still stop the rider.
  _inPath(c,d){
    if(!d?.runway||c.y>2.8)return false;
    const x=c.x-d.x,z=c.z-d.z,along=x*d.s-z*d.c;
    return along>0&&along<d.runway&&Math.abs(x*d.c+z*d.s)<3.35&&
      Math.abs(Math.sin(c.h)*d.s+Math.cos(c.h)*d.c)>.65;
  }
  // focus: where the player is. obstacles: [{ x, z }] things traffic should stop behind (the player's car).
  update(dt, focus, obstacles = [], rider=null) {
    this.time += dt;
    const radius = 420 + Math.min(focus.y, 500) * 0.8;
    const want = Math.min(420, Math.round(130 * (radius / 420) ** 2));

    const dest=this._arrival;
    this._arrival=null;
    const jumped=dest && (focus.x-dest.x)**2+(focus.z-dest.z)**2<12**2 ? dest : null;
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      const dist = (c.x - focus.x) ** 2 + (c.z - focus.z) ** 2;
      const far = dist > (radius + (jumped ? 0 : 160)) ** 2;
      if (far || c.done || (jumped && (dist<17**2||this._inPath(c,jumped)))) {
        this._leave(c);
        this.cars[i] = this.cars[this.cars.length - 1];
        this.cars.pop();
      }
    }
    // the first fill may appear anywhere; later arrivals only at the rim, out of sight
    if(jumped){
      // Prefer a few visible vehicles, clear of the initial bike path.
      const goal=Math.min(want,this.cars.length+3);
      for(let i=0;i<160 && this.cars.length<goal;i++)this._spawn(focus,94,true,jumped,true);
    }
    const first=!this.filled || !!jumped;
    for (let tries = first ? 4000 : 8; tries > 0 && this.cars.length < want; tries--) this._spawn(focus, radius, first,jumped);
    this.filled = true;

    for (const c of this.cars) this._drive(c, dt, obstacles, rider);
  }

  _leave(c) {
    const list = c.de.cars, i = list.indexOf(c);
    if (i >= 0) list.splice(i, 1);
  }

  _spawn(focus, radius, anywhere,arrival,near=false) {
    const g = this.graph;
    const ang = Math.random() * Math.PI * 2;
    const r = radius * (anywhere ? Math.sqrt(Math.random()) : 0.62 + 0.38 * Math.random());
    const cell = g.cells.get(Math.floor((focus.x + Math.cos(ang) * r) / GRID) * 4096 + Math.floor((focus.z + Math.sin(ang) * r) / GRID));
    if (!cell) return;
    const e = cell[Math.floor(Math.random() * cell.length)];
    if (e.len < 24) return;
    const de = e.rev && Math.random() < 0.5 ? e.rev : e.fwd;
    const lane = Math.floor(Math.random() * g.laneCount(e));
    const s = 9 + Math.random() * (e.len - 18);
    // Do not seed cars across the stop line or on the crossing on first fill.
    if(de.light && e.len-s<de.light.bar+7)return;
    for (const o of de.cars) if (o.lane === lane && Math.abs(o.s - s) < 14) return;
    const type = this._pickType();
    const car = {
      type, tint: paintFor(type, Math.random()), half: CAR_TYPES[type].len / 2,
      de, s, lane, lat: g.laneOffset(e, lane), next: null,
      v: SPEED[e.cls] * 0.7, pace: 0.82 + Math.random() * 0.3, hit: 0, stuck: 0, done: false,
      x: 0, y: 0, z: 0, h: 0,
    };
    g.pose(de, s, car.lat, tmp);
    if(arrival){
      const x=tmp.x-arrival.x,z=tmp.z-arrival.z,d2=x*x+z*z;
      const forward=x*arrival.s-z*arrival.c;
      if(d2<17**2 || (near && (d2>69**2 || forward<8 || tmp.y>3)))return;
      if(this._inPath(tmp,arrival))return;
      if(d2<33**2 && forward>0 && Math.abs(x*arrival.c+z*arrival.s)<2.8)return;
      if(d2<72**2)for(const other of this.cars) {
        if(Math.abs(tmp.y-other.y)<2 && (tmp.x-other.x)**2+(tmp.z-other.z)**2<(car.half+other.half+.8)**2)return;
      }
    }
    car.x = tmp.x; car.y = tmp.y; car.z = tmp.z; car.h = tmp.h;
    de.cars.push(car);
    this.cars.push(car);
  }

  _next(c) {
    const node = c.de.to;
    let options = node.out.filter((d) => d.edge !== c.de.edge);
    if (!options.length) options = node.out;
    if (!options.length) return null;
    this.graph.pose(c.de, c.de.edge.len, 0, tmp);
    const heading = tmp.h;
    let total = 0;
    const outer=this.graph.laneCount(c.de.edge)-1;
    const weights = options.map((d) => {
      this.graph.pose(d, 0, 0, tmp);
      const delta=wrap(tmp.h-heading);
      if(outer&&((delta>.6&&c.lane!==outer)||(delta<-.6&&c.lane!==0)))return 0;
      const w = Math.abs(delta) < 0.6 ? 6 : 1.4;
      total += w;
      return w;
    });
    // At a forced turn there may be no straight road ahead.
    if(!total)return options[Math.floor(Math.random()*options.length)];
    let t = Math.random() * total;
    for (let i = 0; i < options.length; i++) if ((t -= weights[i]) < 0)return options[i];
    return options[0];
  }

  // For an unsignalled crossing the first car in the update array used
  // to win every new phase. Retain arrival order per approach while it
  // has a clear exit and at least one driver still asking to enter.
  _turn(node,id) {
    const now=this.time;
    if(now<node.until&&node.phase===id)return true;
    let q=this.requests.get(node);
    if(!q)this.requests.set(node,q=new Map());
    for(const [d,last] of q)if(now-last>.24)q.delete(d);
    q.set(id,now);
    if(now<node.until+1.1)return false;
    node.phase=q.keys().next().value;
    q.delete(node.phase);
    node.until=now+4.1+Math.random()*1.6;
    return node.phase===id;
  }

  _drive(c, dt, obstacles, rider) {
    const g = this.graph;
    if (c.hit > 0) {
      // just been hit by the player: sit still for a moment
      c.hit -= dt;
      c.v = 0;
      return;
    }
    const e = c.de.edge;
    c.yieldBike=false;
    const remain = e.len - c.s;

    // room to the car ahead in this lane
    let free = Infinity, redLine = Infinity;
    for (const o of c.de.cars) if (o !== c && o.lane === c.lane && o.s > c.s) free = Math.min(free, o.s - c.s - o.half - c.half - 2.6);

    // junction ahead: choose where to go, wait for our turn, and don't enter a blocked exit
    if (remain < (c.de.light?26:12) + c.v * 2) {
      if (!c.next) {
        c.next=this._next(c);
        c.arc=corner(g,c);
      }
      const node = c.de.to;
      if (!c.next) {
        if (remain < 2) c.done = true; // road leaves the map
      } else {
        const light=c.de.light;
        const stopLine = remain - (light?.bar??5) - c.half;
        const lane = Math.min(c.lane, g.laneCount(c.next.edge) - 1);
        if(rider&&stopLine>=-.02)c.yieldBike=bikeInExit(c,rider,g.laneOffset(c.next.edge,lane));
        let blocked=c.yieldBike;
        if(!light||stopLine>=0)for(const o of c.next.cars){
          if(o.lane===lane&&o.s<o.half+c.half+4){blocked=true;break;}
        }
        if(blocked)free=Math.min(free,stopLine);
        if(light){
          // Match the illuminated heads. Permit a car already across the
          // painted line to finish; never hold it in the middle of a zebra.
          const t=phase(this.clock??this.time,light.axis);
          if(t>=22&&stopLine>=-.02){
            redLine=Math.max(0,stopLine);
            free=Math.min(free,redLine);
          }
        }else if (!blocked&&node.deg>=3&&remain>4.5+c.half&&!this._turn(node,c.de.id)){
          free=Math.min(free,stopLine);
        }
      }
    }

    // anything of the player's in the way
    const sin = Math.sin(c.h), cos = Math.cos(c.h);
    for (const o of obstacles) {
      if (Math.abs((o.y || 0) - c.y) > 3) continue; // above or below us
      const dx = o.x - c.x, dz = o.z - c.z;
      const ahead = dx * sin - dz * cos, side = dx * cos + dz * sin;
      // During a red light we already stop short of the zebra. Avoid
      // repeated braking and edging forward for each walker beyond it.
      if (o.crossing && ahead - c.half > redLine + .85) continue;
      if (ahead > 0 && ahead < 16 && Math.abs(side) < 2.1) {
        // At an oblique crossing a stationary tyre can graze the yield
        // strip after the bumper is already past. Clear that crossing
        // only with 80 cm to spare. Never relax the rider/body tests.
        if(rider&&o.waitingTyre&&ahead<c.half&&Math.abs(Math.cos(c.h-rider.yaw))<.73&&
           Math.abs(side)>CAR_TYPES[c.type].w/2+.8)continue;
        free = Math.min(free, ahead - c.half - 4.5);
      }
    }

    // Never turn across the bicycle lane with a rider alongside the
    // vehicle, or closing before its tail will clear the bend.
    let stopBefore=Infinity;
    if(rider&&c.arc&&Math.abs(rider.pos.y-1.7-c.y)<1.5){
      const a=c.arc,space=remain-a.start;
      if(space>=-.001&&space<16){
        const dx=rider.pos.x-a.x,dz=rider.pos.z-a.z;
        const cos=Math.cos(a.heading),sin=Math.sin(a.heading);
        const forward=dx*sin-dz*cos,side=(dx*cos+dz*sin)*a.sign;
        const limit=Math.min(25,c.half+1.4+Math.max(0,(rider.speed||0)-c.v)*1.64+Math.min(6,(rider.speed||0)*.7));
        if(side>1.18&&side<4.7&&forward>-limit-space&&forward<a.end+c.half+2&&
           Math.cos(rider.yaw-a.heading)>.85){
          c.yieldBike=true;
          stopBefore=Math.max(0,space-.61);
          free=Math.min(free,stopBefore);
        }
      }
    }
    if(rider){
      const margin=mergeRoom(c,rider,CAR_TYPES[c.type].w);
      if(margin<Infinity){
        c.yieldBike=true;
        free=Math.min(free,margin);
      }
    }
    const top = SPEED[e.cls] * c.pace;
    const target = free === Infinity ? top : Math.max(0, Math.min(top, free * 0.9));
    c.v += Math.max(-10 * dt, Math.min(3.2 * dt, target - c.v));
    if (free <= 0.1) c.v = 0;
    // The light can turn amber just before the front bumper reaches
    // the line, with less than a single timestep remaining.
    if (c.v * dt > redLine) c.v = redLine / dt;
    if(c.v*dt>stopBefore)c.v=stopBefore/dt;
    c.stuck = c.v < 0.2 ? c.stuck + dt : 0;
    if (c.stuck > 40) c.done = true; // hopelessly jammed: quietly remove

    // Keep graph membership and the rendered body in step. A turn may
    // swing the rear of a bus into a bicycle even after the front passes.
    // Test the eased pose, including residual steering at zero speed.
    let distance=c.s+c.v*dt;
    const advance=distance>=e.len&&c.next;
    const de=advance||c.de;
    if(advance)distance-=e.len;
    const lane=advance?Math.min(c.lane,g.laneCount(de.edge)-1):c.lane;
    // A lateral offset only makes sense in its own street frame. Carrying
    // the outer lane of an avenue round a right-angle turn put vehicles
    // on the far pavement. On a through movement keep the old line until
    // the tail has cleared the crossing, if the exit width allows it.
    // Only the path target changes. The body still eases and sweeps below.
    const goal=g.laneOffset(de.edge,lane);
    let lat=c.lat+(goal-c.lat)*Math.min(1,dt*2);
    if(advance||c.enteredFrom&&distance<7+c.half){
      if(advance&&!c.arc)g.pose(de,0,0,tmp);
      const strip=de.edge.cls===0?0:PARK;
      const fits=Math.abs(c.lat)+CAR_TYPES[c.type].w*.5+.06<=de.edge.w*.5-strip;
      if(advance&&(c.arc||Math.abs(wrap(tmp.h-c.h))>.55))lat=goal;
      else if(fits&&Math.abs(c.lat-goal)<2.5)lat=c.lat;
    }
    g.pose(de,distance,lat,tmp);
    if(c.arc&&!advance)bend(c.arc,distance-e.len,tmp);
    if(c.tailArc&&!advance)bend(c.tailArc,distance,tmp);
    if(c.arc&&advance)bend(c.arc,distance,tmp);
    const k=1-Math.exp(-dt*7);
    const x=c.x+(tmp.x-c.x)*k,z=c.z+(tmp.z-c.z)*k,y=c.y+(tmp.y-c.y)*k;
    let h=c.h+wrap(tmp.h-c.h)*(1-Math.exp(-dt*5));
    if(rider&&(rider.pos.x-x)**2+(rider.pos.z-z)**2<(c.half+3)**2&&
       crossesBike(rider,c,x,y,z,h)){
      // If the centre can advance, let the back clear before completing
      // the turn. Otherwise hold the entire pose and its lane coordinate.
      if(crossesBike(rider,c,x,y,z,c.h)){
        c.v=0;
        return;
      }
      h=c.h;
    }
    if(advance){
      this._leave(c);
      c.tailArc=c.arc;c.arc=null;
      c.enteredFrom=c.de;
      c.de=de;c.next=null;
      de.cars.push(c);
    }
    c.s=distance;c.lane=lane;c.lat=lat;
    c.x=x;c.y=y;c.z=z;c.h=h;
  }
}
