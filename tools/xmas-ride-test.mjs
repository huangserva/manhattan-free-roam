// Writes a views file that plays the sleigh ride without a screen (tools/still.mjs, "play"):
//   node tools/xmas-ride-test.mjs shots/xmas/ride.json
//   node tools/still.mjs shots/xmas/ride.json renders/xmas-ride --size 1280x720 --url http://localhost:5184
// The player starts over Fifth Avenue south of the tree, takes the reins, turns, speeds up, flies at a
// wall, and lets go. After each stretch still.mjs prints where things are.
import fs from 'node:fs';
import { grid } from '../src/xmas-circuit.js';

const P = 'window.__game.player';
const start = grid(100, -420, 330), north = (Math.atan2(0.4848, 0.8746)).toFixed(4);
const keys = (...codes) => `${P}.keys.clear(); ${codes.map((c) => `${P}.keys.add('${c}');`).join(' ')} 'keys: ${codes.join(' ') || 'none'}'`;
// is the sleigh (or its leading deer) inside a building?
const inside = `(() => { const p = ${P}, r = p.ride; if (!r) return 'not riding'; const n = r.sleigh.reach * 0.8; const a = p.colliders.hit(r.pos.x, r.pos.z, r.pos.y, r.pos.y + 2, 0.5), b = p.colliders.hit(r.pos.x + Math.sin(r.yaw) * n, r.pos.z - Math.cos(r.yaw) * n, r.pos.y, r.pos.y + 2, 0.5); return 'inside a building: sleigh ' + a + ', leader ' + b; })()`;
const views = [
  {
    name: 'ride',
    play: [
      { name: '0-before', seconds: 1, run: `${P}.active = true; ${P}.mode = 'fly'; ${P}.pos.set(${start.map((v) => v.toFixed(1)).join(', ')}); ${P}.yaw = ${north}; ${P}.pitch = -0.1; 'placed'` },
      { name: '1-mounted', seconds: 2.5, run: `String(${P}.mount(window.__game.xmas.sleigh))` },
      { name: '2-turning-right', seconds: 1.5, run: keys('KeyD') },
      { name: '3-turning-left', seconds: 2.2, run: keys(), look: [-700, 0] },
      { name: '4-fast', seconds: 4, run: `${P}.yaw = ${north}; ` + keys('KeyW', 'ShiftLeft') },
      { name: '5-dive', seconds: 5, run: keys('KeyS'), look: [0, 300] },
      { name: '5b-street', seconds: 4, run: `${P}.pitch = -0.5; ${P}.yaw = ${north}; ` + keys('KeyS') },
      // down among the buildings and straight at a wall: it has to turn aside or climb, never pass through
      { name: '6-wall', seconds: 3, run: `${P}.pitch = 0; ${P}.yaw += 1.35; ` + keys() },
      { name: '7-wall-later', seconds: 5, run: inside },
      { name: '8-after-wall', seconds: 0.1, run: inside },
      { name: '9-let-go', seconds: 2, run: `${P}.dismount(); 'let go'` },
      { name: '10-back-on-round', seconds: 25 },
      // and from the street, on foot
      { name: '11-on-foot', seconds: 9, run: `${P}.toggleMode(); 'walking'` },
      { name: '12-from-street', seconds: 2.5, run: `String(${P}.mount(window.__game.xmas.sleigh))` },
    ],
  },
];
// along a street at 7 m, then turned hard into the buildings, and again at a sprint: checked every half second
const walls = views[0].play;
for (let i = 0; i < 12; i++) walls.push({ name: `13-walls-${String(i).padStart(2, '0')}`, seconds: 0.5, run: (i === 0 ? `${P}.yaw += 1.3; ` : i === 6 ? `${P}.yaw -= 2.2; ${P}.keys.add('ShiftLeft'); ` : '') + inside });
walls.push({ name: '14-after-walls', seconds: 0.1, run: `${P}.keys.clear(); ` + inside });
fs.writeFileSync(process.argv[2], JSON.stringify(views, null, 1));
console.log(views.map((v) => `${v.name}: ${v.play.length} stretches`).join(', '));
