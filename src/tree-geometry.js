import * as THREE from 'three';

export const TREE_SPECIES = [
  { id: 'plane', share: 0.3, height: 12, width: 0.47, start: 0.29, habit: 0.05, curve: 1.08, lean: 0.044, trunk: 1.0, colour: [0.37, 0.49, 0.235] },
  { id: 'locust', share: 0.25, height: 10, width: 0.43, start: 0.32, habit: 0.15, curve: 1.38, lean: 0.06, trunk: 0.74, colour: [0.40, 0.52, 0.255] },
  { id: 'oak', share: 0.2, height: 11, width: 0.52, start: 0.24, habit: -0.045, curve: 1.65, lean: 0.06, trunk: 1.15, colour: [0.32, 0.45, 0.205] },
  { id: 'ginkgo', share: 0.12, height: 9.5, width: 0.31, start: 0.25, habit: 0.20, curve: 0.8, lean: 0.023, trunk: 0.77, colour: [0.45, 0.54, 0.255] },
  { id: 'elm', share: 0.13, height: 13, width: 0.49, start: 0.33, habit: -0.02, curve: 0.61, lean: 0.048, trunk: 0.93, colour: [0.34, 0.48, 0.23] },
];

export const AZIMUTHS = 8, ELEVATIONS = 4, TILE = 128;
export const SPRAY_TILE = 192, SPRAY_COLUMNS = 4;
export const IMPOSTOR_HEIGHT = 0.52, IMPOSTOR_RADIUS = 0.75;

export function treeRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let v = Math.imul(seed ^ (seed >>> 15), seed | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0);
const tau = Math.PI * 2;

function geometryWriter() {
  const p = [], n = [], uv = [], payload = [], anchor = [], index = [];
  return {
    get count() { return p.length / 3; },
    vertex(pos, normal, u, v, tile, shade, flex, root) {
      p.push(pos.x, pos.y, pos.z);
      n.push(normal.x, normal.y, normal.z);
      uv.push(u, v);
      payload.push(tile, shade, flex);
      anchor.push(root.x, root.y, root.z);
    },
    index,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('aSurface', new THREE.Float32BufferAttribute(payload, 3));
      g.setAttribute('aAnchor', new THREE.Float32BufferAttribute(anchor, 3));
      g.setIndex(index);
      return g;
    },
  };
}

// Tapered connected rings give the trunk and boughs curved profiles and continuous bark grain.
function branch(out, points, radii, sides, shade, height, trunk = false) {
  const first = out.count;
  let length = 0;
  for (let k = 0; k < points.length; k++) {
    const p = points[k];
    const tangent = trunk && !k ? up : points[Math.min(k + 1, points.length - 1)].clone().sub(points[Math.max(0, k - 1)]).normalize();
    const side = V(0, 0, 1).cross(tangent).normalize();
    const binormal = tangent.clone().cross(side);
    if (k) length += p.distanceTo(points[k - 1]);
    for (let j = 0; j <= sides; j++) {
      const phase = j / sides * tau;
      const n = side.clone().multiplyScalar(Math.cos(phase)).addScaledVector(binormal, Math.sin(phase));
      // Fluted root collar, disappearing into a rounder stem. A flat first
      // ring meets the tree grate, including when the upper trunk leans.
      const flute = Math.sin(phase * 5 + 0.24 * k);
      const root = trunk ? Math.max(0, 1 - p.y / (height * .095)) : 0;
      const r = radii[k] * (1 + .078 * Math.sin(phase * 3 + k * .72) + root * .129 * flute);
      out.vertex(p.clone().addScaledVector(n, r), n, j / sides, length * .68, -1,
        shade * (1 + .145 * root * flute), .36 * (p.y / height) ** 2, p);
      if (k && j) {
        const b = first + k * (sides + 1) + j, a = b - sides - 1;
        out.index.push(a - 1, a, b - 1, a, b, b - 1);
      }
    }
  }
}

function spray(out, p, direction, centre, half, aspect, tile, shade, roll, height) {
  const vertical = direction.clone().normalize();
  const side = vertical.clone().cross(up).normalize().applyAxisAngle(vertical, roll).multiplyScalar(half);
  vertical.multiplyScalar(half * aspect);
  const n = p.clone().sub(centre).normalize();
  const stem = p.clone().addScaledVector(vertical, -.69);
  const base = out.count;
  // Fold about the midrib, with the stalk still exactly on the
  // centreline at -.69. As a rider passes, a cluster seen edge-on
  // now retains the other half instead of vanishing at one angle.
  const fold = side.clone().cross(vertical).normalize();
  const sign = fold.y < 0 ? 1 : -1;
  const angle = .21 + .27 * (.5 + .5 * Math.sin(roll * 4.29));
  for (const [x, y] of [[-1, -1], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 1]]) {
    const bend = angle * (1 + .24 * x + .105 * y);
    const v = p.clone().addScaledVector(side, x * Math.cos(bend)).addScaledVector(vertical, y)
      .addScaledVector(fold, sign * Math.abs(x) * Math.sin(bend) * half);
    const normal = n.clone().addScaledVector(side, x * .39).addScaledVector(vertical, y * .27).normalize();
    out.vertex(v, normal, (x + 1) / 2, (y + 1) / 2, tile, shade,
      (.36 + .22 * (y + 1)) * (stem.y / height) ** 2, stem);
  }
  for (const i of [base, base + 2]) out.index.push(i, i + 2, i + 3, i, i + 3, i + 1);
  return stem;
}

// Fine, bent twigs taper to a single point. At this scale a twig needs
// a silhouette, not a tube. The shader turns its section towards the eye.
// The second texture coordinate stores the signed radius in metres.
function twig(out, start, bend, tip, radius, height) {
  const first = out.count;
  const tangent = tip.clone().sub(start).normalize();
  const point = (p, r) => out.vertex(p, tangent, 0, r, -2, .82, .36 * (p.y / height) ** 2, p);
  point(start, -radius); point(start, radius);
  point(bend, -.58 * radius); point(bend, .58 * radius);
  point(tip, 0);
  out.index.push(first, first+1, first+2, first+1, first+3, first+2, first+2, first+3, first+4);
}

// Shoots must attach to the actual linear segments of the bough, even
// where its original smooth growth curve bends sharply between nodes.
function joint(nodes, stops, u) {
  let i = 1;
  while (i < stops.length - 1 && stops[i] < u) i++;
  return nodes[i - 1].clone().lerp(nodes[i], (u - stops[i - 1]) / (stops[i] - stops[i - 1]));
}

// All tiers derive from these boughs. The additional near sprays are inside the mid crown and
// mostly visible from below, between its outer sprays.
export function treeGeometry(species) {
  const spec = TREE_SPECIES[species], rnd = treeRandom(23072 + species * 281);
  const H = spec.height, W = H * spec.width, core = geometryWriter(), detail = geometryWriter();
  const path = (y) => V(H * spec.lean * (Math.sin(y * 4.5) + y * y), H * y, H * spec.lean * (Math.cos(y * 5.1) - 1));
  const centre = path(0.56);
  const heights = [0, .018, .056, .125, spec.start - .046, spec.start, .47, .63, .79, .91];
  const trunk = heights.map(path);
  const girth = [.032, .026, .022, .020, .018, .0187, .013, .008, .004, .001].map(r => r * H * spec.trunk);
  branch(core, trunk, girth, 12, .92, H, true);
  const buds = treeRandom(797 + species * 613);

  const boughs = [13, 13, 13, 16, 12][species];
  const turn = rnd() * tau;
  for (let k = 0; k < boughs; k++) {
    const t = k / (boughs - 1);
    const az = turn + k * 2.39996 + (rnd() - 0.5) * 0.9;
    const dir = V(Math.cos(az), 0, Math.sin(az));
    const side = V(-dir.z, 0, dir.x);
    const crownBase = spec.start + Math.pow(t, species === 4 ? 1.9 : 1.2) * (0.70 - spec.start) + (rnd() - 0.5) * 0.06;
    const base = joint(trunk, heights, crownBase);
    const profile = Math.pow(Math.sin(Math.PI * (0.36 + t * 0.60)), species === 3 ? 1.15 : 0.76);
    const reach = W * profile * (0.56 + rnd() * 0.42);
    const rise = H * (0.18 + spec.habit * 0.42 + t * 0.075 + rnd() * 0.08);
    const bend = (rnd() - 0.5) * reach * 0.75;
    const kink = (rnd() - 0.5) * rise * 0.66;
    const at = (u) => base.clone().addScaledVector(dir, reach * u).addScaledVector(side, bend * Math.sin(u * 4.4) * u)
      .addScaledVector(up, rise * Math.pow(u, spec.curve) + kink * Math.sin(u * Math.PI));
    const radius = H * (0.011 - 0.006 * t) * (0.66 + 0.70 * rnd()) * spec.trunk;
    const stops = [0, .17, .41, .73, 1], spine = stops.map(at);
    branch(core, spine, [1.22, .78, .61, .32, .032].map(n => radius * n), 5, .77 + rnd() * .22, H);

    for (let j = 0; j < 5; j++) {
      const s = 0.4 + j * 0.138, start = joint(spine, stops, s);
      const sign = j % 2 ? 1 : -1;
      const spread = H * (0.086 + rnd() * 0.061) * (1 - 0.28 * t);
      const shoot = dir.clone().multiplyScalar(0.27 + rnd() * 0.44)
        .addScaledVector(side, sign * (0.42 + rnd() * 0.6))
        .addScaledVector(up, 0.32 + rnd() * 0.59).normalize();
      const tip = start.clone().addScaledVector(shoot, spread);
      tip.y = Math.min(tip.y, H * (0.88 + rnd() * 0.065));
      const knee = start.clone().lerp(tip, .53).addScaledVector(side, (.5 - buds()) * spread * .23);
      knee.y -= spread * .068;
      const rootSize = Math.min(radius * .33, .036);
      // These twigs join the near sprays at their stalk, not through the
      // centre of each cluster. Smaller branches are exposed in late fall.
      twig(detail, start, knee, tip, rootSize, H);
      const fork = (stem, u) => {
        const root = joint([start,knee,tip], [0,.53,1], u);
        const elbow = root.clone().lerp(stem, .57).addScaledVector(dir, spread * (buds() - .5) * .204);
        elbow.y -= spread * .032;
        twig(detail, root, elbow, stem, .012 + .005 * buds(), H);
        if (buds() < .49) {
          const bud = elbow.clone().addScaledVector(shoot, .18 + .33 * buds())
            .addScaledVector(side, (buds()-.5) * .82);
          bud.y += .07 + .35 * buds();
          const mid = elbow.clone().lerp(bud, .55).addScaledVector(dir, .073);
          twig(detail, elbow, mid, bud, .008, H);
        }
      };
      for (let l = 0; l < 3; l++) {
        const where = start.clone().lerp(tip, .41 + .29 * l);
        where.addScaledVector(side, (rnd() - 0.5) * H * 0.11);
        where.y += (rnd() - 0.54) * H * 0.105;
        where.addScaledVector(dir, (rnd() - 0.45) * H * 0.09);
        const along = shoot.clone().addScaledVector(side, rnd() - 0.5).addScaledVector(up, (rnd() - 0.65) * 1.4);
        const half = H * (0.071 + rnd() * 0.035) * (species === 1 ? 0.90 : 1);
        const shade = (0.76 + rnd() * 0.33) * (0.91 + 0.09 * s);
        const stalk = spray(core, where, along, centre, half, 0.76 + rnd() * 0.22, Math.floor(rnd() * 4), shade, rnd() * tau, H);
        fork(stalk, .11 + .28 * l);
      }
      const inner = start.clone().addScaledVector(shoot, 0.46 * spread).addScaledVector(up, -H * 0.035);
      const stalk = spray(detail, inner, shoot, centre, H * (0.040 + rnd() * 0.020), 0.9, Math.floor(rnd() * 4), 0.75 + rnd() * 0.16, rnd() * tau, H);
      fork(stalk, .14);
    }
  }
  return { core: core.geometry(), detail: detail.geometry() };
}
