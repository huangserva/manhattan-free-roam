// The street layer: what stands on the pavements, so that the city holds up at walking height.
// Lamp posts under every street light, traffic signals with the real street names at the junctions, kerbs,
// hydrants, litter baskets, mailboxes, news boxes, planters, newsstands, and awnings with shop names
// along the older buildings. Everything is worked out from the map data (roads, junctions, building
// outlines), not placed by hand, and is the same on every run.
//
// The whole of Midtown would be millions of triangles, so only the ground near the camera exists: the
// map is cut into squares of CHUNK metres, each square's pieces are listed once (cheap), and its meshes
// are made when the camera comes within NEAR and thrown away beyond FAR.
import {basketRim} from './island/wire-bin.js';
import {clothBay} from './island/cloth.js';
import {hidesFront} from './island/party-walls.js';
import {detailLayer} from './island/afternoon.js';
import {newsBoxes,fitsNewsBoxes} from './island/paper-boxes.js';
import {notices,inkNotice,kerbNotice,mountNotice,bracket,hangNotice} from './island/kerb-signs.js';
import { roadEdge, festoonRun } from './island/kerbs.js';
import { courtStyle } from './island/arcades.js';
import { isRowHome } from './island/porches.js';
import { here as atFifth } from './midtown/crossing.js';
import { address, east, north } from './midtown/sites.js';
import * as THREE from 'three';
import { env, flatMaterial, carMaterial } from './shaders.js';
import { sightBlocked } from './xmas-circuit.js';

const CHUNK = 160, NEAR = 380, FAR = 500;
const GRID_SIN = 0.4848, GRID_COS = 0.8746; // the street grid lies 29 degrees off north

// ---------------------------------------------------------------- small helpers
const hash = (a, b = 0, c = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const NODE_KEY = (x, z) => Math.round(x * 10) * 400009 + Math.round(z * 10); // (as city.js)
const chunkKey = (x, z) => Math.floor(x / CHUNK) * 4096 + Math.floor(z / CHUNK);

// Flat-shaded pieces, written in a piece's own frame: +y up, the piece stands on y = 0.
// flat: lit geometry (position, normal, colour 0..255). lens: things that give light (position, colour 0..1,
// and what it is: [which way a signal faces, 0 red / 1 amber / 2 green / 3 a lamp]).
class Parts {
  constructor() {
    this.pos = []; this.nor = []; this.col = [];
    this.lpos = []; this.lcol = []; this.lens = [];
  }

  // a quad a-b-c-d (any winding): it is turned to face the way `out` points
  quad(a, b, c, d, col, out) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const flip = nx * out[0] + ny * out[1] + nz * out[2] < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const order = flip ? [a, d, c, a, c, b] : [a, b, c, a, c, d];
    for (const p of order) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(nx, ny, nz);
      this.col.push(col[0], col[1], col[2]);
    }
    return this;
  }

  // a box: centre (x, z), standing on y, size sx * sy * sz, turned by `turn` radians about y
  box(x, y, z, sx, sy, sz, col, turn = 0, bottom = false) {
    const c = Math.cos(turn), s = Math.sin(turn), hx = sx / 2, hz = sz / 2;
    const P = (lx, ly, lz) => [x + lx * c - lz * s, y + ly, z + lx * s + lz * c];
    const D = (lx, lz) => [lx * c - lz * s, 0, lx * s + lz * c];
    const a = P(-hx, 0, -hz), b = P(hx, 0, -hz), e = P(hx, 0, hz), f = P(-hx, 0, hz);
    const A = P(-hx, sy, -hz), B = P(hx, sy, -hz), E = P(hx, sy, hz), F = P(-hx, sy, hz);
    this.quad(A, B, E, F, col, [0, 1, 0]);
    this.quad(a, b, B, A, col, D(0, -1));
    this.quad(f, e, E, F, col, D(0, 1));
    this.quad(a, f, F, A, col, D(-1, 0));
    this.quad(b, e, E, B, col, D(1, 0));
    if (bottom) this.quad(a, b, e, f, col, [0, -1, 0]);
    return this;
  }

  // an upright tube (or cone), closed on top
  tube(x, z, y0, y1, r0, r1, col, seg = 8) {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2, am = (a0 + a1) / 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad([x + c0 * r0, y0, z + s0 * r0], [x + c1 * r0, y0, z + s1 * r0], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], col, [Math.cos(am), 0.0001, Math.sin(am)]);
      if (r1 > 0.001) this.quad([x, y1, z], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], [x, y1, z], col, [0, 1, 0]);
    }
    return this;
  }

  // something that gives light: a flat patch a-b-c-d
  glow(a, b, c, d, col, kind, axis = 0) {
    for (const p of [a, b, c, a, c, d, a, c, b, a, d, c]) {
      this.lpos.push(p[0], p[1], p[2]);
      this.lcol.push(col[0], col[1], col[2]);
      this.lens.push(axis, kind);
    }
    return this;
  }
}

// Where the parts of one square end up. put(): a piece (a Parts) stood at (x, y, z) with its own +x
// pointing along (ux, uz); axis replaces the signal direction of its lights when given.
class Bin {
  constructor() {
    this.pos = []; this.nor = []; this.col = [];
    this.lpos = []; this.lcol = []; this.lens = [];
    this.signs = { pos: [], nor: [], uv: [] }; this.shops = { pos: [], nor: [], uv: [] };
  }

  put(part, x, y, z, ux, uz, axis = -1) {
    const { pos, nor, col, lpos, lcol, lens } = part;
    for (let i = 0; i < pos.length; i += 3) {
      this.pos.push(x + pos[i] * ux - pos[i + 2] * uz, y + pos[i + 1], z + pos[i] * uz + pos[i + 2] * ux);
      this.nor.push(nor[i] * ux - nor[i + 2] * uz, nor[i + 1], nor[i] * uz + nor[i + 2] * ux);
      this.col.push(col[i], col[i + 1], col[i + 2]);
    }
    for (let i = 0, j = 0; i < lpos.length; i += 3, j += 2) {
      this.lpos.push(x + lpos[i] * ux - lpos[i + 2] * uz, y + lpos[i + 1], z + lpos[i] * uz + lpos[i + 2] * ux);
      this.lcol.push(lcol[i], lcol[i + 1], lcol[i + 2]);
      this.lens.push(axis >= 0 && lens[j + 1]!==3 ? axis : lens[j], lens[j + 1]);
    }
  }

  // a lettered panel, w wide and h high, centred at (x, y, z), facing (fx, fz); seen from both sides when `both`
  panel(into, x, y, z, fx, fz, w, h, cell, both = false) {
    const rx = fz, rz = -fx, [u0, v0, u1, v1] = cell; // (r: to the right of someone reading it)
    const face = (sx, sz, flip) => {
      const k = flip ? -1 : 1, ox = sx * 0.012, oz = sz * 0.012;
      const c = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]].map(([a, b, u, v]) => [x + ox + rx * a * k * w / 2, y + b * h / 2, z + oz + rz * a * k * w / 2, u, v]);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        into.pos.push(c[i][0], c[i][1], c[i][2]);
        into.nor.push(sx, 0, sz);
        const uv=c[cell[4]?(i+3)%4:i]; // portrait notices were printed sideways
        into.uv.push(uv[3], uv[4]);
      }
    };
    face(fx, fz, false);
    if (both) face(-fx, -fz, true);
  }
}

// ---------------------------------------------------------------- the pieces
const IRON = [52, 56, 58], STEEL = [112, 116, 118], CONCRETE = [158, 156, 150];
const WARM = [1.0, 0.8, 0.52];

// A ribbed cast foot, a thin bronze collar and a flared shoe. Make the
// transitions from a single profile: no overlapping discs, base corners
// outside the .165 m contact circle, or change in the axis of the lamp.
function streetFoot() {
  const part=new Parts(), patina=[57,66,64], lip=[93,94,81], bronze=[167,132,75];
  const rings=[
    [0,.164,IRON],[.083,.164,patina],[.118,.145,lip],[.152,.143,IRON],
    [.551,.128,patina],[.568,.146,lip],[.607,.146,IRON],
    [.646,.114,patina],[.678,.113,bronze],[.699,.105,IRON]
  ];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,b=(i+1)*Math.PI/5;
    const p=(angle,j)=>[Math.cos(angle)*rings[j][1],rings[j][0],Math.sin(angle)*rings[j][1]];
    const out=[Math.cos((a+b)*.5),0,Math.sin((a+b)*.5)];
    for(let j=1;j<rings.length;j++)part.quad(p(a,j-1),p(b,j-1),p(b,j),p(a,j),rings[j][2],out);
    const at=(t,y,r)=>[Math.cos(t)*r,y,Math.sin(t)*r];
    const u=a+.219,v=b-.219;
    part.quad(at(u,.176,.143),at(v,.176,.143),at(v,.529,.129),at(u,.529,.129),lip,out);
  }
  return part;
}

function makePieces() {
  const P = {};
  // a street lamp: its own +x points over the road
  P.lamp = streetFoot()
    .tube(0, 0, .699, 7.7, .105, .07, [65,74,74], 10)
    .box(0.45, 7.62, 0, 0.9, 0.09, 0.09, STEEL)
    .box(1.25, 7.74, 0, 0.8, 0.08, 0.08, STEEL)
    .box(1.95, 7.72, 0, 0.78, 0.13, 0.3, IRON, 0, true)
    .glow([1.62, 7.71, -0.11], [2.28, 7.71, -0.11], [2.28, 7.71, 0.11], [1.62, 7.71, 0.11], WARM, 3);
  // Christmas on every lamp post: a wreath with a red bow on the two sides seen from along the street,
  // and a lit snowflake held out over the kerb
  const FIR = [30, 84, 42], BOW = [176, 26, 26], FROST = [0.72, 0.9, 1.0];
  const wreath = (part, x, y, z, r = 0.36) => {
    // Canted fir fronds on a continuous, open-centred wire ring.
    // The folded bow faces outwards on each side of the lamp post.
    const sign = Math.sign(z), tau = 2 * Math.PI, step = tau / 15;
    const outward = [0, 0, sign], rear = [0, 0, -sign];
    const at = (a, radius, depth) => [x+Math.cos(a)*radius, y+Math.sin(a)*radius, z+sign*depth];
    const ribbon = (u,v,w) => [x+u, y-r+v, z+sign*w];
    for (let i=0; i<15; i++) {
      const a=i*step, b=a+step, v=Math.cos(a+.5*step), w=Math.sin(a+.5*step);
      const outer=r+.081+.014*Math.sin(3*a), inner=r-.079;
      const next=r+.081+.014*Math.sin(3*b);
      const A=at(a,inner,.049), B=at(a,outer,.053), C=at(b,next,.053), D=at(b,inner,.049);
      const E=at(a,inner,-.049), F=at(a,outer,-.053), G=at(b,next,-.053), H=at(b,inner,-.049);
      part.quad(A,B,C,D,i%2 ? FIR : [35,91,51],outward);
      part.quad(E,F,G,H,[25,70,44],rear);
      part.quad(B,C,G,F,[38,84,44],[v,w,0]);
      part.quad(A,D,H,E,[19,62,37],[-v,-w,0]);
      part.quad(at(a,r-.014,.057),at(b+.14,outer+.031,.083),
        at(b+.02,r+.01,.087),at(a+.094,inner-.02,.068),
        i%3 ? [53,113,68] : [31,82,52],outward);
      if (i%3===1) {
        const u=Math.cos(a)*r, v=Math.sin(a)*r;
        part.box(x+u,y+v-.026,z+.072*sign,.053,.053,.046,i%2?BOW:[216,159,58],a,true);
      }
    }
    for(const s of [-1,1]){
      const A=ribbon(s*.021,.03,.122), B=ribbon(s*.158,.111,.096);
      const C=ribbon(s*.192,-.02,.1), D=ribbon(s*.027,-.045,.116);
      const E=ribbon(s*.111,.031,.161);
      part.quad(A,B,C,E,[198,33,41],outward);
      part.quad(A,E,C,D,BOW,outward);
      part.quad(B,C,ribbon(s*.161,-.01,.027),ribbon(s*.127,.078,.037),[115,19,32],[s,0,0]);
      part.quad(A,B,C,D,[135,19,25],rear);
      const U=ribbon(s*.028,-.012,.084),V=ribbon(s*.098,-.024,.064);
      const J=ribbon(s*.161,-.26,.053),K=ribbon(s*.066,-.221,.095);
      part.quad(U,V,J,K,BOW,outward);
      part.quad(U,V,J,K,[153,21,35],rear);
    }
    part.box(x,y-r-.046,z+sign*.117,.083,.094,.086,[221,46,35],0,true);
  };
  wreath(P.lamp, 0, 3.1, 0.17);
  wreath(P.lamp, 0, 3.1, -0.17);
  P.lamp.box(0.36, 5.55, 0, 0.6, 0.05, 0.05, STEEL);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI, c = Math.cos(a), sn = Math.sin(a), L = 0.62, T = 0.045, cx = 0.72, cy = 5.57;
    P.lamp.glow([cx - c * L + sn * T, cy - sn * L - c * T, 0], [cx + c * L + sn * T, cy + sn * L - c * T, 0], [cx + c * L - sn * T, cy + sn * L + c * T, 0], [cx - c * L - sn * T, cy - sn * L + c * T, 0], FROST, 3);
    for (const k of [-1, 1]) { // (the little barbs near each tip)
      const bx = cx + c * L * 0.62 * k, by = cy + sn * L * 0.62 * k;
      P.lamp.glow([bx - sn * 0.2, by + c * 0.2 - 0.03, 0], [bx + sn * 0.2, by - c * 0.2 - 0.03, 0], [bx + sn * 0.2, by - c * 0.2 + 0.03, 0], [bx - sn * 0.2, by + c * 0.2 + 0.03, 0], FROST, 3);
    }
  }
  // a park or plaza lamp: a post with a lantern
  P.post = new Parts()
    .tube(0, 0, 0, 0.5, 0.11, 0.08, IRON)
    .tube(0, 0, 0.5, 3.5, 0.055, 0.045, IRON)
    .box(0, 3.5, 0, 0.3, 0.06, 0.3, IRON)
    .box(0, 3.98, 0, 0.36, 0.08, 0.36, IRON);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = [dx * 0.13 - dz * 0.13, 3.56, dz * 0.13 + dx * 0.13], b = [dx * 0.13 + dz * 0.13, 3.56, dz * 0.13 - dx * 0.13];
    P.post.glow(a, b, [b[0], 3.98, b[2]], [a[0], 3.98, a[2]], WARM, 3);
  }
  P.post.box(0, 2.55, 0.09, 0.32, 0.15, 0.12, BOW, 0, true).box(-0.1, 2.3, 0.09, 0.09, 0.26, 0.11, BOW, 0, true).box(0.1, 2.3, 0.09, 0.09, 0.26, 0.11, BOW, 0, true)
    .box(0, 2.55, -0.09, 0.32, 0.15, 0.12, BOW, 0, true).tube(0, 0, 2.62, 2.9, 0.12, 0.1, FIR, 6);
  // a signal's pole, and one signal head (its own +z faces the drivers it is for)
  P.pole = streetFoot().tube(0, 0, .699, 6.1, .105, .075, STEEL, 10);
  const YELLOW = [196, 150, 24], BACK = [28, 30, 30];
  P.head = new Parts().box(0, -0.52, 0, 0.36, 1.04, 0.26, YELLOW, 0, true).box(0, -0.6, -0.15, 0.52, 1.2, 0.03, BACK, 0, true);
  [[0.33, [1, 0.1, 0.06], 0], [0, [1, 0.62, 0.05], 1], [-0.33, [0.1, 1, 0.5], 2]].forEach(([y, c, kind]) => {
    const r = 0.105, ring = [];
    for (let i = 0; i < 8; i++) ring.push([Math.cos((i / 8) * Math.PI * 2 + 0.39) * r, y + Math.sin((i / 8) * Math.PI * 2 + 0.39) * r, 0.135]);
    for (let i = 1; i < 7; i += 2) P.head.glow(ring[0], ring[i], ring[i + 1], ring[(i + 2) % 8], c, kind);
    P.head.box(0, y + 0.11, 0.2, 0.26, 0.025, 0.16, BACK); // its visor
  });
  // A white walking figure and a raised orange hand on separate halves
  // of the pedestrian signal. The lenses share the vehicle clock.
  const walk=P.crossing=new Parts()
     .box(0,-.27,0,.906,.58,.24,YELLOW,0,true)
     .box(0,-.24,.121,.855,.526,.052,BACK,0,true)
     .box(0,.268,.198,.925,.038,.26,BACK,0,true);
  const icon=(offset,parts,col,id)=>{
    for(const [x,y,a,b,r] of parts){
      const dx=a-x,dy=b-y,scale=r/(Math.hypot(dx,dy)||1);
      const pt=(u,v,sgn)=>[offset+u+sgn*dy*scale,v-sgn*dx*scale,.151];
      walk.glow(pt(x,y,1),pt(a,b,1),pt(a,b,-1),pt(x,y,-1),col,id);
    }
  };
  icon(-.192,[[.025,.137,.025,.213,.037],[.012,.114,-.02,-.016,.045],
    [.004,.06,.081,-.016,.021],[-.003,.107,-.096,.036,.022],[-.09,.05,-.101,-.03,.021],
    [-.021,.004,.046,-.072,.027],[.041,-.067,.077,-.184,.025],
    [-.014,-.009,-.112,-.167,.025]],[.925,1,.937],4);
  icon(.191,[[-.094,-.163,-.094,.024,.016],[.002,-.139,.002,.059,.112],
    [-.101,.057,-.143,.008,.026],[-.147,.032,-.173,.096,.024],[-.144,.02,-.081,-.104,.026],
    [-.085,.048,-.085,.169,.022],[-.031,.049,-.031,.207,.022],
    [.025,.047,.025,.185,.023],[.081,.032,.081,.131,.023]],[1,.294,.025],5);
  // a hydrant
  const RED = [150, 34, 26];
  P.hydrant = new Parts()
    .tube(0, 0, 0, 0.08, 0.17, 0.17, RED).tube(0, 0, 0.08, 0.58, 0.115, 0.105, RED).tube(0, 0, 0.58, 0.66, 0.14, 0.14, RED)
    .tube(0, 0, 0.66, 0.8, 0.11, 0.03, RED).box(0, 0.36, 0.15, 0.13, 0.13, 0.12, RED).box(0.15, 0.38, 0, 0.1, 0.1, 0.1, RED).box(-0.15, 0.38, 0, 0.1, 0.1, 0.1, RED);
  // a litter basket (the green wire kind)
  P.basket = basketRim(new Parts());
  // a mailbox (the blue kind, on four short legs)
  const BLUE = [30, 62, 128];
  P.mailbox = new Parts().box(0, 0.16, 0, 0.56, 0.9, 0.5, BLUE).box(0, 1.06, 0, 0.56, 0.12, 0.42, BLUE).box(0, 1.18, 0, 0.5, 0.07, 0.28, BLUE)
    .box(0, 0.86, 0.26, 0.4, 0.14, 0.03, [22, 44, 92]);
  for (const [x, z] of [[0.22, 0.19], [-0.22, 0.19], [0.22, -0.19], [-0.22, -0.19]]) P.mailbox.box(x, 0, z, 0.06, 0.16, 0.06, BLUE);
  // a row of newspaper boxes
  P.newsboxes = newsBoxes(new Parts());
  // The body and trunk persist at distance. Leaf sprays and the metal
  // surround stream with the nearest block, inside the very same bounds.
  P.planter = new Parts().box(0,0,0,1.026,.074,1.026,[66,62,56])
    .box(0,.074,0,1.07,.429,1.07,[93,94,83]).box(0,.503,0,1.1,.054,1.1,[135,131,108])
    .box(0,.557,0,.981,.023,.981,[46,37,30])
    .tube(0,0,.58,1.05,.061,.042,[75,50,37],6)
    .tube(0,0,.767,1.143,.117,.323,[37,63,31],8)
    .tube(0,0,1.143,1.459,.323,.259,[47,85,42],8)
    .tube(0,0,1.459,1.8,.259,.025,[71,102,45],8);
  // West 50th only has a narrow strip by the kerb. Use a pair of
  // smaller copies of the same planter; derive the collider from the
  // rendered vertices just like the larger planters elsewhere.
  const pair=P.pairedPlanter=new Parts();
  for(const u of [-.324,.324]){
    const a=P.planter.pos;
    for(let i=0;i<a.length;i+=3){
      pair.pos.push(u+.545*a[i],.545*a[i+1],.545*a[i+2]);
      pair.nor.push(P.planter.nor[i],P.planter.nor[i+1],P.planter.nor[i+2]);
      pair.col.push(P.planter.col[i],P.planter.col[i+1],P.planter.col[i+2]);
    }
  }
  // a bench (its own +z is the way one sits facing)
  const WOOD = [112, 78, 46];
  P.bench = new Parts().box(0, 0.42, 0.02, 1.7, 0.06, 0.46, WOOD, 0, true).box(0, 0.5, -0.24, 1.7, 0.42, 0.05, WOOD, 0, true)
    .box(-0.75, 0, 0, 0.07, 0.42, 0.44, IRON).box(0.75, 0, 0, 0.07, 0.42, 0.44, IRON);
  // a newsstand (its own +z is the open side, facing the pavement)
  const GREEN = [36, 66, 50];
  P.newsstand = new Parts().box(0, 0, 0, 3.2, 2.5, 1.7, GREEN).box(0, 2.5, 0.25, 3.5, 0.1, 2.4, [26, 48, 38], 0, true)
    .box(0, 0.75, 0.9, 2.9, 0.06, 0.34, [70, 60, 48], 0, true)
    .glow([-1.35, 0.95, 0.86], [1.35, 0.95, 0.86], [1.35, 2.1, 0.86], [-1.35, 2.1, 0.86], [0.95, 0.78, 0.5], 3);
  wreath(P.newsstand, 0, 2.05, -0.9, 0.3);
  return P;
}

// ---------------------------------------------------------------- lettering
function abbreviate(name) {
  return name
    .replace(/^West /, 'W ').replace(/^East /, 'E ').replace(/^North /, 'N ').replace(/^South /, 'S ')
    .replace(/ Street$/, ' St').replace(/ Avenue$/, ' Av').replace(/ Boulevard$/, ' Blvd').replace(/ Place$/, ' Pl')
    .replace(/ Drive$/, ' Dr').replace(/ Road$/, ' Rd').replace(/ Square$/, ' Sq').replace(/ Parkway$/, ' Pkwy')
    .replace(/(\d+)(st|nd|rd|th)\b/, '$1');
}

// One picture holding every label, and where each sits in it: cells of w * h pixels, `cols` to a row.
function atlas(labels, { w, h, cols, paint }) {
  const rows = Math.max(1, Math.ceil(labels.length / cols));
  const canvas = document.createElement('canvas');
  canvas.width = w * cols;
  canvas.height = h * rows;
  const ctx = canvas.getContext('2d'), cells = new Map();
  labels.forEach((label, i) => {
    const cx = (i % cols) * w, cy = Math.floor(i / cols) * h;
    ctx.save();
    ctx.translate(cx, cy);
    const inset = paint(ctx, label, w, h, i);
    ctx.restore();
    if (inset) {
      const [x,y,width,height]=inset;
      cells.set(label,[(cx+x)/canvas.width,1-(cy+y+height)/canvas.height,
                       (cx+x+width)/canvas.width,1-(cy+y)/canvas.height,true]);
      return;
    }
    // (texture v runs upwards, a canvas downwards)
    cells.set(Array.isArray(label) ? label[0] : label, [cx / canvas.width + 0.001, 1 - (cy + h) / canvas.height + 0.001, (cx + w) / canvas.width - 0.001, 1 - cy / canvas.height - 0.001]);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 8;
  return { map, cells };
}

function fitText(ctx, text, maxWidth, size, font) {
  let px = size;
  do ctx.font = `${font} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  while (ctx.measureText(text).width > maxWidth && (px -= 2) > 10);
}

// What the shops are, and the colour of each one's awning. Plain trades, not brands.
const SHOPS = [
  ['DELI · GROCERY', '#1f4d2e'], ['PIZZA', '#8a1f1c'], ['BAGELS', '#2b3a67'], ['COFFEE', '#3a2a20'], ['BOOKS', '#243b33'], ['FLOWERS', '#6b2a4a'],
  ['PHARMACY', '#1d4f6b'], ['BARBER SHOP', '#7a1f1f'], ['HARDWARE', '#2a2a2a'], ['LAUNDROMAT', '#1f5a70'], ['DINER', '#7a2a1a'], ['NEWS · CANDY', '#20402a'],
  ['SHOE REPAIR', '#3b2f24'], ['RECORDS', '#3a2356'], ['BAKERY', '#7a4a1a'], ['TAILOR', '#2d2d44'], ['WINE · SPIRITS', '#4a1f2a'], ['TOYS', '#8a3a12'],
  ['HATS', '#1c3a3a'], ['CAMERAS', '#222222'], ['NOODLES', '#7a1c14'], ['TEA ROOM', '#294a3a'], ['JEWELRY', '#1a2a4a'], ['LUGGAGE', '#3d3524'],
  ['OYSTER BAR', '#12303a'], ['CHOCOLATES', '#4a2a1a'], ['STATIONERY', '#28405a'], ['CLOCKS · WATCHES', '#2a2a2a'], ['ART SUPPLIES', '#5a2a5a'], ['CHEESE', '#6a5a14'],
  ['GLOVES · SCARVES', '#5a1a2a'], ['HOT CHOCOLATE', '#5a1e16'],
];
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

// What gives light: signal lenses (which change with the clock) and lamps (lit at night).
function lensMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uNight: env.uNight, uTime: env.uTime },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec2 aLens;
      varying vec3 vColor;
      varying vec2 vLens;
      void main() {
        vColor = aColor; vLens = aLens;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight, uTime;
      varying vec3 vColor;
      varying vec2 vLens;
      void main() {
        float on;
        if (vLens.y < 2.5) {
          // a signal: the avenues (0) and the cross streets (1) take turns, 50 seconds the round
          float t = mod(uTime + vLens.x * 25.0, 50.0);
          float lit = vLens.y < 0.5 ? step(25.0, t) : vLens.y < 1.5 ? step(22.0, t) * (1.0 - step(25.0, t)) : 1.0 - step(22.0, t);
          on = mix(0.05, 1.7, lit);
        } else if(vLens.y>3.5) {
          float t=mod(uTime+vLens.x*25.,50.);
          float go=1.-step(8.,t);
          float stop=step(8.,t)*mix(.14,1.,max(step(22.,t),step(.50,fract(t))));
          on=mix(.016,1.74,vLens.y<4.5?go:stop);
        } else on = mix(0.22, 2.4, uNight);
        gl_FragColor = vec4(vColor * on, 1.0);
      }`,
  });
}

// ---------------------------------------------------------------- reading the map
// Distance along a polyline (flat [x, z, ...]) to each of its points.
function lengths(p) {
  const out = [0];
  for (let i = 2; i < p.length; i += 2) out.push(out[out.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  return out;
}
// The point s metres along, and the direction there.
function along(p, len, s) {
  let i = 1;
  while (i < len.length - 1 && len[i] < s) i++;
  const l = len[i] - len[i - 1] || 1, t = (s - len[i - 1]) / l;
  const x0 = p[2 * i - 2], z0 = p[2 * i - 1], x1 = p[2 * i], z1 = p[2 * i + 1];
  return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, dx: (x1 - x0) / l, dz: (z1 - z0) / l };
}

export function createStreet({ scene, city, colliders, lamps = null, obstacles = [] }) {
  const pieces = makePieces();
  const isStreet = (r) => r.k === 0 && !(r.c > 2) && !(r.y && r.y.some((v) => v > 0.3));
  const streets = city.roads.filter(isStreet);

  // how many street ends meet at each point (3 or more: a junction), and which stretches leave it
  const degree = new Map(), arms = new Map();
  for (const r of streets) {
    const n = r.p.length / 2;
    for (let i = 0; i < n; i++) {
      const k = NODE_KEY(r.p[2 * i], r.p[2 * i + 1]);
      degree.set(k, (degree.get(k) || 0) + (i === 0 || i === n - 1 ? 1 : 2));
      let list = arms.get(k);
      if (!list) arms.set(k, (list = []));
      for (const j of [i - 1, i + 1]) {
        if (j < 0 || j >= n) continue;
        const dx = r.p[2 * j] - r.p[2 * i], dz = r.p[2 * j + 1] - r.p[2 * i + 1], l = Math.hypot(dx, dz);
        if (l > 0.5) list.push({ dx: dx / l, dz: dz / l, w: r.w, name: r.n || '', x: r.p[2 * i], z: r.p[2 * i + 1] });
      }
    }
  }
  const isJunction = (x, z) => degree.get(NODE_KEY(x, z)) >= 3;

  // trees, the Christmas pieces and what has already been stood somewhere: nothing goes on top of them
  const taken = new Map(), CELL = 3;
  const cellOf = (x, z) => Math.floor(x / CELL) * 8192 + Math.floor(z / CELL);
  const take = (x, z, r) => {
    const k = cellOf(x, z);
    let list = taken.get(k);
    if (!list) taken.set(k, (list = []));
    list.push(x, z, r);
  };
  const free = (x, z, r) => {
    if (sightBlocked(x, z, r)) return false; // (not in front of the lettered Christmas pieces: xmas-circuit.js)
    const i0 = Math.floor((x - r - 2) / CELL), i1 = Math.floor((x + r + 2) / CELL), j0 = Math.floor((z - r - 2) / CELL), j1 = Math.floor((z + r + 2) / CELL);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const list = taken.get(i * 8192 + j);
        if (!list) continue;
        for (let k = 0; k < list.length; k += 3) if (Math.hypot(list[k] - x, list[k + 1] - z) < list[k + 2] + r) return false;
      }
    return true;
  };
  for (let i = 0; i < city.trees.length; i += 3) take(city.trees[i], city.trees[i + 1], 0.5);
  for (let i = 0; i + 2 < obstacles.length; i += 3) take(obstacles[i], obstacles[i + 1], obstacles[i + 2] + 0.6);
  const onPavement = (x, z, r) => toKerb(x,z,0,true)>.28 && !colliders.hit(x, z, 0.3, 2.5, r);

  const toKerb=roadEdge(city.roads);

  // ---- what stands in each square
  const squares = new Map();
  const square = (x, z) => {
    const k = chunkKey(x, z);
    let sq = squares.get(k);
    if (!sq) squares.set(k, (sq = { x: (Math.floor(x / CHUNK) + 0.5) * CHUNK, z: (Math.floor(z / CHUNK) + 0.5) * CHUNK, items: [], buildings: [], meshes: null }));
    return sq;
  };
  const bounds={},racks=[];
  const stand = (item) => {
    if(city.island?.grid.reserved(item.x,item.z,1.2))return;
    if(item.piece==='newsboxes'&&!fitsNewsBoxes(colliders.contacts,item.x,item.z,item.ux,item.uz))return;
    square(item.x, item.z).items.push(item);
    const {piece,x,z,ux,uz}=item, field=colliders.contacts;
    if(piece==='newsboxes')racks.push(item);
    if(item.garland){
      const X=x+ux*item.d,Z=z+uz*item.d;
      take(X,Z,.58);
      field?.post('festoon pole',X,0,Z,.092,7.4);
      const key=Math.imul(NODE_KEY(X,Z),0x9e3779b1)>>>0;
      item.notice=kerbNotice(x,z,ux,uz,item.d,key);
      mountNotice(field,item.notice);
      return;
    }
    if(!field || (!piece&&!item.signal))return;
    if(item.signal || piece==='lamp' || piece==='post'){
      field.post(piece||'signal',x,0,z,.165,piece==='post'?4.06:item.signal?6.1:7.7);
      return;
    }
    if(!bounds[piece]){
      const a=pieces[piece].pos;
      let l=Infinity,r=-Infinity,t=-Infinity,b=Infinity,f=-Infinity;
      for(let i=0;i<a.length;i+=3){
        l=Math.min(l,a[i]);r=Math.max(r,a[i]);t=Math.max(t,a[i+1]);
        b=Math.min(b,a[i+2]);f=Math.max(f,a[i+2]);
      }
      bounds[piece]=[(r+l)*.5,(f+b)*.5,r-l,t,f-b];
    }
    const [u,v,w,h,d]=bounds[piece];
    field.box(piece,x+ux*u-uz*v,0,z+uz*u+ux*v,w,h,d,-Math.atan2(uz,ux));
  };

  // lamp posts, under the lights the city already has (city.js: one every 40 m, alternating sides)
  // Footpaths can run through mapped building footprints. Test both ends of
  // a garland and the lower path lanterns before baking a post or its collider.
  const lampSpace = (x, z, r) => !city.island?.grid?.reserved?.(x,z,r);
  if (lamps) {
    const at = lamps.position, aim = lamps.aim;
    for (let i = 0; i < at.length / 3; i++) {
      const x = at[3 * i], y = at[3 * i + 1], z = at[3 * i + 2];
      if (!lampSpace(x, z, .46)) continue;
      if (y < 6) {
        if (y > 4.3 || !onPavement(x, z, .36) || !free(x, z, 0.4)) continue; // (a path lamp on a bridge is left as it was)
        take(x, z, 0.4);
        stand({ piece: 'post', x, y: 0, z, ux: 1, uz: 0 });
      } else if (y < 8.3 && onPavement(x, z, 0.3)) {
        take(x, z, 0.5);
        const ux = aim[2 * i], uz = aim[2 * i + 1];
        stand({ piece: 'lamp', x, y: 0, z, ux, uz });
        // a string of lights from this lamp over the road to the far pavement
        const across = (tx, tz) => festoonRun(toKerb, x, z, tx, tz);
        let wx = ux, wz = uz, far = across(ux, uz);
        // its far pole would stand in front of a lettered Christmas piece: the wire is swung a few degrees
        // along the street, to the nearest place clear of it (and of trees) on the far pavement
        const clearEnd = (tx, tz, d) => {
          const X=x+tx*d,Z=z+tz*d;
          return (lamps.poleFree?.(X,Z)??lampSpace(X,Z,.53)) &&
            free(X,Z,.56) && onPavement(X,Z,.49);
        };
        if (far > 7 && !clearEnd(ux, uz, far)) {
          far = 0;
          for (let deg = 2; deg <= 20 && !far; deg += 2)
            for (const turn of [deg, -deg]) {
              const a = (turn * Math.PI) / 180, tx = ux * Math.cos(a) - uz * Math.sin(a), tz = ux * Math.sin(a) + uz * Math.cos(a), d = across(tx, tz);
              if (d > 7 && clearEnd(tx, tz, d)) {
                [wx, wz, far] = [tx, tz, d];
                break;
              }
            }
        }
        if (far > 7) stand({ garland: true, x, z, ux: wx, uz: wz, d: far, style: Math.floor(hash(i, 7, 3) * 3) });
      }
    }
  }

  // signals and street names at the junctions: two corners of each, diagonally opposite
  const streetNames = new Set();
  for (const [key, list] of arms) {
    if (degree.get(key) < 3 || list.length < 3) continue;
    const here = list.filter((a) => a.w >= 6.5).sort((a, b) => Math.atan2(a.dz, a.dx) - Math.atan2(b.dz, b.dx));
    if (here.length < 3) continue;
    const jx = here[0].x, jz = here[0].z, corners = [];
    for (let i = 0; i < here.length; i++) {
      const a = here[i], b = here[(i + 1) % here.length];
      const sin = a.dx * b.dz - a.dz * b.dx, cos = a.dx * b.dx + a.dz * b.dz;
      if (sin < 0.6 || Math.abs(cos) > 0.75) continue; // (not a square enough corner)
      const m = 1.2, x = jx + (a.dx * (b.w / 2 + m) + b.dx * (a.w / 2 + m)) / sin, z = jz + (a.dz * (b.w / 2 + m) + b.dz * (a.w / 2 + m)) / sin;
      corners.push({ x, z, a, b });
    }
    const first = Math.floor(hash(jx, jz) * 2);
    corners.forEach((c, i) => {
      if ((i + first) % 2 || corners.length < 2 && i) return;
      if (!onPavement(c.x, c.z, 0.35) || !free(c.x, c.z, 0.5)) return;
      take(c.x, c.z, 0.6);
      if (c.a.name) streetNames.add(abbreviate(c.a.name));
      if (c.b.name) streetNames.add(abbreviate(c.b.name));
      stand({ signal: true, x: c.x, z: c.z, a: c.a, b: c.b, jx, jz });
    });
  }

  // along the kerbs: the kerb itself, and what the city puts beside it
  for (const r of streets) {
    if (r.w < 6.5) continue;
    const len = lengths(r.p), total = len[len.length - 1], n = r.p.length / 2;
    // the stretches clear of junctions
    const cuts = [];
    for (let i = 0; i < n; i++) if (isJunction(r.p[2 * i], r.p[2 * i + 1])) cuts.push(len[i]);
    const spans = [];
    let from = 0;
    for (const c of cuts.concat([Infinity])) {
      const a = from === 0 && !cuts.includes(0) ? 0 : from + 9.5, b = c === Infinity ? total : c - 9.5;
      if (b - a > 3) spans.push([a, b]);
      from = c;
    }
    const seed = r.p[0] * 0.37 + r.p[1] * 0.11;
    const avenue = r.w >= 14;
    for (const [a, b] of spans) {
      for (const side of [1, -1]) {
        // the kerb, in runs short enough to follow a bend
        for (let s = a; s < b - 0.5; s += 12) {
          const e = Math.min(s + 12, b), p0 = along(r.p, len, s), p1 = along(r.p, len, e);
          const mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2, off = (r.w / 2 + 0.11) * side;
          const dx = p1.x - p0.x, dz = p1.z - p0.z, l = Math.hypot(dx, dz) || 1;
          stand({ kerb: true, x: mx - (dz / l) * off, z: mz + (dx / l) * off, ux: dx / l, uz: dz / l, length: l });
        }
        // kerbside pieces: a place every so often, most of them left empty
        let s = a + 5 + hash(seed, side, a) * 10;
        for (let i = 0; s < b - 5; i++, s += 11 + hash(seed, i, side * 3.1) * 12) {
          const roll = hash(seed + 5.3, i, side), p = along(r.p, len, s);
          let piece = null, back = 0.95, r0 = 0.45, facing = side;
          if (roll < 0.1) piece = 'basket';
          else if (roll < 0.17) piece = 'hydrant';
          else if (roll < 0.25) { piece = 'newsboxes'; r0 = 1.1; }
          else if (roll < 0.3) piece = 'mailbox';
          else if (roll < 0.42) { piece = 'planter'; back = 1.25; r0 = 0.8; }
          else if (roll < 0.47) { piece = 'bench'; back = 1.1; r0 = 0.95; facing = -side; }
          else if (avenue && roll < 0.5) { piece = 'newsstand'; back = 1.6; r0 = 1.9; facing = -side; }
          if (!piece) continue;
          // The kerb line here is under four metres from the doors. Put the
          // fittings on the kerb side so the central walking line stays open.
          const e=east(p.x,p.z),n=north(p.x,p.z);
          if(e>-165&&e< -27&&n>39&&n<42 && -p.dz*side*.4848-p.dx*side*.8746>.96){
            if(piece==='planter'){piece='pairedPlanter';back=.407;}
            else if(piece==='newsboxes'||piece==='bench')back=.381;
          }
          const off = (r.w / 2 + back) * side, x = p.x - p.dz * off, z = p.z + p.dx * off;
          if (!free(x, z, r0) || !onPavement(x, z, r0 + 0.25)) continue;
          take(x, z, r0);
          // a piece's own +z looks at the road (benches and newsstands: at the pavement)
          stand({ piece, x, y: 0, z, ux: p.dx * facing, uz: p.dz * facing });
        }
      }
    }
  }

  // the buildings whose ground floors may carry awnings: worked out square by square, when first needed
  for (let id=0;id<city.buildings.length;id++) {
    const b=city.buildings[id];
    if (b.lm != null || b.ts || b.wtc || b.terrace || b.st === 3 || b.h < 7) continue;
    square(b.p[0], b.p[1]).buildings.push(id);
  }
  const hung = new Map();
  const dressed=new URLSearchParams(location.search).get('detail')!=='0';
  const awningsOf = (id, out) => {
    const b=city.buildings[id];
    if (isRowHome(b) || (dressed && courtStyle(b))) return;
    const fitted=dressed&&!!city.island;
    if(fitted&&(b.m||b.nr))return;
    const p = b.p, n = p.length / 2, chance = b.st <= 1 ? 0.62 : 0.3;
    for (let i = 0; i < n; i++) {
      const x0 = p[2 * i], z0 = p[2 * i + 1], x1 = p[2 * ((i + 1) % n)], z1 = p[2 * ((i + 1) % n) + 1];
      const ex = x1 - x0, ez = z1 - z0, E = Math.hypot(ex, ez);
      if (E < 7 || b.gameShop?.matches(x0,z0,x1,z1) || (dressed&&address(b.s,x0,z0,x1,z1))) continue;
      const tx = ex / E, tz = ez / E;
      let nx = tz, nz = -tx;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (colliders.hitPoint(mx + nx * 0.7, mz + nz * 0.7, 0.5, 3)) { nx = -nx; nz = -nz; }
      if (colliders.hitPoint(mx + nx * 0.7, mz + nz * 0.7, 0.5, 3)) continue; // a party wall
      const gap = toKerb(mx + nx * 2, mz + nz * 2);
      if (gap > 7 || gap < 0.6) continue; // no street in front of it (or the wall stands in one)
      if(fitted&&hidesFront(b,x0,z0,x1,z1))continue;
      const bays = Math.floor(E / 7.5), bay = E / bays;
      for (let k = 0; k < bays; k++) {
        if (hash(b.s, i, k) > chance) continue;
        const station=(k+.5)*bay;
        const cloth=fitted?clothBay(b,E,station,tx*nz-tz*nx>0):null;
        if(fitted&&!cloth)continue;
        const L=cloth?.L??Math.min(5.6,bay*(.5+.25*hash(b.s+1,i,k))),c=cloth?.u??station;
        const x = x0 + tx * c, z = z0 + tz * c, D = 1.05 + 0.4 * hash(b.s + 2, i, k);
        // (nothing may stand where the awning hangs: the far end of it must be over open pavement)
        if (colliders.hitPoint(x + nx * D, z + nz * D, 2.6, 3.4) || toKerb(x + nx * D, z + nz * D) < 0.3) continue;
        if(cloth){
          // Check the sides as well as the middle before extending cloth
          // around a corner. Keep a small inset from the actual road.
          const edge=L*.5;
          const clear=s=>!colliders.hitPoint(x+nx*D+tx*s,z+nz*D+tz*s,cloth.H-.106,cloth.H+.72)&&
            toKerb(x+nx*D+tx*s,z+nz*D+tz*s)>.26;
          if(!clear(-edge)||!clear(edge))continue;
        }
        let clash = false;
        for (let a = -1; a <= 1 && !clash; a++)
          for (let c2 = -1; c2 <= 1 && !clash; c2++) {
            const list = hung.get((Math.floor(x / 6) + a) * 8192 + Math.floor(z / 6) + c2);
            if (list) for (let q = 0; q < list.length; q += 2) if (Math.hypot(list[q] - x, list[q + 1] - z) < L / 2 + 3.4) clash = true;
          }
        if (clash) continue;
        const hk = Math.floor(x / 6) * 8192 + Math.floor(z / 6);
        if (!hung.has(hk)) hung.set(hk, []);
        hung.get(hk).push(x, z);
        out.push({awning:true,x,z,tx,tz,nx,nz,L,D,H:cloth?.H??(2.7+.25*hash(b.s+3,i,k)),
          cloth:cloth?{...cloth,owner:id}:null,shop:cloth?null:Math.floor(hash(b.s+4,i,k)*SHOPS.length)});
      }
    }
  };

  // ---- lettering
  const names = [...streetNames].sort();
  const nameAtlas = atlas([...names,...notices], {
    w: 256, h: 60, cols: 8,
    paint(ctx, label, w, h) {
      if(typeof label==='symbol')return inkNotice(ctx,label,w,h);
      ctx.fillStyle = '#0c6a3c';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f4f6f2';
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#f4f6f2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(ctx, label, w - 30, 38, '600');
      ctx.fillText(label, w / 2, h / 2 + 2);
    },
  });
  const shopAtlas = atlas(SHOPS, {
    w: 512, h: 72, cols: 4,
    paint(ctx, [label, colour], w, h) {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f1ead8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fitText(ctx, label, w - 40, 46, '700');
      ctx.fillText(label, w / 2, h / 2 + 3);
    },
  });

  const flat = flatMaterial({ kerbs: true }), lens = lensMaterial();
  const signMat = carMaterial(nameAtlas.map, 0.15, 0.55, 0), shopMat = carMaterial(shopAtlas.map, 0.05, 0.5, 0);
  const group = new THREE.Group();
  group.name = 'street';
  scene.add(group);
  const stats = { squares: 0, triangles: 0, items: 0 };

  function signal(bin, it) {
    const { a, b, x, z } = it;
    bin.put(pieces.pole, x, 0, z, 1, 0);
    // which round of the clock a head keeps: by whether the road it watches runs with the avenues
    const axisOf = (d) => (Math.abs(d.dx * GRID_SIN - d.dz * GRID_COS) > 0.7 ? 0 : 1);
    // a mast arm out over road a, carrying the head that the drivers coming up road a's far side see
    const t = (x - it.jx) * a.dx + (z - it.jz) * a.dz, fx = it.jx + a.dx * t - x, fz = it.jz + a.dz * t - z, reach = Math.hypot(fx, fz) || 1;
    const mast = Math.min(reach * 0.8, 5.5), mx = fx / reach, mz = fz / reach;
    const arm = new Parts().box(mast / 2, 5.95, 0, mast, 0.1, 0.1, STEEL, 0, true);
    bin.put(arm, x, 0, z, mx, mz);
    // (a head's own +z faces its drivers; put() takes where its +x goes: a quarter turn back from that)
    const face = (px, py, pz, fx2, fz2, axis) => bin.put(pieces.head, px, py, pz, fz2, -fx2, axis);
    face(x + mx * mast, 5.9, z + mz * mast, -a.dx, -a.dz, axisOf(a));
    face(x - b.dx * 0.24, 4.2, z - b.dz * 0.24, -b.dx, -b.dz, axisOf(b));
    if(dressed&&atFifth(it.jx,it.jz)){
      // Attach real signal heads to the existing supports, with crossbars
      // and a second head over the next lane of each one-way approach.
      const side=east(x,z)>101?1:-1;
      const reach2=mast*.396;
      face(x+mx*reach2,5.9,z+mz*reach2,-a.dx,-a.dz,axisOf(a));
      const bracket=new Parts()
        .box(mast*.5,5.69,0,mast,.048,.049,STEEL,0,true)
        .box(reach2,5.36,0,.068,.77,.067,STEEL,0,true)
        .box(0,2.92,0,.47,.093,.481,IRON,0,true)
        .box(0,3.493,0,.43,.064,.406,IRON,0,true);
      bin.put(bracket,x,0,z,mx,mz);
      const panel=(dx,dz,axis)=>bin.put(pieces.crossing,x+dx*.302,3.205,z+dz*.302,dz,-dx,axis);
      if(side===1)panel(-.8746,-.4848,1);
      else panel(.4848,-.8746,0);
    }
    // the street names, each blade lying along its own street
    [[a, 5.0], [b, 4.68]].forEach(([d, y]) => {
      const label = d.name && abbreviate(d.name), cell = label && nameAtlas.cells.get(label);
      if (!cell) return;
      const cx = x + d.dx * 0.62, cz = z + d.dz * 0.62;
      bin.panel(bin.signs, cx, y, cz, -d.dz, d.dx, 1.02, 0.24, cell, true);
    });
  }

  function awning(bin, it) {
    const {x,z,tx,tz,nx,nz,L,D,H,cloth}=it;
    const C=cloth?.colour;
    const col=cloth?[C>>16,C>>8&255,C&255]:rgb(SHOPS[it.shop][1]);
    const under=col.map(v=>v*.45);
    const P = (s, y, d) => [x + tx * s + nx * d, y, z + tz * s + nz * d];
    const part=new Parts(),h=L/2,yf=H+(cloth?.256:.34),yb=yf+(cloth?.fall??.71);
    part.quad(P(-h, yb, 0.02), P(h, yb, 0.02), P(h, yf, D), P(-h, yf, D), col, [nx * 0.3, 1, nz * 0.3]);
    part.quad(P(-h, yb - 0.03, 0.02), P(h, yb - 0.03, 0.02), P(h, yf - 0.03, D), P(-h, yf - 0.03, D), under, [0, -1, 0]);
    part.quad(P(-h, yf, D), P(h, yf, D), P(h, H, D), P(-h, H, D), col, [nx, 0, nz]);
    part.quad(P(-h, yf, D - 0.02), P(h, yf, D - 0.02), P(h, H, D - 0.02), P(-h, H, D - 0.02), under, [-nx, 0, -nz]);
    for (const s of [-h, h]) {
      const out = [tx * Math.sign(s), 0, tz * Math.sign(s)];
      part.quad(P(s, yb, 0.02), P(s, yf, D), P(s, H, D), P(s, H + (cloth?.294:.6), 0.02), col, out);
      part.quad(P(s, yb, 0.02), P(s, yf, D), P(s, H, D), P(s, H + (cloth?.294:.6), 0.02), under, out.map((v) => -v));
    }
    if(cloth){
      // The detailed facade supplies the matching sign, lamps and badge.
      bin.put(part,0,0,0,1,0);
      return;
    }
    const BULBS = [[1, 0.2, 0.15], [0.2, 1, 0.4], [1, 0.75, 0.25], [0.3, 0.55, 1], [1, 0.9, 0.7]];
    for (let s = -h + 0.12, i = 0; s <= h - 0.1; s += 0.34, i++) {
      const sag = 0.05 * Math.sin(((s + h) / L) * Math.PI * 4), y = H - 0.05 - Math.abs(sag), c = BULBS[(i + it.shop) % BULBS.length];
      part.glow(P(s - 0.045, y - 0.045, D + 0.03), P(s + 0.045, y - 0.045, D + 0.03), P(s + 0.045, y + 0.045, D + 0.03), P(s - 0.045, y + 0.045, D + 0.03), c, 3);
    }
    bin.put(part, 0, 0, 0, 1, 0);
    const w = Math.min(L - 0.3, 0.27 * (512 / 72));
    bin.panel(bin.shops, x + nx * D, H + 0.17, z + nz * D, nx, nz, w, 0.27, shopAtlas.cells.get(SHOPS[it.shop][0]));
  }

  // Lights over the road: a wire from the lamp post to a plain pole on the far pavement, a bulb every half
  // metre, and in the middle a star or a snowflake (the wide avenues get the larger ones).
  const GARLAND = new Map(),plate=bracket(new Parts());
  function garland(bin, it) {
    const key = it.d * 8 + it.style;
    if (!GARLAND.has(key)) {
      const part = new Parts(), d = it.d, TOP = 7.25, sag = Math.min(1.5, 0.5 + d * 0.045), big = d > 15;
      const y = (s) => TOP - sag * (1 - (2 * s / d - 1) ** 2);
      const GOLD = [1, 0.8, 0.42], WHITE = [1, 0.93, 0.78], ICE = [0.7, 0.88, 1], RED = [1, 0.22, 0.16], WIRE = [34, 36, 40], POLE = [58, 62, 66];
      part.tube(d,0,0,.104,.091,.091,POLE,8)
        .tube(d,0,.104,.644,.084,.081,IRON,8)
        .tube(d,0,.644,.678,.09,.09,[153,127,83],8)
        .tube(d,0,.678,TOP+.15,.072,.053,POLE,8);
      const n = Math.max(6, Math.round(d / 0.5));
      for (let i = 0; i < n; i++) {
        const s0 = (i / n) * d, s1 = ((i + 1) / n) * d, a = [s0, y(s0), 0], b = [s1, y(s1), 0];
        for (const out of [[0, 0, 1], [0, 0, -1]]) part.quad([a[0], a[1] - 0.012, 0], [b[0], b[1] - 0.012, 0], [b[0], b[1] + 0.012, 0], [a[0], a[1] + 0.012, 0], WIRE, out);
        if (i === 0) continue;
        const r = 0.075, yy = a[1] - 0.09, c = it.style === 2 ? (i % 2 ? RED : WHITE) : i % 3 ? WHITE : GOLD;
        part.glow([s0 - r, yy - r, 0], [s0 + r, yy - r, 0], [s0 + r, yy + r, 0], [s0 - r, yy + r, 0], c, 3);
      }
      // the piece in the middle, hung just under the wire
      const cx = d / 2, R = big ? 1.25 : 0.8, cy = y(cx) - R - 0.25;
      part.quad([cx - 0.012, cy + R, 0], [cx + 0.012, cy + R, 0], [cx + 0.012, y(cx), 0], [cx - 0.012, y(cx), 0], WIRE, [0, 0, 1]);
      if (it.style === 1) {
        // a five-pointed star: five kites round the middle, and a smaller one inside it
        for (const [rr, col] of [[R, GOLD], [R * 0.42, WHITE]])
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + Math.PI / 2, a0 = a - Math.PI / 5, a1 = a + Math.PI / 5, q = rr * 0.4;
            part.glow([cx, cy, 0], [cx + Math.cos(a0) * q, cy + Math.sin(a0) * q, 0], [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0], [cx + Math.cos(a1) * q, cy + Math.sin(a1) * q, 0], col, 3);
          }
      } else {
        // a snowflake: three bars through the middle, each with two barbs near its tips
        const T = big ? 0.075 : 0.055, col = it.style === 2 ? WHITE : ICE;
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI + Math.PI / 2, c = Math.cos(a), sn = Math.sin(a);
          part.glow([cx - c * R + sn * T, cy - sn * R - c * T, 0], [cx + c * R + sn * T, cy + sn * R - c * T, 0], [cx + c * R - sn * T, cy + sn * R + c * T, 0], [cx - c * R - sn * T, cy - sn * R + c * T, 0], col, 3);
          for (const side of [-1, 1])
            for (const f of [0.5, 0.74]) {
              const bx = cx + c * R * f * side, by = cy + sn * R * f * side, B = R * (f < 0.6 ? 0.3 : 0.2);
              for (const w of [-1, 1]) {
                // (a barb leans outwards from the bar, 60 degrees to either side)
                const ba = a + (side > 0 ? 0 : Math.PI) + w * (Math.PI / 3), ex = bx + Math.cos(ba) * B, ey = by + Math.sin(ba) * B, px = -Math.sin(ba) * T * 0.8, py = Math.cos(ba) * T * 0.8;
                part.glow([bx + px, by + py, 0], [ex + px, ey + py, 0], [ex - px, ey - py, 0], [bx - px, by - py, 0], col, 3);
              }
            }
        }
      }
      GARLAND.set(key, part);
    }
    bin.put(GARLAND.get(key), it.x, 0, it.z, it.ux, it.uz);
    hangNotice(bin,plate,nameAtlas,it.notice);
  }

  const KERB = new Map();
  function kerb(bin, it) {
    const key = Math.round(it.length * 40);
    if (!KERB.has(key)) KERB.set(key, new Parts().box(0, 0, 0, key / 40, 0.13, 0.22, CONCRETE));
    const part = KERB.get(key);
    (bin.stones ??= []).push([bin.pos.length / 3, part.pos, key]);
    bin.put(part, it.x, 0, it.z, it.ux, it.uz);
  }

  const mesh = (pos, extra, material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    for (const [name, data, size, Type, normalized] of extra) geo.setAttribute(name, new THREE.BufferAttribute(new Type(data), size, normalized));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, material);
    stats.triangles += pos.length / 9;
    return m;
  };

  // everything of one square, or of several, as flat lists
  function fill(sq, bin = new Bin()) {
    if (!sq.listed) {
      sq.listed = true;
      for (const id of sq.buildings) awningsOf(id,sq.items);
      sq.buildings = null;
    }
    for (const it of sq.items) {
      if (it.kerb) kerb(bin, it);
      else if (it.signal) signal(bin, it);
      else if (it.awning) awning(bin, it);
      else if (it.garland) garland(bin, it);
      else bin.put(pieces[it.piece], it.x, it.y, it.z, it.ux, it.uz);
    }
    return bin;
  }

  function build(sq) {
    const bin = fill(sq);
    const before = stats.triangles;
    sq.meshes = [];
    if (bin.pos.length) {
      const solid = mesh(bin.pos, [['normal', bin.nor, 3, Float32Array], ['aColor', bin.col, 3, Uint8Array, true]], flat);
      // A kerb run is at most 12 m. One byte stores the interval along
      // its face in 5 cm increments, with zero reserved for other fittings.
      const stones = new Uint8Array(bin.pos.length / 3);
      for (const [start, positions, key] of bin.stones || []) {
        for (let i = 0; i < positions.length; i += 3) {
          stones[start + i / 3] = positions[i] < 0 ? 1 : 1 + Math.round(key / 2);
        }
      }
      solid.geometry.setAttribute('aStone', new THREE.BufferAttribute(stones, 1));
      // The existing close-up shadow pass also covers the bases of
      // bollards, papers, bins and the fine outlines of lamp fittings.
      solid.layers.enable(detailLayer);
      sq.meshes.push(solid);
    }
    if (bin.lpos.length) sq.meshes.push(mesh(bin.lpos, [['aColor', bin.lcol, 3, Float32Array], ['aLens', bin.lens, 2, Float32Array]], lens));
    if (bin.signs.pos.length) sq.meshes.push(mesh(bin.signs.pos, [['normal', bin.signs.nor, 3, Float32Array], ['uv', bin.signs.uv, 2, Float32Array]], signMat));
    if (bin.shops.pos.length) sq.meshes.push(mesh(bin.shops.pos, [['normal', bin.shops.nor, 3, Float32Array], ['uv', bin.shops.uv, 2, Float32Array]], shopMat));
    sq.triangles = stats.triangles - before;
    for (const m of sq.meshes) group.add(m);
    stats.squares++;
    stats.items += sq.items.length;
  }

  function drop(sq) {
    for (const m of sq.meshes) {
      group.remove(m);
      m.geometry.dispose();
    }
    stats.triangles -= sq.triangles;
    stats.items -= sq.items.length;
    stats.squares--;
    sq.meshes = null;
  }

  const last = new THREE.Vector3(1e9, 0, 1e9);
  return {
    group,
    stats,racks,
    // The layer within r metres of (x, z) for the offline renderer (tools/still.mjs --export, tools/blender_xmas.py):
    // triangles as flat lists (game axes, metres), colours 0..255; what gives light with the colour it has when lit
    // (the avenues' signals at green, the cross streets' at red); the lettered panels with their two pictures.
    exportNear(x, z, r = 300) {
      const bin = new Bin();
      for (const sq of squares.values()) if (Math.hypot(sq.x - x, sq.z - z) < r + CHUNK * 0.71) fill(sq, bin);
      const round = (a, k = 1000) => Array.from(a, (v) => Math.round(v * k) / k);
      // (each glowing patch is twelve corners here, drawn from both sides: the renderer needs the first six)
      const glow = [], gpos = [];
      for (let i = 0; i < bin.lcol.length / 3; i++) {
        if (i % 12 >= 6) continue;
        const axis = bin.lens[2 * i], kind = bin.lens[2 * i + 1];
        const on = kind > 3.5 ? ((kind===4)===(axis===0)?1:.016) : kind > 2.5 ? 1 : kind < 0.5 ? (axis > 0.5 ? 1 : 0.02) : kind > 1.5 ? (axis > 0.5 ? 0.02 : 1) : 0.02;
        glow.push(bin.lcol[3 * i] * on, bin.lcol[3 * i + 1] * on, bin.lcol[3 * i + 2] * on);
        gpos.push(bin.lpos[3 * i], bin.lpos[3 * i + 1], bin.lpos[3 * i + 2]);
      }
      return {
        flat: { pos: round(bin.pos), col: Array.from(bin.col) },
        glow: { pos: round(gpos), col: round(glow) },
        signs: { pos: round(bin.signs.pos), uv: round(bin.signs.uv, 10000), picture: nameAtlas.map.image.toDataURL('image/png') },
        shops: { pos: round(bin.shops.pos), uv: round(bin.shops.uv, 10000), picture: shopAtlas.map.image.toDataURL('image/png') },
      };
    },
    // what stands within r metres of (x, z): for finding things to look at (tools, the console)
    near(x, z, r = 60, planters) {
      const out = [];
      for (const sq of squares.values()) {
        if (Math.hypot(sq.x - x, sq.z - z) > r + CHUNK) continue;
        if (!sq.listed) {
          sq.listed = true;
          for (const id of sq.buildings) awningsOf(id,sq.items);
          sq.buildings = null;
        }
        for (const it of sq.items) {
          if (it.kerb || Math.hypot(it.x - x, it.z - z) > r) continue;
          if(planters&&(it.piece==='planter'||it.piece==='pairedPlanter'||it.piece==='basket'))planters.push(it);
          const kind = it.signal ? 'signal' : it.awning ? 'awning' : it.garland ? 'garland' : it.piece;
          out.push({ kind, x: +it.x.toFixed(1), z: +it.z.toFixed(1), ...(it.awning ? { nx: +it.nx.toFixed(2), nz: +it.nz.toFixed(2), ...(it.cloth ? {cloth:{...it.cloth,D:it.D}}:{shop:SHOPS[it.shop][0]}) } : {}), ...(it.signal ? { a: it.a.name, b: it.b.name } : {}) });
        }
      }
      return out;
    },
    // Each frame: make the squares the camera has come near (one a frame, all at once after a jump),
    // and let go of those left far behind. High over the city nothing down here can be made out.
    update(eye) {
      const jumped = Math.hypot(eye.x - last.x, eye.z - last.z) > 150;
      last.copy(eye);
      const reach = eye.y > 420 ? 0 : NEAR;
      let wanted = null, nearest = Infinity;
      for (const sq of squares.values()) {
        const d = Math.hypot(sq.x - eye.x, sq.z - eye.z);
        if (sq.meshes) {
          if (d > FAR || !reach) drop(sq);
        } else if (d < reach) {
          if (jumped) build(sq);
          else if (d < nearest) { nearest = d; wanted = sq; }
        }
      }
      if (wanted) build(wanted);
    },
  };
}
