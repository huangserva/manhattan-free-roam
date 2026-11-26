// Rebuild the two game atlases from the same treeGeometry() the browser instantiates.
// Usage: node tools/tree-bake.mjs
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import {
  treeGeometry, treeRandom, TREE_SPECIES, AZIMUTHS, ELEVATIONS, TILE,
  SPRAY_TILE, SPRAY_COLUMNS, IMPOSTOR_HEIGHT, IMPOSTOR_RADIUS,
} from '../src/tree-geometry.js';

const output = new URL('../public/models/trees/', import.meta.url);
const gray = (value) => 'rgb(' + [value, value, value].join(',') + ')';
const F = (n) => Number(n.toFixed(2));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Leaf silhouettes in units of the leaf length, with the petiole at the origin.
const leaves = [
  'M0 0 Q-13 -2 -14 -16 L-38 -16 -31 -27 -44 -52 -24 -48 -14 -55 -10 -81 -5 -75 0 -100 9 -76 16 -79 18 -56 35 -55 45 -57 35 -35 39 -21 19 -20 Q16 -5 0 0Z',
  'M0 0 C-28 -6 -46 -32 -35 -57 C-28 -75 -5 -88 10 -100 C26 -77 41 -48 30 -25 C23 -12 12 -5 0 0Z',
  'M0 0 Q-15 -4 -16 -17 Q-39 -15 -40 -30 Q-45 -42 -29 -47 Q-56 -60 -33 -69 Q-28 -72 -20 -69 Q-31 -83 -17 -88 L-10 -90 Q-9 -101 2 -100 Q13 -99 14 -88 Q37 -85 25 -68 Q49 -71 40 -53 L30 -47 Q48 -43 34 -30 L17 -25 Q24 -12 0 0Z',
  'M0 0 Q-9 -20 -25 -29 L-52 -58 Q-60 -68 -54 -81 Q-42 -93 -24 -97 Q-11 -104 -2 -93 Q10 -100 26 -96 Q52 -90 58 -78 Q66 -64 37 -42 Q16 -27 0 0Z',
  'M0 0 L-13 -9 -22 -10 -20 -16 -28 -23 -24 -27 -33 -34 -27 -38 -35 -46 -29 -49 -34 -56 -28 -59 -30 -66 -23 -68 -24 -74 -17 -75 -17 -82 -10 -81 1 -96 10 -90 14 -81 19 -80 19 -73 25 -70 24 -63 31 -57 27 -53 34 -45 29 -42 31 -35 24 -32 26 -26 18 -22 19 -16 11 -13 Q6 -4 0 0Z',
];

function spraySvg(species, tile) {
  const rnd = treeRandom(889 + species * 562 + tile * 903);
  const shapes = [], stems = [];
  function leaf(x, y, length, angle, squish = 1) {
    const value = Math.round(135 + rnd() * 97), edge = gray(Math.round(value * 0.82));
    shapes.push(`<g transform="translate(${F(x)} ${F(y)}) rotate(${F(angle)}) scale(${F(length * squish / 100)} ${F(length / 100)})">
      <path d="${leaves[species]}" fill="${gray(value)}" stroke="${edge}" stroke-width="1.5"/>
      <path d="M0 0Q-8 -47 2 -93L11 -64Q0 -26 0 0" fill="${gray(Math.round(value * 1.09))}" opacity=".53"/>
      <path d="M0 1Q-6 -46 2 -91 M-3 -22L-19 -35M-4 -36L-25 -48M-4 -52L-22 -66M0 -26L22 -42M-2 -47L22 -64M-2 -66L12 -78"
        fill="none" stroke="${gray(Math.round(value * 1.20))}" stroke-width="1.8" opacity=".59"/></g>`);
  }
  // Several stems converge near the lower edge. Angle, foreshortening and stagger are independent.
  for (const [endX, endY] of [[41, 97], [71, 49], [109, 41], [153, 57], [163, 116], [131, 114]]) {
    const x0 = 94 + (rnd() - 0.5) * 21, y0 = 164 + rnd() * 14;
    const x1 = endX + (rnd() - 0.5) * 24, y1 = endY + (rnd() - 0.5) * 20;
    const angle = Math.atan2(x1 - x0, y0 - y1) * 180 / Math.PI;
    stems.push(`<path d="M${F(x0)} ${F(y0)}L${F(x1)} ${F(y1)}" stroke="#969696" stroke-width="1.55" fill="none"/>`);
    for (let n = 0; n < 12; n++) {
      const t = 0.18 + n * 0.069 + rnd() * 0.032;
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const d = (n % 2 ? -1 : 1) * (32 + rnd() * 64);
      const len = (species === 1 ? 0.69 : 1) * (15 + rnd() * 17) * (1.2 - t * 0.28);
      if (species === 1) {
        // Honey locust has compound leaves, with pairs of small leaflets on each rachis.
        const a = (angle + d) * Math.PI / 180;
        stems.push(`<path d="M${F(x)} ${F(y)}l${F(Math.sin(a) * len)} ${F(-Math.cos(a) * len)}" stroke="#a9a9a9" stroke-width="1"/>`);
        for (let f = 0.22; f < 1; f += 0.16)
          for (const sign of [-1, 1]) leaf(x + Math.sin(a) * len * f, y - Math.cos(a) * len * f,
            (9 + rnd() * 4) * (1.06 - f * 0.3), angle + d + sign * (40 + rnd() * 16), 0.75);
      } else {
        leaf(x, y, len, angle + d, 0.56 + rnd() * 0.42);
      }
    }
    leaf(x1, y1, 24 + rnd() * 10, angle, 0.80);
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SPRAY_TILE}" height="${SPRAY_TILE}" viewBox="-7 -5 206 204">${stems.join('')}${shapes.join('')}</svg>`);
}

// Copy the nearest colour and normal into transparent texels so filtering doesn't pull black
// (or an invalid normal) into silhouettes. Do this per tile to keep adjacent views independent.
function bleed(data, size, radius, defaults) {
  const near = new Int32Array(size * size).fill(-1);
  for (let i = 0; i < near.length; i++) if (data[i * 4 + 3] > 0) near[i] = i;
  for (let pass = 0; pass < radius; pass++) {
    const prev = near.slice();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (prev[i] >= 0) continue;
      near[i] = Math.max(x ? prev[i - 1] : -1, y ? prev[i - size] : -1,
        x < size - 1 ? prev[i + 1] : -1, y < size - 1 ? prev[i + size] : -1);
    }
  }
  for (let i = 0; i < near.length; i++) if (!data[i * 4 + 3]) {
    const k = near[i] * 4;
    data.set(k < 0 ? defaults : data.subarray(k, k + 3), i * 4);
  }
}

const png = (data, width, height, name) =>
  sharp(data, { raw: { width, height, channels: 4 } }).png({ compressionLevel: 9 }).toFile(fileURLToPath(new URL(name, output)));

function paste(atlas, width, tile, size, col, row) {
  for (let y = 0; y < size; y++)
    atlas.set(tile.subarray(y * size * 4, (y + 1) * size * 4), 4 * ((row * size + y) * width + col * size));
}

const sprayWidth = SPRAY_TILE * SPRAY_COLUMNS;
const sprays = Buffer.alloc(sprayWidth * SPRAY_TILE * TREE_SPECIES.length * 4);
const sprayImages = [];
for (let s = 0; s < TREE_SPECIES.length; s++) {
  const row = [];
  for (let t = 0; t < SPRAY_COLUMNS; t++) {
    const tile = await sharp(spraySvg(s, t)).ensureAlpha().raw().toBuffer();
    bleed(tile, SPRAY_TILE, 7, [168, 168, 168]);
    paste(sprays, sprayWidth, tile, SPRAY_TILE, t, s);
    row.push(tile);
  }
  sprayImages.push(row);
}

function bakeView(geo, species, az, elev) {
  const size = TILE * 2, spec = TREE_SPECIES[species], extent = spec.height * IMPOSTOR_RADIUS;
  const p = geo.attributes.position.array, uv = geo.attributes.uv.array;
  const n = geo.attributes.normal.array, surface = geo.attributes.aSurface.array, ix = geo.index.array;
  const rgb = new Uint8Array(size * size * 4), depth = new Float32Array(size * size).fill(-Infinity);
  const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
  const eye = new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev));
  const up = new THREE.Vector3().crossVectors(eye, right);
  const verts = [];
  for (let i = 0; i < p.length; i += 3) {
    const v = new THREE.Vector3(p[i], p[i + 1] - spec.height * IMPOSTOR_HEIGHT, p[i + 2]);
    verts.push([(v.dot(right) / extent + 1) * size / 2, (1 - v.dot(up) / extent) * size / 2, v.dot(eye)]);
  }

  for (let i = 0; i < ix.length; i += 3) {
    const ia = ix[i], ib = ix[i + 1], ic = ix[i + 2];
    const a = verts[ia], b = verts[ib], c = verts[ic];
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 0.001) continue;
    const bark = surface[ia * 3] < 0, map = bark ? null : sprayImages[species][surface[ia * 3]];
    const loX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), hiX = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const loY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), hiY = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = loY; y <= hiY; y++) for (let x = loX; x <= hiX; x++) {
      const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1];
      const u = ((b[1] - c[1]) * dx + (c[0] - b[0]) * dy) / den;
      const v = ((c[1] - a[1]) * dx + (a[0] - c[0]) * dy) / den;
      const w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) continue;
      const at = y * size + x, z = a[2] * u + b[2] * v + c[2] * w;
      if (z <= depth[at]) continue;
      let luminance = 43 * surface[ia * 3 + 1];
      if (map) {
        const sx = clamp(Math.floor(SPRAY_TILE * (u * uv[ia * 2] + v * uv[ib * 2] + w * uv[ic * 2])), 0, SPRAY_TILE - 1);
        const sy = clamp(Math.floor(SPRAY_TILE * (1 - (u * uv[ia * 2 + 1] + v * uv[ib * 2 + 1] + w * uv[ic * 2 + 1]))), 0, SPRAY_TILE - 1);
        const m = (sy * SPRAY_TILE + sx) * 4;
        if (map[m + 3] < 112) continue;
        luminance = clamp((0.62 + 0.57 * map[m] / 255) * surface[ia * 3 + 1] * 143, 81, 240);
      }
      let nx = u * n[ia * 3] + v * n[ib * 3] + w * n[ic * 3];
      let ny = u * n[ia * 3 + 1] + v * n[ib * 3 + 1] + w * n[ic * 3 + 1];
      const nz = u * n[ia * 3 + 2] + v * n[ib * 3 + 2] + w * n[ic * 3 + 2];
      const len = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1;
      nx /= len;
      ny /= len;
      const ex = nz < 0 ? (1 - Math.abs(ny)) * Math.sign(nx || 1) : nx;
      const ey = nz < 0 ? (1 - Math.abs(nx)) * Math.sign(ny || 1) : ny;
      rgb.set([luminance, 127.5 + 127.5 * ex, 127.5 + 127.5 * ey, 255], at * 4);
      depth[at] = z;
    }
  }
  const tile = new Uint8Array(TILE * TILE * 4);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const start = (y * 2 * size + x * 2) * 4, at = (y * TILE + x) * 4;
    const samples = [start, start + 4, start + size * 4, start + size * 4 + 4].filter((i) => rgb[i + 3]);
    const cover = samples.length;
    if (!cover) continue;
    // Pick the normal of a covered sample. Averaging octahedral coordinates across a fold is invalid.
    const near = samples.reduce((best, i) => depth[i / 4] > depth[best / 4] ? i : best);
    tile.set([rgb[near], rgb[near + 1], rgb[near + 2], cover * 63 + 3], at);
  }
  bleed(tile, TILE, 8, [135, 128, 128]);
  return tile;
}

const width = TILE * AZIMUTHS, height = TILE * ELEVATIONS * TREE_SPECIES.length;
const impostors = Buffer.alloc(width * height * 4);
for (let s = 0; s < TREE_SPECIES.length; s++) {
  const { core, detail } = treeGeometry(s);
  for (let e = 0; e < ELEVATIONS; e++) for (let a = 0; a < AZIMUTHS; a++) {
    const tile = bakeView(core, s, a * 2 * Math.PI / AZIMUTHS, e * Math.PI / (2 * (ELEVATIONS - 1)));
    paste(impostors, width, tile, TILE, a, s * ELEVATIONS + e);
  }
  console.log(`${TREE_SPECIES[s].id}: ${core.index.count / 3} core, ${detail.index.count / 3} detail triangles`);
}
await mkdir(output, { recursive: true });
await Promise.all([
  png(sprays, sprayWidth, SPRAY_TILE * TREE_SPECIES.length, 'tree-sprays.png'),
  png(impostors, width, height, 'tree-impostors.png'),
]);
