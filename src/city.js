// Builds every mesh in the scene from city.json.
//
// Draw order matters for the flat ground layers: they all sit at y = 0 and are painted back to front
// with depth testing off (ground, parks, water, piers, footpaths, roads, crossings), which avoids
// z-fighting entirely. Buildings and bridges are ordinary depth-tested geometry drawn afterwards.

import { roadEdge, lampsAlong, lampSites } from './island/kerbs.js';
import { callSheet } from './neighbours/places.js';
import { loftPaint, orderOf } from './island/lofts.js';
import { isRowHome } from './island/porches.js';
import { housePaint, houseSurface, frontsOn, firstBay } from './island/stonework.js';
import { address } from './midtown/sites.js';
import {stageBlock} from './island/block-range.js';
import { L } from './lang.js';
import {plots} from './island/horizon/plots.js';
import {promenade} from './island/horizon/river-park.js';
import {waterways} from './island/horizon/estuary.js';
import * as THREE from 'three';
import {hidesFront} from './island/party-walls.js';
import { Earcut } from 'three/src/extras/Earcut.js';
import { buildingMaterial, flatMaterial, waterMaterial, lightsMaterial } from './shaders.js';

const CHUNK = 500;
const tick = () => new Promise((r) => setTimeout(r));

function signedArea(p) {
  let s = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1];
  return s / 2;
}
function reversed(p) {
  const n = p.length / 2, out = new Array(p.length);
  for (let i = 0; i < n; i++) {
    out[2 * i] = p[2 * (n - 1 - i)];
    out[2 * i + 1] = p[2 * (n - 1 - i) + 1];
  }
  return out;
}
function centroid(p) {
  let cx = 0, cz = 0, a = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const f = p[j] * p[i + 1] - p[i] * p[j + 1];
    cx += (p[j] + p[i]) * f;
    cz += (p[j + 1] + p[i + 1]) * f;
    a += f;
  }
  return Math.abs(a) < 1e-6 ? [p[0], p[1]] : [cx / (3 * a), cz / (3 * a)];
}

// ---------------------------------------------------------------- buildings
function addBuilding(b, o, street=true) {
  const outer = signedArea(b.p) < 0 ? reversed(b.p) : b.p;
  const holes = (b.o || []).map((h) => (signedArea(h) > 0 ? reversed(h) : h));
  const base = b.m || 0;
  const pyramid = b.r && !holes.length ? b.r : 0;
  const top = b.h - pyramid;
  const seed = Math.round((b.s / 1000) * 255);
  const glass = b.g ? 255 : 0;
  const row = isRowHome(b);
  const order = street ? orderOf(b,row) : 0;
  const exterior = row ? housePaint(b)[0] : order ? loftPaint(b,order) : b.c;
  const cr = (exterior >> 16) & 255, cg = (exterior >> 8) & 255, cb = exterior & 255;
  const rc = b.rc != null ? b.rc : null;
  const rr = rc != null ? (rc >> 16) & 255 : Math.round(cr * 0.35 + 78);
  const rg = rc != null ? (rc >> 8) & 255 : Math.round(cg * 0.35 + 77);
  const rb = rc != null ? rc & 255 : Math.round(cb * 0.35 + 75);
  // how wide one bay of windows is, by facade style (see the building shader)
  const st = b.st || 0;
  const bay = [3.2, 2.7, 3.0, 1.6, 3.0, 1.8][st] * (0.9 + 0.2 * (((b.s / 1000) * 7.3) % 1));
  const code = st + (b.cr ? 8 : 0) + (b.ts ? 16 : 0) + (row ? 32 : 0) + 64*order, crownTop = b.t || b.h;

  const arcade = b.h === 20 && ((b.s === 920 && b.p[0] === 481.5) || (b.s === 637 && b.p[0] === 491.5));
  let longest=0,ux=1,uz=0;
  const wall = (ring) => {
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = ring[2 * i], z0 = ring[2 * i + 1], x1 = ring[2 * j], z1 = ring[2 * j + 1];
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (ring===outer && len>longest) {
        longest=len;ux=dx/len;uz=dz/len;
      }
      if (len < 0.05 || (street && ring === outer && hidesFront(b,x0,z0,x1,z1))) continue;
      const nx = Math.round((dz / len) * 127), nz = Math.round((-dx / len) * 127);
      const bays = len < 1.4 ? 0 : Math.max(1, Math.round(len / bay));
      const v = o.pos.length / 3;
      // Hold only the four plaza-facing quads. The original face stays in place until
      // the replacement is ready and returns when viewed at city scale.
      if (arcade && !base && len > 26 && len < 32) {
        const off = (x0 - 465)*.4848 - (z0 + 239.5)*.8746;
        if (Math.abs(off)<9.5) o.bays.push({start:v, x0,z0,x1,z1});
      }
      if(!base && len>3.38){
        const site=address(b.s,x0,z0,x1,z1);
        if(site)o.bays.push({site,s:b.s,start:v,x0,z0,x1,z1,top});
      }
      // All four pieces use the uninterrupted facade UVs. While the room is
      // resident only the *six* indices sealing its mouth are withdrawn.
      function quad(t0,t1,lo,hi,unit=0){
        const id=o.pos.length/3;
        const tint=unit?housePaint(b,unit)[0]:exterior;
        const finish=row?code+64*houseSurface(tint):code;
        const X=x0+t0*dx,Z=z0+t0*dz,U=x0+t1*dx,V=z0+t1*dz;
        o.pos.push(X,lo,Z,U,lo,V,U,hi,V,X,hi,Z);
        o.uv.push(t0*bays,lo,base,top,t1*bays,lo,base,top,t1*bays,hi,base,top,t0*bays,hi,base,top);
        for(let k=0;k<4;k++){
          o.nor.push(nx,0,nz);
          o.col.push(tint>>16,(tint>>8)&255,tint&255);
          o.info.push(seed,0,glass,finish);
          o.b.push(crownTop,bays?len/bays:len);
        }
        o.idx.push(id,id+2,id+1,id,id+3,id+2);
      }
      if (b.wtc && !b.gameShop?.matches(x0,z0,x1,z1)) continue;
      if(b.gameShop && ring===outer && b.gameShop.matches(x0,z0,x1,z1)){
        const a=.5-3.577/len,bound=.5+3.577/len;
        if(!b.wtc){quad(0,a,base,top);quad(bound,1,base,top);quad(a,bound,4.16,top);}
        o.bays.push({venue:b.gameShop,start:o.idx.length,vertex:o.pos.length/3});
        quad(a,bound,base,4.16);
      }else if(row&&ring===outer&&frontsOn(len)>1){
        // Our outer ring faces the street in the reverse direction from
        // the trim batch. Keep the original continuous UV and split only
        // on complete bays, including the odd middle bay on short lots.
        const count=frontsOn(len);
        for(let k=count-1;k>=0;k--){
          const left=firstBay(k,count,bays),right=firstBay(k+1,count,bays);
          quad((bays-right)/bays,(bays-left)/bays,base,top,k);
        }
      }else quad(0,1,base,top);
    }
  };
  wall(outer);
  if (b.wtc) return;
  for (const h of holes) wall(h);

  // caps: roof (or the base of a pyramid) and, for raised parts, the underside
  const flat = holes.length ? outer.concat(...holes) : outer;
  let holeIdx = null;
  if (holes.length) {
    holeIdx = [];
    let at = outer.length / 2;
    for (const h of holes) {
      holeIdx.push(at);
      at += h.length / 2;
    }
  }
  const tris = Earcut.triangulate(flat, holeIdx, 2);
  const cap = (y, up, r, g, bl, roofFlag) => {
    const v0 = o.pos.length / 3;
    let u0=Infinity,u1=-Infinity,vLo=Infinity,vHi=-Infinity;
    for (let i = 0; i < flat.length; i += 2) {
      o.pos.push(flat[i], y, flat[i + 1]);
      o.nor.push(0, up ? 127 : -127, 0);
      o.col.push(r, g, bl);
      o.info.push(seed, roofFlag, glass, code);
      // Coordinates on a flat cap are local metres, not wall bays.
      const dx=flat[i]-flat[0],dz=flat[i+1]-flat[1];
      const u=ux*dx+uz*dz,v=-uz*dx+ux*dz;
      o.uv.push(u,v,y,y);
      o.b.push(crownTop, 1);
      if(up){
        u0=Math.min(u0,u);u1=Math.max(u1,u);
        vLo=Math.min(vLo,v);vHi=Math.max(vHi,v);
      }
    }
    // On upward flat caps the shader has no use for storeys or bay
    // spacing. Store the local extents there to avoid another attribute.
    if(up)for(let i=v0;i<o.b.length/2;i++){
      o.uv[i*4+2]=u0;o.uv[i*4+3]=vLo;
      o.b[i*2]=u1;o.b[i*2+1]=vHi;
    }
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b2 = tris[i + 1], c = tris[i + 2];
      const cross = (flat[2 * b2] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * b2 + 1] - flat[2 * a + 1]) * (flat[2 * c] - flat[2 * a]);
      // a positive 2D cross product faces down in this frame
      if (cross > 0 === up) o.idx.push(v0 + a, v0 + c, v0 + b2);
      else o.idx.push(v0 + a, v0 + b2, v0 + c);
    }
  };
  if (!pyramid) cap(top, true, rr, rg, rb, 255);
  // The survey clips each tier to its support. Its hidden underside
  // shares a plane with the roof below and can be skipped altogether.
  if (base > 0.5 && !b.terrace) cap(base, false, Math.round(cr * 0.6), Math.round(cg * 0.6), Math.round(cb * 0.6), 255);

  if (pyramid) {
    const [ax, az] = centroid(outer);
    const n = outer.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = outer[2 * i], z0 = outer[2 * i + 1], x1 = outer[2 * j], z1 = outer[2 * j + 1];
      // face normal of (p0, apex, p1), flipped if it points down
      const ux = ax - x0, uy = pyramid, uz = az - z0, wx = x1 - x0, wz = z1 - z0;
      let nx = uy * wz, ny = uz * wx - ux * wz, nz = -uy * wx;
      const l = Math.hypot(nx, ny, nz) || 1;
      const flip = ny < 0;
      const s = (flip ? -127 : 127) / l;
      const v = o.pos.length / 3;
      o.pos.push(x0, top, z0, ax, b.h, az, x1, top, z1);
      for (let k = 0; k < 3; k++) {
        o.nor.push(Math.round(nx * s), Math.round(ny * s), Math.round(nz * s));
        o.col.push(rr, rg, rb);
        o.info.push(seed, 255, glass, code);
        o.uv.push(0, top, top, top);
        o.b.push(crownTop, 1);
      }
      if (flip) o.idx.push(v, v + 2, v + 1);
      else o.idx.push(v, v + 1, v + 2);
    }
  }
}

// One mesh for a list of building records ({ p, h, c, s, st, g, m, ... } as in city.json), drawn with the
// given building material. For anything that wants more buildings than the map holds (src/surroundings.js).
export function buildingsMesh(records, material, street=false) {
  const o = { pos: [], nor: [], col: [], uv: [], info: [], b: [], idx: [], bays: [] };
  for (const b of records) addBuilding(b, o, street);
  return new THREE.Mesh(buildingGeometry(o), material);
}

function buildingGeometry(o) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(o.nor), 3, true));
  geo.setAttribute('aColor', new THREE.BufferAttribute(new Uint8Array(o.col), 3, true));
  geo.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(o.uv), 4));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(o.info), 4, true));
  geo.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(o.b), 2));
  const count = o.pos.length / 3;
  geo.setIndex(new THREE.BufferAttribute(count > 65535 ? new Uint32Array(o.idx) : new Uint16Array(o.idx), 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

// ---------------------------------------------------------------- flat layers
const newFlat = () => ({ pos: [], col: [], idx: [] });
const newPath = (kerb) => ({ ...newFlat(), walk: [], kerb });
function flatGeometry(o, withColour = true) {
  const geo = new THREE.BufferGeometry();
  const n = o.pos.length / 3;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.pos), 3));
  const nor = new Int8Array(n * 3);
  for (let i = 0; i < n; i++) nor[3 * i + 1] = 127;
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  if (withColour) geo.setAttribute('aColor', new THREE.BufferAttribute(new Uint8Array(o.col), 3, true));
  if (o.walk) geo.setAttribute('aWalk', new THREE.BufferAttribute(new Uint16Array(o.walk), 2));
  if (o.ma) {
    geo.setAttribute('aMarkA', new THREE.BufferAttribute(new Float32Array(o.ma), 4));
    geo.setAttribute('aMarkB', new THREE.BufferAttribute(new Float32Array(o.mb), 4));
  }
  geo.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(o.idx) : new Uint16Array(o.idx), 1));
  geo.computeBoundingSphere();
  return geo;
}

function addPolygon(o, a, colour, y = 0) {
  let flat = a.p, holeIdx = null;
  if (a.o) {
    holeIdx = [];
    let at = a.p.length / 2;
    flat = a.p.slice();
    for (const h of a.o) {
      holeIdx.push(at);
      at += h.length / 2;
      for (const v of h) flat.push(v);
    }
  }
  const tris = Earcut.triangulate(flat, holeIdx, 2);
  const v0 = o.pos.length / 3;
  for (let i = 0; i < flat.length; i += 2) {
    o.pos.push(flat[i], y, flat[i + 1]);
    o.col.push(colour[0], colour[1], colour[2]);
  }
  // wind every triangle so that it faces up (a positive 2D cross product faces down in this frame)
  for (let i = 0; i < tris.length; i += 3) {
    const t0 = tris[i], t1 = tris[i + 1], t2 = tris[i + 2];
    const cross = (flat[2 * t1] - flat[2 * t0]) * (flat[2 * t2 + 1] - flat[2 * t0 + 1]) - (flat[2 * t1 + 1] - flat[2 * t0 + 1]) * (flat[2 * t2] - flat[2 * t0]);
    if (cross > 0) o.idx.push(v0 + t0, v0 + t2, v0 + t1);
    else o.idx.push(v0 + t0, v0 + t1, v0 + t2);
  }
}

// Layers that carry road paint also record, per vertex, where on the road it is (see MARKS in shaders.js).
const newRoad = () => ({ pos: [], col: [], idx: [], ma: [], mb: [] });
const NO_PAINT = { lw: 0, lanes: 0, flags: 0, park: 0, kind: 0 };
const SIDEWALK = { ...NO_PAINT, sidewalk: true };
const ZEBRA = { lw: 0, lanes: 0, flags: 0, park: 0, kind: 2 };
const NODE_KEY = (x, z) => Math.round(x * 10) * 400009 + Math.round(z * 10);

// OSM maps the centre of a walking line, not the kerb. Fill small gaps
// on the street side only, never toward a building or past a tight corner.
// This changes the surface ribbon; routing still uses the measured path.
function apron(kerb, x, z, dx, dz) {
  const gap = kerb(x, z);
  if (gap < .06 || gap > 1.24) return 0;
  return kerb(x + dx, z + dz) < gap - .79 ? gap : 0;
}

// A road as a ribbon with mitred corners, from point i0 to point i1 of polyline p.
// ys (optional) lifts bridge vertices. paint (optional) says which lines to draw on it.
function addRibbon(o, p, width, ys, yOff, colour, paint = NO_PAINT, i0 = 0, i1 = p.length / 2 - 1) {
  if (i1 - i0 < 1) return;
  const hw = width / 2;
  const v0 = o.pos.length / 3;
  let length = 0, along = 0;
  const rim = ys ? [] : null; // raised ribbons also get a body, built from their edges afterwards
  if (o.ma) for (let i = i0; i < i1; i++) length += Math.hypot(p[2 * i + 2] - p[2 * i], p[2 * i + 3] - p[2 * i + 1]);
  for (let i = i0; i <= i1; i++) {
    const x = p[2 * i], z = p[2 * i + 1];
    let ax = 0, az = 0, bx = 0, bz = 0, span = Infinity;
    if (i > i0) {
      ax = x - p[2 * i - 2];
      az = z - p[2 * i - 1];
      const l = Math.hypot(ax, az) || 1;
      along += l;
      span = l;
      ax /= l;
      az /= l;
    }
    if (i < i1) {
      bx = p[2 * i + 2] - x;
      bz = p[2 * i + 3] - z;
      const l = Math.hypot(bx, bz) || 1;
      span = Math.min(span, l);
      bx /= l;
      bz /= l;
    }
    if (i === i0) { ax = bx; az = bz; }
    if (i === i1) { bx = ax; bz = az; }
    let tx = ax + bx, tz = az + bz;
    const tl = Math.hypot(tx, tz);
    if (tl < 1e-4) { tx = bx; tz = bz; } else { tx /= tl; tz /= tl; }
    const m = Math.min(1 / Math.max(tx * bx + tz * bz, 0.4), 2.2) * hw;
    const y = (ys ? ys[i] : 0) + yOff;
    // first vertex is the right-hand edge (looking along the road), second the left
    let right = m, left = m;
    if (o.walk) {
      // build-city gives sidewalk ribbons a 3.6 m width. Store distances
      // across in centimetres and along in sixteenths of a metre.
      if (paint.sidewalk) {
        // On short, kinked footways a wider mitre can fold a triangle
        // back on itself. Restrict the apron to long, near-straight runs.
        if (o.kerb && span >= 6 && m < 2.1) {
          right += apron(o.kerb, x - tz * m, z + tx * m, -tz, tx);
          left += apron(o.kerb, x + tz * m, z - tx * m, tz, -tx);
        }
        const t = Math.min(65535, Math.round(along * 16));
        o.walk.push(500 + Math.round((hw + right - m) * 100), t,
                    500 - Math.round((hw + left - m) * 100), t);
      } else o.walk.push(65535, 0, 65535, 0); // park paths
    }
    o.pos.push(x - tz * right, y, z + tx * right, x + tz * left, y, z - tx * left);
    o.col.push(colour[0], colour[1], colour[2], colour[0], colour[1], colour[2]);
    if (rim) rim.push(x - tz * m, z + tx * m, x + tz * m, z - tx * m, y, along);
    if (o.ma) {
      o.ma.push(hw, along, length, paint.lw, -hw, along, length, paint.lw);
      o.mb.push(paint.lanes, paint.flags, paint.park, paint.kind, paint.lanes, paint.flags, paint.park, paint.kind);
    }
    if (i < i1) {
      const a = v0 + 2 * (i - i0);
      o.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); // wound to face up
    }
  }
  if (rim) {
    addDeck(o, rim, length, paint.flags, !!paint.parkEdges);
    if (paint.parkEdges) paint.parkEdges.push({rim,drive:!!paint.drive});
  }
}

// Gives a raised ribbon some body: an underside, and a low wall along each edge. The walls shrink
// away near junctions so that roads merging on a bridge are not walled off from each other, and
// near the ground so that a ramp grows its walls as it rises.
const DECK_UNDER = [46, 48, 52], DECK_SIDE = [128, 126, 120];
function addDeck(o, rim, length, flags, stone) {
  const n = rim.length / 6;
  const at = (i) => {
    const k = 6 * i, y = rim[k + 4], along = rim[k + 5];
    const gap = Math.min(flags & 2 ? along : 1000, flags & 4 ? length - along : 1000);
    const wall = stone ? 0 : Math.min(0.9, Math.max(0, y - 0.3)) * Math.min(1, Math.max(0, (gap - 10) / 8));
    return { rx: rim[k], rz: rim[k + 1], lx: rim[k + 2], lz: rim[k + 3], top: y + wall, under: Math.max(0.02, y - 0.9) };
  };
  const strip = (colour, corners) => {
    const v0 = o.pos.length / 3;
    for (let i = 0; i < n; i++) {
      o.pos.push(...corners(at(i)));
      o.col.push(...colour, ...colour);
      if (o.ma) {
        o.ma.push(0, 0, 0, 0, 0, 0, 0, 0);
        o.mb.push(0, 0, 0, 0, 0, 0, 0, 0);
      }
      if (i < n - 1) {
        const a = v0 + 2 * i;
        o.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  };
  strip(DECK_UNDER, (e) => [e.rx, e.under, e.rz, e.lx, e.under, e.lz]);
  strip(DECK_SIDE, (e) => [e.rx, e.top, e.rz, e.rx, e.under, e.rz]);
  strip(DECK_SIDE, (e) => [e.lx, e.top, e.lz, e.lx, e.under, e.lz]);
}

// Lane lines for a street, laid out exactly where traffic.js puts its lanes.
function lanePaint(r, junctionAtStart, junctionAtEnd) {
  const park = r.c === 0 ? 0 : 2.25; // kerbside parking strip
  let lanes, lw, parkLine;
  if (r.o) {
    lanes = r.l;
    lw = Math.min(3.4, (r.w - 2 * park) / lanes);
    parkLine = (lanes * lw) / 2;
  } else {
    lanes = Math.max(1, Math.floor(r.l / 2));
    lw = Math.min(3.4, (r.w / 2 - park) / lanes);
    parkLine = lanes * lw;
  }
  // On narrow one-way blocks the worn right-hand edge also marks the
  // parking strip. Keep the signed offset distinct from the lane count.
  if (r.w/2-parkLine<1.6) parkLine=0;
  else if(r.c!==1)parkLine=r.c===2 && r.o && !r.bk && r.w>=7.6 ? -parkLine : 0;
  return { lw, lanes, flags: (r.o ? 1 : 0) + (junctionAtStart ? 2 : 0) + (junctionAtEnd ? 4 : 0), park: parkLine, kind: r.bk ? -r.w/2 - ({left:64,right:128,both:192}[r.bk]||0) : 0 };
}

const AREA_COLOUR = {
  park: [108, 143, 84], grass: [120, 155, 92], garden: [102, 145, 87], wood: [77, 117, 69], pitch: [92, 153, 97],
  play: [184, 163, 128], pier: [148, 145, 138], plaza: [176, 173, 166],
};
const ROAD_COLOUR = [[74, 76, 81], [171, 168, 160], [192, 191, 186]];
const GROUND_COLOUR = [150, 149, 145];

// ---------------------------------------------------------------- everything
// skip: landmark numbers that have their own model, whose plain extruded pieces should be left out.
export async function buildCity(city, scene, onProgress = () => {}, skip = new Set(), shoreline = null, streetStart = null) {
  const stats = { triangles: 0, buildings: city.mapped ?? city.buildings.length, roads: city.roads.length, trees: city.trees.length / 3 };

  // ground
  {
    // Two triangles spanning 60 km lose enough depth precision near the
    // eye to punch through the 6 mm pavement. Keep the base as an occluder,
    // but limit the span of its triangles to 625 m. Still one draw call.
    const g = new THREE.PlaneGeometry(60000, 60000, 96, 96);
    g.rotateX(-Math.PI / 2);
    const count = g.getAttribute('position').count;
    const col = new Uint8Array(count * 3);
    for (let i = 0; i < count; i++) col.set(GROUND_COLOUR, i * 3);
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3, true));
    const ground = new THREE.Mesh(g, flatMaterial({ surface: 1 }));
    ground.renderOrder = -50;
    ground.frustumCulled = false;
    scene.add(ground);
  }

  // parks, water, piers, plazas
  onProgress(L('铺设公园与河道…', 'Laying out parks and rivers…'));
  // The widest water polygons contain holes spanning many cells. Keep
  // those together, but draw sidewalks and lane paint only near the eye.
  const tiles=make=>({make,cells:new Map()});
  const layer=(set,a)=>{
    const id=Math.floor(a.p[0]/860)*4096+Math.floor(a.p[1]/860);
    let target=set.cells.get(id);
    if(!target)set.cells.set(id,target=set.make());
    return target;
  };
  const green = tiles(newFlat), water = newFlat(), hard = tiles(newFlat), quays=newFlat();
  for (const a of city.areas) {
    if (a.k === 'water') addPolygon(water, a, [0, 0, 0]);
    else if(a.k==='pier'&&city.island)addPolygon(quays,a,[121,117,105]);
    else if (a.k === 'pier' || a.k === 'plaza') addPolygon(layer(hard,a), a, AREA_COLOUR[a.k]);
    else {
      const c = AREA_COLOUR[a.k] || AREA_COLOUR.grass;
      const j = ((Math.abs(a.p[0] * 13.1 + a.p[1] * 7.7) % 1) - 0.5) * 14;
      addPolygon(layer(green,a), a, [c[0] + j, c[1] + j, c[2] + j * 0.6]);
    }
  }
  // The OSM tidal area stops across the width of the Hudson. Carry the
  // adjoining upriver polygons in the same pass with exactly the same waves.
  if(city.island?.shore)for(const a of waterways)addPolygon(water,a,[0,0,0]);
  const decal = (o, order, material, tiled=false) => {
    if(o.cells){for(const v of o.cells.values())decal(v,order,material,true);return;}
    if (!o.pos.length) return null;
    const mesh = new THREE.Mesh(flatGeometry(o), material);
    mesh.renderOrder = order;
    if(tiled)mesh.userData.cluster='street';
    else mesh.frustumCulled = false;
    scene.add(mesh);
    stats.triangles += o.idx.length / 3;
    return mesh;
  };
  decal(green, -49, flatMaterial({ decal: true, doubleSide: true, surface: 2 }));
  decal(water, -48, waterMaterial());
  decal(hard, -47, flatMaterial({ decal: true, doubleSide: true, surface: 4 }));
  if(city.island&&quays.pos.length){
    // The default vegetation pass is below water. Reapply *only* the
    // clipped pier landscapes above the deck, before pavement and roads.
    const colors={pitch:[76,108,76],playground:[151,102,76],park:[98,121,81],garden:[54,92,53]};
    for(const a of plots)addPolygon(quays,a,colors[a.k]||[74,107,59]);
    const edgeColors={pier:[148,137,119],garden:[68,101,54],pitch:[47,92,78],walk:[178,167,145]};
    for(const a of promenade)addPolygon(quays,a,edgeColors[a.k]);
    const mats=flatMaterial({decal:true,doubleSide:true,surface:4});
    mats.defines.HARBOR_PARK=1;
    decal(quays,-46.6,mats);
  }
  await tick();

  // roads
  onProgress(L('铺设路网…', 'Laying the streets…'));
  const toKerb=roadEdge(city.roads);
  const layers = [tiles(newRoad),tiles(() => newPath(city.island && toKerb)),tiles(newRoad)];
  const elevated = newRoad(), parkEdges=[];
  // How many street ends meet at each point: 3 or more is a junction, where lane paint stops.
  const degree = new Map();
  for (const r of city.roads) {
    if (r.k !== 0 || r.c > 2) continue;
    for (let i = 0; i < r.p.length; i += 2) {
      const k = NODE_KEY(r.p[i], r.p[i + 1]);
      degree.set(k, (degree.get(k) || 0) + (i === 0 || i === r.p.length - 2 ? 1 : 2));
    }
  }
  const junction = (r, i) => degree.get(NODE_KEY(r.p[2 * i], r.p[2 * i + 1])) >= 3;
  for (const r of city.roads) {
    const raised = r.y && r.y.some((v) => v > 0);
    const into = raised ? elevated : layer(layers[r.parkDrive ? 0 : r.k],r), ys = raised ? r.y : null, yOff = raised ? 0.008 : 0;
    if (r.parkDrive) {
      const paint={parkEdges,drive:true,lanes:0,flags:r.bk==='left'?0:1,lw:1,park:0,kind:-(r.bk==='left'?64:128)-r.w/2};
      addRibbon(into, r.p, r.w, ys, yOff, [86,88,87],paint);
    } else if (r.k === 1) {
      const path = !r.parkWalk && !r.bk && r.w === 3.6 ? SIDEWALK : NO_PAINT;
      addRibbon(into, r.p, r.w, ys, yOff, r.bk==='path'?[70,119,99]:ROAD_COLOUR[1],
        r.parkWalk && raised ? { ...NO_PAINT, parkEdges } : path);
    } else if (r.k === 2) addRibbon(into, r.p, r.w, ys, yOff, ROAD_COLOUR[0], ZEBRA);
    else if (r.c > 2) addRibbon(into, r.p, r.w, ys, yOff, ROAD_COLOUR[0]);
    else {
      // one ribbon per stretch between junctions, so each stretch knows where its ends are
      const last = r.p.length / 2 - 1;
      let start = 0;
      for (let i = 1; i <= last; i++) {
        if (i < last && !junction(r, i)) continue;
        addRibbon(into, r.p, r.w, ys, yOff, ROAD_COLOUR[0], lanePaint(r, junction(r, start), junction(r, i)), start, i);
        start = i;
      }
    }
  }
  decal(layers[1], -46, flatMaterial({ decal: true, doubleSide: true, emissive: [0.008, 0.007, 0.005], surface: 5 }));
  decal(layers[0], -45, flatMaterial({ decal: true, doubleSide: true, marks: true, emissive: [0.012, 0.01, 0.008], surface: 3 }));
  decal(layers[2], -44, flatMaterial({ decal: true, doubleSide: true, marks: true, emissive: [0.012, 0.01, 0.008], surface: 3 }));
  if (elevated.pos.length) {
    const mesh = new THREE.Mesh(flatGeometry(elevated), flatMaterial({ doubleSide: true, offset: true, marks: true, emissive: [0.012, 0.01, 0.008], surface: 3 }));
    mesh.frustumCulled = false;
    mesh.layers.enable(1); // bridges shade the streets under them
    scene.add(mesh);
    stats.triangles += elevated.idx.length / 3;
  }
  // buildings, grouped into square chunks so the renderer can cull what is off screen
  const chunks = new Map();
  for (const b of city.buildings) {
    if (b.lm != null && skip.has(b.lm)) continue;
    // The trade quarter owns its stepped roofs and full street shell.
    // Leave only the two reversible shop covers in the regular city batch.
    if (b.wtc && !b.gameShop) continue;
    const k = Math.floor(b.p[0] / CHUNK) * 4096 + Math.floor(b.p[1] / CHUNK);
    let list = chunks.get(k);
    if (!list) chunks.set(k, (list = []));
    list.push(b);
  }
  const material = buildingMaterial(), shopFronts = [], avenueFaces=[];
  let done = 0, lastYield=performance.now();
  for (const list of chunks.values()) {
    // Give every cell a stable slot in scene order. A distant cell needs
    // neither a wall buffer nor a roof triangulation until it enters range.
    const mesh=new THREE.Mesh(new THREE.BufferGeometry(),material);
    mesh.userData.cluster='buildings';
    mesh.layers.enable(1);
    scene.add(mesh);
    stageBlock(list,streetStart,mesh,()=>{
      const o = { pos: [], nor: [], col: [], uv: [], info: [], b: [], idx: [], bays: [] };
      for(const b of list)addBuilding(b,o);
      mesh.geometry=buildingGeometry(o);
      for(const face of o.bays){
        if(face.venue)face.venue.face={index:mesh.geometry.index,start:face.start,vertex:face.vertex};
        else (face.site?avenueFaces:shopFronts).push({...face, geometry:mesh.geometry});
      }
      stats.triangles+=o.idx.length/3;
    });
    done += list.length;
    onProgress(L('建造楼宇', 'Putting up buildings') + ` ${done.toLocaleString()} / ${city.buildings.length.toLocaleString()}`);
    if(performance.now()-lastYield>17){await tick();lastYield=performance.now();}
  }

  // Lay out streetlights after collecting the true West 50th door axes.
  // The light, pole, collision and hanging wire share this one placement.
  const lampSite=lampSites(city,toKerb,city.island?callSheet():[],avenueFaces,shoreline);
  const lamps = [], lampAim = []; // (lampAim: for each lamp, the way from it to its road: street.js stands the posts)
  for (const r of city.roads) {
    lampsAlong(r,toKerb,(x,y,z,nx,nz)=>{
      const site=lampSite(x,y,z,nx,nz);
      if(!site)return;
      const sconce=city.island?.sconce?.(site.x,site.z);
      if(sconce)lamps.push(...sconce);
      else lamps.push(site.x,y,site.z);
      lampAim.push(nx,nz);
    });
  }
  const lampGeo = new THREE.BufferGeometry();
  lampGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lamps), 3));
  const lights = new THREE.Points(lampGeo, lightsMaterial());
  lights.frustumCulled = false;
  lights.visible = false;
  scene.add(lights);
  stats.lamps = lamps.length / 3;
  await tick();

  return { stats, parkEdges, lights, shopFronts, avenueFaces, lamps: { position: lamps, aim: lampAim, poleFree: lampSite.poleFree } };
}
