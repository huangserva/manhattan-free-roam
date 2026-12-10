// Writes a views file for tools/still.mjs from cameras given on the street grid round the tree:
//   node tools/xmas-views.mjs shots/xmas/h1.json
// Each view: from [east, north, height] looking at [east, north, height] (metres from the tree along
// the streets and the avenues), its field of view, and optionally where the sleigh is on its circuit.
import fs from 'node:fs';
import { grid } from '../src/xmas-circuit.js';

const VIEWS = {
  // the tree from the open plaza, 30 Rock behind it
  plaza: { from: [23.5, 4, 1.8], at: [0, -2, 14], fov: 78, sleigh: 0.2115 },
  // a guard at the tree
  nutcracker: { from: [23.5, 22.5, 1.5], at: [11, 14, 6.4], fov: 62, sleigh: 0.9 },
  // down Fifth Avenue: the balloons over the street, the sleigh coming over them
  balloons: { from: [108, 168, 9], at: [99, 250, 52], fov: 62, sleigh: 0.158 },
  'balloon-close': { from: [118, 206, 44], at: [100, 238, 45], fov: 55, sleigh: 0.1615 },
  teddy: { from: [105, 378, 30], at: [100, 430, 45], fov: 56, sleigh: 0.139 },
  // the gate of the gardens on Fifth Avenue
  gate: { from: [96.5, 1.2, 2.0], at: [60, 0, 7.5], fov: 70, sleigh: 0.2 },
  angels: { from: [78, 0.6, 1.9], at: [20, 0, 6.5], fov: 56, sleigh: 0.9 },
  'angel-close': { from: [66.5, -0.5, 1.5], at: [61.5, 4.2, 2.4], fov: 55, sleigh: 0.9 },
  house: { from: [-8, 17, 1.6], at: [-19, 9, 3.3], fov: 62, sleigh: 0.9 },
  market: { from: [7.5, 12.5, 1.7], at: [7.5, 24, 2.6], fov: 78, sleigh: 0.9 },
  train: { from: [13, -29, 1.4], at: [1, -17, 1.8], fov: 60, sleigh: 0.9 },
  bows: { from: [-5, 17.5, 1.8], at: [25, 19.5, 22], fov: 62, sleigh: 0.9 },
  ornaments: { from: [8, -44, 1.6], at: [-5, -29, 4.6], fov: 60, sleigh: 0.9 },
  // the newer pieces: the taxi at the gate, the snowmen by the tree, and the avenue from over the gate
  taxi: { from: [103.5, -27, 1.5], at: [96.5, -19, 1.0], fov: 50, sleigh: 0.9 },
  snowmen: { from: [22, 3, 1.6], at: [13, 0, 1.9], fov: 62, sleigh: 0.9 },
  liberty: { from: [97, 76, 1.7], at: [80.5, 80, 10], fov: 72, sleigh: 0.9 },
  'snowman-front': { from: [8.5, -5.5, 1.5], at: [15.3, -2.9, 1.8], fov: 50, sleigh: 0.9 },
  'liberty-high': { from: [112, 80, 17], at: [80.5, 80, 11.5], fov: 44, sleigh: 0.9 },
  'avenue-high': { from: [100, -75, 85], at: [100, 0, 0], fov: 62, sleigh: 0.9 },
  // the other three places on the sleigh's way: Times Square, the Empire State Building, Central Park
  'ts-sleigh': { from: [-494, -200, 132], at: [-488, -380, 40], fov: 62, sleigh: 0.9 },
  'ts-high': { from: [-420, -430, 230], at: [-490, -390, 0], fov: 62, sleigh: 0.9 },
  'ts-street': { from: [-492, -200, 2.2], at: [-495, -300, 22], fov: 70, sleigh: 0.9 },
  'esb-orbit': { from: [-95, -1283, 400], at: [25, -1283, 395], fov: 62, sleigh: 0.9 },
  'esb-approach': { from: [-330, -900, 300], at: [25, -1283, 380], fov: 62, sleigh: 0.9 },
  'esb-south': { from: [19, -1400, 412], at: [25, -1283, 400], fov: 62, sleigh: 0.9 },
  'park-in': { from: [-60, 1180, 240], at: [60, 900, 40], fov: 62, sleigh: 0.9 },
  'park-low': { from: [50, 930, 180], at: [100, 745, 60], fov: 62, sleigh: 0.9 },
  'park-top': { from: [0, 1000, 620], at: [0, 1001, 0], fov: 62, sleigh: 0.9 },
  'park-pond': { from: [30, 1040, 60], at: [-72, 932, 14], fov: 62, sleigh: 0.9 },
  'park-snowmen': { from: [60, 930, 30], at: [8, 900, 8], fov: 62, sleigh: 0.9 },
  'ts-balloons': { from: [-492, -215, 112], at: [-482, -400, 55], fov: 62, sleigh: 0.9 },
  'ts-ball': { from: [-480, -470, 130], at: [-456, -564, 100], fov: 62, sleigh: 0.9 },
  'esb-wreath': { from: [-150, -1100, 330], at: [17, -1281, 340], fov: 50, sleigh: 0.9 },
  'castle-close': { from: [-5, 1000, 26], at: [-72, 932, 17], fov: 50, sleigh: 0.9 },
  'bears-close': { from: [-78, 1012, 30], at: [-116, 968, 6], fov: 50, sleigh: 0.9 },
  'pond-top': { from: [-105, 930, 190], at: [-105, 931, 0], fov: 50, sleigh: 0.9 },
  'hab-close': { from: [-100, 1085, 135], at: [-135, 1050, 137], fov: 55, sleigh: 0.9 },
  'santa-close': { from: [-490, -250, 85], at: [-487, -320, 73], fov: 50, sleigh: 0.9 },
  'penguin-close': { from: [-478, -400, 90], at: [-474, -470, 83], fov: 50, sleigh: 0.9 },
  'tower-close': { from: [-478, -212, 12], at: [-503, -250, 13], fov: 62, sleigh: 0.9 },
  'ball-close': { from: [-470, -500, 112], at: [-456, -564, 103], fov: 50, sleigh: 0.9 },
  'hat-close': { from: [-80, -1200, 430], at: [17, -1281, 418], fov: 50, sleigh: 0.9 },
  'wreath-close': { from: [15, -1185, 300], at: [15, -1262, 300], fov: 50, sleigh: 0.9 },
  // the plaza from above its north-east corner
  'plaza-high': { from: [62, 0, 40], at: [0, 0, 10], fov: 56, sleigh: 0.9 },
};

const out = [], names = process.argv.slice(3);
for (const [name, v] of Object.entries(VIEWS)) {
  if (names.length && !names.includes(name)) continue;
  const p = grid(...v.from), t = grid(...v.at);
  const dx = t[0] - p[0], dy = t[1] - p[1], dz = t[2] - p[2];
  // the game's camera looks along (sin yaw, -cos yaw)
  const yaw = (Math.atan2(dx, -dz) * 180) / Math.PI, pitch = (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI;
  out.push({ name, pos: p.map((n) => +n.toFixed(2)), yaw: +((yaw + 360) % 360).toFixed(2), pitch: +pitch.toFixed(2), fov: v.fov, night: true, sleigh: v.sleigh });
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(out.map((v) => v.name).join(', '));
