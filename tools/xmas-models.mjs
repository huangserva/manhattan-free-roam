// Turns the Christmas models as they come from Meshy (about two million triangles each, kept outside
// the project in ../meshy-run/models/hero) into game-ready ones in public/models/xmas/.
//   node tools/xmas-models.mjs [names...]            the game's copies
//   node tools/xmas-models.mjs --blender [names...]  the renderer's: several times the triangles, packed
//                                                    with Draco, into export/xmas-models/ (for the render machine)
// A raw model anywhere under ../meshy-run/models/ (hero/, hero2/, ...) is found by its name.
// Each is merged into one mesh, reduced to its target triangle count, and keeps only its colour
// texture (2K).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, weld, simplify, prune, textureCompress, draco } from '@gltf-transform/functions';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const BLENDER = process.argv.includes('--blender');
const RAW = '../meshy-run/models', OUT = BLENDER ? 'export/xmas-models' : 'public/models/xmas';
mkdirSync(OUT, { recursive: true });
// triangles: [in the game, in the renderer]
const TARGETS = {
  xmas_sleigh_hd: [160000, 700000], xmas_santa_hd: [130000, 700000], xmas_reindeer_hd: [80000, 450000],
  xmas_christmas_tree_hd: [240000, 1000000], xmas_gift_box_hd: [30000, 200000],
  xmas_gingerbread_balloon_hd: [110000, 900000], xmas_teddy_balloon_hd: [110000, 900000], xmas_nutcracker_hd: [110000, 900000],
  xmas_herald_angel_hd: [60000, 400000], xmas_market_stall_hd: [60000, 400000],
  xmas_santa_balloon_hd: [110000, 900000], xmas_penguin_balloon_hd: [110000, 900000], xmas_santa_hat_hd: [110000, 900000],
  xmas_ice_castle_hd: [120000, 900000], xmas_hot_air_balloon_hd: [110000, 900000],
};
const DEFAULT = [90000, 600000]; // any other model found
const rawPath = (name) => readdirSync(RAW).map((d) => `${RAW}/${d}/${name}.glb`).find((p) => existsSync(p));

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'meshopt.decoder': MeshoptDecoder,
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
await MeshoptSimplifier.ready;
const triangles = (doc) => {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const idx = prim.getIndices();
    n += (idx ? idx.getCount() : prim.getAttribute('POSITION').getCount()) / 3;
  }
  return Math.round(n);
};
// Loose pieces to take out: Meshy left a stray sheet floating in the wreath's opening. Any separate piece
// (not joined to the rest) of under a tenth of the model whose middle lies within `within` of the ring's
// axis (as a share of the ring's radius) goes.
const HOLES = { xmas_wreath_hd: { within: 0.45 } };
function clearHole(doc, { within }) {
  let gone = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION').getArray(), index = prim.getIndices(), idx = index.getArray(), count = pos.length / 3;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
    const size = hi.map((v, k) => v - lo[k]), thin = size.indexOf(Math.min(...size)), [a, b] = [0, 1, 2].filter((k) => k !== thin);
    const radius = Math.max(size[a], size[b]) / 2, ca = (lo[a] + hi[a]) / 2, cb = (lo[b] + hi[b]) / 2;
    // pieces: vertices at the same place count as one (a seam in the texture splits them in the file)
    const parent = new Uint32Array(count).map((_, i) => i), find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
    const at = new Map(), q = 1e5 / Math.max(...size);
    for (let i = 0; i < count; i++) {
      const key = `${Math.round(pos[3 * i] * q)},${Math.round(pos[3 * i + 1] * q)},${Math.round(pos[3 * i + 2] * q)}`, first = at.get(key);
      if (first === undefined) at.set(key, i); else parent[find(i)] = find(first);
    }
    for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]); parent[find(idx[t + 1])] = r; parent[find(idx[t + 2])] = r; }
    const pieces = new Map();
    for (let t = 0; t < idx.length; t += 3) {
      const r = find(idx[t]), piece = pieces.get(r) || { n: 0, a: 0, b: 0 };
      for (let k = 0; k < 3; k++) { piece.a += pos[3 * idx[t + k] + a]; piece.b += pos[3 * idx[t + k] + b]; }
      piece.n++; pieces.set(r, piece);
    }
    const drop = new Set();
    for (const [r, piece] of pieces) {
      const off = Math.hypot(piece.a / (3 * piece.n) - ca, piece.b / (3 * piece.n) - cb) / radius;
      if (piece.n < idx.length / 30 && off < within) { drop.add(r); console.log(`  loose piece of ${piece.n.toLocaleString()} triangles, ${off.toFixed(2)} of the radius from the axis: taken out`); }
    }
    if (!drop.size) continue;
    const kept = new idx.constructor(idx.length);
    let n = 0;
    for (let t = 0; t < idx.length; t += 3) if (!drop.has(find(idx[t]))) { kept[n++] = idx[t]; kept[n++] = idx[t + 1]; kept[n++] = idx[t + 2]; }
    gone += (idx.length - n) / 3;
    index.setArray(kept.slice(0, n));
  }
  return gone;
}
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const name of only.length ? only : Object.keys(TARGETS)) {
  const target = (TARGETS[name] || DEFAULT)[BLENDER ? 1 : 0];
  const file = rawPath(name);
  if (!file) { console.log(`${name}: no raw model found`); continue; }
  const doc = await io.read(file);
  const before = triangles(doc);
  // only the colour texture is used by the game's own lighting
  for (const material of doc.getRoot().listMaterials()) {
    material.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  }
  // (Meshy notes every original face in the mesh's extras: megabytes of JSON that nothing reads)
  for (const mesh of doc.getRoot().listMeshes()) mesh.setExtras({});
  await doc.transform(dedup(), flatten(), join(), weld());
  if (HOLES[name] && !clearHole(doc, HOLES[name])) console.log('  no loose piece found in the opening');
  if (target < before) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: target / before, error: BLENDER ? 0.001 : 0.004, lockBorder: false }));
  await doc.transform(prune());
  if (BLENDER) await doc.transform(draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
  else await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'jpeg', quality: 92, resize: [2048, 2048] }));
  for (const mesh of doc.getRoot().listMeshes()) mesh.setExtras({});
  await io.write(`${OUT}/${name}.glb`, doc);
  console.log(`${name}: ${before.toLocaleString()} → ${triangles(doc).toLocaleString()} triangles`);
}
