// Building footprints in a uniform grid, for "am I inside a building?" and "what am I standing on?".
// Buildings are treated as prisms from their base height (b.m, usually 0) to their top (b.h).

const CELL = 40;

function inRing(x, z, p) {
  let inside = false;
  const n = p.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export class Colliders {
  constructor(buildings) {
    this.items = [];
    this.doors = [];
    this.grid = new Map();
    for (const b of buildings) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < b.p.length; i += 2) {
        const x = b.p[i], z = b.p[i + 1];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
      const idx = this.items.length;
      this.items.push({ venue:b.gameShop, seed:b.s,p: b.p, o: b.o, y0: b.m || 0, y1: b.h, x0, x1, z0, z1 });
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
        for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
          const k = i * 65536 + j;
          let cell = this.grid.get(k);
          if (!cell) this.grid.set(k, (cell = []));
          cell.push(idx);
        }
    }
  }

  _cell(x, z) {
    return this.grid.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL));
  }

  // Indices into the original building array. Used on street portraits and
  // to refresh nearby wall candidates after moving a few metres.
  nearbyBuildings(x,z,radius){
    const ids=new Set();
    for(let i=Math.floor((x-radius)/CELL);i<=Math.floor((x+radius)/CELL);i++){
      for(let j=Math.floor((z-radius)/CELL);j<=Math.floor((z+radius)/CELL);j++){
        const cell=this.grid.get(i*65536+j);
        if(cell)for(const index of cell)ids.add(index);
      }
    }
    return ids;
  }

  _inside(it, x, z) {
    if (x < it.x0 || x > it.x1 || z < it.z0 || z > it.z1) return false;
    if (!inRing(x, z, it.p)) return false;
    if (it.o) for (const h of it.o) if (inRing(x, z, h)) return false;
    return true;
  }

  // Is the vertical span [y0, y1] at (x, z) inside a building?
  hitPoint(x, z, y0, y1) {
    const cell = this._cell(x, z);
    if (!cell) return false;
    for (const idx of cell) {
      const it = this.items[idx];
      if (y1 <= it.y0 || y0 >= it.y1) continue;
      if(!this._inside(it,x,z))continue;
      // A door removes only the interior of its own ground-floor bay.
      // All existing buildings and all roof/mission queries stay intact.
      if(y1<3.84&&it.venue?.open(x,z))continue;
      if(y1<3.84&&this.doors.some(d=>d.seed===it.seed&&d.open(x,z)))continue;
      return true;
    }
    return false;
  }

  // Same test for a small cylinder of radius r.
  hit(x, z, y0, y1, r) {
    return (
      this.hitPoint(x, z, y0, y1) ||
      this.hitPoint(x + r, z, y0, y1) ||
      this.hitPoint(x - r, z, y0, y1) ||
      this.hitPoint(x, z + r, y0, y1) ||
      this.hitPoint(x, z - r, y0, y1) ||
      !!this.offshore?.hit(x,z,y0,y1,r)
    );
  }

  // Highest surface under (x, z) that feet at height y can stand on (roofs count; the street is 0).
  floor(x, z, y, step = 0.6) {
    let best = this.offshore?.floor(x,z,y,step)||0;
    const cell = this._cell(x, z);
    if (!cell) return best;
    for (const idx of cell) {
      const it = this.items[idx];
      if (it.y1 <= best || it.y1 > y + step) continue;
      if (this._inside(it, x, z)) best = it.y1;
    }
    return best;
  }
}

// The landmark models as they really stand. The city's buildings above are prisms; a landmark's model
// (a spire, a dome, setbacks) is not, so for each model this keeps how high its top is over every
// FINE-metre square of the ground it covers. Whatever flies has to keep above that.
const FINE = 2;

export class Tops {
  constructor() {
    this.fields = [];
  }

  // geometry: a model in the world's own coordinates (as placed on the map)
  add(geometry) {
    if (geometry.contacts?.field) {
      this.fields.push(geometry.contacts.field);
      return;
    }
    const at = geometry.attributes.position, index = geometry.index;
    geometry.computeBoundingBox();
    const b = geometry.boundingBox, x0 = Math.floor(b.min.x / FINE) - 1, z0 = Math.floor(b.min.z / FINE) - 1;
    const w = Math.floor(b.max.x / FINE) + 2 - x0, d = Math.floor(b.max.z / FINE) + 2 - z0, top = new Float32Array(w * d);
    const stamp = (x, y, z) => {
      const k = (Math.floor(z / FINE) - z0) * w + Math.floor(x / FINE) - x0;
      if (y > top[k]) top[k] = y;
    };
    const count = index ? index.count : at.count;
    for (let i = 0; i < count; i += 3) {
      const a = index ? index.getX(i) : i, b1 = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2;
      const ax = at.getX(a), ay = at.getY(a), az = at.getZ(a), bx = at.getX(b1), by = at.getY(b1), bz = at.getZ(b1), cx = at.getX(c), cy = at.getY(c), cz = at.getZ(c);
      // points over the whole triangle, close enough together that no square under it is passed over
      const n = Math.min(400, Math.ceil(Math.max(Math.hypot(bx - ax, bz - az), Math.hypot(cx - ax, cz - az), Math.hypot(cx - bx, cz - bz)) / (FINE * 0.5)) || 1);
      for (let u = 0; u <= n; u++)
        for (let v = 0; v <= n - u; v++) {
          const p = u / n, q = v / n, r = 1 - p - q;
          stamp(ax * r + bx * p + cx * q, ay * r + by * p + cy * q, az * r + bz * p + cz * q);
        }
    }
    this.fields.push({ x0: x0 * FINE, z0: z0 * FINE, x1: (x0 + w) * FINE, z1: (z0 + d) * FINE, gx: x0, gz: z0, w, top });
  }

  // how high the highest landmark model stands at (x, z); 0 where there is none
  top(x, z) {
    let best = 0;
    for (const f of this.fields) {
      if (x < f.x0 || x >= f.x1 || z < f.z0 || z >= f.z1) continue;
      const y = f.top[(Math.floor(z / FINE) - f.gz) * f.w + Math.floor(x / FINE) - f.gx];
      if (y > best) best = y;
    }
    return best;
  }

  // Height to stand on after releasing flight. Use the same samples as hit().
  support(x,z,r) {
    for (const f of this.fields) {
      if (x+r<f.x0 || x-r>=f.x1 || z+r<f.z0 || z-r>=f.z1) continue;
      return Math.max(this.top(x,z),this.top(x+r,z),this.top(x-r,z),this.top(x,z+r),this.top(x,z-r));
    }
    return 0;
  }

  // Is something of radius r whose underside is at height y at (x, z) in a landmark model?
  hit(x, z, y, r) {
    for (const f of this.fields) {
      if (x + r < f.x0 || x - r >= f.x1 || z + r < f.z0 || z - r >= f.z1) continue;
      return this.top(x, z) > y || this.top(x + r, z) > y || this.top(x - r, z) > y || this.top(x, z + r) > y || this.top(x, z - r) > y;
    }
    return false;
  }
}
