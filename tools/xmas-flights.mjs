// Writes the test film's cuts as flights for tools/still.mjs (--export):
//   node tools/xmas-flights.mjs shots/xmas/flights.json [names…]
// Cameras that stand in the city are given on the street grid round the tree, [east, north, height];
// cameras that fly with the sleigh as [right, above, behind] of it (see recorder.js flightStart).
import fs from 'node:fs';
import { CIRCUIT, SPEED, grid, toGrid } from '../src/xmas-circuit.js';
import { CatmullRomCurve3, Vector3 } from 'three';

const FPS = 24;
const FLIGHTS = {
  // in over the park: the camera swings from ahead of the team, at its side, round to behind the sleigh as Midtown comes up
  park: { sleigh: 0.012, seconds: 8, keys: [
    { t: 0, chase: [24, 1.5, -28], lead: 9, lift: 1.2, fov: 38 },
    { t: 1, chase: [15, 7, 30], lead: 10, lift: 1.0, fov: 42 },
  ] },
  // Fifth Avenue from beside the gingerbread balloon: the sleigh comes down the avenue over the bear, and the
  // camera follows it in until it passes over the balloon
  avenue: { sleigh: 0.0918, seconds: 9, keys: [
    { t: 0, from: [116, 196, 38], at: [100, 238, 45], track: 0.9, fov: 58 },
    { t: 0.6, from: [116, 199.6, 40.4], at: [100, 238, 45], track: 0.8, fov: 61 },
    { t: 1, from: [116, 202, 42], at: [100, 238, 45], track: 0.5, fov: 64 },
  ] },
  // through the gate of the gardens towards the tree; the sleigh comes in overhead and sweeps over it
  gardens: { sleigh: 0.166, seconds: 9, ease: 0.3, keys: [
    { t: 0, from: [97, 0.8, 2.0], at: [40, 0, 9], track: 0.0, fov: 62 },
    { t: 0.45, from: [72.7, 0.45, 2.5], at: [22, 0, 15], track: 0.1, fov: 64 },
    { t: 0.65, from: [61.9, 0.3, 2.8], at: [12, 0, 19], track: 0.5, fov: 65 },
    { t: 1, from: [40, 0.0, 3.2], at: [0, 0, 22], track: 0.3, fov: 66 },
  ] },
};

const curve = new CatmullRomCurve3(CIRCUIT.map((p) => new Vector3(...p)), true, 'centripetal');
curve.arcLengthDivisions = 1200;
const length = curve.getLength();
const out = [], names = process.argv.slice(3);
for (const [name, f] of Object.entries(FLIGHTS)) {
  if (names.length && !names.includes(name)) continue;
  const keys = f.keys.map((k) => (k.from ? { ...k, from: grid(...k.from), at: grid(...k.at) } : k));
  out.push({ name, flight: { fps: FPS, warm: 4, pictures: 4, ...f, keys } });
  // where the sleigh is as the cut runs
  const say = [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const p = curve.getPointAt((f.sleigh + (k * f.seconds * SPEED) / length) % 1);
    const [e, n] = toGrid(p.x, p.z);
    return `[${e.toFixed(0)}, ${n.toFixed(0)}, ${p.y.toFixed(0)}]`;
  });
  console.log(`${name}: ${Math.round(f.seconds * FPS)} frames; the sleigh goes ${say.join(' ')}`);
}
fs.writeFileSync(process.argv[2], JSON.stringify(out));
