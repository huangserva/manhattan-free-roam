// Turns the raw Overpass downloads in data/raw/ into the compact public/city.json the game loads.
// Usage: node tools/build-city.mjs
// Coordinates in the output are metres in a local frame: +x east, +z south, origin at the bbox centre.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { AREA } from './area.mjs';
import { plantTrees } from './plant-trees.mjs';

const { south, west, north, east } = AREA.bbox;
const lat0 = (south + north) / 2;
const lon0 = (west + east) / 2;
const MX = 111320 * Math.cos((lat0 * Math.PI) / 180);
const MZ = 110574;
const X = (lon) => (lon - lon0) * MX;
const Z = (lat) => -(lat - lat0) * MZ;
const r1 = (v) => Math.round(v * 10) / 10;

const BOUNDS = { x0: X(west), x1: X(east), z0: Z(north), z1: Z(south) };
const grow = (b, m) => ({ x0: b.x0 - m, x1: b.x1 + m, z0: b.z0 - m, z1: b.z1 + m });

// ---------- small helpers ----------
const num = (v) => {
  if (v == null) return NaN;
  const m = String(v).match(/-?\d+(\.\d+)?/);
  if (!m) return NaN;
  let n = parseFloat(m[0]);
  if (/ft|'/.test(String(v))) n *= 0.3048;
  return n;
};
const hash = (n) => {
  let h = (Math.abs(Math.floor(n)) ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const toRing = (geom) => {
  const pts = geom.map((g) => [X(g.lon), Z(g.lat)]);
  if (pts.length > 1) {
    const a = pts[0], b = pts[pts.length - 1];
    if (Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01) pts.pop();
  }
  // drop consecutive duplicates
  const out = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.abs(q[0] - p[0]) > 0.02 || Math.abs(q[1] - p[1]) > 0.02) out.push(p);
  }
  return out;
};
const isClosed = (geom) => {
  if (!geom || geom.length < 4) return false;
  const a = geom[0], b = geom[geom.length - 1];
  return a.lat === b.lat && a.lon === b.lon;
};
const area = (ring) => {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s / 2;
};
const centroid = (ring) => {
  let cx = 0, cz = 0, a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    cx += (ring[j][0] + ring[i][0]) * f;
    cz += (ring[j][1] + ring[i][1]) * f;
    a += f;
  }
  if (Math.abs(a) < 1e-6) return ring[0];
  return [cx / (3 * a), cz / (3 * a)];
};
const inRing = (x, z, ring) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1], xj = ring[j][0], zj = ring[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};
const inPoly = (x, z, poly) => inRing(x, z, poly.outer) && !poly.holes.some((h) => inRing(x, z, h));
const bboxOf = (ring) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of ring) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  return { x0, x1, z0, z1 };
};
const overlaps = (a, b) => a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;
const interiorPoint = (ring) => {
  const c = centroid(ring);
  if (inRing(c[0], c[1], ring)) return c;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], d = ring[(i + 2) % ring.length];
    const p = [(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3];
    if (inRing(p[0], p[1], ring)) return p;
  }
  return c;
};

// Sutherland–Hodgman clip of a ring against an axis-aligned box.
function clipRing(ring, b) {
  const edges = [
    [(p) => p[0] >= b.x0, (p, q) => [b.x0, p[1] + ((q[1] - p[1]) * (b.x0 - p[0])) / (q[0] - p[0])]],
    [(p) => p[0] <= b.x1, (p, q) => [b.x1, p[1] + ((q[1] - p[1]) * (b.x1 - p[0])) / (q[0] - p[0])]],
    [(p) => p[1] >= b.z0, (p, q) => [p[0] + ((q[0] - p[0]) * (b.z0 - p[1])) / (q[1] - p[1]), b.z0]],
    [(p) => p[1] <= b.z1, (p, q) => [p[0] + ((q[0] - p[0]) * (b.z1 - p[1])) / (q[1] - p[1]), b.z1]],
  ];
  let out = ring;
  for (const [inside, cut] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const cur = src[i], prev = src[(i + src.length - 1) % src.length];
      const ci = inside(cur), pi = inside(prev);
      if (ci) {
        if (!pi) out.push(cut(prev, cur));
        out.push(cur);
      } else if (pi) out.push(cut(prev, cur));
    }
    if (out.length < 3) return [];
  }
  return out;
}

// Stitch the member ways of a multipolygon relation into closed rings.
function assemble(members) {
  const key = (g) => `${g.lat},${g.lon}`;
  const build = (ways) => {
    const rings = [];
    const pool = ways.filter((w) => w.geometry && w.geometry.length > 1).map((w) => w.geometry.slice());
    while (pool.length) {
      let chain = pool.pop();
      let guard = 0;
      while (key(chain[0]) !== key(chain[chain.length - 1]) && guard++ < 10000) {
        const end = key(chain[chain.length - 1]);
        const i = pool.findIndex((g) => key(g[0]) === end || key(g[g.length - 1]) === end);
        if (i < 0) break;
        let next = pool.splice(i, 1)[0];
        if (key(next[0]) !== end) next = next.slice().reverse();
        chain = chain.concat(next.slice(1));
      }
      if (chain.length >= 4 && key(chain[0]) === key(chain[chain.length - 1])) rings.push(toRing(chain));
    }
    return rings.filter((r) => r.length >= 3);
  };
  const outers = build(members.filter((m) => m.type === 'way' && m.role !== 'inner'));
  const inners = build(members.filter((m) => m.type === 'way' && m.role === 'inner'));
  const polys = outers.map((outer) => ({ outer, holes: [] }));
  for (const h of inners) {
    const p = polys.find((pl) => inRing(h[0][0], h[0][1], pl.outer));
    if (p) p.holes.push(h);
  }
  return polys;
}

const polysOf = (el) => {
  if (el.type === 'way') {
    if (!isClosed(el.geometry)) return [];
    const outer = toRing(el.geometry);
    return outer.length >= 3 ? [{ outer, holes: [] }] : [];
  }
  if (el.type === 'relation' && el.members) return assemble(el.members);
  return [];
};

// ---------- colours ----------
const NAMED = {
  black: 0x1c1d1f, white: 0xf2f1ec, gray: 0x8c8c8c, grey: 0x8c8c8c, silver: 0xb9bcc0, red: 0xa63a2e, maroon: 0x6e2a25,
  brown: 0x7b5a42, beige: 0xd9cdb0, tan: 0xc8ab84, yellow: 0xdcc66a, orange: 0xc98346, green: 0x5f7f5a, blue: 0x4f6f96,
  navy: 0x2c3b5a, pink: 0xd9a9a5, purple: 0x6b5878, gold: 0xc9a54a, ivory: 0xece8d6, khaki: 0xc3b68a, cream: 0xe8dfc4,
  darkgray: 0x55585b, darkgrey: 0x55585b, lightgray: 0xc4c5c6, lightgrey: 0xc4c5c6, dimgray: 0x666666, dimgrey: 0x666666,
  slategray: 0x67727d, slategrey: 0x67727d, lightblue: 0x9db9cf, darkblue: 0x2b3f66, darkred: 0x7a2a22, darkgreen: 0x35543a,
  olive: 0x77774a, teal: 0x3f7a7a, cyan: 0x6fb6c2, turquoise: 0x5fb0a8, salmon: 0xd08f7c, coral: 0xcf7a5f, sienna: 0x94553a,
  peru: 0xb8834f, wheat: 0xdccfa9, linen: 0xe9e2d4, bisque: 0xe6d2b5, chocolate: 0x8a4f2c, firebrick: 0x9a3328, glass: 0x6f8ea3,
  lightbrown: 0xa9825f, darkbrown: 0x5a4131, sandstone: 0xcbb994, terracotta: 0xb5674a, copper: 0x7fa58c, bronze: 0x7a6248,
};
function parseColour(v) {
  if (!v) return null;
  let s = String(v).trim().toLowerCase().split(';')[0].replace(/[\s_-]/g, '');
  if (NAMED[s] != null) return NAMED[s];
  let m = s.match(/^#([0-9a-f]{6})$/);
  if (m) return parseInt(m[1], 16);
  m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return parseInt(m[1].split('').map((c) => c + c).join(''), 16);
  return null;
}
// Keep façades readable: lift near-black, calm near-white.
function tame(c) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (l < 42) {
    const k = 42 - l;
    r += k; g += k; b += k * 1.1;
  } else if (l > 236) {
    const k = 236 / l;
    r *= k; g *= k; b *= k;
  }
  const c8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (c8(r) << 16) | (c8(g) << 8) | c8(b);
}
const PAL = {
  brick: [0x8f4f3d, 0x9c5b45, 0x7d4636, 0xa8674e, 0x6f4034, 0xb07a5c, 0x8a5a48],
  stone: [0xcfc5ae, 0xd8cfba, 0xbfb49c, 0xc9bda3, 0xb5ab98, 0xddd6c6, 0xa9a08e, 0xc4b79b],
  grey: [0x9a9a96, 0x8a8c8d, 0xa7a59f, 0x7c7f82, 0xb3b1ab, 0x6f7275],
  glass: [0x6f8ea3, 0x5f7f96, 0x7c9aa9, 0x53708a, 0x86a2ae, 0x4d6679, 0x6a8791],
  steel: [0x5c6468, 0x6b7378, 0x4b5257, 0x7a8287],
};
function fallbackColour(seed, h, material) {
  const pick = (arr, k = 1) => arr[Math.floor(hash(seed * 7 + k) * arr.length)];
  if (material === 'brick') return { c: pick(PAL.brick), g: 0 };
  if (material === 'glass' || material === 'mirror') return { c: pick(PAL.glass), g: 1 };
  if (material === 'metal' || material === 'steel') return { c: pick(PAL.steel), g: 1 };
  if (material === 'concrete') return { c: pick(PAL.grey), g: 0 };
  if (material === 'stone' || material === 'limestone' || material === 'marble' || material === 'granite') return { c: pick(PAL.stone), g: 0 };
  const r = hash(seed * 3 + 11);
  if (h > 140) return r < 0.62 ? { c: pick(PAL.glass), g: 1 } : r < 0.82 ? { c: pick(PAL.steel), g: 1 } : { c: pick(PAL.stone), g: 0 };
  if (h > 45) return r < 0.28 ? { c: pick(PAL.glass), g: 1 } : r < 0.72 ? { c: pick(PAL.stone), g: 0 } : r < 0.86 ? { c: pick(PAL.grey), g: 0 } : { c: pick(PAL.brick), g: 0 };
  return r < 0.5 ? { c: pick(PAL.brick), g: 0 } : r < 0.85 ? { c: pick(PAL.stone), g: 0 } : { c: pick(PAL.grey), g: 0 };
}

// ---------- load ----------
const load = async (n) => JSON.parse(await readFile(`data/raw/${n}.json`, 'utf8')).elements;
const [rawB, rawR, rawN] = await Promise.all([load('buildings'), load('roads'), load('nature')]);

// ---------- buildings ----------
const FLOOR = 3.4;
const outlines = [];
const parts = [];
for (const el of rawB) {
  const t = el.tags || {};
  if (el.type === 'relation' && t.type !== 'multipolygon') continue;
  if (t.location === 'underground' || num(t.layer) < 0) continue;
  const isPart = t['building:part'] && t['building:part'] !== 'no';
  const isBuilding = t.building && t.building !== 'no';
  if (!isPart && !isBuilding) continue;
  for (const poly of polysOf(el)) {
    const a = Math.abs(area(poly.outer));
    if (a < 4) continue;
    const rec = { id: el.id, t, poly, area: a, bb: bboxOf(poly.outer), partArea: 0, parent: null };
    (isPart ? parts : outlines).push(rec);
  }
}

// Which outline does each part belong to? (Simple 3D Buildings: parts replace the outline.)
const CELL = 120;
const grid = new Map();
const cellKey = (i, j) => i * 100000 + j;
outlines.forEach((o, idx) => {
  for (let i = Math.floor(o.bb.x0 / CELL); i <= Math.floor(o.bb.x1 / CELL); i++)
    for (let j = Math.floor(o.bb.z0 / CELL); j <= Math.floor(o.bb.z1 / CELL); j++) {
      const k = cellKey(i, j);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(idx);
    }
});
for (const p of parts) {
  const [cx, cz] = interiorPoint(p.poly.outer);
  const cand = grid.get(cellKey(Math.floor(cx / CELL), Math.floor(cz / CELL))) || [];
  let best = null;
  for (const idx of cand) {
    const o = outlines[idx];
    if (cx < o.bb.x0 || cx > o.bb.x1 || cz < o.bb.z0 || cz > o.bb.z1) continue;
    if (!inRing(cx, cz, o.poly.outer)) continue;
    if (!best || o.area < best.area) best = o;
  }
  if (best) {
    p.parent = best;
    best.partArea += p.area;
  }
}

// ---------- landmarks ----------
// Famous buildings that the game can show as a detailed model instead of an extruded footprint.
// For each we work out where it stands (the tightest rectangle around its OSM outline) and which
// OSM buildings it replaces; the game hides those only when it actually has the model.
const LANDMARKS = [
  { id: "chrysler", name: /^Chrysler Building$/i, h: 319 },
  { id: "grandcentral", osm: 265947358, h: 40 },
  // mapped as a building part plus a separate piece for the chapel behind it
  { id: "stpatricks", osm: 266010379, also: [266010403], h: 101 },
  { id: "library", name: /^Stephen A\. Schwarzman Building$/i, h: 31 },
  { id: "flatiron", name: /^Flatiron Building$/i, h: 87 },
  { id: "vessel", name: /^Vessel$/i, h: 46 },
  { id: "intrepid", name: /^USS Intrepid$/i, h: 47 },
  // the towers of the skyline (heights include spires and masts, as the models do)
  { id: "empirestate", osm: 34633854, h: 443 },
  { id: "onevanderbilt", osm: 265875648, h: 427 },
  { id: "rockefeller30", osm: 487519790, h: 260, fit: "tower" },
  { id: "bankofamerica", osm: 86121621, h: 366, fit: "tower" },
  { id: "metlife", osm: 137564642, h: 246 },
  { id: "citigroup", osm: 164105516, h: 279, fit: "tower" },
  { id: "nytimes", osm: 1860567, h: 319, fit: "tower" },
  { id: "hudsonyards30", osm: 264656626, h: 395, fit: "tower" },
  { id: "park432", osm: 261499924, h: 426, fit: "tower" },
  { id: "centralparktower", osm: 261509934, h: 472, fit: "tower" },
  { id: "one57", osm: 260283692, h: 306, fit: "tower" },
  { id: "steinway111", near: [549, -932], reach: 30, h: 435 },
  { id: "moma53", osm: 261504062, h: 320 },
  { id: "jpmorgan270", osm: 1240347246, h: 423 },
  { id: "hearst", osm: 265151748, h: 182 },
  { id: "helmsley", osm: 73850655, h: 172 },
  { id: "metlifetower", near: [-283, 1684], reach: 24, h: 213 },
  { id: "nylife", osm: 109280421, h: 187 },
  { id: "deutschebank", osm: 167923911, h: 229 },
  { id: "trump", osm: 265345374, h: 202 },
  { id: "chanin", osm: 265947366, h: 207 },
  { id: "gebuilding", osm: 137885993, h: 195 },
  { id: "waldorf", osm: 85393997, h: 191 },
  { id: "lipstick", near: [1276, -154], reach: 34, h: 138 },
  { id: "madison550", osm: 21151099, h: 197 },
  { id: "worldwide", osm: 265338408, h: 237 },
  { id: "cityspire", osm: 265150598, h: 248, fit: "tower" },
  { id: "via57", osm: 4463147, h: 142 },
  { id: "hudsonyards15", osm: 457386018, h: 279 },
  { id: "spiral", osm: 1021580375, h: 317 },
  { id: "shed", osm: 681503639, h: 40 },
  { id: "onetimessquare", osm: 266170825, h: 111 },
  { id: "msg", osm: 138141251, h: 46 },
  { id: "unsecretariat", osm: 137989966, h: 155 },
  { id: "plaza", osm: 9771573, h: 76 },
  { id: "carnegie", osm: 265148502, h: 60 },
  { id: "metopera", osm: 265354534, h: 38 },
  { id: "grace", osm: 266170792, h: 192 },
];
// Smallest rectangle around a ring: try the direction of every edge and keep the tightest box.
function tightBox(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.5) continue;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of ring) {
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
    const area = (u1 - u0) * (v1 - v0);
    if (best && area >= best.area) continue;
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    const long = u1 - u0 >= v1 - v0;
    best = {
      area,
      x: cu * ux - cv * uz, z: cu * uz + cv * ux,
      L: Math.max(u1 - u0, v1 - v0), W: Math.min(u1 - u0, v1 - v0),
      // direction of the long side, as an angle in the x-z plane
      a: long ? Math.atan2(uz, ux) : Math.atan2(ux, -uz),
    };
  }
  return best;
}
const landmarks = [];
for (const def of LANDMARKS) {
  const all = outlines.concat(parts);
  let recs, ring, only = null;
  if (def.near) {
    // A tower with no outline of its own in the map (it shares a block with other buildings): it is the
    // parts standing within `reach` of this spot. The model is fitted to the tall ones among them, and
    // only those parts make way for it.
    const close = parts.filter((p) => {
      const [x, z] = interiorPoint(p.poly.outer);
      return Math.hypot(x - def.near[0], z - def.near[1]) < (def.reach || 30);
    });
    const top = Math.max(0, ...close.map((k) => num(k.t.height) || 0));
    const tall = close.filter((k) => (num(k.t.height) || 0) >= top * 0.4);
    if (!tall.length) {
      console.log(`landmark ${def.id}: nothing mapped at that spot, skipped`);
      continue;
    }
    recs = close;
    only = new Set(close);
    ring = tall.flatMap((k) => k.poly.outer);
  } else {
    // by map id, by name, or (at: [x, z]) the smallest outline standing on a given spot
    const main = def.at
      ? outlines.filter((o) => inRing(def.at[0], def.at[1], o.poly.outer)).sort((p, q) => p.area - q.area)[0]
      : all.filter((o) => (def.osm ? o.id === def.osm : def.name.test(o.t.name || ""))).sort((p, q) => q.area - p.area)[0];
    if (!main) {
      console.log(`landmark ${def.id}: no outline found in the map data, skipped`);
      continue;
    }
    recs = [main, ...all.filter((o) => (def.also || []).includes(o.id))];
    ring = recs.flatMap((r) => r.poly.outer);
    if (def.fit) {
      // the outline is the whole lot; the model is the tower: use the parts that rise to at least 40% of it
      // ("tower"), or only the very tallest ("tallest")
      const kids = parts.filter((p) => p.parent === main), top = Math.max(0, ...kids.map((k) => num(k.t.height) || 0));
      const tall = kids.filter((k) => (num(k.t.height) || 0) >= top * (def.fit === "tallest" ? 0.9 : 0.4));
      if (tall.length) ring = tall.flatMap((k) => k.poly.outer);
    }
  }
  const box = tightBox(ring);
  landmarks.push({ id: def.id, recs, only, out: { id: def.id, x: r1(box.x), z: r1(box.z), L: r1(box.L), W: r1(box.W), a: Math.round(box.a * 1000) / 1000, h: def.h } });
}
const landmarkOf = (rec) => {
  for (let i = 0; i < landmarks.length; i++) {
    if (landmarks[i].only) {
      if (landmarks[i].only.has(rec)) return i;
      continue;
    }
    const [cx, cz] = interiorPoint(rec.poly.outer);
    for (const o of landmarks[i].recs) {
      if (rec === o || rec.parent === o) return i;
      if (cx >= o.bb.x0 && cx <= o.bb.x1 && cz >= o.bb.z0 && cz <= o.bb.z1 && inRing(cx, cz, o.poly.outer)) return i;
    }
  }
  return -1;
};

// ---------- the look and shape of ordinary buildings ----------
// OpenStreetMap gives most buildings an outline and a height and nothing more. Each one is given a
// facade style here (the game's building shader draws it), and tall plain outlines get the massing
// their kind has in New York: masonry towers step back, glass towers stand on a podium and end in
// a screened plant floor. Buildings that mappers have modelled in parts are left exactly as mapped.
//   st: 0 pre-war masonry, 1 brick walk-up, 2 art deco tower, 3 glass curtain wall,
//       4 ribbon windows (post-war concrete and metal), 5 dark metal-and-glass grid
function styleOf(c, g, h, seed) {
  const r = (c >> 16) & 255, gr = (c >> 8) & 255, b = c & 255;
  const l = 0.299 * r + 0.587 * gr + 0.114 * b, spread = Math.max(r, gr, b) - Math.min(r, gr, b);
  const red = r > gr * 1.22 && r > b * 1.3, k = hash(seed * 5 + 3);
  if (g) {
    if (l < 118 && spread < 26) return 5;
    return h < 40 && k < 0.5 ? 4 : 3;
  }
  if (h < 24) return red || k < 0.35 ? 1 : 0;
  if (h < 110) return !red && spread < 14 && k < 0.7 ? 4 : 0;
  return red ? 0 : spread < 14 && k < 0.5 ? 4 : 2;
}
function hullArea(ring) {
  const pts = ring.map((p) => [p[0], p[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return Math.abs(area(half(pts).concat(half(pts.slice().reverse()))));
}
// The ring moved inwards by d on every side, or null if it does not survive that.
function inset(ring, d) {
  const n = ring.length, a0 = area(ring), sign = Math.sign(a0);
  if (!sign || n < 3) return null;
  const lines = [];
  for (let i = 0; i < n; i++) {
    const p = ring[i], q = ring[(i + 1) % n];
    const ex = q[0] - p[0], ez = q[1] - p[1], len = Math.hypot(ex, ez);
    if (len < 0.3) continue;
    // the inward side of an edge depends on which way round the ring goes
    const nx = (-ez / len) * sign, nz = (ex / len) * sign;
    lines.push({ x: p[0] + nx * d, z: p[1] + nz * d, ex: ex / len, ez: ez / len, len });
  }
  if (lines.length < 3) return null;
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const a = lines[(i + lines.length - 1) % lines.length], b = lines[i];
    const den = a.ex * b.ez - a.ez * b.ex;
    if (Math.abs(den) < 0.05) out.push([b.x, b.z]);
    else {
      const t = ((b.x - a.x) * b.ez - (b.z - a.z) * b.ex) / den;
      out.push([a.x + a.ex * t, a.z + a.ez * t]);
    }
  }
  const a1 = area(out);
  if (Math.sign(a1) !== sign || Math.abs(a1) < Math.abs(a0) * 0.12 || Math.abs(a1) >= Math.abs(a0)) return null;
  // no side may have turned round or all but vanished
  for (let i = 0; i < out.length; i++) {
    const p = out[i], q = out[(i + 1) % out.length], l = lines[i];
    if ((q[0] - p[0]) * l.ex + (q[1] - p[1]) * l.ez < Math.min(1.5, l.len * 0.25)) return null;
  }
  return out;
}
const COPPER = [0x6f9a8a, 0x7f8f78, 0xb09a5a, 0x5f6f6a, 0x8c8478];
function massing(ring, h, st, seed) {
  const a = Math.abs(area(ring));
  if (h < 45 || ring.length > 12 || a < 260 || a / hullArea(ring) < 0.9) return null;
  const W = tightBox(ring).W;
  if (W < 14) return null;
  const k = (i) => hash(seed * 13 + i * 7.7);
  const tiers = [];
  if (st === 2 || st === 0) {
    const steps = st === 2 ? (h > 180 ? 3 : 2) + (k(1) < 0.35 ? 1 : 0) : h >= 60 && k(1) < 0.55 ? 1 : 0;
    if (!steps) return null;
    let at = h * (st === 2 ? 0.46 + 0.16 * k(2) : 0.68 + 0.14 * k(2)), cur = ring, base = 0;
    const each = Math.min(W * (0.07 + 0.05 * k(3)), 7);
    for (let i = 0; i < steps; i++) {
      const next = inset(cur, each * (1 + 0.25 * i));
      if (!next) break;
      tiers.push({ ring: cur, m: base, h: at, nr: 1 });
      base = at;
      cur = next;
      at += (h - at) * (i === steps - 2 ? 1 : 0.42 + 0.2 * k(4 + i));
    }
    if (!tiers.length) return null;
    const last = { ring: cur, m: base, h };
    if (st === 2 && k(9) < 0.45) {
      last.r = Math.min(tightBox(cur).W * (0.5 + 0.5 * k(10)), (h - base) * 0.5);
      last.rc = COPPER[Math.floor(k(11) * COPPER.length)];
    }
    tiers.push(last);
    return tiers;
  }
  if (h < 70) return null;
  let cur = ring, base = 0;
  if (a > 1100 && k(1) < 0.6) {
    const next = inset(cur, Math.min(W * (0.08 + 0.1 * k(3)), 9));
    if (next) {
      tiers.push({ ring: cur, m: 0, h: 16 + 14 * k(2), nr: 1 });
      base = tiers[0].h;
      cur = next;
    }
  }
  if (h > 150 && k(4) < 0.5) {
    const next = inset(cur, Math.min(W * 0.07, 5));
    if (next) {
      const at = h * (0.62 + 0.18 * k(5));
      tiers.push({ ring: cur, m: base, h: at, nr: 1 });
      base = at;
      cur = next;
    }
  }
  const crown = 6 + 6 * k(6), screen = inset(cur, 1.2 + 1.5 * k(7));
  if (screen && h - base > crown * 3) {
    tiers.push({ ring: cur, m: base, h: h - crown, nr: 1 });
    tiers.push({ ring: screen, m: h - crown, h, cr: 1 });
  } else tiers.push({ ring: cur, m: base, h });
  return tiers.length > 1 ? tiers : null;
}

const buildings = [];
const places = [];
let skippedOutlines = 0, shaped = 0;
const flat = (ring) => {
  const out = [];
  for (const [x, z] of ring) out.push(r1(x), r1(z));
  return out;
};
function emit(rec, isPart) {
  const t = rec.t;
  const pt = rec.parent ? rec.parent.t : {};
  const seedId = rec.parent ? rec.parent.id : rec.id;
  let h = num(t.height);
  const levels = num(t['building:levels']);
  if (!(h > 0)) h = levels > 0 ? levels * FLOOR + 1.5 : isPart ? 10 : 9 + hash(rec.id) * 13;
  let mh = num(t.min_height);
  if (!(mh >= 0)) {
    const ml = num(t['building:min_level']);
    mh = ml > 0 ? ml * FLOOR : 0;
  }
  if (h > 600) h = 600;
  if (h <= mh + 0.5) h = mh + 3;

  const material = (t['building:material'] || pt['building:material'] || '').toLowerCase();
  let c = parseColour(t['building:colour'] || t['building:color'] || pt['building:colour'] || pt['building:color']);
  let g = material === 'glass' || material === 'mirror' || material === 'metal' ? 1 : 0;
  if (c == null) {
    const fb = fallbackColour(seedId, rec.parent ? num(pt.height) || h : h, material);
    c = fb.c;
    g = fb.g;
  }
  const out = { p: flat(rec.poly.outer), h: r1(h), c: tame(c), s: Math.floor(hash(seedId) * 1000) };
  // one style for a whole building, however many parts it is mapped in
  out.st = styleOf(out.c, g, rec.parent ? Math.max(num(pt.height) || 0, h) : h, seedId);
  if (isPart) out.pt = 1;
  if (rec.poly.holes.length) out.o = rec.poly.holes.map(flat);
  if (mh > 0) out.m = r1(mh);
  if (g) out.g = 1;
  const rc = parseColour(t['roof:colour'] || t['roof:color']);
  if (rc != null) out.rc = tame(rc);
  const shape = t['roof:shape'];
  if (shape === 'pyramidal' || shape === 'dome' || shape === 'cone' || shape === 'onion') {
    let rh = num(t['roof:height']);
    if (!(rh > 0)) rh = Math.min((h - mh) * 0.4, Math.sqrt(rec.area) * 0.6);
    rh = Math.min(rh, h - mh);
    if (rh > 0.5) out.r = r1(rh);
  }
  const lm = landmarkOf(rec);
  if (lm >= 0) out.lm = lm; // part of landmark number lm
  // a plain tall outline: give it the massing of its kind
  const plain = !isPart && !rec.partArea && !(mh > 0) && !rec.poly.holes.length && lm < 0 && !shape;
  const tiers = plain ? massing(rec.poly.outer, h, out.st, seedId) : null;
  if (!tiers) {
    buildings.push(out);
    return;
  }
  shaped++;
  for (const tier of tiers) {
    const piece = { ...out, p: flat(tier.ring), h: r1(tier.h), t: r1(h) };
    if (tier.m > 0) piece.m = r1(tier.m);
    if (tier.nr) piece.nr = 1; // a terrace, not a roof: no plant rooms or water towers on it
    if (tier.cr) piece.cr = 1; // the screened plant floors at the top
    if (tier.r) {
      piece.r = r1(tier.r);
      piece.rc = tier.rc;
    }
    buildings.push(piece);
  }
}
for (const o of outlines) {
  const [cx, cz] = interiorPoint(o.poly.outer);
  if (o.t.name) {
    const place = { n: o.t.name, x: r1(cx), z: r1(cz), h: r1(num(o.t.height) || 0) };
    const zh = o.t['name:zh'] || o.t['name:zh-Hans'] || o.t['name:zh-CN'];
    if (zh) place.zh = zh;
    places.push(place);
  }
  if (o.partArea >= o.area * 0.3) {
    skippedOutlines++;
    continue;
  }
  emit(o, false);
}
for (const p of parts) emit(p, true);

// Times Square: the buildings that face the "bowtie" where Broadway crosses 7th Avenue, from 42nd to
// 47th Street, carry the giant screens (ts: 1; the building shader draws them).
{
  const ax = -235, az = 70, bx = -35, bz = -395, reach = 78;
  let count = 0;
  for (const b of buildings) {
    if (b.lm != null) continue;
    let cx = 0, cz = 0;
    for (let i = 0; i < b.p.length; i += 2) {
      cx += b.p[i];
      cz += b.p[i + 1];
    }
    cx /= b.p.length / 2;
    cz /= b.p.length / 2;
    const t = Math.max(0, Math.min(1, ((cx - ax) * (bx - ax) + (cz - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    if (Math.hypot(cx - ax - t * (bx - ax), cz - az - t * (bz - az)) > reach) continue;
    b.ts = 1;
    count++;
  }
  console.log(`Times Square: ${count} building pieces carry screens`);
}

// ---------- roads ----------
const VEH = {
  motorway: 11, motorway_link: 6.5, trunk: 11, trunk_link: 6.5, primary: 10, primary_link: 6.5, secondary: 10,
  secondary_link: 6.5, tertiary: 9, tertiary_link: 6, residential: 8.5, unclassified: 8.5, living_street: 6,
  service: 4.5, busway: 7,
};
const FOOT = { footway: 2.4, pedestrian: 5, path: 1.8, cycleway: 2.2, steps: 2.2 };
const nodeKey = (g) => `${g.lat},${g.lon}`;
const roadBox = grow(BOUNDS, 250);
const roadWays = [];
const plazas = [];
for (const el of rawR) {
  const t = el.tags || {};
  const hw = t.highway;
  const veh = VEH[hw] != null;
  if (!veh && FOOT[hw] == null) continue;
  if (t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage') continue;
  if (num(t.layer) < 0 || num(t.level) < 0 || t.indoor === 'yes' || t.location === 'underground') continue;
  if (t.access === 'no' && hw === 'service') continue;
  if (t.area === 'yes') {
    if (isClosed(el.geometry)) {
      const outer = toRing(el.geometry);
      if (outer.length >= 3) plazas.push({ k: 'plaza', poly: { outer, holes: [] } });
    }
    continue;
  }
  let kind = veh ? 0 : 1;
  if (!veh && t.footway === 'crossing') kind = 2;
  let w;
  if (veh) {
    const lanes = num(t.lanes);
    w = Math.max(VEH[hw], lanes > 0 ? lanes * 3.3 + 2 : 0);
    const tw = num(t.width);
    if (tw > 2 && tw < 40) w = Math.max(w * 0.7, tw);
  } else {
    w = FOOT[hw];
    if (t.footway === 'sidewalk') w = 3.6;
    if (kind === 2) w = 3.6;
    const tw = num(t.width);
    if (tw > 0.8 && tw < 30) w = tw;
  }
  const bridge = t.bridge && t.bridge !== 'no';
  const layer = bridge ? Math.min(Math.max(num(t.layer) || 1, 1), 5) : 0;
  // What traffic needs: direction, lane count, and a coarse class
  // (0 highway, 1 avenue / main street, 2 side street, 3 service lane).
  let oneway = false, cls = 3, lanes = 1;
  if (veh) {
    const o = t.oneway;
    if (o === 'yes' || o === 'true' || o === '1') oneway = true;
    else if (o === '-1' || o === 'reverse') {
      oneway = true;
      el.geometry = el.geometry.slice().reverse();
    } else if (o !== 'no' && (hw === 'motorway' || hw === 'motorway_link' || t.junction === 'roundabout')) oneway = true;
    cls = /^(motorway|trunk)/.test(hw) ? 0 : /^(primary|secondary)/.test(hw) ? 1 : hw === 'service' || hw === 'busway' ? 3 : 2;
    const tagged = num(t.lanes);
    lanes = tagged > 0 ? Math.min(Math.round(tagged), 8) : cls === 0 ? (oneway ? 3 : 4) : cls === 1 ? (oneway ? 3 : 4) : cls === 2 ? (oneway ? 1 : 2) : 1;
  }
  roadWays.push({ el, kind, w, bridge, layer, name: t.name, hw, oneway, cls, lanes });
}

// Bridge heights: vehicle bridges ramp up from wherever they touch a ground-level road.
// OSM "layer" is only a stacking order, not a height; 9 m per layer looks about right for Manhattan.
const SLOPE = 0.06, LAYER_H = 9;
const groundNodes = new Set();
for (const r of roadWays) if (!r.bridge && r.kind === 0) for (const g of r.el.geometry) groundNodes.add(nodeKey(g));
const adj = new Map();
const cap = new Map();
for (const r of roadWays) {
  if (!r.bridge || r.kind !== 0) continue;
  const gs = r.el.geometry;
  for (let i = 0; i < gs.length; i++) {
    const k = nodeKey(gs[i]);
    cap.set(k, Math.max(cap.get(k) || 0, r.layer * LAYER_H));
    if (!adj.has(k)) adj.set(k, []);
    if (i > 0) {
      const k0 = nodeKey(gs[i - 1]);
      const d = Math.hypot(X(gs[i].lon) - X(gs[i - 1].lon), Z(gs[i].lat) - Z(gs[i - 1].lat));
      adj.get(k).push([k0, d]);
      adj.get(k0).push([k, d]);
    }
  }
}
const dist = new Map();
{
  const queue = [];
  for (const k of adj.keys()) if (groundNodes.has(k)) { dist.set(k, 0); queue.push(k); }
  // Small graph: a simple label-correcting pass is plenty.
  while (queue.length) {
    const k = queue.shift();
    const d = dist.get(k);
    for (const [n, w] of adj.get(k)) {
      if (d + w < (dist.get(n) ?? Infinity) - 1e-6) {
        dist.set(n, d + w);
        queue.push(n);
      }
    }
  }
}
const roads = [];
for (const r of roadWays) {
  const gs = r.el.geometry;
  let run = null;
  const flush = () => {
    if (run && run.p.length >= 4) roads.push(run);
    run = null;
  };
  for (const g of gs) {
    const x = X(g.lon), z = Z(g.lat);
    if (x < roadBox.x0 || x > roadBox.x1 || z < roadBox.z0 || z > roadBox.z1) { flush(); continue; }
    if (!run) {
      run = { k: r.kind, w: r1(r.w), p: [] };
      if (r.kind === 0) {
        run.c = r.cls;
        run.l = r.lanes;
        if (r.oneway) run.o = 1;
      }
      if (r.name) run.n = r.name;
      if (r.bridge) run.y = [];
    }
    run.p.push(r1(x), r1(z));
    if (r.bridge) {
      let y = r.layer * LAYER_H;
      if (r.kind === 0) {
        const k = nodeKey(g);
        y = Math.min(SLOPE * (dist.get(k) ?? Infinity), cap.get(k) ?? y);
      }
      run.y.push(r1(y));
    }
  }
  flush();
}

// ---------- areas (parks, water, piers, plazas) ----------
const areaBox = grow(BOUNDS, 300);
const waterBox = grow(BOUNDS, 2500);
const areas = [];
const kindOf = (t) => {
  if (t.natural === 'water') return 'water';
  if (t.man_made === 'pier') return 'pier';
  if (t.leisure === 'park') return 'park';
  if (t.leisure === 'garden') return 'garden';
  if (t.leisure === 'pitch') return 'pitch';
  if (t.leisure === 'playground' || t.leisure === 'dog_park') return 'play';
  if (t.natural === 'wood' || t.natural === 'scrub' || t.landuse === 'forest') return 'wood';
  if (t.landuse) return 'grass';
  return null;
};
const scatterSrc = [];
function addArea(k, poly) {
  const box = k === 'water' ? waterBox : areaBox;
  const bb = bboxOf(poly.outer);
  if (!overlaps(bb, box)) return;
  const inside = bb.x0 >= box.x0 && bb.x1 <= box.x1 && bb.z0 >= box.z0 && bb.z1 <= box.z1;
  const outer = inside ? poly.outer : clipRing(poly.outer, box);
  if (outer.length < 3 || Math.abs(area(outer)) < 6) return;
  const holes = poly.holes.map((h) => (inside ? h : clipRing(h, box))).filter((h) => h.length >= 3);
  const rec = { k, p: flat(outer) };
  if (holes.length) rec.o = holes.map(flat);
  areas.push(rec);
  scatterSrc.push({ k, poly: { outer, holes }, bb: bboxOf(outer), area: Math.abs(area(outer)) });
}
for (const el of rawN) {
  if (el.type === 'node') continue;
  const t = el.tags || {};
  const k = kindOf(t);
  if (!k) continue;
  for (const poly of polysOf(el)) addArea(k, poly);
}
for (const pz of plazas) addArea('plaza', pz.poly);

// ---------- more places to search for ----------
// named parks
for (const el of rawN) {
  const t = el.tags || {};
  if (el.type === 'node' || !t.name || t.leisure !== 'park') continue;
  const poly = polysOf(el)[0];
  if (!poly) continue;
  const ring = clipRing(poly.outer, BOUNDS);
  if (ring.length < 3 || Math.abs(area(ring)) < 1500) continue;
  const [cx, cz] = interiorPoint(ring);
  const place = { n: t.name, x: r1(cx), z: r1(cz), h: 0 };
  const zh = t['name:zh'] || t['name:zh-Hans'];
  if (zh) place.zh = zh;
  places.push(place);
}
// well-known spots that are not a single building
for (const [n, zh, lat, lon] of [
  ['Times Square', '时代广场', 40.758, -73.9855],
  ['Columbus Circle', '哥伦布圆环', 40.7681, -73.9819],
  ['Herald Square', '先驱广场', 40.7497, -73.9877],
  ['Hudson Yards', '哈德逊广场', 40.7538, -74.0012],
  ['Rockefeller Center', '洛克菲勒中心', 40.7587, -73.9787],
  ['Fifth Avenue', '第五大道', 40.7605, -73.9755],
  ['Broadway Theater District', '百老汇剧院区', 40.759, -73.9845],
]) places.push({ n, zh, x: r1(X(lon)), z: r1(Z(lat)), h: 0, star: 1 });
// Chinese names for famous places that OSM only names in English
const ZH = [
  [/^Empire State Building$/i, '帝国大厦'], [/^Chrysler Building$/i, '克莱斯勒大厦'], [/^Grand Central Terminal$/i, '中央车站'],
  [/^Central Park$/i, '中央公园'], [/^Bryant Park$/i, '布莱恩特公园'], [/^Madison Square Park$/i, '麦迪逊广场公园'],
  [/^Madison Square Garden$/i, '麦迪逊广场花园'], [/St\.? Patrick'?s Cathedral/i, '圣帕特里克大教堂'], [/^Flatiron Building$/i, '熨斗大厦'],
  [/Museum of Modern Art/i, '现代艺术博物馆'], [/^Carnegie Hall$/i, '卡内基音乐厅'], [/^Radio City Music Hall$/i, '无线电城音乐厅'],
  [/^Trump Tower$/i, '特朗普大厦'], [/^One Vanderbilt$/i, '范德比尔特一号'], [/^Central Park Tower$/i, '中央公园塔'],
  [/^432 Park Avenue$/i, '公园大道432号'], [/Stephen A\. Schwarzman Building/i, '纽约公共图书馆'], [/^Pennsylvania Station$/i, '宾夕法尼亚车站'],
  [/United Nations Secretariat/i, '联合国秘书处大楼'], [/^The Plaza$/i, '广场饭店'], [/^Lincoln Center/i, '林肯中心'],
  [/^Jacob K\. Javits Convention Center/i, '贾维茨会展中心'], [/Port Authority Bus Terminal/i, '港务局巴士总站'], [/^Bank of America Tower$/i, '美国银行大厦'],
  [/^One57$/i, 'One57 大厦'], [/^Hearst Tower$/i, '赫斯特大厦'], [/^30 Hudson Yards$/i, '哈德逊广场30号'], [/^Intrepid/i, '无畏号航母博物馆'],
];
// (this list wins over OSM's own name:zh, which is sometimes a joke or in traditional characters)
ZH.push([/School of Visual Arts/i, '纽约视觉艺术学院']);
for (const p of places) {
  const hit = ZH.find(([re]) => re.test(p.n));
  if (hit) p.zh = hit[1];
}
const ORDER = ['park', 'grass', 'garden', 'wood', 'pitch', 'play', 'water', 'pier', 'plaza'];
areas.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));

// ---------- trees ----------
const trees = [];
const treeBox = grow(BOUNDS, 100);
for (const el of rawN) {
  if (el.type !== 'node' || el.tags?.natural !== 'tree') continue;
  const x = X(el.lon), z = Z(el.lat);
  trees.push(r1(x), r1(z), Math.round((0.75 + hash(el.id) * 0.55) * 100) / 100);
}
const mappedTrees = trees.length / 3;
// The rest of the city's trees are planted by rule (tools/plant-trees.mjs): rows along the kerbs,
// woods, groves and path-side rows in the parks, with the lawns left open.
const planted = plantTrees(
  { buildings, roads, areas, meta: { bounds: { x0: r1(BOUNDS.x0), x1: r1(BOUNDS.x1), z0: r1(BOUNDS.z0), z1: r1(BOUNDS.z1) } } },
  trees.slice(),
  { seed: 7 },
);
for (let i = 0; i < planted.length; i += 3) trees.push(r1(planted[i]), r1(planted[i + 1]), Math.round(planted[i + 2] * 100) / 100);

// ---------- write ----------
const city = {
  meta: {
    name: AREA.name,
    lat0, lon0, mx: MX, mz: MZ,
    bounds: { x0: r1(BOUNDS.x0), x1: r1(BOUNDS.x1), z0: r1(BOUNDS.z0), z1: r1(BOUNDS.z1) },
    spawn: { x: r1(X(AREA.spawn.lon)), z: r1(Z(AREA.spawn.lat)), y: AREA.spawn.alt, yaw: AREA.spawn.yaw || 0 },
    attribution: '© OpenStreetMap contributors',
  },
  buildings, roads, areas, trees, places,
  landmarks: landmarks.map((l) => l.out),
};
await mkdir('public', { recursive: true });
const json = JSON.stringify(city);
await writeFile('public/city.json', json);
const count = (arr, f) => arr.reduce((m, e) => ((m[f(e)] = (m[f(e)] || 0) + 1), m), {});
console.log(`buildings: ${buildings.length} (${outlines.length} outlines, ${parts.length} parts, ${skippedOutlines} outlines replaced by parts)`);
console.log(`roads: ${roads.length}`, count(roads, (r) => ['vehicle', 'foot', 'crossing'][r.k]), `elevated: ${roads.filter((r) => r.y).length}`);
console.log('areas:', count(areas, (a) => a.k));
console.log(`trees: ${trees.length / 3} (${mappedTrees} mapped, ${planted.length / 3} planted)`);
console.log(`places: ${places.length}`);
console.log("landmarks:", landmarks.map((l) => `${l.id} ${l.out.L}x${l.out.W}x${l.out.h} m, ${buildings.filter((b) => b.lm === landmarks.indexOf(l)).length} OSM pieces`).join("; "));
console.log(`tallest: ${Math.max(...buildings.map((b) => b.h))} m`);
console.log(`styles: ${[0, 1, 2, 3, 4, 5].map((k) => buildings.filter((b) => b.st === k).length).join(', ')}; ${shaped} tall outlines given setbacks, podiums or crowns`);
console.log(`public/city.json: ${(json.length / 1e6).toFixed(2)} MB`);
