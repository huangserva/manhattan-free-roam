// Does the sleigh's circuit clear the buildings? Walks it in 4 m steps and reports every stretch where
// it is inside a building's footprint and not at least `margin` metres above its roof.
//   node tools/xmas-path-check.mjs [margin]
import fs from 'node:fs';
import * as THREE from 'three';
import { CIRCUIT, toGrid } from '../src/xmas-circuit.js';

const margin = Number(process.argv[2] || 14);
const city = JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url)));
const cell = 60, grid = new Map();
const boxes = city.buildings.map((b) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < b.p.length; i += 2) {
    x0 = Math.min(x0, b.p[i]); x1 = Math.max(x1, b.p[i]); z0 = Math.min(z0, b.p[i + 1]); z1 = Math.max(z1, b.p[i + 1]);
  }
  return { p: b.p, h: b.h, x0, x1, z0, z1 };
});
// landmark models stand on rectangles of their own
for (const l of city.landmarks) {
  const c = Math.cos(l.a), s = Math.sin(l.a), p = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(l.x + (u * l.L / 2) * c - (v * l.W / 2) * s, l.z + (u * l.L / 2) * s + (v * l.W / 2) * c);
  const xs = p.filter((_, i) => i % 2 === 0), zs = p.filter((_, i) => i % 2 === 1);
  boxes.push({ p, h: l.h, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), id: l.id });
}
boxes.forEach((b, i) => {
  for (let gx = Math.floor(b.x0 / cell); gx <= Math.floor(b.x1 / cell); gx++)
    for (let gz = Math.floor(b.z0 / cell); gz <= Math.floor(b.z1 / cell); gz++) {
      const k = gx + ',' + gz;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    }
});
const inside = (p, x, z) => {
  let hit = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
  return hit;
};
const roofAt = (x, z, pad = Number(process.argv[3] || 6)) => {
  let top = 0, who = '';
  for (const [dx, dz] of [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]]) {
    const list = grid.get(Math.floor((x + dx) / cell) + ',' + Math.floor((z + dz) / cell)) || [];
    for (const i of list) {
      const b = boxes[i];
      if (b.h > top && inside(b.p, x + dx, z + dz)) { top = b.h; who = b.id || ''; }
    }
  }
  return [top, who];
};
const curve = new THREE.CatmullRomCurve3(CIRCUIT.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
curve.arcLengthDivisions = 1200;
const length = curve.getLength(), n = Math.ceil(length / 4);
console.log(`circuit ${length.toFixed(0)} m, ${(length / 46).toFixed(0)} s at 46 m/s`);
let bad = 0, run = null;
for (let i = 0; i <= n; i++) {
  const u = i / n, p = curve.getPointAt(u), [top, who] = roofAt(p.x, p.z);
  const short = top + margin - p.y;
  if (short > 0) {
    bad++;
    if (!run) run = { u0: u, worst: 0, at: null, who };
    if (short > run.worst) { run.worst = short; run.at = ['grid ' + toGrid(p.x, p.z).map((v) => v.toFixed(0)).join(' / '), 'height ' + p.y.toFixed(0), 'roof ' + top.toFixed(0)]; run.who = who || run.who; }
    run.u1 = u;
  } else if (run) {
    console.log(`  too low u ${run.u0.toFixed(3)}..${run.u1.toFixed(3)} by ${run.worst.toFixed(0)} m at ${run.at.join(', ')} ${run.who}`);
    run = null;
  }
}
console.log(bad ? `${bad} samples too low` : 'clear');
// where the control points fall, for choosing stills
CIRCUIT.forEach((p, i) => {
  let best = 0, d = Infinity;
  for (let k = 0; k <= 2000; k++) { const q = curve.getPointAt(k / 2000), e = q.distanceTo(new THREE.Vector3(...p)); if (e < d) { d = e; best = k / 2000; } }
  console.log(`  point ${i} grid ${toGrid(p[0], p[2]).map((v) => v.toFixed(0))} height ${p[1]} u ${best.toFixed(3)}`);
});
