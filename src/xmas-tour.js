// The sleigh's round as a tour of Manhattan's sights. Golden rings hang in the air along a way that
// goes up Fifth Avenue, low over the snow of Central Park, along the top of the Queensboro Bridge, past
// the crowns of the Chrysler and the Empire State Building and down the canyon of Times Square. Flying
// through a ring sets off fireworks, gives the team a kick of speed and takes seconds off the clock; the
// first ring over the bridge switches on its lights, which run along the steelwork ahead of the sleigh.
//
// Nothing here knows about presents: xmas.js puts the round's chimneys along the same way (ANCHORS) and
// main.js turns what update() returns into sound and words. Everything is a function of the game's own
// time (env.uTime), so a capture stepped frame by frame shows the same thing every time.
import { L } from './lang.js';
import * as THREE from 'three';
import { env } from './shaders.js';

const N = [0.4848, -0.8746]; // the way the avenues run uptown
const FIFTH = [538.6, -163.5]; // a point on Fifth Avenue's middle line, at the Channel Gardens
const SEVENTH = [-242.9, 40.8]; // on Seventh Avenue, at 42nd Street
// a ring over an avenue, t metres uptown of `from`, flown through uptown
const over = (from, t, y, radius) => [from[0] + N[0] * t, y, from[1] + N[1] * t, 29, radius];

// The sights, in the order of the tour. A ring: [x, height of its middle, z, the bearing it is flown
// through on (degrees clockwise from north), its radius]. The bridge's rings are placed from its own
// steelwork (bridgeRings below).
export const SIGHTS = [
  // (the teddy bear balloon floats at 32 to 57 m just short of this ring: the ring hangs clear above its head)
  { id: 'fifth', name: L('第五大道', 'Fifth Avenue'), rings: [over(FIFTH, 480, 78, 15)] },
  { id: 'park', name: L('中央公园', 'Central Park'), rings: [[809, 34, -1064, 335, 16], [690, 38, -1380, 345, 16], [764, 27, -1682, 20, 16]] },
  { id: 'bridge', name: L('皇后区大桥', 'Queensboro Bridge'), rings: [] },
  { id: 'chrysler', name: L('克莱斯勒大厦', 'Chrysler Building'), rings: [[757, 292, 606, 250, 16]] },
  { id: 'empire', name: L('帝国大厦', 'Empire State Building'), rings: [[-118, 408, 946, 250, 16]] },
  { id: 'times', name: L('时代广场', 'Times Square'), rings: [over(SEVENTH, 145, 44, 14)] },
];
// Where the round's chimneys are looked for, in the order of the tour: [x, z] (xmas.js takes the nearest
// roof fit for one within a few blocks of each).
export const ANCHORS = [
  [650, -330], [900, -830], [1000, -1480], [1080, -1250], [1250, -950], [1435, -644],
  [1500, 150], [1300, 480], [-330, 640], [-420, 150], [-60, -250], [250, -330],
];
// The whole way, for whoever flies it by itself (tools/capture/tour.page.js): r = a ring (its place in
// createTour().rings), c = a chimney (its place in ANCHORS)
export const ROUTE = 'c0 r0 c1 r1 r2 r3 c2 c3 c4 c5 r4 r5 r6 r7 c6 c7 r8 r9 c8 c9 r10 c10 c11'.split(' ');

const BONUS = 4; // seconds a ring takes off the clock
const KICK = 55; // and the speed it gives the team (m/s), which wears off by itself
const SHELLS = 48, STARS = 300; // fireworks: how many bursts can be in the air at once, and sparks a burst
const COLOURS = [[1.0, 0.78, 0.3], [1.0, 0.25, 0.2], [0.3, 1.0, 0.45], [1.0, 0.95, 0.85], [0.45, 0.7, 1.0], [1.0, 0.45, 0.85]];

const size = new THREE.Vector2();
const pictureHeight = (renderer) => renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y;
const rnd = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// ---------------------------------------------------------------- fireworks
// Every spark is drawn from where and when its burst went off: nothing is moved from frame to frame.
function fireworks(scene) {
  const count = SHELLS * STARS;
  const from = new Float32Array(count * 3), vel = new Float32Array(count * 3), hues = new Float32Array(count * 3);
  const born = new Float32Array(count * 2).fill(-1e4); // (when, how long it lasts)
  const geometry = new THREE.BufferGeometry();
  const attributes = { position: [from, 3], aVel: [vel, 3], aColor: [hues, 3], aBorn: [born, 2] };
  for (const [name, [array, n]] of Object.entries(attributes)) {
    const a = new THREE.BufferAttribute(array, n);
    a.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute(name, a);
  }
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: env.uTime, uFogDensity: env.uFogDensity, uPx: { value: 450 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aVel, aColor;
      attribute vec2 aBorn;
      uniform float uTime, uPx, uFogDensity;
      varying vec3 vColor;
      void main() {
        float age = uTime - aBorn.x, k = clamp(age / aBorn.y, 0.0, 1.0);
        // thrown out fast and held back by the air, then sinking
        vec3 at = position + aVel * (1.0 - exp(-1.5 * age)) / 1.5 + vec3(0.0, -3.2 * age * age, 0.0);
        vec4 mv = modelViewMatrix * vec4(at, 1.0);
        float dist = max(-mv.z, 0.05), px = 1.5 * projectionMatrix[1][1] * uPx / dist;
        float alive = step(0.0, age) * step(age, aBorn.y);
        float glitter = 0.7 + 0.3 * sin(uTime * 31.0 + position.x * 7.0 + aVel.y * 3.0);
        float f = dist * uFogDensity * 0.5;
        gl_PointSize = clamp(px * 3.2, 3.4, 40.0);
        vColor = aColor * (alive * (1.0 - k * k) * (1.0 + 2.2 * exp(-age * 5.0)) * glitter * max(min(px / 1.6, 1.0), 0.6) * exp(-f * f) * 2.4);
        gl_Position = alive > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.34, d), halo = pow(max(1.0 - d, 0.0), 2.4);
        gl_FragColor = vec4(vColor * (core * 1.25 + halo * 0.42), 1.0);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 21;
  points.onBeforeRender = (renderer) => (material.uniforms.uPx.value = pictureHeight(renderer) / 2);
  scene.add(points);
  const r = rnd(2026);
  let shell = 0;
  // a burst at (x, y, z), `at` seconds from now: a ball of sparks `reach` metres across (roughly), with the
  // trail of the shell that climbed there
  const burst = (x, y, z, { colour = COLOURS[0], reach = 60, at = 0, last = 3.2, tail = 70 } = {}) => {
    const first = (shell++ % SHELLS) * STARS, when = env.uTime.value + at, speed = reach * 1.5;
    const second = COLOURS[Math.floor(r() * COLOURS.length)];
    for (let i = 0; i < STARS; i++) {
      const j = first + i, trail = i < 22 && tail > 0;
      // (evenly over a sphere, a little ragged; one in five in a second colour)
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), v = trail ? 0 : speed * (0.82 + 0.18 * r());
      const c = !trail && i % 5 === 0 ? second : colour;
      from.set([x, trail ? y - tail * (1 - i / 22) : y, z], j * 3);
      vel.set([s * Math.cos(a) * v, trail ? 6 : u * v, s * Math.sin(a) * v], j * 3);
      hues.set(trail ? [1, 0.8, 0.5] : c, j * 3);
      born.set(trail ? [when - 0.75 * (1 - i / 22), 0.42] : [when, last * (0.7 + 0.3 * r())], j * 2);
    }
    for (const a of Object.values(geometry.attributes)) a.needsUpdate = true;
  };
  return {
    burst,
    // several, one after another, over a place: [x, z], between the heights low and high, within `spread` metres
    volley(x, z, { count = 5, low = 120, high = 220, spread = 90, every = 0.22, at = 0, reach = 60 } = {}) {
      for (let i = 0; i < count; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
        burst(x + Math.cos(a) * d, low + r() * (high - low), z + Math.sin(a) * d, { colour: COLOURS[Math.floor(r() * COLOURS.length)], reach: reach * (0.75 + 0.5 * r()), at: at + i * every });
      }
    },
  };
}

// ---------------------------------------------------------------- the bridge's lights
// Bulbs along the chords of the Queensboro Bridge's trusses and down their posts. Asleep they only glimmer;
// switched on, the light runs along the bridge from its Manhattan end.
function bridgeLights(scene, bridge) {
  const places = [], colours = [], run = [];
  const warm = [1.0, 0.78, 0.42], red = [1.0, 0.2, 0.15], green = [0.25, 1.0, 0.4], white = [1.0, 0.96, 0.88];
  const panels = bridge.panels, start = panels[0].s;
  let n = 0;
  const bulb = (x, y, z, s, c) => (places.push(x, y, z), colours.push(...c), run.push(s - start));
  for (let i = 1; i < panels.length; i++) {
    const a = panels[i - 1], b = panels[i], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    if (len < 0.5) continue;
    const sx = -dz / len, sz = dx / len;
    for (const side of [-1, 1]) {
      // the top chord: a close string, with a red and a green bulb among the warm ones
      for (let d = 0; d < len; d += 2.2) {
        const t = d / len, w = (a.halfWidth + (b.halfWidth - a.halfWidth) * t) * side;
        bulb(a.x + dx * t + sx * w, a.top + (b.top - a.top) * t + 0.9, a.z + dz * t + sz * w, a.s + (b.s - a.s) * t, n % 6 === 0 ? red : n % 6 === 3 ? green : warm);
        n++;
      }
      // the bottom chord, wider apart and white
      for (let d = 0; d < len; d += 5.5) {
        const t = d / len, w = (a.halfWidth + (b.halfWidth - a.halfWidth) * t) * side;
        bulb(a.x + dx * t + sx * w, a.bottom + (b.bottom - a.bottom) * t - 0.4, a.z + dz * t + sz * w, a.s + (b.s - a.s) * t, white);
      }
      // a post at each panel
      for (let y = b.bottom + 2; y < b.top; y += 2.4) bulb(b.x + sx * b.halfWidth * side, y, b.z + sz * b.halfWidth * side, b.s, warm);
    }
  }
  const length = panels[panels.length - 1].s - start;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('aRun', new THREE.Float32BufferAttribute(run, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: env.uTime, uNight: env.uNight, uFogDensity: env.uFogDensity, uFront: { value: -1 }, uPx: { value: 450 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aRun;
      uniform float uTime, uPx, uNight, uFogDensity, uFront;
      varying vec3 vColor;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(-mv.z, 0.05), px = 0.8 * projectionMatrix[1][1] * uPx / dist;
        // lit behind the front, and brightest just where it has arrived
        float on = 1.0 - smoothstep(uFront - 24.0, uFront, aRun);
        float crest = exp(-pow((uFront - aRun) / 34.0, 2.0)) * step(aRun, uFront);
        float beat = 0.78 + 0.22 * sin(uTime * (1.5 + fract(aRun * 0.37) * 3.0) + aRun * 1.7);
        // (and, once it is on, a slow wave of brightness travelling along it)
        float wave = 1.0 + 0.5 * pow(0.5 + 0.5 * sin(aRun * 0.045 - uTime * 2.4), 6.0) * on;
        float f = dist * uFogDensity * 0.6;
        gl_PointSize = clamp(px * 3.2, 3.0, 40.0);
        vColor = aColor * ((0.05 + on * 2.3 * beat * wave + crest * 4.0) * max(min(px / 1.5, 1.0), 0.55) * exp(-f * f) * mix(0.15, 1.0, uNight));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.34, d), halo = pow(max(1.0 - d, 0.0), 2.4);
        gl_FragColor = vec4(vColor * (core * 1.25 + halo * 0.42), 1.0);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 20;
  points.onBeforeRender = (renderer) => (material.uniforms.uPx.value = pictureHeight(renderer) / 2);
  scene.add(points);
  let since = -1;
  return {
    points, length, bulbs: places.length / 3,
    get lit() { return since >= 0; },
    switchOn() { if (since < 0) since = 0; },
    reset() { since = -1; material.uniforms.uFront.value = -1; },
    update(dt) {
      if (since < 0) return;
      since += dt;
      material.uniforms.uFront.value = Math.min(since * 210, length + 60);
    },
  };
}
// Rings over the bridge, following the line of its top chord: [x, y, z, bearing, radius] each
function bridgeRings(bridge) {
  const panels = bridge.panels, start = panels[0].s, length = panels[panels.length - 1].s - start, out = [];
  const at = (s) => {
    let i = 1;
    while (i < panels.length - 1 && panels[i].s < s) i++;
    const a = panels[i - 1], b = panels[i], t = Math.min(Math.max((s - a.s) / Math.max(b.s - a.s, 1e-3), 0), 1);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, top: a.top + (b.top - a.top) * t, yaw: Math.atan2(b.x - a.x, -(b.z - a.z)) * 180 / Math.PI };
  };
  for (const k of [0.1, 0.34, 0.58, 0.82]) {
    const p = at(start + length * k);
    // (well clear of the chord: the highest it reaches within 40 m either way)
    const top = Math.max(p.top, at(start + length * k - 40).top, at(start + length * k + 40).top);
    out.push([p.x, top + 17, p.z, p.yaw, 14]);
  }
  // (all at the height of the highest: one level line to fly, with the chords rising and falling beneath it)
  const level = Math.max(...out.map((ring) => ring[1]));
  for (const ring of out) ring[1] = level;
  return out;
}

// ---------------------------------------------------------------- the rings
function ringMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: env.uTime, uNight: env.uNight, ...uniforms },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal, vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalMatrix * normal;
        vView = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uNight, uLevel, uDone, uThin;
      uniform vec3 uColour;
      varying vec2 vUv;
      varying vec3 vNormal, vView;
      void main() {
        // lights chasing each other round it; passed, it flares and dies away
        float chase = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(vUv.x * 6.28318 * 9.0 - uTime * 7.0), 3.0);
        float rim = mix(1.0, pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.5), uThin);
        vec3 c = mix(uColour, vec3(0.5, 1.0, 0.6), uDone);
        gl_FragColor = vec4(c * (chase * rim * uLevel * mix(0.5, 1.0, uNight)), 1.0);
      }`,
  });
}

// scene; flare(colour, size, options): xmas.js's glow that faces the eye; spark(x, y, z, vx, vy, vz): a
// spark of the sleigh's dust; bridge: the Queensboro's truss (bridges.js), or nothing if the map has none
export function createTour({ scene, flare, spark, bridge }) {
  const fire = fireworks(scene), lights = bridge ? bridgeLights(scene, bridge) : null;
  const sights = SIGHTS.map((s) => ({ ...s, rings: s.id === 'bridge' ? (bridge ? bridgeRings(bridge) : []) : s.rings }));
  const rings = [];
  const tube = new THREE.TorusGeometry(1, 0.05, 10, 96), halo = new THREE.TorusGeometry(1, 0.17, 8, 96);
  for (const sight of sights) {
    sight.rings.forEach(([x, y, z, yaw, radius], i) => {
      const level = { value: 0 }, done = { value: 0 }, colour = { value: new THREE.Vector3(1.0, 0.76, 0.28) };
      const group = new THREE.Group();
      const core = new THREE.Mesh(tube, ringMaterial({ uLevel: level, uDone: done, uColour: colour, uThin: { value: 0 } }));
      const soft = new THREE.Mesh(halo, ringMaterial({ uLevel: { value: 0 }, uDone: done, uColour: colour, uThin: { value: 1 } }));
      const glow = flare([1.0, 0.78, 0.32], radius * 1.5, { rays: 0.35, power: 0.8 });
      glow.position.set(x, y + radius, z);
      glow.visible = false;
      scene.add(glow);
      group.add(core, soft);
      group.position.set(x, y, z);
      group.rotation.y = -yaw * Math.PI / 180;
      group.scale.setScalar(radius);
      for (const m of [core, soft]) { m.frustumCulled = false; m.renderOrder = 20; }
      group.visible = false;
      scene.add(group);
      const h = yaw * Math.PI / 180;
      rings.push({ sight, index: i, last: i === sight.rings.length - 1, x, y, z, yaw, radius, nx: Math.sin(h), nz: -Math.cos(h), group, level, soft: soft.material.uniforms.uLevel, done, glow, live: false, shown: 0, gone: 0 });
    });
  }
  const r = rnd(1225), was = new THREE.Vector3();
  let running = false, had = false, passed = 0, events = [];
  const celebrate = (ring) => {
    // a wheel of sparks off the ring itself, and fireworks over the sight
    for (let i = 0; i < 180; i++) {
      // (the ring stands across the bearing: its width runs along (-nz, nx))
      const a = (i / 180) * Math.PI * 2, wx = -ring.nz * Math.cos(a), wy = Math.sin(a), wz = ring.nx * Math.cos(a), out = 5 + r() * 9;
      spark(ring.x + wx * ring.radius, ring.y + wy * ring.radius, ring.z + wz * ring.radius, wx * out + ring.nx * 12, wy * out, wz * out + ring.nz * 12);
    }
    const id = ring.sight.id, ahead = [ring.x + ring.nx * 260, ring.z + ring.nz * 260];
    if (id === 'bridge') {
      lights.switchOn();
      fire.volley(ring.x + ring.nx * 230, ring.z + ring.nz * 230, { count: 4, low: ring.y + 40, high: ring.y + 110, spread: 110, at: 0.25 });
    } else if (id === 'park') fire.volley(...ahead, { count: 6, low: 90, high: 170, spread: 140, at: 0.2, reach: 70 });
    else if (id === 'chrysler' || id === 'empire') fire.volley(ring.x + ring.nx * 200, ring.z + ring.nz * 200, { count: 7, low: ring.y - 60, high: ring.y + 70, spread: 170, at: 0.15, reach: 80 });
    else fire.volley(...ahead, { count: 5, low: ring.y + 50, high: ring.y + 130, spread: 80, at: 0.2 });
  };
  return {
    sights, rings, route: ROUTE, fireworks: fire, bridge: lights, bonus: BONUS, kick: KICK,
    get passed() { return passed; },
    get total() { return rings.length; },
    // the rings of a new round: all back in the air (the bridge goes dark again)
    begin() {
      for (const ring of rings) {
        ring.live = ring.group.visible = ring.glow.visible = true;
        ring.shown = ring.gone = 0;
        ring.done.value = 0;
      }
      lights?.reset();
      running = true;
      had = false;
      passed = 0;
    },
    // the round is over: the rings left go out, and the sky over (x, z) fills with fireworks
    finish(x, z, won) {
      running = false;
      for (const ring of rings) ring.live = false;
      if (!won) return;
      lights?.switchOn();
      for (let i = 0; i < 4; i++) fire.volley(x, z, { count: 8, low: 150, high: 330, spread: 260, every: 0.3, at: 0.4 + i * 2.2, reach: 95 });
    },
    // the rings still to be flown through, for the map and for whoever flies by itself
    waiting() {
      return rings.filter((ring) => ring.live);
    },
    // dt seconds on; ride: the sleigh in the player's hands (player.js: pos, speed) or nothing.
    // Returns [{ type: 'ring', sight, name, bonus, count, total, complete }]: complete when it was its sight's last
    update(dt, ride) {
      const out = events;
      events = [];
      lights?.update(dt);
      if (ride && had && running) {
        for (const ring of rings) {
          if (!ring.live) continue;
          // which side of the ring's plane was it on, and is it now: across, and inside the rim?
          const a = (was.x - ring.x) * ring.nx + (was.z - ring.z) * ring.nz, b = (ride.pos.x - ring.x) * ring.nx + (ride.pos.z - ring.z) * ring.nz;
          if (a * b > 0 || a === b) continue;
          const t = a / (a - b), x = was.x + (ride.pos.x - was.x) * t, y = was.y + (ride.pos.y - was.y) * t, z = was.z + (ride.pos.z - was.z) * t;
          if (Math.hypot(x - ring.x, y - ring.y, z - ring.z) > ring.radius * 0.97) continue;
          ring.live = false;
          passed++;
          ride.speed += KICK;
          celebrate(ring);
          const left = rings.filter((it) => it.live && it.sight === ring.sight).length;
          out.push({ type: 'ring', sight: ring.sight.id, name: ring.sight.name, bonus: BONUS, count: passed, total: rings.length, complete: left === 0, x: ring.x, y: ring.y, z: ring.z });
        }
      }
      had = !!ride;
      if (ride) was.copy(ride.pos);
      for (const ring of rings) {
        if (!ring.group.visible) continue;
        ring.shown = Math.min(1, ring.shown + dt * 1.2);
        if (!ring.live) ring.gone += dt;
        const fade = ring.live ? 1 : Math.max(0, 1 - ring.gone / 0.9), flash = ring.live ? 0 : Math.exp(-ring.gone * 6) * 3;
        ring.level.value = ring.shown * (fade * 1.9 + flash);
        ring.soft.value = ring.shown * (fade * 0.5 + flash * 0.6);
        ring.done.value = ring.live ? 0 : Math.min(1, ring.gone * 4);
        ring.glow.material.uniforms.uPower.value = 0.8 * ring.shown * fade;
        ring.group.scale.setScalar(ring.radius * (1 + (ring.live ? 0 : 0.45 * (1 - fade))));
        if (!ring.live && fade <= 0) ring.group.visible = ring.glow.visible = false;
      }
      return out;
    },
  };
}
