// Usage: node tools/bake-shots.mjs <shots.json> [--out export/shots] [--fps 60] [--seed 1]
import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { parseArgs } from 'node:util';
import { Quaternion, Vector3 } from 'three';
import { CAR_TYPES, EXTRA_TYPES, parkCars } from '../src/cars.js';
import { Colliders } from '../src/collide.js';
import { Director } from '../src/director.js';
import { Pedestrians } from '../src/pedestrians.js';
import { RoadGraph, Traffic } from '../src/traffic.js';
import { BEAM_STRIDE, MAX_BEAMS, beamsAt, dronesAt, planDrones } from '../src/showfx.js';

const WARMUP_SECONDS = 24;
const MAX_FOCUS_LAG = 45;
// Refills start at 65% of this radius, beyond the central 130 m plus focus lag.
const PED_RADIUS = 280;
const PED_COUNT = 500;
// Traffic tops out at 22.4 m/s, but sharp lane joins can move its pose farther in one tick.
const MAX_CAR_SPEED = 24;
const readJSON = async (path) => JSON.parse(await readFile(path, 'utf8'));
const cm = (value) => Math.round(value * 100) / 100;
const milli = (value) => Math.round(value * 1000) / 1000;

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

function slug(name) {
  return name.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '') || 'shot';
}

function planViews(cameras, dt) {
  const direction = new Vector3(), rotation = new Quaternion();
  let smoothX = 0, smoothZ = 0;
  const blend = 1 - Math.exp(-dt / 0.65);
  return cameras.map(({ pos, quat, fov }, index) => {
    const [cx, cy, cz] = pos;
    direction.set(0, 0, -1).applyQuaternion(rotation.fromArray(quat));
    const altitude = Math.max(0, cy);
    const horizontal = Math.hypot(direction.x, direction.z);
    // Aim for the ground hit. Level and upward views use a bounded look-ahead.
    const maxReach = Math.min(650, 105 + 1.7 * altitude);
    const reach = Math.min(maxReach, Math.max(1.7, altitude) * horizontal / Math.max(1e-3, -direction.y));
    const rayScale = horizontal > 1e-6 ? reach / horizontal : 0;
    const x = cx + direction.x * rayScale, z = cz + direction.z * rayScale;
    const height = Math.hypot(altitude, 0.45 * reach);
    const halfWidth = Math.hypot(altitude, reach) * Math.tan(fov * Math.PI / 360);
    // Keep this footprint plus focus lag inside Traffic's minimum 580 m removal radius.
    const trafficReach = Math.min(450, 150 + halfWidth);

    if (index === 0) {
      smoothX = x;
      smoothZ = z;
    }
    smoothX += (x - smoothX) * blend;
    smoothZ += (z - smoothZ) * blend;
    const lag = Math.hypot(x - smoothX, z - smoothZ);
    if (lag > MAX_FOCUS_LAG) {
      smoothX = x + (smoothX - x) * MAX_FOCUS_LAG / lag;
      smoothZ = z + (smoothZ - z) * MAX_FOCUS_LAG / lag;
    }
    return {
      x, z, height, trafficReach,
      focus: { x: smoothX, y: height, z: smoothZ },
    };
  });
}

function inside(point, view, radius) {
  return (point.x - view.x) ** 2 + (point.z - view.z) ** 2 <= radius ** 2;
}

class ShotTraffic extends Traffic {
  update(dt, focus, obstacles, view) {
    this.view = view;
    // The game removes cars at dead ends and after long jams. Let them wait
    // on-screen until their position is outside the protected footprint.
    if (view) {
      for (const car of this.cars) {
        if (car.done && inside(car, view, view.trafficReach)) car.done = false;
      }
    }
    super.update(dt, focus, obstacles);
  }

  _spawn(focus, radius, anywhere) {
    const before = this.cars.length;
    super._spawn(focus, radius, anywhere);
    // A sampled road cell can put the actual spawn well inside the spawn rim.
    if (this.view && this.cars.length > before &&
        inside(this.cars[before], this.view, this.view.trafficReach + 12)) {
      this._leave(this.cars.pop());
    }
  }
}

// The light show of a shot with events (see src/recorder.js and src/lightshow.js): where and when each
// wave starts ([x, z, second of the shot], possibly before its first frame), and for each frame where the
// balls of light are, which laser beams are alight (BEAM_STRIDE numbers each, see beamsAt() in
// src/showfx.js) and where the drones of a formation are (x, y, z each).
function lightShow(shot, cameras, fps, colliders) {
  const events = (shot?.events || []).map((e) => ({ ...e, done: false }));
  if (!events.length) return null;
  const SPEED = 240, RANGE = 1800, dt = 1 / fps;
  const waves = [], live = [], orbs = [], beams = [], drones = [];
  const forward = new Vector3(), quat = new Quaternion();
  const beamData = new Float32Array(MAX_BEAMS * BEAM_STRIDE), places = [3, 3, 3, 4, 4, 4, 2, 2, 2, 3, 0];
  const round = (v, digits) => Number(v.toFixed(digits));
  let formation = null, dronePos = null;
  for (let i = Math.floor(Math.min(0, ...events.map((e) => e.t)) * fps) - 1; i < cameras.length; i++) {
    const t = i * dt, cam = cameras[Math.max(i, 0)];
    for (const orb of live) {
      for (let left = SPEED * dt; left > 0 && !orb.dead; left -= 3) {
        const step = Math.min(3, left);
        orb.p.addScaledVector(orb.dir, step);
        orb.travelled += step;
        if (orb.p.y < 1 || orb.travelled > RANGE || colliders.hitPoint(orb.p.x, orb.p.z, orb.p.y - 0.5, orb.p.y + 0.5)) {
          orb.dead = true;
          waves.push([cm(orb.p.x), cm(orb.p.z), milli(t)]);
        }
      }
    }
    for (const e of events) {
      if (e.done || e.t > t + 1e-6) continue;
      e.done = true;
      if (e.burst) waves.push([e.burst[0], e.burst[1], milli(t)]);
      else if (e.drones) {
        formation = { plan: planDrones(e.drones), start: t };
        dronePos = new Float32Array(formation.plan.count * 3);
      } else if (e.fire) {
        const from = new Vector3().fromArray(e.from || cam.pos);
        const dir = Array.isArray(e.fire)
          ? new Vector3().fromArray(e.fire).sub(from).normalize()
          : forward.set(0, 0, -1).applyQuaternion(quat.fromArray(cam.quat)).clone();
        live.push({ p: from.addScaledVector(dir, 4), dir, travelled: 0, dead: false });
      }
    }
    if (i < 0) continue;
    orbs.push(live.filter((o) => !o.dead).flatMap((o) => [cm(o.p.x), cm(o.p.y), cm(o.p.z)]));
    const tau = formation ? t - formation.start : -1;
    const n = beamsAt(waves, t, beamData, tau >= 0 ? { plan: formation.plan, tau } : null);
    beams.push(Array.from(beamData.subarray(0, n * BEAM_STRIDE), (v, k) => round(v, places[k % BEAM_STRIDE])));
    const count = formation ? dronesAt(formation.plan, tau, dronePos) : 0;
    drones.push(Array.from(dronePos?.subarray(0, count * 3) ?? [], (v) => round(v, 1)));
  }
  return { waves, orbs, beams, drones };
}

function* shotJSON(meta, cameras, views, traffic, peds, carIndex, seed) {
  yield JSON.stringify({ ...meta, orbs: undefined, beams: undefined, drones: undefined, xmasFrames: undefined }).slice(0, -1) + ',"frame":[\n';
  if (cameras.length) {
    const dt = 1 / meta.fps;
    const random = seededRandom(seed);
    const crossings = [];
    // A mixed-altitude shot keeps its crowd through the climb or descent.
    const hasCrowd = meta.peopleKinds.length > 0 && views.some(({ height }) => height <= 140);
    const first = views[0];
    const pedFocus = { x: 0, y: 0, z: 0 };
    const steps = Math.ceil(WARMUP_SECONDS * meta.fps);
    const carPositions = new WeakMap();
    const displacement = new Vector3();
    const maxStep = MAX_CAR_SPEED * dt;
    function advance(view, protect) {
      pedFocus.x = view.focus.x;
      pedFocus.z = view.focus.z;
      pedFocus.y = hasCrowd ? Math.min(140, view.height) : Math.max(141, view.height);
      // Both populations use the game's clock and update order.
      const originalRandom = Math.random;
      Math.random = random;
      try {
        peds.update(dt, pedFocus, traffic.cars);
        crossings.length = 0;
        for (const person of peds.people) if (person.crossing) crossings.push(person);
        traffic.update(dt, view.focus, crossings, protect ? view : null);
      } finally {
        Math.random = originalRandom;
      }
    }

    for (let i = 0; i < steps; i++) advance(first, false);
    for (let i = 0; i < cameras.length; i++) {
      advance(views[i], true);
      const cars = [], people = [];
      for (const car of traffic.cars) {
        let pos = carPositions.get(car);
        if (pos) {
          // Limit only the recorded position. The simulation still owns routes, gaps and crossings.
          displacement.set(car.x - pos.x, car.y - pos.y, car.z - pos.z);
          if (displacement.lengthSq() > maxStep ** 2) pos.add(displacement.setLength(maxStep));
          else pos.set(car.x, car.y, car.z);
        } else {
          pos = new Vector3(car.x, car.y, car.z);
          carPositions.set(car, pos);
        }
        cars.push(cm(pos.x), cm(pos.y), cm(pos.z), milli(car.h), milli(car.pitch ?? 0),
          carIndex.get(car.type), ...car.tint);
      }
      for (const person of peds.people) {
        people.push(cm(person.x), cm(person.y), cm(person.z), milli(person.h), person.kind,
          milli(person.phase), cm(person.speed), milli(person.scale), milli(person.tilt));
      }
      const frame = { cam: cameras[i], cars, people };
      for (const key of ['orbs', 'beams', 'drones']) if (meta[key]?.[i]?.length) frame[key] = meta[key][i];
      if (meta.xmasFrames) frame.xmas = meta.xmasFrames[i];
      yield (i ? ',\n' : '') + JSON.stringify(frame);
    }
  }
  yield '\n]}\n';
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'export/shots' },
      fps: { type: 'string', default: '60' },
      seed: { type: 'string', default: '1' },
    },
  });
  if (positionals.length !== 1) {
    throw new Error('Usage: node tools/bake-shots.mjs <shots.json> [--out export/shots] [--fps 60] [--seed 1]');
  }
  const askedFps = Number(values.fps), seed = Number(values.seed);
  if (!Number.isFinite(askedFps) || askedFps <= 0 || !Number.isSafeInteger(Math.ceil(WARMUP_SECONDS * askedFps))) {
    throw new Error('--fps must be a positive frame rate');
  }
  if (!values.seed.trim() || !Number.isSafeInteger(seed)) throw new Error('--seed must be an integer');

  const [data, city, carManifest, peopleManifest] = await Promise.all([
    readJSON(positionals[0]),
    readJSON(new URL('../public/city.json', import.meta.url)),
    readJSON(new URL('../public/models/cars/manifest.json', import.meta.url)),
    readJSON(new URL('../public/models/people/manifest.json', import.meta.url)),
  ]);
  // A flight of the Christmas sleigh (tools/still.mjs --export): its cameras are already frame by frame,
  // at its own frame rate, and each frame brings what moved of the Christmas layer.
  const flight = Array.isArray(data?.cameras) ? data : null;
  if (!flight && (data?.version !== 1 || !Array.isArray(data.shots))) throw new Error('Expected Director.toJSON() version 1, or a flight');
  const director = new Director();
  if (!flight) director.fromJSON(data);
  const fps = flight ? flight.fps : askedFps;
  const frames = flight ? flight.cameras.map((c) => ({ ...c, shot: 0 })) : director.bake(fps).frames;
  const shots = flight ? [{ name: flight.name, night: flight.night }] : director.shots;

  const available = Object.keys(carManifest).filter((type) => Object.hasOwn(CAR_TYPES, type));
  const carTypes = Object.keys(CAR_TYPES).filter((type) => !EXTRA_TYPES.includes(type) || available.includes(type));
  const carIndex = new Map(carTypes.map((type, index) => [type, index]));
  const peopleKinds = Object.keys(peopleManifest).filter((kind) => kind !== 'player');
  // Use the same kerbside layout as the game, independent of the traffic seed.
  const parked = parkCars(new RoadGraph(city.roads), available);
  const colliders = new Colliders(city.buildings);
  await mkdir(values.out, { recursive: true });

  let offset = 0;
  for (const [index, shot] of shots.entries()) {
    const cameras = [];
    while (frames[offset]?.shot === index) {
      const { pos, quat, fov } = frames[offset++];
      cameras.push({ pos, quat, fov });
    }
    const views = planViews(cameras, 1 / fps);
    const name = shot?.name ?? '';
    const meta = { name, fps, frames: cameras.length };
    if (shot && Object.hasOwn(shot, 'night')) meta.night = shot.night;
    if (flight) Object.assign(meta, { xmas: flight.xmas, xmasFrames: flight.xmasFrames });
    const show = lightShow(shot, cameras, fps, colliders);
    if (show) {
      meta.waves = show.waves;
      meta.orbs = show.orbs;
      meta.beams = show.beams;
      meta.drones = show.drones;
    }
    meta.carTypes = carTypes;
    meta.peopleKinds = peopleKinds;
    meta.parked = [];
    for (const car of parked) {
      if (views.some((view) => inside(car, view, view.trafficReach))) {
        meta.parked.push(cm(car.x), cm(car.z), milli(car.h), carIndex.get(car.type), ...car.tint);
      }
    }

    const filename = join(values.out, flight ? `${slug(String(name))}.json` : `${String(index + 1).padStart(2, '0')}-${slug(String(name))}.json`);
    const temp = `${filename}.${randomUUID()}.tmp`;
    const traffic = new ShotTraffic(new RoadGraph(city.roads), available);
    const peds = new Pedestrians(city.roads, { count: PED_COUNT, radius: PED_RADIUS, kinds: peopleKinds.length });
    if (flight?.xmas?.obstacles) peds.setObstacles(flight.xmas.obstacles); // people walk round the Christmas pieces, as in the game
    try {
      await pipeline(
        shotJSON(meta, cameras, views, traffic, peds, carIndex, seed + Math.imul(index, 0x9e3779b9)),
        createWriteStream(temp, { flags: 'wx' }),
      );
      await rename(temp, filename);
    } finally {
      await rm(temp, { force: true });
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
