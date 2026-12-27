// Christmas night over Manhattan: snow in the air, the tree at Rockefeller Center, fairy lights in the
// street trees, and a sleigh with its team flying a circuit of Midtown.
//
// The snow that has settled is drawn by the materials themselves (env.uSnow, see shaders.js). Everything
// here is lit by the same shared lighting, so it sits in the city instead of on top of it. The models of
// the tree, the sleigh, Santa, the reindeer and the presents were generated with Meshy.

import * as THREE from 'three';
import { loadModel } from './web-models.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { env, carMaterial } from './shaders.js';
import { bake } from './cars.js';
import { fitPosition } from './pose.js';
import { CIRCUIT, SPEED, grid } from './xmas-circuit.js';
import { createTour, ANCHORS } from './xmas-tour.js';

const E = [0.8746, 0.4848], N = [0.4848, -0.8746]; // the street grid: along the streets eastwards, along the avenues northwards

// Where the tree stands: between 30 Rockefeller Plaza and the rink.
export const TREE = { x: 465, z: -239.5, height: 30 };

// Extra entries for bakeStreetLight(): the tree lights the plaza round it.
export function xmasStreetLights() {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    out.push(TREE.x + Math.cos(a) * 7, TREE.z + Math.sin(a) * 7, 15, 1.25, 1.08, 0.82);
  }
  out.push(TREE.x, TREE.z, 26, 1.4, 1.2, 0.9);
  return out;
}

const rnd = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// the height of the picture being drawn, in pixels: point sizes are worked out from it
const pictureHeight = (renderer) => {
  const target = renderer.getRenderTarget();
  return target ? target.height : renderer.getDrawingBufferSize(new THREE.Vector2()).y;
};

// ---------------------------------------------------------------- falling snow
// Flakes fill a box that travels with the eye and wraps round it, so there is always snow wherever the
// camera goes and none is spent where it is not looking. Two boxes: fine flakes close by, and big soft
// ones far off that give the air its depth from a rooftop or the sky.
function snowfall({ count, box, size, fall, alpha, seed }) {
  const r = rnd(seed), position = new Float32Array(count * 3), seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    position.set([r(), r(), r()], i * 3);
    seeds.set([0.6 + 0.8 * r(), r() * 6.283, 0.75 + 0.5 * r()], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { ...env, uShopFrame: { value: new THREE.Vector4(0,0,1,0) }, uShopBounds: { value: new THREE.Vector4(0,0,0,0) },
      uBox: { value: box }, uSize: { value: size }, uFall: { value: fall }, uAlpha: { value: alpha }, uPx: { value: 450 } },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed; // size, phase, speed
      uniform float uTime, uBox, uSize, uFall, uPx, uSnow;
      uniform vec4 uShopFrame,uShopBounds;
      varying float vAlpha;
      varying vec3 vWorld;
      void main() {
        vec3 p = position * uBox;
        float t = uTime;
        p.y -= t * uFall * aSeed.z;
        p.x += t * 0.9 + sin(t * 0.6 + aSeed.y) * 0.7 + sin(t * 1.7 + aSeed.y * 3.0) * 0.18;
        p.z += t * 0.35 + cos(t * 0.5 + aSeed.y * 1.7) * 0.7;
        p = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5;
        vWorld = cameraPosition + p;
        vec4 mv = viewMatrix * vec4(vWorld, 1.0);
        float dist = max(-mv.z, 0.05);
        float px = uSize * aSeed.x * projectionMatrix[1][1] * uPx / dist;
        // a flake smaller than a pixel is drawn as one, fainter
        float thin = clamp(px / 1.3, 0.0, 1.0);
        gl_PointSize = clamp(px, 1.3, 26.0);
        float edge = 1.0 - smoothstep(0.36, 0.5, length(p) / uBox);
        vAlpha = uSnow * thin * edge * smoothstep(0.6, 2.5, dist) * step(0.0, vWorld.y);
        // Keep flakes outdoors as the player walks into a shop. Checking
        // the flake, not the eye, preserves the snowfall seen through glass.
        if(vWorld.y<4.58){
          vec2 d=vWorld.xz-vec2(465.,-239.5);
          float e=dot(d,vec2(.8746,.4848)),n=dot(d,vec2(.4848,-.8746));
          if(e>-193.&&e< -27.8&&n>48.685+.0018*(e+155.)&&n<55.24)vAlpha=0.;
          if(e>25.&&e<85.668&&n>50.108+.00332*(e-25.)&&n<56.3)vAlpha=0.;
          if(e>25.4&&e<84.7&&n<30.355+.01104*(e-25.4)&&n>24.5)vAlpha=0.;
          if(e> -193.6&&e< -172.5&&n>24.&&n<30.51)vAlpha=0.;
          if(e>78.77&&e<84.98&&((n>12.55&&n<27.68)||(n> -26.61&&n< -11.45)))vAlpha=0.;
          if(e> -172.6&&e< -33.&&n<29.-.00394*(e+102.795)&&n>24.)vAlpha=0.;
        }
        // One extra streamed room can move anywhere on the island.
        if(vWorld.y>=uShopBounds.x&&vWorld.y<uShopBounds.y){
          vec2 d=vWorld.xz-uShopFrame.xy;
          float u=dot(d,vec2(uShopFrame.z,-uShopFrame.w)),v=dot(d,uShopFrame.wz);
          if(abs(u)<uShopBounds.z&&v> -uShopBounds.w&&v<.01)vAlpha=0.;
        }
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSkyCol, uGndCol, uSunCol, uFogCol;
      uniform float uNight, uAlpha, uFogDensity;
      uniform sampler2D uStreet;
      uniform vec4 uStreetBox;
      varying float vAlpha;
      varying vec3 vWorld;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.35, 1.0, d)) * vAlpha * uAlpha;
        if (a < 0.004) discard;
        // lit by the sky by day; at night by the lamps below and the glow of the city
        vec3 lamps = texture2D(uStreet, (vWorld.xz - uStreetBox.xy) * uStreetBox.zw).rgb;
        lamps = lamps / (1.0 + 0.55 * max(lamps.r, max(lamps.g, lamps.b))) * exp(-max(vWorld.y - 5.0, 0.0) / 9.0);
        vec3 light = mix(uSkyCol + uSunCol * 0.6, vec3(0.5, 0.52, 0.6) + lamps * 1.1, uNight);
        vec3 col = vec3(0.95, 0.97, 1.0) * light;
        float f = distance(cameraPosition, vWorld) * uFogDensity;
        gl_FragColor = vec4(mix(col, uFogCol, 1.0 - exp(-f * f)), a);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 30;
  points.onBeforeRender = (renderer) => (material.uniforms.uPx.value = pictureHeight(renderer) / 2);
  return points;
}

// ---------------------------------------------------------------- small lights
// Thousands of little lamps drawn as glowing points: the bulbs on the tree, the strings in the street
// trees. Each has its own colour and twinkles on its own beat. They are brighter than white, so the
// picture's glow (post.js) gives each a halo.
function fairyLights(places, colours, { size = 0.22, power = 1.6, day = 0.12, twinkle = 0.45, reach = 0 } = {}) {
  const count = places.length / 3, seeds = new Float32Array(count), r = rnd(count + 7);
  for (let i = 0; i < count; i++) seeds[i] = r();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(places, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colours, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.computeBoundingSphere();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...env, uSize: { value: size }, uPower: { value: power }, uDay: { value: day }, uTwinkle: { value: twinkle }, uReach: { value: reach }, uPx: { value: 450 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSeed;
      uniform float uTime, uSize, uPx, uPower, uNight, uDay, uTwinkle, uFogDensity, uReach;
      varying vec3 vColor;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mv.z, 0.05);
        float px = uSize * projectionMatrix[1][1] * uPx / dist;
        // far away a bulb is a fraction of a pixel: keep the pixel, dim it by the fraction
        float least = 1.6;
        float thin = min(px / least, 1.0);
        gl_PointSize = clamp(px * 3.2, least * 1.6, 44.0);
        float beat = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * (1.2 + 3.5 * aSeed) + aSeed * 57.0));
        float f = dist * uFogDensity;
        float far = uReach > 0.0 ? 1.0 - smoothstep(uReach * 0.6, uReach, dist) : 1.0;
        vColor = aColor * (uPower * beat * thin * thin * exp(-f * f) * mix(uDay, 1.0, uNight) * far);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        // a hot core and a soft halo
        float core = 1.0 - smoothstep(0.0, 0.34, d), halo = pow(max(1.0 - d, 0.0), 2.4);
        gl_FragColor = vec4(vColor * (core * 1.25 + halo * 0.42), 1.0);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.renderOrder = 20;
  points.onBeforeRender = (renderer) => (material.uniforms.uPx.value = pictureHeight(renderer) / 2);
  return points;
}

// A glow that always faces the eye, with four long rays: the star on the tree, a lantern, a red nose.
function flare(colour, size, { rays = 1, power = 1 } = {}) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...env, uColour: { value: new THREE.Vector3(...colour) }, uSize: { value: size }, uRays: { value: rays }, uPower: { value: power } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uSize;
      varying vec2 vAt;
      void main() {
        vAt = position.xy * 2.0;
        vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mv.xy += position.xy * uSize;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      uniform float uRays, uPower, uNight, uTime;
      varying vec2 vAt;
      void main() {
        float d = length(vAt);
        float glow = pow(max(1.0 - d, 0.0), 3.0) * 0.9 + (1.0 - smoothstep(0.0, 0.1, d)) * 2.2;
        vec2 a = abs(vAt);
        float ray = (exp(-a.y * 46.0) * pow(max(1.0 - a.x, 0.0), 2.0) + exp(-a.x * 46.0) * pow(max(1.0 - a.y, 0.0), 2.0)) * uRays;
        float beat = 0.9 + 0.1 * sin(uTime * 2.3);
        gl_FragColor = vec4(uColour * ((glow + ray) * uPower * beat * mix(0.25, 1.0, uNight)), 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 21;
  return mesh;
}

// ---------------------------------------------------------------- models
// A Meshy model, baked to one mesh and stood on the ground: centred, its base at y = 0, and scaled so
// that it is `height` tall (or `length` along its longest side). turn: radians about y, applied first.
async function prop(name, { height, length, turn = 0 }) {
  const { geo, map, bump } = bake((await loadModel(`${import.meta.env?.BASE_URL ?? '/'}models/xmas/${name}.glb`)).scene);
  if (!map) throw new Error(`${name}: no colour texture`);
  map.anisotropy = 8;
  if (bump) bump.anisotropy = 8;
  if (turn) geo.rotateY(turn);
  geo.computeBoundingBox();
  const b = geo.boundingBox, size = b.getSize(new THREE.Vector3());
  const k = height ? height / size.y : length / Math.max(size.x, size.z);
  const shift = new THREE.Vector3(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  fitPosition(geo, shift, k);
  // fit: from the model file's own coordinates to the fitted model's (the renderer fits its copy the same way)
  const fit = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(shift)).multiply(new THREE.Matrix4().makeRotationY(turn));
  return { geo, map, bump, size: size.multiplyScalar(k), file: name + '.glb', fit: fit.toArray() };
}
const solidTextures = new Map();
function solid(r, g, b, gloss = 0.1, glow = 0) {
  const key = `${r},${g},${b}`;
  if (!solidTextures.has(key)) {
    const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
    t.needsUpdate = true;
    solidTextures.set(key, t);
  }
  return carMaterial(solidTextures.get(key), gloss, glow, 0);
}

// Everything placed here is noted down, so that the scene can be handed to the offline renderer
// (exportScene below, tools/blender_xmas.py): { model, node, glow, stride }.
const placed = [], lamps = [], strings = {}, bars = [];
// (what else stands on the ground, and is in the game only)
const standing = [];

// ---------------------------------------------------------------- the tree at Rockefeller Center
// The presents under the tree: [x, z (metres from the tree's foot, along the world's axes), size, turn
// (radians about the vertical), wrapping (an index into wraps)]. Each keeps the turn and wrapping that the
// first, random layout gave it; places and the largest sizes were then adjusted until no two boxes, and no box
// and the toy train, ran into each other (the 2026-12-12 art review: 18 cm kept clear round each).
const GIFTS = [
  [10.000, 1.368, 2.650, 0.0007, 5],
  [10.412, 4.372, 2.650, 2.3928, 0],
  [8.062, 6.065, 2.146, 3.9925, 0],
  [5.331, 7.265, 2.650, 4.6921, 2],
  [2.436, 7.171, 2.650, 5.1561, 2],
  [0.871, 11.247, 2.650, 4.5939, 1],
  [-2.896, 9.000, 1.708, 4.5977, 0],
  [-4.967, 7.578, 2.650, 5.7989, 1],
  [-7.920, 7.752, 2.123, 0.7723, 2],
  [-9.778, 5.596, 1.538, 6.2231, 0],
  [-7.482, 1.059, 1.906, 3.7173, 2],
  [-8.537, -1.531, 2.650, 1.4300, 1],
  [-9.379, -4.282, 2.155, 5.2522, 2],
  [-7.904, -6.428, 2.312, 3.7696, 2],
  [-5.777, -7.975, 2.650, 1.8868, 2],
  [-3.175, -10.803, 2.650, 3.7637, 3],
  [-0.274, -10.510, 2.444, 6.1769, 4],
  [1.873, -7.391, 2.650, 5.2427, 5],
  [4.006, -6.150, 1.672, 0.4820, 3],
  [8.616, -7.089, 2.650, 0.5202, 2],
  [7.323, -3.339, 2.303, 3.8146, 3],
  [9.617, -1.423, 2.650, 1.8922, 1],
];
const BULBS = [
  [1.0, 0.78, 0.42], [1.0, 0.78, 0.42], [1.0, 0.78, 0.42], // mostly warm white
  [1.0, 0.16, 0.12], [0.2, 0.9, 0.3], [0.25, 0.5, 1.0], [1.0, 0.62, 0.1], [0.95, 0.3, 0.85],
];
async function rockefellerTree(scene) {
  const group = new THREE.Group();
  group.position.set(TREE.x, 0, TREE.z);
  const tree = await prop('xmas_christmas_tree_hd', { height: TREE.height });
  // lit from all round by its own bulbs, and floodlit from the plaza
  const mesh = new THREE.Mesh(tree.geo, carMaterial(tree.map, 0.05, 0.5, 0.55));
  group.add(mesh);
  placed.push({ model: tree, node: mesh, role: 'tree' });

  // bulbs: scattered over the model's own surface, a hand's breadth out from it
  const star = flare([1.0, 0.9, 0.62], 13, { rays: 1.0, power: 1.5 });
  star.position.set(0, TREE.height * 0.985, 0);
  group.add(star);
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(tree.geo)).build();
  const count = 5200, places = new Float32Array(count * 3), colours = new Float32Array(count * 3), r = rnd(2026);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < count; ) {
    sampler.sample(p, n);
    if (p.y < TREE.height * 0.1 || n.y < -0.5) continue; // not on the tub, nor under the boughs
    p.addScaledVector(n, 0.12);
    places.set([p.x, p.y, p.z], i * 3);
    colours.set(BULBS[Math.floor(r() * BULBS.length)], i * 3);
    i++;
  }
  group.add(fairyLights(places, colours, { size: 0.2, power: 2.1, twinkle: 0.5 }));
  strings.tree = { places, colours, origin: [TREE.x, 0, TREE.z], radius: 0.11 };
  lamps.push({ node: star, colour: [1.0, 0.86, 0.55], radius: 0.9, power: 1, role: 'star' });


  // presents heaped round the foot of it, each a different size and wrapping (GIFTS: laid out so that
  // no two boxes, nor a box and the train, run into each other)
  const gift = await prop('xmas_gift_box_hd', { height: 1 });
  const gifts = new THREE.InstancedMesh(gift.geo, carMaterial(gift.map, 0.2, 0.35, 0.5), 22);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const wraps = [[1, 1, 1], [1, 1, 1], [0.75, 1, 0.8], [1, 0.85, 0.6], [0.75, 0.85, 1.1], [1.1, 0.8, 0.95]];
  for (let i = 0; i < gifts.count; i++) {
    for (let k = 0; k < 5; k++) r(); // (they were once drawn from r, five numbers each: it still moves on as far)
    const [x, z, s, turn, wrap] = GIFTS[i];
    m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(s, s, s));
    gifts.setMatrixAt(i, m);
    gifts.setColorAt(i, tint.setRGB(...wraps[wrap]));
  }
  gifts.instanceMatrix.needsUpdate = true;
  gifts.instanceColor.needsUpdate = true;
  group.add(gifts);
  placed.push({ model: gift, node: gifts, role: 'prop' });

  const snowman = await prop('xmas_snowman_hd', { height: 3.4 });
  const snowmen = new THREE.InstancedMesh(snowman.geo, carMaterial(snowman.map, 0.1, 0.35, 0.3), 3);
  [[-13, 8, 2.2], [12, 10, -2.6], [15, -9, 1.2]].forEach(([x, z, yaw], i) => {
    snowmen.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, yaw), new THREE.Vector3(1, 1, 1)));
  });
  group.add(snowmen);
  standing.push({ model: snowman, node: snowmen });
  scene.add(group);
  return { group, mesh, star };
}

// ---------------------------------------------------------------- the big pieces about the city
// Where each stands: metres east and north of the tree on the street grid, height above the ground,
// the way it faces (degrees from grid east towards grid north), and a size factor.
const PIECES = [
  // parade balloons, tethered above Fifth Avenue: the sleigh comes down the avenue over their heads
  { name: 'xmas_gingerbread_balloon_hd', height: 27, floats: 1, glow: 0.55, at: [[100, 236, 30, 270, 1]] },
  { name: 'xmas_teddy_balloon_hd', height: 25, floats: 1, glow: 0.55, at: [[100, 430, 32, 270, 1]] },
  // guards either side of the tree, and at the gardens' gate on Fifth Avenue
  { name: 'xmas_nutcracker_hd', height: 9.5, glow: 0.5, front: 45, at: [[12, 15, 0, 12, 1], [12, -15, 0, -12, 1], [84, 6.5, 0, -22, 0.62], [84, -6.5, 0, 22, 0.62]] },
  // the heralds of the Channel Gardens, a row down each walk, trumpets towards the tree
  // (clear of the walks' lamps, which stand at 34 and 66 m on the north side)
  { name: 'xmas_herald_angel_hd', height: 3.4, glow: 0.75, at: [...[29.5, 38.5, 47, 55.5, 61.5, 70.5].map((e) => [e, 4.2, 0, 322, 1]), ...[30, 38.5, 47, 55.5, 64, 72.5].map((e) => [e, -4.2, 0, 38, 1])] },
  { name: 'xmas_candy_cane_arch_hd', length: 13, glow: 0.5, at: [[80, 0, 0, 0, 1]] },
  // (the large heap inside the plaza's ring of paths, the small one on the kerb of Fifth Avenue: neither on a footpath)
  { name: 'xmas_ornaments_hd', length: 9, glow: 0.45, gloss: 0.6, at: [[-15, -12.5, 0, 60, 1], [91.3, 18, 0, 0, 0.32]] },
  { name: 'xmas_market_stall_hd', length: 5.2, glow: 0.6, at: [-3, 4, 11, 18].map((e) => [e, 24, 0, 270, 1]) },
  { name: 'xmas_gingerbread_house_hd', height: 6.5, glow: 0.6, at: [[-19, 9, 0, 36, 1]] },
  { name: 'xmas_toy_train_hd', length: 13, glow: 0.5, gloss: 0.45, at: [[1, -17, 0, 0, 1]] },
  // (a model to look at, not a car to drive: on show in the plaza's south-east corner, clear of the road and
  // of the parked cars, lengthwise along the avenues; main.js keeps "E: get in" from pointing past it)
  { name: 'xmas_taxi_hd', length: 4.9, glow: 0.3, gloss: 0.6, showpiece: true, at: [[17, -25.5, 0, 0, 1]] },
  // the low buildings of the gardens, tied up as presents: a bow on each front that faces the plaza
  { name: 'xmas_gift_bow_hd', height: 11, glow: 0.5, gloss: 0.45, at: [[24.0, 19.5, 17, 180, 1], [24.0, -19.5, 17, 180, 1]] },
  // North Pole mailboxes on the Fifth Avenue pavement, either side of the gardens' gate, and a carved
  // "reindeer parking" sign south of them. Meshy "baked low-poly" models (15,770 and 7,464 triangles): the
  // crisp edges of the raised and the cut lettering come from their normal maps (see carMaterial).
  { name: 'xmas_mailbox_lp', height: 4.2, glow: 0.7, gloss: 0.35, snow: 0.15, at: [[89, 11, 0, 0, 1], [89, -11, 0, 0, 1]] },
  { name: 'xmas_sign_lp', height: 2.8, glow: 0.7, gloss: 0.2, snow: 0.15, at: [[89, -18, 0, 0, 1]] },
  // a cast-iron "sleigh stop" sign north of the gate, made the same way (11,480 triangles, raised lettering)
  { name: 'xmas_stop_lp', height: 3.2, glow: 0.7, gloss: 0.3, snow: 0.15, at: [[89, 23, 0, 0, 1]] },
  // Liberty in her Christmas hat, in the forecourt of the International Building, looking out over Fifth Avenue
  { name: 'xmas_liberty_hd', height: 19, glow: 0.8, at: [[80.5, 80, 0, 0, 1]] },
  // ---- Central Park, where the sleigh comes in: an ice palace on the Pond, bears on a floe beside it,
  // snowmen on the lawn by Fifth Avenue, and balloons riding over the trees either side of the way in
  { name: 'xmas_ice_castle_hd', height: 36, glow: 0.9, at: [[-72, 932, 0, 60, 1]] },
  { name: 'xmas_polar_bears_hd', height: 13, glow: 0.7, at: [[-116, 968, 0, 70, 1]] },
  { name: 'xmas_snowman_hd', height: 20, glow: 0.7, at: [[8, 905, 0, 110, 1], [-6, 889, 0, 80, 0.62], [20, 893, 0, 130, 0.45]] },
  { name: 'xmas_hot_air_balloon_hd', height: 34, floats: 1, glow: 0.8, at: [[-135, 1050, 120, 90, 1], [78, 1040, 150, 90, 0.85], [-190, 900, 95, 90, 0.9], [-30, 800, 70, 90, 0.7]] },
  // ---- Times Square: balloons over Broadway facing the way the sleigh comes, presents piled in Duffy
  // Square, and the ball on One Times Square
  { name: 'xmas_santa_balloon_hd', height: 30, floats: 1, glow: 0.6, at: [[-487, -320, 58, 90, 1]] },
  { name: 'xmas_penguin_balloon_hd', height: 26, floats: 1, glow: 0.6, at: [[-474, -470, 70, 90, 1]] },
  { name: 'xmas_gift_tower_hd', height: 26, glow: 0.6, gloss: 0.4, at: [[-503, -250, 0, 90, 1]] },
  { name: 'xmas_star_ball_hd', height: 24, glow: 1.0, gloss: 0.6, at: [[-456, -564, 91, 90, 1]] },
  // ---- the Empire State Building: a hat on its mast, and a wreath on each wide face
  { name: 'xmas_santa_hat_hd', height: 58, glow: 0.8, at: [[17, -1281, 389, 0, 1]] },
  { name: 'xmas_wreath_hd', height: 30, glow: 0.8, at: [[15, -1262, 285, 90, 1], [15, -1302, 285, 270, 1]] },
];
const floaters = [];
async function cityPieces(scene) {
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  const made = await Promise.all(PIECES.filter((piece) => piece.at.length).map(async (piece) => {
    let model;
    try {
      model = await prop(piece.name, piece);
    } catch (err) {
      console.info(`xmas: ${piece.name} is not there yet`);
      return null;
    }
    const mesh = new THREE.InstancedMesh(model.geo, carMaterial(model.map, piece.gloss ?? 0.2, piece.glow ?? 0.4, piece.snow ?? 0.3, model.bump), piece.at.length);
    mesh.frustumCulled = false;
    const seats = piece.at.map(([e, n, y, face, size]) => {
      // (front: how far the model itself is turned from facing +z)
      const a = ((face + (piece.front || 0)) * Math.PI) / 180, dx = E[0] * Math.cos(a) + N[0] * Math.sin(a), dz = E[1] * Math.cos(a) + N[1] * Math.sin(a);
      return { pos: new THREE.Vector3(...grid(e, n, y)), yaw: Math.atan2(dx, dz), size };
    });
    const seat = (i, lift = 0, sway = 0) => {
      const s = seats[i];
      mesh.setMatrixAt(i, m.compose(s.pos.clone().setY(s.pos.y + lift), q.setFromAxisAngle(up, s.yaw + sway), new THREE.Vector3(s.size, s.size, s.size)));
    };
    seats.forEach((_, i) => seat(i));
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
    placed.push({ model, node: mesh, role: piece.floats ? 'balloon' : 'prop' });
    if (piece.floats) floaters.push({ mesh, seat, count: seats.length, phase: floaters.length * 1.7 });
    return piece.name;
  }));
  return {
    names: made.filter(Boolean),
    update() {
      const t = env.uTime.value;
      for (const f of floaters) {
        for (let i = 0; i < f.count; i++) f.seat(i, Math.sin(t * 0.45 + f.phase + i) * 0.7, Math.sin(t * 0.3 + f.phase * 2 + i) * 0.07);
        f.mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------- lights in the street trees
// Every tree that stands in a street (not the ones in parks) is wound with warm white lights.
function streetTreeLights(scene, city, trees) {
  const green = city.areas.filter((a) => ['park', 'wood', 'grass', 'garden', 'pitch', 'play'].includes(a.k)).map((a) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < a.p.length; i += 2) {
      x0 = Math.min(x0, a.p[i]); x1 = Math.max(x1, a.p[i]);
      z0 = Math.min(z0, a.p[i + 1]); z1 = Math.max(z1, a.p[i + 1]);
    }
    return { p: a.p, x0, x1, z0, z1 };
  });
  const inside = (p, x, z) => {
    let hit = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit;
    }
    return hit;
  };
  // Index the green areas by northing so a tree needn't check every park in the city.
  const bands = new Map(), band = z => Math.floor(z / 64);
  for (const a of green) {
    for (let k = band(a.z0); k <= band(a.z1); k++) {
      if (!bands.has(k)) bands.set(k, []);
      bands.get(k).push(a);
    }
  }
  const data = city.trees, PER = 46, street = [];
  for (let i = 0; i < data.length / 3; i++) {
    const x = data[3 * i], z = data[3 * i + 1];
    if (bands.get(band(z))?.some((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1 && inside(a.p, x, z))) continue;
    if (data[3 * i + 2] > 0) street.push(i);
  }
  // Keep a seed for each tree, not an island's worth of vertices.
  // Skip the earlier trees' draws, so walking away and returning, or
  // exporting all the lights, gives the same winding and twinkle phase.
  const bulbsAt = (ids) => {
    const count = (ids ? ids.length : street.length) * PER;
    const places = new Float32Array(count * 3), colours = new Float32Array(count * 3);
    const seeds = ids && new Float32Array(count);
    const warm = [1.0, 0.74, 0.38], cool = [0.8, 0.9, 1.0];
    let cursor = 0;
    for (let row=0; row<count/PER; row++) {
      const index = ids ? ids[row] : row, i = street[index];
      const r = rnd(77 + Math.imul(index * (1 + 3 * (PER-8)), 0x6d2b79f5));
      if (seeds) {
        const twinkle = rnd(street.length * PER + 7 + Math.imul(index * PER, 0x6d2b79f5));
        for (let v=0; v<PER; v++) seeds[row * PER + v] = twinkle();
      }
      const x = data[3 * i], z = data[3 * i + 1];
      const h = (trees && trees.heights && trees.heights[i]) || 10 * (data[3 * i + 2] || 1);
      const tone = r() < 0.14 ? cool : warm;
      for (let k = 0; k < PER; k++) {
        if (k < 8) {
          // wound up the trunk
          const a = (k / 8) * 11 + i;
          places[cursor] = x + Math.cos(a) * 0.5;
          places[cursor + 1] = 0.5 + (k / 8) * h * 0.34;
          places[cursor + 2] = z + Math.sin(a) * 0.5;
        } else {
          // draped over the outside of the crown
          const a = r() * 6.283, v = r() * 1.7 - 0.7, s = Math.sqrt(Math.max(1 - v * v, 0)), out = 0.92 + 0.14 * r();
          places[cursor] = x + Math.cos(a) * s * h * 0.27 * out;
          places[cursor + 1] = h * 0.62 + v * h * 0.3 * out;
          places[cursor + 2] = z + Math.sin(a) * s * h * 0.27 * out;
        }
        colours.set(tone, cursor);
        cursor += 3;
      }
    }
    return {places, colours, seeds};
  };
  // Off-line exporters request this once. Never allocate it during play.
  Object.defineProperty(strings, 'street', {enumerable:true, configurable:true, get(){
    return {...bulbsAt(null), origin:[0,0,0], radius:.07};
  }});
  const cell=128, cells=new Map(), key=(x,z)=>x*4096+z;
  street.forEach((i,j)=>{
    const id=key(Math.floor(data[3*i]/cell),Math.floor(data[3*i+1]/cell));
    let ids=cells.get(id);
    if(!ids) cells.set(id,ids=[]);
    ids.push(j);
  });
  const lights = new THREE.Group(), nearby=new Map();
  lights.name='Holiday tree lights';
  const prototype = fairyLights(new Float32Array(0),new Float32Array(0),
    {size:.14,power:2,twinkle:.3,day:.05,reach:285});
  let cx=NaN,cz=NaN,high=false;
  lights.userData.focus = (pos) => {
    const x=Math.floor(pos.x/cell), z=Math.floor(pos.z/cell), far=pos.y>310;
    if(cx===x && cz===z && high===far) return;
    cx=x;cz=z;high=far;
    for(const [id,t] of nearby) {
      if(!far && Math.abs(x-t.x)<=4 && Math.abs(z-t.z)<=4) continue;
      lights.remove(t.node);
      t.node.geometry.dispose();
      nearby.delete(id);
    }
    if(far)return;
    for(let a=x-3;a<=x+3;a++)for(let b=z-3;b<=z+3;b++){
      const id=key(a,b);
      if(nearby.has(id)||!cells.has(id)) continue;
      const {places,colours,seeds}=bulbsAt(cells.get(id));
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(places,3));
      geometry.setAttribute('aColor',new THREE.BufferAttribute(colours,3));
      geometry.setAttribute('aSeed',new THREE.BufferAttribute(seeds,1));
      const node=new THREE.Points(geometry,prototype.material);
      node.onBeforeRender=prototype.onBeforeRender;
      node.renderOrder=20;
      lights.add(node);
      nearby.set(id,{x:a,z:b,node});
    }
  };
  scene.add(lights);
  return lights;
}

// ---------------------------------------------------------------- the sleigh
async function sleighRig(scene) {
  const S = 1.7; // a little larger than life, so the team reads against the towers
  const [sleigh, santa, deer] = await Promise.all([
    prop('xmas_sleigh_hd', { length: 4.6 * S, turn: Math.PI / 2 }),
    prop('xmas_santa_hd', { height: 2.05 * S }),
    prop('xmas_reindeer_hd', { height: 2.35 * S }),
  ]);
  const rig = new THREE.Group(); // forward is +z
  const glow = 0.62;
  const sleighMesh = new THREE.Mesh(sleigh.geo, carMaterial(sleigh.map, 0.35, glow, 0));
  rig.add(sleighMesh);
  placed.push({ model: sleigh, node: sleighMesh, role: 'rig' });
  const santaMesh = new THREE.Mesh(santa.geo, carMaterial(santa.map, 0.1, glow, 0));
  santaMesh.position.set(0, sleigh.size.y * 0.3, -sleigh.size.z * 0.06);
  rig.add(santaMesh);
  placed.push({ model: santa, node: santaMesh, role: 'rig' });

  // four pairs and a leader
  const rows = 4, gap = deer.size.z * 1.28, side = Math.max(deer.size.x * 0.62, 0.75 * S), first = sleigh.size.z * 0.5 + deer.size.z * 0.75;
  // The model stands still, so its legs are swung in the vertex shader: below the belly a leg reaches
  // forward or back, further towards the hoof, front and hind pairs against each other, and tucks up
  // as they pass under the body. uStride: belly height, where in the stride, reach.
  const deerMaterial = () => {
    const m = carMaterial(deer.map, 0.1, glow, 0);
    m.uniforms.uStride = { value: new THREE.Vector3(deer.size.y * 0.4, 0, deer.size.z * 0.2) };
    m.vertexShader = m.vertexShader
      .replace('varying vec3 vWorld', 'uniform vec3 uStride;\n      varying vec3 vWorld')
      .replace('vec3 p = position;', `vec3 p = position;
        float leg = clamp((uStride.x - p.y) / uStride.x, 0.0, 1.0);
        float fore = p.z > 0.0 ? 1.0 : -1.0, beat = sin(uStride.y);
        p.z += fore * beat * leg * leg * uStride.z;
        p.y += leg * (0.5 - 0.5 * beat) * uStride.z * 0.55;`);
    return m;
  };
  const team = [];
  for (let row = 0; row <= rows; row++) {
    for (const s of row === rows ? [0] : [-1, 1]) {
      const mesh = new THREE.Mesh(deer.geo, deerMaterial());
      const home = new THREE.Vector3(s * side, sleigh.size.y * 0.16, first + row * gap);
      mesh.position.copy(home);
      rig.add(mesh);
      team.push({ mesh, home, phase: row * 1.15 + (s > 0 ? 0.5 : 0) });
      placed.push({ model: deer, node: mesh, role: 'rig', stride: mesh.material.uniforms.uStride.value });
    }
  }
  const leader = team[team.length - 1];
  const lantern = flare([1.0, 0.72, 0.34], 1.5 * S, { rays: 0, power: 0.9 });
  const nose = flare([1.0, 0.12, 0.06], 2.6 * S, { rays: 0.5, power: 1.7 });
  nose.position.set(0, deer.size.y * 0.66, deer.size.z * 0.5);
  leader.mesh.add(nose);
  lamps.push({ node: nose, colour: [1.0, 0.1, 0.05], radius: 0.13 * S, power: 1, role: 'nose' }, { node: lantern, colour: [1.0, 0.7, 0.32], radius: 0.12 * S, power: 1, role: 'lantern' });
  lantern.position.set(sleigh.size.x * 0.42, sleigh.size.y * 0.72, sleigh.size.z * 0.4);
  rig.add(lantern);

  // traces from the sleigh to the leader, and a red rein on each side
  const trace = (x, y0, y1, z0, z1, material, thick = 0.035 * S) => {
    const len = Math.hypot(y1 - y0, z1 - z0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, len), material);
    bar.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
    bar.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
    rig.add(bar);
    bars.push({ node: bar, size: [thick, thick, len], colour: [0.117, 0.042, 0.013] });
  };
  const leather = solid(96, 58, 30, 0.1, glow * 0.8);
  const back = sleigh.size.y * 0.16 + deer.size.y * 0.6, lead = first + rows * gap;
  trace(0, sleigh.size.y * 0.42, back * 0.92, sleigh.size.z * 0.42, first - deer.size.z * 0.3, leather);
  trace(0, back * 0.92, back * 0.92, first - deer.size.z * 0.3, lead, leather);
  scene.add(rig);

  // --- the dust that falls from the runners: sparks born at the sleigh, drifting and dying behind it
  const N = 14000, born = new Float32Array(N).fill(-100), places = new Float32Array(N * 3), drift = new Float32Array(N * 3), seeds = new Float32Array(N);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage));
  dustGeometry.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3).setUsage(THREE.DynamicDrawUsage));
  dustGeometry.setAttribute('aBorn', new THREE.BufferAttribute(born, 1).setUsage(THREE.DynamicDrawUsage));
  dustGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1).setUsage(THREE.DynamicDrawUsage));
  const dustMaterial = new THREE.ShaderMaterial({
    uniforms: { ...env, uPx: { value: 450 }, uLife: { value: 3.4 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aDrift;
      attribute float aBorn, aSeed;
      uniform float uTime, uPx, uLife, uFogDensity, uNight;
      varying vec3 vColor;
      void main() {
        float age = uTime - aBorn, life = uLife * (0.45 + 0.55 * aSeed);
        float t = clamp(age / life, 0.0, 1.0);
        vec3 p = position + aDrift * age * (1.0 - 0.35 * t) + vec3(0.0, -1.5 * age * age * 0.5, 0.0);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 0.05);
        float size = (0.05 + 0.13 * pow(fract(aSeed * 7.3), 2.0)) * (1.0 - 0.6 * t);
        float px = size * projectionMatrix[1][1] * uPx / dist;
        float thin = min(px / 1.5, 1.0);
        gl_PointSize = clamp(px * 3.0, 2.4, 40.0);
        float alive = step(0.0, age) * step(age, life);
        float sparkle = 0.55 + 0.45 * sin(uTime * (9.0 + 14.0 * aSeed) + aSeed * 91.0);
        vec3 gold = mix(vec3(1.0, 0.93, 0.7), vec3(1.0, 0.6, 0.16), smoothstep(0.0, 0.7, t));
        float f = dist * uFogDensity;
        vColor = gold * (alive * pow(1.0 - t, 1.6) * sparkle * thin * thin * 2.4 * exp(-f * f) * mix(0.35, 1.0, uNight));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.3, d), halo = pow(max(1.0 - d, 0.0), 2.6);
        gl_FragColor = vec4(vColor * (core * 1.2 + halo * 0.4), 1.0);
      }`,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;
  dust.renderOrder = 22;
  dust.onBeforeRender = (renderer) => (dustMaterial.uniforms.uPx.value = pictureHeight(renderer) / 2);
  scene.add(dust);

  // --- flying
  const curve = new THREE.CatmullRomCurve3(CIRCUIT.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
  curve.arcLengthDivisions = 1200;
  const length = curve.getLength();
  const pos = new THREE.Vector3(), ahead = new THREE.Vector3(), tangent = new THREE.Vector3(), behind = new THREE.Vector3();
  const mat = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), roll = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, 1);
  const r = rnd(5), right = new THREE.Vector3(), spawnAt = new THREE.Vector3(), was = new THREE.Vector3();
  const toward = new THREE.Vector3(), facing = new THREE.Quaternion();
  let u = 0, cursor = 0, owed = 0, bank = 0, steered = false, rejoin = null;
  const wrap = (v) => ((v % 1) + 1) % 1;
  // the rig's place and attitude at u (0..1 round the circuit)
  function poseAt(at, out = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), tangent: new THREE.Vector3(), bank: 0 }) {
    curve.getPointAt(wrap(at), out.pos);
    curve.getTangentAt(wrap(at), out.tangent);
    curve.getTangentAt(wrap(at + 30 / length), ahead);
    curve.getTangentAt(wrap(at - 30 / length), behind);
    // lean into the turn, as far as the turn is tight
    out.bank = THREE.MathUtils.clamp((ahead.x * behind.z - ahead.z * behind.x) * 2.6, -0.6, 0.6);
    mat.lookAt(out.tangent, new THREE.Vector3(0, 0, 0), UP); // +z along the tangent
    out.quat.setFromRotationMatrix(mat).multiply(roll.setFromAxisAngle(FWD, out.bank));
    return out;
  }
  const now = poseAt(0);
  const api = {
    rig, dust, curve, length, speed: SPEED, team,
    reach: lead + deer.size.z * 0.5, // from the sleigh to the leader's nose
    get u() { return u; },
    set u(v) { u = wrap(v); },
    poseAt,
    // be at u after `seconds` of flying: stills and shots start the run-up from here
    arriveAt(at, seconds = 0) {
      steered = false;
      rejoin = null;
      u = wrap(at - (seconds * SPEED) / length);
      born.fill(-100);
      dustGeometry.attributes.aBorn.needsUpdate = true;
    },
    // A camera that flies with the sleigh: offset [to its right, above, behind] in metres, looking at a
    // point `lead` metres ahead of the sleigh (and `lift` above). Returns { pos: [x, y, z], quat: [...] }.
    chase(at, [side = 0, above = 4, back = 18] = [], { lead = 6, lift = 1.5 } = {}) {
      const p = poseAt(at);
      const flat = new THREE.Vector3(p.tangent.x, 0, p.tangent.z).normalize();
      right.crossVectors(flat, UP);
      const eye = p.pos.clone().addScaledVector(right, side).addScaledVector(UP, above).addScaledVector(p.tangent, -back);
      const target = p.pos.clone().addScaledVector(p.tangent, lead).addScaledVector(UP, lift);
      const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, target, UP));
      return { pos: eye.toArray(), quat: quat.toArray() };
    },
    // the dust as it is at this moment: [x, y, z, brightness 0..1, size m, its own random number] for every live spark
    dustNow() {
      const out = [], now = env.uTime.value;
      for (let i = 0; i < N; i++) {
        const age = now - born[i], life = 3.4 * (0.45 + 0.55 * seeds[i]);
        if (age < 0 || age > life) continue;
        const t = age / life, k = age * (1 - 0.35 * t), j = i * 3, f = (seeds[i] * 7.3) % 1;
        out.push(places[j] + drift[j] * k, places[j + 1] + drift[j + 1] * k - 0.75 * age * age, places[j + 2] + drift[j + 2] * k, Math.pow(1 - t, 1.6), (0.05 + 0.13 * f * f) * (1 - 0.6 * t), seeds[i]);
      }
      return out;
    },
    // The team gallops (each row a beat behind the one in front), wherever the rig is.
    gallop() {
      const t = env.uTime.value * 7.5;
      for (const d of team) {
        d.mesh.position.y = d.home.y + Math.sin(t + d.phase) * 0.17 * S;
        d.mesh.position.z = d.home.z + Math.cos(t + d.phase) * 0.1 * S;
        d.mesh.rotation.x = Math.sin(t + d.phase + 1.2) * 0.13;
        d.mesh.material.uniforms.uStride.value.y = t + d.phase;
      }
      sleighMesh.rotation.x = Math.sin(t * 0.25) * 0.025;
    },
    // New sparks for the last dt seconds, spread along the stretch flown since the last step (from `was` to the rig).
    trail(dt, was) {
      owed += dt * 2400;
      const n = Math.floor(owed);
      owed -= n;
      if (n <= 0) return;
      if (was.distanceToSquared(rig.position) > 60 * 60) return; // (it was moved, not flown: no trail across the city)
      right.set(1, 0, 0).applyQuaternion(rig.quaternion);
      tangent.set(0, 0, 1).applyQuaternion(rig.quaternion);
      for (let i = 0; i < n; i++) {
        const k = (i + r()) / n;
        spawnAt.lerpVectors(was, rig.position, k);
        const s = r() < 0.5 ? -1 : 1, j = cursor * 3;
        places[j] = spawnAt.x + right.x * s * sleigh.size.x * 0.4 + (r() - 0.5) * 0.8 - tangent.x * sleigh.size.z * 0.45;
        places[j + 1] = spawnAt.y + 0.15 + (r() - 0.5) * 0.5;
        places[j + 2] = spawnAt.z + right.z * s * sleigh.size.x * 0.4 + (r() - 0.5) * 0.8 - tangent.z * sleigh.size.z * 0.45;
        drift[j] = (r() - 0.5) * 2.4 + tangent.x * 5;
        drift[j + 1] = (r() - 0.5) * 2.0;
        drift[j + 2] = (r() - 0.5) * 2.4 + tangent.z * 5;
        born[cursor] = env.uTime.value - (1 - k) * dt;
        seeds[cursor] = r();
        cursor = (cursor + 1) % N;
      }
      for (const a of Object.values(dustGeometry.attributes)) a.needsUpdate = true;
    },
    // one spark of the same dust, anywhere: at (x, y, z), drifting off at (dx, dy, dz) m/s (the presents use it)
    spark(x, y, z, dx, dy, dz) {
      const j = cursor * 3;
      places[j] = x; places[j + 1] = y; places[j + 2] = z;
      drift[j] = dx; drift[j + 1] = dy; drift[j + 2] = dz;
      born[cursor] = env.uTime.value;
      seeds[cursor] = r();
      cursor = (cursor + 1) % N;
      for (const a of Object.values(dustGeometry.attributes)) a.needsUpdate = true;
    },
    // --- the player at the reins (player.js) ---
    // take(): the sleigh leaves its circuit and goes where fly() puts it; release(): it flies back to the
    // circuit, making for the nearest point of it. blocked(x, y, z): is that place inside something? Given
    // it, the sleigh goes up and over whatever stands in its way.
    get steered() { return steered; },
    get rejoining() { return !!rejoin; },
    take() {
      steered = true;
      rejoin = null;
    },
    // at: where the sleigh is; forward: unit vector the team heads along; lean: roll in radians
    fly(dt, at, forward, lean = 0) {
      was.copy(rig.position);
      rig.position.copy(at);
      mat.lookAt(forward, ahead.set(0, 0, 0), UP);
      rig.quaternion.setFromRotationMatrix(mat).multiply(roll.setFromAxisAngle(FWD, lean));
      api.gallop();
      if (dt > 0) api.trail(dt, was);
    },
    release(blocked = null) {
      if (!steered) return;
      steered = false;
      // nearest point of the circuit, and how far and how turned the rig is from it
      let best = Infinity;
      for (let i = 0; i < 600; i++) {
        const d = curve.getPointAt(i / 600, pos).distanceToSquared(rig.position);
        if (d < best) { best = d; u = i / 600; }
      }
      rejoin = { blocked, time: 0 };
    },
    update(dt) {
      if (steered) return; // (the player's fly() moves it)
      was.copy(rig.position);
      u = wrap(u + (dt * SPEED) / length);
      poseAt(u, now);
      bank += (now.bank - bank) * Math.min(1, dt * 3);
      if (!rejoin) {
        rig.position.copy(now.pos);
        rig.quaternion.copy(now.quat);
      } else {
        // Flying back to the circuit: straight for its place on it (which keeps moving), closing the gap at
        // up to 120 m/s. With a building in the way it goes up until the way is clear, slowly on if the
        // building is still some way off, not at all if it is right ahead.
        rejoin.time += dt;
        const p = rig.position, gap = toward.copy(now.pos).sub(p).length();
        if (gap > 1e-4) toward.multiplyScalar(1 / gap);
        let step = Math.min(gap, (SPEED + Math.min(120, Math.max(gap * 0.9, 20))) * dt);
        // (after 40 seconds it stops looking: better through a wall than never home)
        const solid = rejoin.time < 40 ? rejoin.blocked : null;
        if (solid && !solid(p.x, p.y, p.z)) {
          const hit = (d) => d < gap && solid(p.x + toward.x * d, p.y + toward.y * d, p.z + toward.z * d);
          let near = hit(step);
          for (let d = 6; d <= api.reach + 4 && !near; d += 6) near = hit(d);
          if (near || hit(api.reach + 20) || hit(api.reach + 40)) {
            const rise = 70 * dt;
            if (!solid(p.x, p.y + rise, p.z)) p.y += rise;
            // (while it climbs it only moves level, and not into what it is climbing)
            const along = near ? 0 : step * 0.35;
            if (along && !solid(p.x + toward.x * along, p.y, p.z + toward.z * along)) {
              p.x += toward.x * along;
              p.z += toward.z * along;
            }
            step = 0;
          }
        }
        p.addScaledVector(toward, step);
        // heading the way it goes, then, coming up to the circuit, the way the circuit runs
        if (gap > 30 && Math.abs(toward.y) < 0.92) facing.setFromRotationMatrix(mat.lookAt(toward, ahead.set(0, 0, 0), UP));
        else facing.copy(now.quat);
        rig.quaternion.slerp(facing, 1 - Math.exp(-dt * 3));
        if (gap - step < 0.05 && rig.quaternion.angleTo(now.quat) < 0.02) rejoin = null;
      }
      api.gallop();
      if (dt > 0) api.trail(dt, was);
    },
  };
  api.update(0);
  return api;
}

// The Channel Gardens' pools are drained for the winter: a drift of snow lies in each.
const POOLS = [[32.2, 0.3], [38.8, 0.45], [45.1, 0.3], [64.75, 0.45]];
function poolDrifts(scene) {
  const geometry = new THREE.SphereGeometry(1, 24, 12), material = solid(226, 232, 244, 0.05, 0.3), out = [];
  for (const [e, n] of POOLS) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.fromArray(grid(e, n, -0.08));
    mesh.rotation.y = -Math.atan2(E[1], E[0]);
    mesh.scale.set(3.4, 0.42, 1.75);
    scene.add(mesh);
    out.push(mesh);
  }
  return out;
}

// Where a piece stands: discs on the ground under its low part, [x, z, radius] in its own fitted
// coordinates. A piece on two feet with open ground between them (the arch) gets a disc for each.
function feet(geo) {
  const p = geo.attributes.position, top = Math.min(geo.boundingBox.max.y * 0.2, 2.0), low = [];
  for (let i = 0; i < p.count; i++) if (p.getY(i) < top) low.push([p.getX(i), p.getZ(i)]);
  if (!low.length) return [];
  // (something long and narrow, a train, gets a row of discs along it, not one great circle)
  const discs = (pts) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of pts) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const wide = x1 - x0, deep = z1 - z0, long = Math.max(wide, deep), short = Math.max(Math.min(wide, deep), 0.4);
    const n = long / short > 1.6 ? Math.ceil(long / short) : 1, r = n > 1 ? 0.55 * short : 0.5 * long, at = [];
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? (i + 0.5) / n : 0.5;
      at.push(wide >= deep ? [x0 + wide * k, (z0 + z1) / 2, r] : [(x0 + x1) / 2, z0 + deep * k, r]);
    }
    return { at, wide, deep };
  };
  const whole = discs(low), axis = whole.wide >= whole.deep ? 0 : 1, sorted = low.map((v) => v[axis]).sort((a, b) => a - b);
  let gap = 0, at = 0;
  for (let i = 1; i < sorted.length; i++) if (sorted[i] - sorted[i - 1] > gap) { gap = sorted[i] - sorted[i - 1]; at = (sorted[i] + sorted[i - 1]) / 2; }
  if (gap > 1.5 && gap > 0.15 * Math.max(whole.wide, whole.deep)) return [...discs(low.filter((v) => v[axis] < at)).at, ...discs(low.filter((v) => v[axis] >= at)).at];
  return whole.at;
}

// ---------------------------------------------------------------- all of it
// ---------------------------------------------------------------- delivering presents
// The game on the sleigh: chimneys stand lit on a dozen roofs round about, each under a beam of light.
// Fly close over one and let a present go: it finds its own way down the chimney. A present let go
// with no chimney in reach just falls, and costs time. All of them delivered before the time is up, the
// round is won (three stars for a fast one) and another begins; the time up, the round starts again.
const ROUND = 12, REACH = 80, CLOSE = 45; // chimneys a round; how far a present can find its way (m); a perfect drop
const LIMIT = 180, MISS = 5, STARS = [100, 140]; // seconds a round; a wasted present costs; three stars within, two within
const BEAM = 240;
async function giftRun(scene, sleigh) {
  const [chimney, gift] = await Promise.all([prop('xmas_chimney_roof', { height: 6.5 }), prop('xmas_gift_box_hd', { height: 3.2 })]);
  const chimneyMaterial = carMaterial(chimney.map, 0.1, 0.5, 0.45);
  const beamGeometry = new THREE.CylinderGeometry(4.6, 4.6, BEAM, 16, 1, true);
  beamGeometry.translate(0, BEAM / 2, 0);
  const beam = () =>
    new THREE.ShaderMaterial({
      uniforms: { uTime: env.uTime, uNight: env.uNight, uLevel: { value: 0 }, uSoftBase: { value: 0 }, uColour: { value: new THREE.Vector3(1, 0.78, 0.3) } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        varying float vH;
        varying vec3 vNormal, vView;
        void main() {
          vH = position.y / ${BEAM.toFixed(1)};
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalMatrix * normal;
          vView = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uNight, uLevel, uSoftBase;
        uniform vec3 uColour;
        varying float vH;
        varying vec3 vNormal, vView;
        void main() {
          // brightest through the middle of the column, fading up into the sky, with light running up it
          float through = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.5);
          float pulse = 0.72 + 0.28 * sin(uTime * 3.2 - vH * 26.0);
          float a = (0.3 + 0.9 * pow(1.0 - vH, 2.2)) * (1.0 - smoothstep(0.85, 1.0, vH)) * pulse * through;
          a *= mix(1.0, smoothstep(0.0, 0.025, vH), uSoftBase);
          gl_FragColor = vec4(uColour * (a * uLevel * mix(0.45, 1.0, uNight)), 1.0);
        }`,
    });
  // (a flat ring, 15 to 21 m out; uv.x runs from its inner edge to its outer)
  const ringGeometry = new THREE.RingGeometry(15, 21, 64, 1);
  ringGeometry.rotateX(-Math.PI / 2);
  {
    const at = ringGeometry.attributes.position, uv = ringGeometry.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setX(i, (Math.hypot(at.getX(i), at.getZ(i)) - 15) / 6);
  }
  // The model is a chimney on a piece of roof, and the stack stands to one side of it: the model is set down
  // with the stack's mouth (the middle of its topmost sixth), not the middle of the roof, over the place the
  // light stands on and the presents make for.
  const stack = (() => {
    const p = chimney.geo.attributes.position, from = chimney.size.y * (5 / 6);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < from) continue;
      x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i));
      z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i));
    }
    return [(x0 + x1) / 2, (z0 + z1) / 2];
  })();
  // every chimney of a round is made once and moved to its roof when the round begins
  const targets = [];
  for (let i = 0; i < ROUND; i++) {
    const group = new THREE.Group(), light = new THREE.Mesh(beamGeometry, beam());
    const glow = flare([1.0, 0.72, 0.3], 13, { rays: 0.6, power: 1.2 });
    glow.position.y = chimney.size.y + 0.6;
    light.position.y = chimney.size.y * 0.8;
    light.frustumCulled = false;
    light.renderOrder = 20;
    // a ring of light lying round it, for whoever looks down from above (the beam is thin end-on)
    const ring = new THREE.Mesh(ringGeometry, new THREE.ShaderMaterial({
      uniforms: { uTime: env.uTime, uNight: env.uNight, uLevel: light.material.uniforms.uLevel, uColour: light.material.uniforms.uColour, uPhase: { value: i * 0.7 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uPhase;
        varying float vAcross, vBeat;
        void main() {
          vBeat = fract(uTime * 0.55 + uPhase);
          vAcross = uv.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(0.55 + 0.9 * vBeat, 1.0, 0.55 + 0.9 * vBeat), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight, uLevel;
        uniform vec3 uColour;
        varying float vAcross, vBeat;
        void main() {
          float band = sin(vAcross * 3.14159);
          gl_FragColor = vec4(uColour * (band * band * (1.0 - vBeat) * 1.9 * uLevel * mix(0.45, 1.0, uNight)), 1.0);
        }`,
    }));
    ring.position.y = chimney.size.y + 1.5;
    ring.frustumCulled = false;
    ring.renderOrder = 20;
    const body = new THREE.Mesh(chimney.geo, chimneyMaterial);
    body.position.set(-stack[0], 0, -stack[1]);
    group.add(body, light, ring, glow);
    group.visible = false;
    scene.add(group);
    targets.push({ group, body, light, glow, x: 0, z: 0, top: 0, live: false, claimed: false, shown: 0, done: 0 });
  }
  // presents in the air: a few, used in turn
  const giftMaterial = carMaterial(gift.map, 0.2, 0.9, 0.5), flying = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(gift.geo, giftMaterial), glow = flare([1.0, 0.85, 0.45], 10, { rays: 0.5, power: 1.0 });
    glow.position.y = gift.size.y / 2;
    mesh.add(glow);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    flying.push({ mesh, busy: false, from: new THREE.Vector3(), bend: new THREE.Vector3(), to: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), t: 0, span: 1, target: null, close: false });
  }
  const r = rnd(77), v = new THREE.Vector3(), w = new THREE.Vector3();
  let side = 1, colliders = null, round = 0, running = false, delivered = 0, perfect = 0, missed = 0, clock = 0, wait = 0, cool = 0, won = null, lost = null, events = [];
  const mouth = (t) => t.top + chimney.size.y;
  // The ornament's origin is at its base. A capsule leaves the corners of the
  // bow free; the base and core still cannot go through roofs or scenery.
  const half = Math.min(gift.size.x, gift.size.z)*.44;
  function solid(x,y,z,k,target){
    const radius=half*k, top=y+gift.size.y*k;
    if (y<.06 || colliders.hit(x,z,y,top,radius) || colliders.tops?.hit(x,z,y,radius)) return true;
    const obstacle=colliders.contacts?.query(x,z,y,top,radius);
    // The mouth of the *chosen* chimney is the only intentional opening.
    return !!obstacle && (!target || obstacle.node!==target.body || y<mouth(target)-.51);
  }
  function freeArc(g) {
    const {from:a,bend:b,to:c}=g;
    const count=Math.ceil((a.distanceTo(b)+b.distanceTo(c))/.52);
    for(let i=1;i<count;i++){
      const t=i/count,u=1-t;
      if(solid(u*u*a.x+2*t*u*b.x+t*t*c.x, u*u*a.y+2*t*u*b.y+t*t*c.y,
        u*u*a.z+2*t*u*b.z+t*t*c.z,1-.45*t*t,g.target)) return false;
    }
    return true;
  }
  function safeToss(g) {
    if(freeArc(g)) return true;
    // When the normal throw crosses another roof, try a more vertical
    // approach. Preserve the same delivery time, target and scoring.
    const {from:a,bend:b,to:c}=g;
    for(const lift of [22,49,88]){
      b.lerpVectors(a,c,.68);b.y=Math.max(a.y,c.y)+lift;
      if(freeArc(g))return true;
    }
    return false;
  }
  function firstContact(a,b,scale) {
    const count=Math.max(1,Math.ceil(a.distanceTo(b)/.17));
    for(let i=1;i<=count;i++){
      w.lerpVectors(a,b,i/count);
      if(solid(w.x,w.y,w.z,scale,null)){
        b.lerpVectors(a,b,(i-1)/count);
        return true;
      }
    }
    return false;
  }
  // roofs for a round: flat where the chimney stands, between 18 and 190 m up, with open sky round them
  // at the height the sleigh comes by, and well apart from each other
  // how many of 12 points on a ring round (x, z) have a building standing higher than y
  const walled = (x, z, y, ring) => {
    let n = 0;
    for (let i = 0; i < 12; i++) if (colliders.hitPoint(x + Math.cos(i * 0.5236) * ring, z + Math.sin(i * 0.5236) * ring, y, y + 400)) n++;
    return n;
  };
  // the height of the roof at (x, z) if a chimney can stand there (and not within `apart` of those in `out`), else -1
  const fit = (x, z, out, apart) => {
    const top = colliders.floor(x, z, 1e5);
    if (top < 24 || top > 190) return -1;
    if ([[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, -3]].some(([dx, dz]) => colliders.floor(x + dx, z + dz, 1e5) !== top)) return -1;
    // nothing over the roof close by, and not at the bottom of a well of towers
    if (walled(x, z, top + 9, 14) || walled(x, z, top + 9, 30) || walled(x, z, top + 12, 50) > 1 || walled(x, z, top + 25, 90) > 4) return -1;
    if (out.some((t) => t && Math.hypot(t.x - x, t.z - z) < apart)) return -1;
    // (not on a landmark: its model is not the shape of the prisms the roof was read from)
    if (colliders.tops && colliders.tops.top(x, z) > 0) return -1;
    return top;
  };
  const choose = (centre, seed) => {
    const pick = rnd(seed), out = [];
    for (let tries = 0; tries < 30000 && out.length < ROUND; tries++) {
      const a = pick() * Math.PI * 2, d = 170 + Math.sqrt(pick()) * (tries < 12000 ? 950 : 1600);
      const x = centre.x + Math.cos(a) * d, z = centre.z + Math.sin(a) * d, top = fit(x, z, out, 170);
      if (top >= 0) out.push({ x, z, top, turn: pick() * Math.PI * 2 });
    }
    return out;
  };
  // the round as a tour of the sights: a roof near each of the tour's anchors (xmas-tour.js), in its order
  const chooseTour = (seed) => {
    const pick = rnd(seed), out = [];
    for (const [ax, az] of ANCHORS) {
      let roof = null; // (an anchor with no roof fit for a chimney near it keeps its place, empty)
      for (let tries = 0; tries < 2500 && !roof; tries++) {
        const a = pick() * Math.PI * 2, d = Math.sqrt(pick()) * (60 + tries * 0.12);
        const x = ax + Math.cos(a) * d, z = az + Math.sin(a) * d, top = fit(x, z, out, 150);
        if (top >= 0) roof = { x, z, top, turn: pick() * Math.PI * 2 };
      }
      out.push(roof);
    }
    return out;
  };
  // (`every`: only each so-many-th spark is shown, the others drawn from the dice all the same, so that a
  // thinner burst leaves everything after it as it was)
  const burst = (x, y, z, count, speed, lift, every = 1) => {
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, up = r(), s = speed * (0.35 + 0.65 * r());
      if (i % every) continue;
      sleigh.spark(x, y, z, Math.cos(a) * s * (1 - up * 0.6), lift * (0.3 + up), Math.sin(a) * s * (1 - up * 0.6));
    }
  };
  const api = {
    targets, reach: REACH,
    // Report the same launch point, mouth height and cooldown as drop().
    guidance(ride,t){
      const x=ride.pos.x-Math.sin(ride.yaw)*2,z=ride.pos.z+Math.cos(ride.yaw)*2;
      const distance=Math.hypot(x-t.x,z-t.z);
      return {distance,climb:Math.max(0,mouth(t)-4-ride.pos.y),pending:t.claimed||cool>0};
    },
    get running() { return running; },
    // the presents in the air: [{ mesh, busy, t, span, target }] (for a film's camera to follow one)
    get presents() { return flying; },
    // a new round of chimneys on the roofs round `centre` (the collision shapes of the city say where the roofs are)
    begin(city, centre) {
      colliders = city;
      // from the tree, the tour of the sights; from anywhere else, the roofs round about
      const touring = Math.hypot(centre.x - TREE.x, centre.z - TREE.z) < 900;
      const roofs = touring ? chooseTour(2026 + round * 7) : choose(centre, 2026 + round * 7);
      round++;
      targets.forEach((t, i) => {
        const roof = roofs[i];
        t.light.material.uniforms.uSoftBase.value = 0;
        t.live = !!roof;
        t.claimed = false;
        t.shown = t.done = 0;
        t.group.visible = !!roof;
        if (!roof) return;
        Object.assign(t, { x: roof.x, z: roof.z, top: roof.top });
        t.group.position.set(roof.x, roof.top, roof.z);
        t.group.rotation.y = roof.turn;
        t.light.material.uniforms.uColour.value.set(1, 0.78, 0.3);
      });
      colliders.contacts?.reseat();
      const count = roofs.filter(Boolean).length;
      running = count > 0;
      delivered = perfect = missed = clock = 0;
      won = lost = null;
      events.push({ type: 'begin', count, round, touring });
      return count;
    },
    get total() { return targets.filter((t) => t.group.visible).length; },
    // seconds given back (a ring flown through: xmas-tour.js)
    bonus(seconds) {
      if (running && !won && !lost) clock = Math.max(0, clock - seconds);
    },
    // the chimneys still waiting, for the map
    waiting() {
      return targets.filter((t) => t.live);
    },
    // the nearest chimney still waiting to (x, z): { target, distance } or null
    nearest(x, z) {
      let best = null, far = Infinity;
      for (const t of targets) {
        if (!t.live) continue;
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < far) { far = d; best = t; }
      }
      return best && { target: best, distance: far };
    },
    // Let a present go from the sleigh (ride: player.js). Returns 'sent' when a chimney was in reach,
    // 'dropped' when it just falls, null when the last one has only just left.
    drop(ride) {
      if (!running || lost || cool > 0) return null;
      const g = flying.find((f) => !f.busy);
      if (!g) return null;
      cool = 0.3;
      const sy = Math.sin(ride.yaw), cy = Math.cos(ride.yaw);
      g.from.set(ride.pos.x - sy * 2, ride.pos.y + 2, ride.pos.z + cy * 2);
      g.vel.set(sy * ride.speed, Math.sin(ride.pitch) * ride.speed, -cy * ride.speed);
      g.spin.set(r() * 5 - 2.5, r() * 6 - 3, r() * 5 - 2.5);
      g.t = 0;
      g.busy = true;
      g.target = null;
      let far = REACH;
      for (const t of targets) {
        if (!t.live || t.claimed || ride.pos.y < mouth(t) - 4) continue;
        const d = Math.hypot(t.x - g.from.x, t.z - g.from.z);
        if (d < far) { far = d; g.target = t; }
      }
      g.mesh.position.copy(g.from);
      g.mesh.rotation.set(0, ride.yaw, 0);
      g.mesh.scale.setScalar(1);
      g.mesh.visible = true;
      if (!g.target) return 'dropped';
      const t = g.target;
      t.claimed = true;
      g.close = far < CLOSE;
      g.to.set(t.x, mouth(t) - 0.5, t.z);
      g.span = THREE.MathUtils.clamp(g.from.distanceTo(g.to) / 75, 0.75, 1.9);
      // tossed up and out to one side (where whoever follows the sleigh can see it), keeping the sleigh's
      // speed for a moment, then down into the chimney from above
      side = -side;
      g.bend.copy(g.from).addScaledVector(g.vel, g.span * 0.45);
      g.bend.x += cy * side * 14;
      g.bend.z += sy * side * 14;
      g.bend.y += 20;
      if (!safeToss(g)) {
        t.claimed=false;
        g.target=null;
        return 'dropped';
      }
      return 'sent';
    },
    // dt seconds on; riding: is the player on the sleigh (the clock only runs then). Returns what happened:
    // [{ type: 'begin' | 'delivered' | 'missed' | 'won', ... }]
    update(dt, riding) {
      const out = events;
      events = [];
      cool = Math.max(0, cool - dt);
      if (running && riding && !won && !lost) {
        const before = clock;
        clock += dt;
        // the last ten seconds are counted out
        if (clock > LIMIT - 10 && clock < LIMIT && Math.floor(LIMIT - clock) !== Math.floor(LIMIT - before)) out.push({ type: 'tick', left: Math.ceil(LIMIT - clock) });
        if (clock >= LIMIT) {
          // time is up: the chimneys still waiting go dark, and the round begins again in a while
          clock = LIMIT;
          lost = { delivered, total: api.total };
          wait = 9;
          for (const t of targets) {
            if (!t.live) continue;
            t.live = false;
            t.light.material.uniforms.uColour.value.set(1, 0.25, 0.2);
          }
          for (const g of flying) if (g.busy && g.target) { g.target = null; g.vel.set(0, 0, 0); }
          out.push({ type: 'lost', ...lost });
        }
      }
      for (const t of targets) {
        if (!t.group.visible) continue;
        t.shown = Math.min(1, t.shown + dt * 1.5);
        if (!t.live) t.done += dt;
        // waiting: the beam; delivered: a flash of green, then only the warm mouth of the chimney
        const fade = t.live ? 1 : Math.max(0, 1 - t.done / 1.2);
        // (with a present on its way down the beam is turned low, so the present is seen all the way to the chimney)
        t.hush = t.live && t.claimed ? Math.min(1, (t.hush || 0) + dt * 6) : 0;
        // (the flash of green is kept under the level at which the picture's glow burns it out to white)
        t.light.material.uniforms.uLevel.value = t.unscaledLevel = t.shown * fade * (t.live ? 1 - 0.82 * t.hush : 0.45);
        t.light.visible = fade > 0;
        t.glow.material.uniforms.uPower.value = t.unscaledFlare = t.live ? 1.2 * (1 - 0.6 * t.hush) : 0.5 + 0.3 * fade;
      }
      for (const g of flying) {
        if (!g.busy) continue;
        g.t += dt;
        const p = g.mesh.position;
        v.copy(p);
        if (g.target) {
          const k = Math.min(g.t / g.span, 1), e = k * k * (3 - 2 * k) * 0.35 + k * 0.65, a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, c = e * e;
          p.set(a * g.from.x + b * g.bend.x + c * g.to.x, a * g.from.y + b * g.bend.y + c * g.to.y, a * g.from.z + b * g.bend.z + c * g.to.z);
          g.mesh.scale.setScalar(1 - 0.45 * k * k); // (it has to fit down the chimney)
          if (k >= 1) {
            const t = g.target;
            g.busy = g.mesh.visible = false;
            t.live = false;
            t.light.material.uniforms.uColour.value.set(0.35, 1, 0.45);
            delivered++;
            if (g.close) perfect++;
            burst(t.x, mouth(t), t.z, 260, 7, 9, 2); // (half of them: all 260 over one chimney burn out to a white blot)
            out.push({ type: 'delivered', perfect: g.close, delivered, x: t.x, y: mouth(t), z: t.z });
            if (!lost && !targets.some((it) => it.live)) {
              won = { seconds: clock, perfect, missed, count: delivered, stars: clock <= STARS[0] ? 3 : clock <= STARS[1] ? 2 : 1 };
              wait = 14;
              out.push({ type: 'won', ...won, x: t.x, y: mouth(t), z: t.z });
            }
            continue;
          }
        } else {
          // no chimney in reach: it falls, and is lost in the snow
          g.vel.y -= 24 * dt;
          g.vel.x *= Math.exp(-dt * 0.6);
          g.vel.z *= Math.exp(-dt * 0.6);
          p.addScaledVector(g.vel, dt);
          if (firstContact(v,p,g.mesh.scale.x) || g.t > 9) {
            g.busy = g.mesh.visible = false;
            burst(p.x, p.y + 0.6, p.z, 40, 3, 3);
            if (!won && !lost) {
              missed++;
              clock = Math.min(LIMIT - 0.01, clock + MISS);
              out.push({ type: 'missed', cost: MISS });
            }
            continue;
          }
        }
        g.mesh.rotation.x += g.spin.x * dt;
        g.mesh.rotation.y += g.spin.y * dt;
        g.mesh.rotation.z += g.spin.z * dt;
        // a thread of sparks behind it
        for (let n = Math.round(dt * 160 + r() - 0.5); n > 0; n--) {
          w.lerpVectors(v, p, r());
          sleigh.spark(w.x + r() - 0.5, w.y + gift.size.y / 2 + r() - 0.5, w.z + r() - 0.5, r() * 2 - 1, r() * 1.5, r() * 2 - 1);
        }
      }
      // the round won: after a while the next one, on the roofs round where the sleigh is by then
      if ((won || lost) && riding) {
        wait -= dt;
        if (wait <= 0) {
          if (lost) round--; // (the same round again)
          api.begin(colliders, sleigh.rig.position);
        }
      }
      return out;
    },
    // for the screen: how the round stands
    status() {
      return { running, round, delivered, total: api.total, seconds: clock, left: Math.max(0, LIMIT - clock), limit: LIMIT, perfect, missed, won, lost };
    },
  };
  return api;
}

export async function createXmas({ scene, city, trees, bridge = null }) {
  env.uSnow.value = 1;
  const near = snowfall({ count: 42000, box: 110, size: 0.062, fall: 2.3, alpha: 0.95, seed: 1 });
  const mid = snowfall({ count: 60000, box: 340, size: 0.17, fall: 2.8, alpha: 0.8, seed: 3 });
  const far = snowfall({ count: 70000, box: 1100, size: 0.55, fall: 3.2, alpha: 0.55, seed: 2 });
  scene.add(near, mid, far);
  // Door at floor level, yaw rotates local +Z out into the street.
  function shelter(door){
    for(const layer of [near,mid,far]){
      const {uShopFrame,uShopBounds}=layer.material.uniforms;
      if(!door){uShopBounds.value.set(0,0,0,0);continue;}
      const {x,y=0,z,yaw=0,width=7.2,height=4.2,depth=6}=door;
      uShopFrame.value.set(x,z,Math.cos(yaw),Math.sin(yaw));
      uShopBounds.value.set(y,y+height,width*.5,depth);
    }
  }
  const [tree, sleigh, pieces] = await Promise.all([rockefellerTree(scene), sleighRig(scene), cityPieces(scene)]);
  const treeLights = streetTreeLights(scene, city, trees);
  const drifts = poolDrifts(scene);
  const gifts = await giftRun(scene, sleigh);
  const tour = createTour({ scene, flare, spark: (...a) => sleigh.spark(...a), bridge });
  return {
    scenery: [...placed,...standing],
    drifts, props: new Map(placed.filter(p => p.role === "prop").map(p => [p.model.file, p.model])),
    tree, sleigh, pieces, treeLights, gifts, tour, snow: { near, mid, far, shelter },
    setSnow(v) {
      env.uSnow.value = v;
    },
    // The scene as it stands, for the offline renderer. With `fixed`, also what never moves (the strings
    // of lights), which is large and only needs writing once.
    exportScene({ fixed = false } = {}) {
      scene.updateMatrixWorld(true);
      const round = (a, d = 3) => Array.from(a, (v) => +v.toFixed(d));
      const m = new THREE.Matrix4(), c = new THREE.Color(), p = new THREE.Vector3();
      const models = [];
      for (const item of placed) {
        const base = { file: item.model.file, fit: item.model.fit, role: item.role };
        if (item.node.isInstancedMesh) {
          for (let i = 0; i < item.node.count; i++) {
            item.node.getMatrixAt(i, m);
            if (item.node.instanceColor) item.node.getColorAt(i, c);
            models.push({ ...base, matrix: m.premultiply(item.node.matrixWorld).toArray(), tint: item.node.instanceColor ? [c.r, c.g, c.b] : [1, 1, 1] });
          }
        } else models.push({ ...base, matrix: item.node.matrixWorld.toArray(), ...(item.stride ? { stride: item.stride.toArray() } : {}) });
      }
      const out = {
        snow: env.uSnow.value, time: env.uTime.value, models,
        lamps: lamps.map((l) => ({ role: l.role, pos: round(l.node.getWorldPosition(p).toArray()), colour: l.colour, radius: l.radius })),
        dust: round(sleigh.dustNow()),
        dustStride: 6,
        obstacles: this.obstacles(),
        drifts: drifts.map((d) => d.matrixWorld.toArray()),
        bars: bars.map((b) => ({ matrix: b.node.matrixWorld.toArray(), size: b.size, colour: b.colour })),
        sleigh: { pos: round(sleigh.rig.position.toArray()), quat: round(sleigh.rig.quaternion.toArray(), 5) },
      };
      if (fixed) {
        out.strings = Object.fromEntries(Object.entries(strings).map(([k, v]) => {
          // colours as an index into a short palette
          const palette = [], index = [];
          for (let i = 0; i < v.colours.length; i += 3) {
            const key = [v.colours[i], v.colours[i + 1], v.colours[i + 2]].map((x) => +x.toFixed(3)).join(',');
            let at = palette.indexOf(key);
            if (at < 0) at = palette.push(key) - 1;
            index.push(at);
          }
          return [k, { origin: v.origin, radius: v.radius, places: round(v.places, 2), palette: palette.map((t) => t.split(',').map(Number)), index }];
        }));
      }
      return out;
    },
    // What stands on the ground, for people on foot to walk round: [x, z, radius, ...] in the world
    // (pedestrians.js setObstacles; tools/bake-shots.mjs reads the same list from exportScene).
    obstacles() {
      scene.updateMatrixWorld(true);
      const m = new THREE.Matrix4(), v = new THREE.Vector3(), out = [];
      const add = (item, matrix) => {
        const scale = v.setFromMatrixScale(matrix).x;
        if (matrix.elements[13] > 2.5) return; // (hung on a wall, well over their heads)
        item.model.feet ??= feet(item.model.geo);
        for (const [x, z, r] of item.model.feet) {
          v.set(x, 0, z).applyMatrix4(matrix);
          out.push(+v.x.toFixed(2), +v.z.toFixed(2), +(r * scale + 0.35).toFixed(2));
        }
      };
      for (const item of [...placed.filter((it) => it.role === 'prop' || it.role === 'tree'), ...standing]) {
        if (item.node.isInstancedMesh) {
          for (let i = 0; i < item.node.count; i++) {
            item.node.getMatrixAt(i, m);
            add(item, m.premultiply(item.node.matrixWorld));
          }
        } else add(item, item.node.matrixWorld);
      }
      return out;
    },
    // What moves, as it stands now: one frame of a flight (recorder.js flightStep, tools/blender_xmas.py).
    // moving: the matrices of the models with role 'rig' or 'balloon', in exportScene's order.
    movingState() {
      scene.updateMatrixWorld(true);
      const round = (a, d = 3) => Array.from(a, (v) => +v.toFixed(d));
      const m = new THREE.Matrix4(), p = new THREE.Vector3(), moving = [], stride = [];
      for (const item of placed) {
        if (item.role !== 'rig' && item.role !== 'balloon') continue;
        if (item.node.isInstancedMesh) {
          for (let i = 0; i < item.node.count; i++) {
            item.node.getMatrixAt(i, m);
            moving.push(...round(m.premultiply(item.node.matrixWorld).elements, 4));
          }
        } else {
          moving.push(...round(item.node.matrixWorld.elements, 4));
          if (item.stride) stride.push(+item.stride.y.toFixed(3));
        }
      }
      return {
        time: +env.uTime.value.toFixed(4), moving, stride,
        bars: bars.flatMap((b) => round(b.node.matrixWorld.elements, 4)),
        lamps: lamps.filter((l) => l.role !== 'star').flatMap((l) => round(l.node.getWorldPosition(p).toArray())),
        dust: round(sleigh.dustNow(), 2),
      };
    },
    // Is one of the cars on show (PIECES, showpiece) within r metres of (x, z)? Then the nearest one, as { x, z }.
    showpieceNear(x, z, r) {
      let best = null, bd = r * r;
      for (const piece of PIECES) {
        if (!piece.showpiece) continue;
        for (const [e, n] of piece.at) {
          const [sx, , sz] = grid(e, n, 0), d = (sx - x) ** 2 + (sz - z) ** 2;
          if (d < bd) [bd, best] = [d, { x: sx, z: sz }];
        }
      }
      return best;
    },
    update(dt) {
      sleigh.update(dt);
      pieces.update();
    },
  };
}
