// Writes a views file that tries the sleigh against the landmark models and its flight back to the
// circuit, without a screen (tools/still.mjs, "play"):
//   node tools/xmas-collide-test.mjs shots/xmas/collide.json
//   node tools/still.mjs shots/xmas/collide.json renders/xmas-collide --size 1280x720 --url http://localhost:5184
// 1. Which landmark models stand outside the city's prisms, and by how much. 2. The sleigh flown straight
// at the model that stands furthest out of them (a spire): it must never be inside it. 3. The sleigh let
// go low between buildings in several places: on its way back it must never be inside a building.
import fs from 'node:fs';
import { grid } from '../src/xmas-circuit.js';

const G = 'window.__game', P = `${G}.player`, S = `${G}.xmas.sleigh`;
const setup = `(() => { const g = ${G}, s = g.xmas.sleigh, p = g.player, c = p.colliders, upd = s.update.bind(s), fly = s.fly.bind(s);
  const inside = (q) => c.hitPoint(q.x, q.z, q.y - 1, q.y + 3.5) || g.tops.top(q.x, q.z) > q.y - 1;
  window.__back = { inside: 0, frames: 0, peak: 0, time: 0 }; window.__ride = { inside: 0, frames: 0, peak: 0, least: 1e9 };
  s.update = (dt) => { upd(dt); if (s.rejoining) { const q = s.rig.position, b = window.__back; b.frames++; b.time += dt; b.peak = Math.max(b.peak, q.y); if (inside(q)) b.inside++; } };
  s.fly = (dt, at, f, lean) => { fly(dt, at, f, lean); const b = window.__ride, m = window.__mark; b.frames++; b.peak = Math.max(b.peak, at.y); if (inside(at)) b.inside++; if (m) b.least = Math.min(b.least, Math.hypot(at.x - m.x, at.z - m.z)); };
  p.active = true; p.mode = 'fly'; p.pos.set(${grid(40, -60, 150).map((v) => v.toFixed(1)).join(', ')});
  // every landmark model: how many 2 m squares of it stand more than 3 m above the prisms there, and the most
  const ids = [...g.landmarks].map((i) => g.city.landmarks[i].id), out = [];
  g.tops.fields.forEach((f, n) => { let cells = 0, most = 0, at = null;
    for (let k = 0; k < f.top.length; k++) { const y = f.top[k]; if (y < 8) continue; const x = (f.gx + (k % f.w) + 0.5) * 2, z = (f.gz + Math.floor(k / f.w) + 0.5) * 2, under = c.floor(x, z, 1e5);
      if (y - under > 3) { cells++; if (y - under > most) { most = y - under; at = { x, z, top: y, under }; } } }
    out.push({ id: ids[n], cells, most: Math.round(most), at }); });
  out.sort((a, b) => b.most - a.most); window.__worst = out;
  return 'tops of ' + g.tops.fields.length + ' landmark models in ' + g.tops.took.toFixed(0) + ' ms; standing out of the prisms: ' + out.filter((o) => o.cells).length + ' of them; most: ' + out.slice(0, 10).map((o) => o.id + ' ' + o.most + ' m (' + o.cells + ' squares)').join(', '); })()`;
// the sleigh `back` metres from the nth worst landmark's highest free-standing point, `below` under its top, heading at it
const aim = (n, back, below) => `(() => { const p = ${P}, w = window.__worst[${n}], t = w.at, y = Math.max(t.top - ${below}, t.under + 8);
  if (p.mode !== 'sleigh') p.mount(${S});
  const r = p.ride; let a = 0, least = 99; for (let i = 0; i < 12; i++) { const b = i * 0.5236; let hits = 0; for (let d = 14; d <= ${back}; d += 8) if (p._sleighSolid(t.x - Math.sin(b) * d, t.z + Math.cos(b) * d, y, 6)) hits++; if (hits < least) { least = hits; a = b; } }
  r.pos.set(t.x - Math.sin(a) * ${back}, y, t.z + Math.cos(a) * ${back}); r.yaw = p.yaw = r.camH = a; r.pitch = p.pitch = r.camP = 0; r.speed = r.pace = 46;
  window.__mark = t; window.__ride = { inside: 0, frames: 0, peak: 0, least: 1e9 };
  return w.id + ': model top ' + t.top.toFixed(0) + ' m where the prisms end at ' + t.under.toFixed(0) + ' m; sleigh at ' + y.toFixed(0) + ' m, ${back} m away, ' + least + ' things on the way in'; })()`;
const rode = `(() => { const b = window.__ride, r = ${P}.ride; return JSON.stringify({ frames: b.frames, inside: b.inside, nearest: +b.least.toFixed(1), height: +r.pos.y.toFixed(0), peak: +b.peak.toFixed(0) }); })()`;
// let go at (e, n) of the street grid, `y` up (higher if that is inside something)
const letGo = (e, n, y) => `(() => { const p = ${P}; if (p.mode !== 'sleigh') p.mount(${S}); const r = p.ride, at = [${grid(e, n, y).map((v) => v.toFixed(1)).join(', ')}];
  r.pos.set(at[0], at[1], at[2]); const blocked = p._sleighBlocked(${S}, r.yaw); let lifted = 0; while (blocked(r.pos.x, r.pos.y, r.pos.z) && lifted < 600) { r.pos.y += 4; lifted += 4; }
  p._ride(0); window.__back = { inside: 0, frames: 0, peak: 0, time: 0 }; const from = r.pos.clone(); p.dismount();
  const c = ${S}.curve; let far = 1e9; for (let i = 0; i < 600; i++) far = Math.min(far, c.getPointAt(i / 600).distanceTo(from));
  return 'let go at ' + from.toArray().map((v) => v.toFixed(0)).join(', ') + ' (lifted ' + lifted + ' m), ' + far.toFixed(0) + ' m from the circuit'; })()`;
const back = `(() => { const b = window.__back; return JSON.stringify({ rejoined: !${S}.rejoining, seconds: +b.time.toFixed(1), inside: b.inside, peak: +b.peak.toFixed(0) }); })()`;
const play = [
  { name: '0-setup', seconds: 1, run: setup, picture: false },
];
for (const n of [0, 1, 2]) {
  play.push({ name: `1-spire${n}-a`, seconds: 2.2, run: aim(n, 170, 14) });
  play.push({ name: `1-spire${n}-b`, seconds: 4.5, run: `'flying on'` });
  play.push({ name: `1-spire${n}-c`, seconds: 0.1, run: rode, picture: false });
}
[[-320, 260, 20], [300, -420, 20], [-640, -700, 20], [760, 380, 20], [120, 900, 20]].forEach(([e, n, y], i) => {
  play.push({ name: `2-back${i}-a`, seconds: 3, run: letGo(e, n, y), picture: i === 0 ? undefined : false });
  play.push({ name: `2-back${i}-b`, seconds: 27, run: `'on its way'`, picture: false });
  play.push({ name: `2-back${i}-c`, seconds: 0.1, run: back, picture: false });
});
fs.writeFileSync(process.argv[2], JSON.stringify([{ name: 'collide', play }], null, 1));
console.log(`${process.argv[2]}: ${play.length} steps`);
