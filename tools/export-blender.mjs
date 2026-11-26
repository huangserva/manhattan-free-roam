// Exports the city, exactly as the game builds it, for offline rendering in Blender.
// Usage: node tools/export-blender.mjs
// Output: export/city.glb   every static mesh, merged by kind, with the numbers the materials need
//         export/scene.json where the landmark models and trees go
//
// The game's own builders run here under Node (they only need three's maths, not a GPU), so Blender
// gets the same geometry the browser draws. What cannot travel is the shaders: tools/blender_scene.py
// rebuilds the materials from the per-vertex data written here.
//
// Per-vertex data, by mesh (glTF attribute -> meaning). Note Blender's importer stores v as 1 - v.
//   buildings, outer (the city beyond the map)
//              COLOR_0 wall or roof colour · TEXCOORD_0 (window bays along the wall, height in m)
//              TEXCOORD_1 (this tier's base, top in m) · TEXCOORD_2 (building seed 0..1, 1 = roof)
//              TEXCOORD_3 (1 = glass façade, style code: style + 8 plant floor + 16 Times Square screens)
//              TEXCOORD_4 (the whole building's top in m, width of one bay in m)
//   roads, crossings, elevated
//              COLOR_0 · TEXCOORD_0 (across m, along m) · TEXCOORD_1 (stretch length m, lane width m)
//              TEXCOORD_2 (lanes, flags) · TEXCOORD_3 (parking line offset m, kind)
//   everything else: COLOR_0 only

import * as THREE from 'three';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import { buildCity } from '../src/city.js';
import { Colliders } from '../src/collide.js';
import { addRoofDetails } from '../src/roofs.js';
import { addBridgeStructures } from '../src/bridges.js';
import { fitMatrix } from '../src/landmarks.js';
import { treeLayout, TREE_SPECIES } from '../src/trees.js';
import { RoadGraph } from '../src/traffic.js';
import { parkCars, CAR_TYPES } from '../src/cars.js';
import { addSurroundings } from '../src/surroundings.js';

const OUT = 'export';
const city = JSON.parse(await readFile('public/city.json', 'utf8'));
const readManifest = async (kind) => {
  try {
    return JSON.parse(await readFile(`public/models/${kind}/manifest.json`, 'utf8'));
  } catch {
    return {};
  }
};
const landmarkFiles = await readManifest('landmarks'), treeFiles = await readManifest('trees'), carFiles = await readManifest('cars');

// ---------------------------------------------------------------- build, as the game does
const replaced = new Set(city.landmarks.map((l, i) => (landmarkFiles[l.id] ? i : -1)).filter((i) => i >= 0));
const cityScene = new THREE.Scene(), roofScene = new THREE.Scene(), bridgeScene = new THREE.Scene();
await buildCity(city, cityScene, () => {}, replaced);
addRoofDetails(roofScene, city.buildings, new Colliders(city.buildings), replaced);
addBridgeStructures(bridgeScene, city);

// ---------------------------------------------------------------- gather into merged meshes
// The game paints its flat layers in a fixed order at the same height. A path tracer needs them
// actually stacked, a centimetre apart (and whatever stands on a layer is raised to it: see "levels").
const LAYERS = { '-50': ['ground', 0], '-49': ['green', 0.01], '-48': ['water', 0.02], '-47': ['hard', 0.03], '-46': ['foot', 0.04], '-45': ['roads', 0.05], '-44': ['crossings', 0.06] };
const LEVELS = Object.fromEntries(Object.values(LAYERS));
const linear = (c) => Math.pow(Math.max(c, 0), 2.2); // the game's colours are display values
const bins = new Map();
const bin = (name, uvSets) => {
  if (!bins.has(name)) bins.set(name, { name, pos: [], nor: [], col: [], uv: Array.from({ length: uvSets }, () => []), idx: [], count: 0 });
  return bins.get(name);
};

function add(name, mesh, lift = 0) {
  const g = mesh.geometry, a = g.attributes, n = a.position.count;
  const marks = a.aMarkA && name !== 'foot', walls = !!a.aUv;
  const out = bin(name, walls ? 5 : marks ? 4 : 0);
  const instances = mesh.isInstancedMesh ? mesh.count : 1;
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
  for (let k = 0; k < instances; k++) {
    if (mesh.isInstancedMesh) mesh.getMatrixAt(k, m);
    else m.identity();
    m.premultiply(mesh.matrixWorld);
    if (m.determinant() === 0) continue; // an instance the game has hidden
    nm.getNormalMatrix(m);
    let tr = 1, tg = 1, tb = 1;
    if (mesh.isInstancedMesh && mesh.instanceColor) {
      mesh.getColorAt(k, c);
      tr = c.r; tg = c.g; tb = c.b;
    }
    const base = out.count;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(m);
      out.pos.push(v.x, v.y + lift, v.z);
      if (a.normal) v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize();
      else v.set(0, 1, 0);
      out.nor.push(v.x, v.y, v.z);
      if (a.aColor) out.col.push(linear(a.aColor.getX(i) * tr), linear(a.aColor.getY(i) * tg), linear(a.aColor.getZ(i) * tb), 1);
      else out.col.push(...(mesh.userData.colour || [1, 1, 1]), 1);
      if (walls) {
        out.uv[0].push(a.aUv.getX(i), a.aUv.getY(i));
        out.uv[1].push(a.aUv.getZ(i), a.aUv.getW(i));
        out.uv[2].push(a.aInfo.getX(i), a.aInfo.getY(i));
        out.uv[3].push(a.aInfo.getZ(i), Math.round(a.aInfo.getW(i) * 255));
        out.uv[4].push(a.aB.getX(i), a.aB.getY(i));
      } else if (marks) {
        out.uv[0].push(a.aMarkA.getX(i), a.aMarkA.getY(i));
        out.uv[1].push(a.aMarkA.getZ(i), a.aMarkA.getW(i));
        out.uv[2].push(a.aMarkB.getX(i), a.aMarkB.getY(i));
        out.uv[3].push(a.aMarkB.getZ(i), a.aMarkB.getW(i));
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) out.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < n; i++) out.idx.push(base + i);
    out.count += n;
  }
}

cityScene.updateMatrixWorld(true);
cityScene.traverse((o) => {
  if (!o.isMesh) return;
  const layer = LAYERS[String(o.renderOrder)];
  if (layer) {
    if (layer[0] === 'ground') {
      // the game's ground runs to the horizon; a tidy slab a little beyond the map is enough here
      // (beyond the map the outer city brings its own ground)
      const b = city.meta.bounds, m = 0, g = bin('ground', 0), at = g.count;
      g.pos.push(b.x0 - m, 0, b.z0 - m, b.x1 + m, 0, b.z0 - m, b.x1 + m, 0, b.z1 + m, b.x0 - m, 0, b.z1 + m);
      for (let i = 0; i < 4; i++) {
        g.nor.push(0, 1, 0);
        g.col.push(linear(150 / 255), linear(149 / 255), linear(145 / 255), 1);
      }
      g.idx.push(at, at + 2, at + 1, at, at + 3, at + 2);
      g.count += 4;
    } else add(layer[0], o, layer[1]);
  } else if (o.geometry.attributes.aUv) add('buildings', o);
  else if (o.geometry.attributes.aMarkA) add('elevated', o);
});
roofScene.updateMatrixWorld(true);
roofScene.traverse((o) => o.isMesh && add('roofs', o));
bridgeScene.updateMatrixWorld(true);
bridgeScene.traverse((o) => o.isMesh && add('bridges', o));

// the city beyond the map: its flat layers are stacked like the map's own, two centimetres apart
// (that far out, single precision cannot tell millimetres apart)
const outerScene = new THREE.Scene();
const outer = addSurroundings(outerScene, city);
const OUTER = {
  'Outer ground': ['outer_ground', -0.06], 'Palisades terrain': ['outer_hills', -0.05], 'Outer parcels': ['outer_ground', -0.04],
  'Outer streets': ['outer_streets', -0.02, [linear(0.3), linear(0.3), linear(0.32)]], 'Outer parks': ['outer_green', 0],
  'River and park water extensions': ['outer_water', 0.02], 'Park canopy': ['outer_canopy', 0], 'Outer bridges': ['outer_bridges', 0],
};
outerScene.updateMatrixWorld(true);
outerScene.traverse((o) => {
  if (!o.isMesh) return;
  const flat = OUTER[o.name.replace('Surroundings · ', '')];
  if (o.geometry.attributes.aUv) add('outer', o);
  else if (flat) {
    if (flat[2]) o.userData.colour = flat[2];
    add(flat[0], o, flat[1]);
  } else console.log('  (outer city: left out', o.name + ')');
});
console.log(`outer city: ${outer.stats.buildings.toLocaleString()} buildings`);

// ---------------------------------------------------------------- write the GLB by hand
function writeGlb(meshes) {
  const chunks = [], views = [], accessors = [];
  let offset = 0;
  const push = (typed, target, type, compType, extra = {}) => {
    const bytes = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
    const pad = (4 - (bytes.length % 4)) % 4;
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, ...(target ? { target } : {}) });
    chunks.push(bytes, Buffer.alloc(pad));
    offset += bytes.length + pad;
    const per = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type];
    accessors.push({ bufferView: views.length - 1, componentType: compType, count: typed.length / per, type, ...extra });
    return accessors.length - 1;
  };
  const gltf = { asset: { version: '2.0', generator: 'manhattan export' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors, bufferViews: views, buffers: [{}] };
  for (const mesh of meshes) {
    const pos = new Float32Array(mesh.pos);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i++) {
      if (pos[i] < min[i % 3]) min[i % 3] = pos[i];
      if (pos[i] > max[i % 3]) max[i % 3] = pos[i];
    }
    const attributes = {
      POSITION: push(pos, 34962, 'VEC3', 5126, { min, max }),
      NORMAL: push(new Float32Array(mesh.nor), 34962, 'VEC3', 5126),
      COLOR_0: push(new Float32Array(mesh.col), 34962, 'VEC4', 5126),
    };
    mesh.uv.forEach((uv, i) => (attributes[`TEXCOORD_${i}`] = push(new Float32Array(uv), 34962, 'VEC2', 5126)));
    const indices = push(new Uint32Array(mesh.idx), 34963, 'SCALAR', 5125);
    gltf.materials.push({ name: mesh.name, doubleSided: true });
    gltf.meshes.push({ name: mesh.name, primitives: [{ attributes, indices, material: gltf.materials.length - 1 }] });
    gltf.nodes.push({ name: mesh.name, mesh: gltf.meshes.length - 1 });
    gltf.scenes[0].nodes.push(gltf.nodes.length - 1);
  }
  gltf.buffers[0].byteLength = offset;
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(chunks);
  const header = Buffer.alloc(12), jsonHead = Buffer.alloc(8), binHead = Buffer.alloc(8);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
  jsonHead.writeUInt32LE(json.length, 0);
  jsonHead.writeUInt32LE(0x4e4f534a, 4);
  binHead.writeUInt32LE(bin.length, 0);
  binHead.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, jsonHead, json, binHead, bin]);
}

await mkdir(OUT, { recursive: true });
// Each flat layer floats just above the ones below it. From street level the gap under its edge would be
// a black slit, so every outer edge gets a strip down to the ground in the layer's own colour.
function addSkirts(b) {
  const { pos, nor, col, uv, idx } = b;
  const key = (i) => Math.round(pos[3 * i] * 100) + ',' + Math.round(pos[3 * i + 2] * 100);
  const edges = new Map();
  for (let t = 0; t < idx.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const p = idx[t + e], q = idx[t + ((e + 1) % 3)], r = idx[t + ((e + 2) % 3)];
      const kp = key(p), kq = key(q);
      if (kp === kq) continue;
      const k = kp < kq ? kp + '|' + kq : kq + '|' + kp;
      const seen = edges.get(k);
      if (seen) seen.n++;
      else edges.set(k, { p, q, r, n: 1 });
    }
  let added = 0;
  for (const { p, q, r, n } of edges.values()) {
    if (n !== 1) continue;
    const ex = pos[3 * q] - pos[3 * p], ez = pos[3 * q + 2] - pos[3 * p + 2], l = Math.hypot(ex, ez);
    if (l < 0.02) continue;
    // (ez, -ex) is the way a strip wound p, q, q below, p below faces; it has to face away from the triangle
    const inward = ez * (pos[3 * r] - pos[3 * p]) - ex * (pos[3 * r + 2] - pos[3 * p + 2]) > 0;
    const sign = inward ? -1 : 1, at = b.count;
    for (const [from, y] of [[p, null], [q, null], [q, 0], [p, 0]]) {
      pos.push(pos[3 * from], y ?? pos[3 * from + 1], pos[3 * from + 2]);
      nor.push((sign * ez) / l, 0, (-sign * ex) / l);
      col.push(col[4 * from], col[4 * from + 1], col[4 * from + 2], col[4 * from + 3]);
      for (const set of uv) set.push(set[2 * from], set[2 * from + 1]);
    }
    if (inward) idx.push(at, at + 2, at + 1, at, at + 3, at + 2);
    else idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    b.count += 4;
    added++;
  }
  return added;
}
for (const name of ['green', 'water', 'hard', 'foot', 'roads', 'crossings']) {
  const b = bins.get(name);
  if (b) console.log(`  ${name}: ${addSkirts(b).toLocaleString()} edge strips`);
}

const meshes = [...bins.values()].filter((m) => m.count);
const glb = writeGlb(meshes);
await writeFile(`${OUT}/city.glb`, glb);

// ---------------------------------------------------------------- where the models go
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const landmarks = [];
for (const lm of city.landmarks) {
  const entry = landmarkFiles[lm.id];
  if (!entry) continue;
  const doc = await io.read(`public/models/landmarks/${entry.file}`);
  const box = getBounds(doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0]);
  landmarks.push({ id: lm.id, file: `landmarks/${entry.file}`, height: lm.h || 100, matrix: fitMatrix(lm, box).toArray() });
}
const layout = treeLayout(city.trees), instances = [];
for (let i = 0; i < city.trees.length / 3; i++) {
  const r = layout.rand[i];
  // x, z, size, species, turn (radians): the same as the game's close-up trees
  instances.push(city.trees[3 * i], city.trees[3 * i + 1], +(city.trees[3 * i + 2] * (0.92 + r * 0.2)).toFixed(3), layout.species[i], +(r * Math.PI * 2).toFixed(3));
}
// parked cars, exactly where the game parks them, and every car type that has a model
const carTypes = Object.keys(CAR_TYPES).filter((t) => carFiles[t]);
const parked = [];
for (const c of parkCars(new RoadGraph(city.roads), carTypes)) {
  const type = carTypes.indexOf(c.type);
  if (type < 0) continue;
  const paint = CAR_TYPES[c.type].tint ? [1, 1, 1] : c.tint; // models with their own livery are not repainted
  parked.push(+c.x.toFixed(2), +c.z.toFixed(2), +c.h.toFixed(3), type, paint[0], paint[1], paint[2]);
}
// street lamps (the game draws them as points of light at night)
const lamps = [];
cityScene.traverse((o) => {
  if (o.isPoints) for (const v of o.geometry.attributes.position.array) lamps.push(+v.toFixed(2));
});

const scene = {
  // glTF / game axes: +x east, +y up, +z south. Matrices are column-major, in these axes.
  bounds: city.meta.bounds,
  levels: LEVELS, // how high each ground layer lies: cars stand on "roads", people on "foot"
  spawn: city.meta.spawn,
  sun: [-0.38, 0.7, 0.6],
  // water polygons ({ p: outer ring, o: holes }, flat [x, z, ...] arrays), for anything that must stay off the rivers
  water: city.areas.filter((a) => a.k === 'water').map((a) => ({ p: a.p, o: a.o || [] })),
  landmarks,
  lamps, // x, y, z of each
  cars: {
    // len, w: the size the game fits each model to; flip: its nose points +z in the file; ownColour: never repainted
    types: carTypes.map((t) => ({ id: t, file: `cars/${carFiles[t].file}`, len: CAR_TYPES[t].len, w: CAR_TYPES[t].w, flip: !!carFiles[t].flip, ownColour: !!CAR_TYPES[t].tint })),
    parked, // x, z, heading, type index, r, g, b
  },
  trees: {
    species: TREE_SPECIES.map((s) => ({ id: s.id, height: s.height, file: treeFiles[s.id] ? `trees/${treeFiles[s.id].file}` : null })),
    instances,
  },
};
await writeFile(`${OUT}/scene.json`, JSON.stringify(scene));

for (const m of meshes) console.log(`${m.name}: ${m.count.toLocaleString()} vertices, ${(m.idx.length / 3).toLocaleString()} triangles`);
console.log(`landmarks: ${landmarks.map((l) => l.id).join(', ') || '(none)'}`);
console.log(`trees: ${(instances.length / 5).toLocaleString()} of ${scene.trees.species.filter((s) => s.file).length} modelled species`);
console.log(`cars: ${(parked.length / 7).toLocaleString()} parked, ${carTypes.length} types; lamps: ${(lamps.length / 3).toLocaleString()}`);
console.log(`${OUT}/city.glb: ${(glb.length / 1e6).toFixed(1)} MB`);
