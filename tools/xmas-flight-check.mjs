// Is any camera of a baked flight inside a building, or closer than a metre to one?
//   node tools/xmas-flight-check.mjs export/xmas-flight/*.flight.json
import fs from 'node:fs';
import { Colliders } from '../src/collide.js';
import { toGrid } from '../src/xmas-circuit.js';
const city = JSON.parse(fs.readFileSync(new URL('../public/city.json', import.meta.url), 'utf8'));
const colliders = new Colliders(city.buildings);
for (const file of process.argv.slice(2)) {
  const flight = JSON.parse(fs.readFileSync(file, 'utf8'));
  const bad = flight.cameras.map((c, i) => [i, c.pos]).filter(([, p]) => colliders.hit(p[0], p[2], p[1] - 0.5, p[1] + 0.5, 1.0));
  const dust = flight.xmasFrames.map((f) => f.dust.length / 6);
  console.log(`${flight.name}: ${flight.cameras.length} frames, sparks ${Math.min(...dust)}..${Math.max(...dust)}, ` + (bad.length ? `CAMERA IN A BUILDING in ${bad.length} frames, first ${bad[0][0]} at grid ${toGrid(bad[0][1][0], bad[0][1][2]).map((v) => v.toFixed(1))} height ${bad[0][1][1].toFixed(1)}` : 'cameras clear of every building'));
}
