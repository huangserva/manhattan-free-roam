// Keep the original path and its crossing schedule. Bend the last metre
// around a piece of furniture instead of replacing the whole mapped walk.
import {leaveTraffic} from './rejoin.js';
import {walkingGap} from '../cycle/clearance.js';

const tile = 12;
const key = (x, z) => Math.floor(x/tile) + Math.floor(z/tile)*65536;

// The mapped plaza has hundreds of overlapping buffers. A neighbourhood
// lookup retains their original order, including during the second pass.
export class WalkBuffers {
  constructor(circles) {
    this.grid = new Map();
    for (let i = 0; i + 2 < circles.length; i += 3) {
      const x = circles[i], z = circles[i+1], r = circles[i+2], reach = r*1.6;
      const obj = {x,z,r,reach2:reach*reach};
      for (let ix = Math.floor((x-reach)/tile); ix <= Math.floor((x+reach)/tile); ix++)
        for (let iz = Math.floor((z-reach)/tile); iz <= Math.floor((z+reach)/tile); iz++) {
          const id = ix+iz*65536;
          if (!this.grid.has(id)) this.grid.set(id, []);
          this.grid.get(id).push(obj);
        }
    }
  }

  clear(p) {
    for (let pass = 0; pass < 3; pass++) {
      const list = this.grid.get(key(p.x, p.z));
      if (!list) return;
      let moved = false;
      for (const o of list) {
        const dx = p.x-o.x, dz = p.z-o.z, d2 = dx*dx + dz*dz;
        if (d2 >= o.reach2) continue;
        const factor = d2 < 1e-6 ? o.r : o.r / Math.sqrt(d2) + .375;
        p.x = o.x + (d2 < 1e-6 ? 1 : dx) * factor;
        p.z = o.z + (d2 < 1e-6 ? 0 : dz) * factor;
        moved = true;
      }
      if (!moved) return;
    }
  }
}

// Walk lines in the map occasionally touch a kerbside parking strip. Sample
// actual car poses once for the neighbourhood; the player also reuses this
// list later for the camera so never hold on to the array itself.
export class WalkVehicles {
  constructor() {
    this.grid = new Map();
    this.boxes = [];
    this.cells = [];
  }

  update(player, focus, radius, dt) {
    this.grid.clear();
    if (!player?.nearVehicles || !player.carTypes) return;
    const local = player.nearVehicles(focus.x, focus.z, 0, radius + 12);
    let used = 0, cells = 0;
    for (const car of local) {
      const t = player.carTypes[car.type];
      if (!t || car.gone || car.done) continue;
      const b = this.boxes[used++] ||= {};
      b.x = car.x; b.z = car.z; b.y = car.y || 0;
      b.s = Math.sin(car.h); b.c = Math.cos(car.h);
      // The close-up model in cars.normalise can be 6% wider than its type.
      b.parked = !!car.chunk;
      b.traffic = !!car.de;
      const swing = b.traffic ? Math.max(0,t.len-6)*.09 : 0;
      b.width = t.w * .53 + swing; b.half = t.len / 2 + swing; b.top = b.y + t.h;
      b.ahead = Math.min(3, Math.max(0, car.v || 0) * (dt + .12));
      const reach = b.traffic ? 16 : b.half + 4;
      for (let i = Math.floor((b.x-reach)/tile); i <= Math.floor((b.x+reach)/tile); i++)
        for (let j = Math.floor((b.z-reach)/tile); j <= Math.floor((b.z+reach)/tile); j++) {
          const id = i + j*65536;
          let cell = this.grid.get(id);
          if (!cell) {
            cell = this.cells[cells++] ||= [];
            cell.length = 0;
            this.grid.set(id, cell);
          }
          cell.push(b);
        }
    }
  }

  // Round the corners by the walker's radius. A bridge above a parked
  // vehicle remains walkable. Reserve the nose of a moving car as well.
  blocked(x, y, z, r, ignore) {
    const list = this.grid.get(key(x,z));
    if (!list) return false;
    for (const b of list) {
      if (b === ignore || y + .12 >= b.top || y + 1.74 <= b.y) continue;
      const dx = x-b.x, dz = z-b.z;
      const side = Math.abs(dx*b.c + dz*b.s) - b.width;
      if (side >= r) continue;
      const along = dx*b.s - dz*b.c;
      const end = Math.max(0, along-b.half-b.ahead, -along-b.half);
      if (Math.max(side,0)**2 + end*end < r*r) return true;
    }
    return false;
  }

  // Cars move after pedestrians. A turning bus can sweep sideways even
  // after braking. Let a walker step away from the nearest face instead
  // of rejecting every step that begins inside the moving footprint.
  yieldStep(p, pose, step, clear) {
    const list = this.grid.get(key(p.x,p.z));
    if (!list) return false;
    for (const b of list) {
      if (!b.traffic || p.y+.12 >= b.top || p.y+1.74 <= b.y) continue;
      const dx = p.x-b.x, dz = p.z-b.z;
      const x = dx*b.c + dz*b.s, z = dx*b.s-dz*b.c;
      const u = Math.abs(x)-b.width, v = Math.abs(z)-b.half;
      if (Math.max(u,v) > body+.12) continue;
      const offset = Math.min(step, body+.14-Math.max(u,v));
      const a = u>v ? (Math.sign(x)||1)*offset : 0;
      const d = u>v ? 0 : (Math.sign(z)||1)*offset;
      const X = p.x + b.c*a + b.s*d, Z = p.z + b.s*a - b.c*d;
      if (clear(X,Z,b)) {
        pose.x = X; pose.z = Z;
        return true;
      }
    }
    return false;
  }

  // A short link between two sidewalks can cross a traffic lane without
  // being marked as a zebra. Include that walker in the usual yield list.
  crossing(p) {
    const list = this.grid.get(key(p.x,p.z));
    if (!list) return false;
    for (const b of list) {
      if (!b.traffic || p.y+.12 >= b.top || p.y+1.74 <= b.y) continue;
      const dx = p.x-b.x, dz = p.z-b.z;
      const ahead = dx*b.s - dz*b.c;
      if (ahead > 0 && ahead < 16 && Math.abs(dx*b.c+dz*b.s) < b.width+.49) return true;
    }
    return false;
  }

  // On a pavement parallel to parked cars, offset the walking line onto the
  // pavement side, tapering in and out near the ends of a row. Use the path
  // centre to choose the side, not a shifted lane inside a parked car.
  pavement(p) {
    const list = this.grid.get(key(p.x,p.z));
    if (!list) return;
    const rx = Math.cos(p.h), rz = Math.sin(p.h);
    let shift = 0;
    for (const b of list) {
      if (!b.parked || p.y+.12 >= b.top || p.y+1.74 <= b.y) continue;
      const dot = rx*b.c + rz*b.s;
      if (Math.abs(dot)<.88) continue;
      const x = p.x-b.x, z = p.z-b.z;
      const gap = Math.abs(x*b.s-z*b.c) - b.half;
      if (gap >= 2.8) continue;
      const u = x*b.c+z*b.s, sign = Math.sign(u - p.lat*dot) || 1;
      const distance = b.width + .49 - sign*u;
      if (distance <= 0) continue;
      const correction = distance * sign / dot * Math.min(1, (2.8-gap)/1.7);
      if (Math.abs(correction)>Math.abs(shift)) shift = correction;
    }
    p.x += rx*shift;
    p.z += rz*shift;
  }
}

const shoulders = [.36, .67, .98, 1.29, 1.6, 1.91, 2.22];
const crossingLanes = [...shoulders, 2.43, 2.64, 2.85, 3.06, 3.27, 3.48, 3.69, 3.9, 4.11];
const body = .34;
export {body as walkerRadius};
function nearPlayer(p, x, y, z, r, person) {
  if(p?.mode!=='walk'||Math.abs(p.pos.y-1.7-y)>=1.53)return false;
  const dx=x-p.pos.x,dz=z-p.pos.z;
  if(!p.cycling)return dx*dx+dz*dz<(.35+r)**2;
  if(dx*dx+dz*dz>1.5**2)return false;
  const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const next=walkingGap(dx,dz,s,c);
  // When someone spawns right beside a stopped wheel, allow steps out
  // of the overlap. Returning toward the wheel is still forbidden.
  return next<0 && next<=walkingGap(person.x-p.pos.x,person.z-p.pos.z,s,c);
}

export function walkObstacle(world,x,y,z,r=body) {
  return world.contacts?.query(x,z,y+.12,y+1.64,r,0,.08);
}

export function walkFree(world, x, y, z, r=body, vehicles, ignore) {
  return !vehicles?.blocked(x,y,z,r,ignore) &&
    !walkObstacle(world,x,y,z,r) &&
    !world.hitPoint(x,z,y+.36,y+1.42);
}

// All walkers must clear the swept step. Only close walkers need to keep
// probing ahead on clear runs. Stay on one side until clear of an obstacle.
export function steerWalker(world, player, person, m, pose, dt, ease, vehicles, close=true) {
  const y = pose.y;
  const dx = Math.sin(pose.h), dz = -Math.cos(pose.h), x = pose.x, z = pose.z;
  const clear = (X, Z, except) => walkFree(world,X,y,Z,body,vehicles,except) && !nearPlayer(player,X,y,Z,body,person);
  const lane = shift => {
    const X = x-dz*shift, Z = z+dx*shift;
    return clear(X,Z) && clear(X+dx*.47,Z+dz*.47) && clear(X+dx*.94,Z+dz*.94);
  };
  let side = m.side || 0;
  m.nextProbe = (m.nextProbe || 0) - dt;
  if (m.nextProbe <= 0 && (close || side || m.detour)) {
    let target = 0;
    if (!lane(0)) {
      const sign = side < 0 ? -1 : 1;
      for (const s of m.route?.edge.kind === 2 ? crossingLanes : shoulders) {
        if (lane(s*sign)) { target = s*sign; break; }
        if (lane(-s*sign)) { target = -s*sign; break; }
      }
    }
    m.target = target;
    m.nextProbe = .095;
  }
  const stride = dt * Math.min(2.7,m.pace*1.45);
  side += Math.min(stride,Math.max(-stride,(m.target || 0)-side));
  let X = person.x + (x-dz*side-person.x)*ease;
  let Z = person.z + (z+dx*side-person.z)*ease;
  const max = Math.max(.001, dt * (m.pace + .8));
  const len = Math.hypot(X-person.x,Z-person.z);
  if (len > max) {
    X = person.x + (X-person.x)*max/len;
    Z = person.z + (Z-person.z)*max/len;
  }
  const swept = (tx,tz) => {
    const n = Math.ceil(Math.hypot(tx-person.x,tz-person.z)/.18);
    for (let i=1; i<=n; i++)
      if (!clear(person.x+(tx-person.x)*i/n,person.z+(tz-person.z)*i/n)) return false;
    return true;
  };
  if(close&&player?.cycling){
    const edge=player.cycle?.yieldStep?.(person,Math.min(.157,stride,max),X,Z);
    if(edge&&swept(edge.x,edge.z)){
      // Keep progress on the footpath while stepping out of a bend.
      // A blocked sidestep falls through to the normal obstacle checks.
      pose.x=edge.x;pose.z=edge.z;
      m.s=Math.max(0,m.s-m.pace*dt);
      m.nextProbe=0;
      return;
    }
  }
  if(close&&(m.escape||person.crossing)&&leaveTraffic(person,m,pose,dt,clear,swept))return;
  if (!swept(X,Z)) {
    m.nextProbe = 0;
    m.detour = true;
    if (vehicles?.yieldStep(person,pose,Math.min(.16,max),clear)) {
      m.s = Math.max(0, m.s - m.pace*dt);
      return;
    }
    const lateral = (person.z-z)*dx - (person.x-x)*dz;
    const sign = Math.sign((m.target || 0)-lateral) || 1;
    // A clear centreline does not guarantee a clear diagonal back to it.
    // Continue alongside the object until the inside corner is behind us.
    const step = Math.min(m.pace*dt, (x-person.x)*dx + (z-person.z)*dz);
    if (step > 0 && Math.abs(lateral) > .12) {
      for (const away of [0, .27, .55]) {
        const a = person.x+(dx+dz*sign*away)*step;
        const b = person.z+(dz-dx*sign*away)*step;
        if (swept(a,b)) {
          pose.x = a; pose.z = b;
          m.side = lateral;
          return;
        }
      }
    }
    // Do not consume path distance while side-stepping or yielding.
    m.s = Math.max(0, m.s - m.pace*dt);
    const shift = sign * Math.min(stride, .115);
    X = person.x; Z = person.z;
    // A car parked slightly askew can stop a strictly sideways step.
    // Give the walker room to round the bumper before trying again.
    for (const back of [0,.35,.7,1.2,2]) {
      const lateralStep = shift / Math.sqrt(1+back*back);
      const a = person.x-dz*lateralStep-back*dx*Math.abs(lateralStep);
      const b = person.z+dx*lateralStep-back*dz*Math.abs(lateralStep);
      if (clear(a,b)) {
        X = a; Z = b;
        break;
      }
    }
  } else {
    m.detour = false;
  }
  m.side = side;
  pose.x = X;
  pose.z = Z;
}
