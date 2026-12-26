// Keep the original path and its crossing schedule. Bend the last metre
// around a piece of furniture instead of replacing the whole mapped walk.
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

const shoulders = [.36, .67, .98, 1.29, 1.6];
const body = .243;
function nearPlayer(p, x, y, z, r) {
  return p?.mode === 'walk' && Math.abs(p.pos.y-1.7-y)<1.53 &&
    (p.pos.x-x)**2+(p.pos.z-z)**2 < (.35+r)**2;
}

export function walkFree(world, x, y, z, r=body) {
  return !world.contacts?.query(x,z,y+.12,y+1.64,r,0,.08) &&
    !world.hitPoint(x,z,y+.36,y+1.42);
}

// Only close walkers need to anticipate a bollard or the player's shoulder.
// Probe a little way ahead. Keep the same side until clear of the obstacle.
export function steerWalker(world, player, person, m, pose, dt, ease) {
  const y = pose.y;
  const dx = Math.sin(pose.h), dz = -Math.cos(pose.h), x = pose.x, z = pose.z;
  const clear = (X, Z) => walkFree(world,X,y,Z) && !nearPlayer(player,X,y,Z,body);
  const lane = shift => {
    const X = x-dz*shift, Z = z+dx*shift;
    return clear(X,Z) && clear(X+dx*.47,Z+dz*.47) && clear(X+dx*.94,Z+dz*.94);
  };
  let side = m.side || 0;
  m.nextProbe = (m.nextProbe || 0) - dt;
  if (m.nextProbe <= 0) {
    let target = 0;
    if (!lane(0)) {
      const sign = side < 0 ? -1 : 1;
      for (const s of shoulders) {
        if (lane(s*sign)) { target = s*sign; break; }
        if (lane(-s*sign)) { target = -s*sign; break; }
      }
    }
    m.target = target;
    m.nextProbe = .095;
  }
  const stride = dt * Math.min(2.7,m.pace*1.45);
  side += Math.min(stride,Math.max(-stride,m.target-side));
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
  if (!swept(X,Z)) {
    // Do not consume path distance while side-stepping or yielding.
    m.s = Math.max(0, m.s - m.pace*dt);
    m.nextProbe = 0;
    const shift = Math.sign(m.target || side) * Math.min(stride, .115);
    const a = person.x-dz*shift, b = person.z+dx*shift;
    if (shift && clear(a,b)) {
      X = a; Z = b;
    } else {
      X = person.x; Z = person.z;
    }
  }
  m.side = side;
  pose.x = X;
  pose.z = Z;
}
