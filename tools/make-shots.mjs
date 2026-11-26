// Writes a shots file from a plain list of camera poses, for when a move is easier to type than to fly.
//
//   node tools/make-shots.mjs <poses.json> <shots.json>
//
// poses.json: [{ "name": "...", "duration": seconds, "ease": "linear" | "in" | "out" | "inout", "night": bool, ...,
//                "keys": [{ "pos": [x, y, z], "yaw": deg, "pitch": deg, "roll": deg, "fov": deg }, ...] }, ...]
// in the game's own terms: metres, +x east, +y up, +z south; yaw 0 looks north and grows clockwise,
// pitch is positive looking up. The result is what the in-game shot panel (B) saves and loads.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { Director } from '../src/director.js';

const [, , from, to] = process.argv;
if (!from || !to) throw new Error('Usage: node tools/make-shots.mjs <poses.json> <shots.json>');
const camera = new THREE.PerspectiveCamera(70, 16 / 9, 0.5, 30000);
camera.rotation.order = 'YXZ';
const director = new Director(camera);
for (const shot of JSON.parse(readFileSync(from, 'utf8'))) {
  const index = director.newShot(shot.name, shot.duration);
  // everything else a shot carries (ease, night, the recorder's events, ...) is kept as it is
  for (const [field, value] of Object.entries(shot)) {
    if (!['name', 'duration', 'keys'].includes(field)) director.shots[index][field] = value;
  }
  for (const key of shot.keys) {
    camera.position.fromArray(key.pos);
    camera.rotation.set(THREE.MathUtils.degToRad(key.pitch ?? 0), -THREE.MathUtils.degToRad(key.yaw ?? 0), -THREE.MathUtils.degToRad(key.roll ?? 0)); // roll: banking, positive to the right
    camera.fov = key.fov ?? 70;
    camera.updateMatrixWorld(true);
    director.addKey();
  }
}
writeFileSync(to, JSON.stringify(director.toJSON(), null, 1));
console.log(`${director.shots.length} shots, ${director.shots.reduce((a, s) => a + s.duration, 0)} s -> ${to}`);
