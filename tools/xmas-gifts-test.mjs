// Writes a views file that plays a round of delivering presents without a screen (tools/still.mjs, "play"):
//   node tools/xmas-gifts-test.mjs shots/xmas/gifts.json
//   node tools/still.mjs shots/xmas/gifts.json renders/xmas-gifts --size 1280x720 --url http://localhost:5184
// The player takes the sleigh over the tree, which starts a round. The sleigh is then put before each
// chimney in turn and a present let go (with pictures of the first), one is let go with nothing in reach,
// the round is won, the next begins, and the last stretch flies to a chimney with the controls alone.
import fs from 'node:fs';
import { grid } from '../src/xmas-circuit.js';

const G = 'window.__game', P = `${G}.player`, X = `${G}.xmas.gifts`;
const start = grid(40, -60, 150).map((v) => v.toFixed(1)).join(', ');
// the sleigh `back` metres before the nearest waiting chimney and `above` its mouth, heading at it
// (from whichever side has the clearest run in)
const before = (back, above) => `(() => { const p = ${P}, r = p.ride, n = ${X}.nearest(r.pos.x, r.pos.z); if (!n) return 'no chimney waiting'; const t = n.target, y = t.top + 6.5 + ${above};
  let a = 0, least = 99; for (let i = 0; i < 12; i++) { const b = i * 0.5236; let hits = 0; for (let d = 10; d <= ${back} + 40; d += 10) if (p.colliders.hit(t.x - Math.sin(b) * d, t.z + Math.cos(b) * d, y - 3, y + 6, 6)) hits++; if (hits < least) { least = hits; a = b; } }
  r.pos.set(t.x - Math.sin(a) * ${back}, t.top + 6.5 + ${above}, t.z + Math.cos(a) * ${back}); r.yaw = p.yaw = r.camH = a; r.pitch = p.pitch = r.camP = 0; r.speed = r.pace = 46;
  return 'before a chimney on a roof at ' + t.top.toFixed(0) + ' m'; })()`;
const status = `(() => { const s = ${X}.status(); return JSON.stringify({ delivered: s.delivered, total: s.total, seconds: +s.seconds.toFixed(1), perfect: s.perfect, won: s.won && { stars: s.won.stars, seconds: +s.won.seconds.toFixed(1) }, missed: s.missed, left: +s.left.toFixed(0), round: s.round, panel: document.querySelector('#gifts').innerText.replace(/\\s+/g, ' '), toast: document.querySelector('#toast').textContent }); })()`;
const play = [
  { name: '0-over-the-tree', seconds: 1, run: `${P}.active = true; ${P}.mode = 'fly'; ${P}.pos.set(${start}); ${P}.yaw = 0.5; ${P}.pitch = -0.1; 'placed'` },
  {
    name: '1-round-begun', seconds: 2.5,
    run: `${P}.mount(${G}.xmas.sleigh); const n = ${X}.begin(${P}.colliders, ${P}.ride.pos); n + ' chimneys on roofs at ' + ${X}.waiting().map((t) => t.top.toFixed(0)).join(', ') + ' m; furthest apart from the start ' + Math.max(...${X}.waiting().map((t) => Math.hypot(t.x - ${P}.ride.pos.x, t.z - ${P}.ride.pos.z))).toFixed(0) + ' m'`,
  },
  { name: '1b-from-above', seconds: 2.2, run: `${P}.ride.pos.y = 520; ${P}.pitch = -0.7; 'looking down from 520 m'` },
  { name: '2-approach', seconds: 0.6, run: before(100, 28) },
  { name: '3-present-flying', seconds: 0.5, run: `${X}.drop(${P}.ride)` },
  { name: '3b-present-flying', seconds: 0.5 },
  { name: '4-down-the-chimney', seconds: 0.75 },
  { name: '5-after', seconds: 1.2, run: status },
  // nothing in reach: it falls
  { name: '6-nothing-in-reach', seconds: 4, run: `${P}.ride.pos.y += 500; const said = ${X}.drop(${P}.ride); ${P}.ride.pos.y -= 500; said`, picture: false },
  { name: '6b', seconds: 0.1, run: status, picture: false },
];
// the other eleven
for (let i = 0; i < 11; i++) {
  play.push({ name: `7-${i}a`, seconds: 0.5, run: before(i % 2 ? 30 : 70, 22), picture: false });
  play.push({ name: `7-${i}b`, seconds: 2.4, run: `${X}.drop(${P}.ride)`, picture: i === 10 ? undefined : false });
}
play.push({ name: '8-won', seconds: 2.5, run: status });
play.push({ name: '9-next-round', seconds: 13, run: status, picture: false });
play.push({ name: '9b', seconds: 0.5, run: status });
// flown, not placed: head for the nearest chimney, a little above it, and let go when in reach
const fly = `(() => { const p = ${P}, r = p.ride, n = ${X}.nearest(r.pos.x, r.pos.z); if (!n) return 'none'; const t = n.target;
  p.yaw = Math.atan2(t.x - r.pos.x, -(t.z - r.pos.z)); const want = t.top + 40; p.pitch = Math.max(-0.5, Math.min(0.5, (want - r.pos.y) / 120));
  const said = n.distance < 110 ? ${X}.drop(r) : ''; return n.distance.toFixed(0) + ' m to go, at ' + r.pos.y.toFixed(0) + ' m ' + (said || ''); })()`;
for (let i = 0; i < 70; i++) play.push({ name: `10-flown-${String(i).padStart(2, '0')}`, seconds: 0.5, run: fly, picture: i === 69 ? undefined : false });
play.push({ name: '11-end', seconds: 0.1, run: status, picture: false });
fs.writeFileSync(process.argv[2], JSON.stringify([{ name: 'gifts', play }], null, 1));
console.log(`gifts: ${play.length} stretches`);
