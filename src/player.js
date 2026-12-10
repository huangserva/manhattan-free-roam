// First-person player with two modes: free flight, and walking with gravity. It can also get into a
// car (drive) and take the reins of the Christmas sleigh (sleigh): both have a camera that follows behind.
// this.pos is the eye position. Yaw 0 looks north (-z); positive yaw turns right (east).

import * as THREE from 'three';

const EYE = 1.7;
const FLY_SPEED = 55, FLY_BOOST = 250;
const WALK_SPEED = 4.2, RUN_SPEED = 8.5; // a jog by default, a sprint with Shift
const GRAVITY = 28, TERMINAL = 75, JUMP = 9;
// the sleigh: slowest, its usual pace, fastest by itself, with Shift (m/s); and how low it may fly
const SLEIGH = { slow: 18, pace: 46, fast: 110, boost: 170, floor: 4, ceiling: 1200 };
const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

export class Player {
  constructor(camera, colliders, spawn, bounds) {
    this.camera = camera;
    this.colliders = colliders;
    this.bounds = bounds;
    this.pos = new THREE.Vector3(spawn.x, spawn.y, spawn.z);
    this.yaw = ((spawn.yaw || 0) * Math.PI) / 180;
    this.pitch = -0.16;
    this.vel = new THREE.Vector3();
    this.mode = 'fly';
    this.onGround = false;
    this.speed = 0;
    this.keys = new Set();
    this.active = false; // set once the player has clicked to start
    // On foot the camera normally sits behind the player's own figure (C switches to first person).
    this.thirdPerson = true;
    this.figure = { x: 0, y: 0, z: 0, h: this.yaw, speed: 0, phase: 0, kind: -1, scale: 1, tilt: 0 };
  }

  look(dx, dy) {
    if (this.mode === 'drive') {
      // in a car the mouse swings the chase camera around instead
      this.orbit += dx * 0.003;
      this.orbitPitch = Math.max(0.04, Math.min(1.25, this.orbitPitch + dy * 0.002));
      this.orbitIdle = 0;
      return;
    }
    this.yaw += dx * 0.0022;
    const most = this.mode === 'sleigh' ? 0.7 : 1.55; // (the sleigh climbs and dives, but not straight up)
    this.pitch = Math.max(-most, Math.min(most, this.pitch - dy * 0.0022));
  }

  get flying() {
    return this.mode === 'fly' || this.mode === 'sleigh';
  }

  // Take the reins of the sleigh (xmas.js: sleighRig). It comes to the player: it appears just ahead of
  // the camera, heading the way the player was looking, so the view carries on from where it was.
  mount(sleigh) {
    if (this.mode === 'drive' || this.mode === 'sleigh') return false;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const eye = this.mode === 'walk' ? this.camera.position : this.pos;
    const at = new THREE.Vector3(eye.x + sy * 24, Math.max(eye.y - 10.5, SLEIGH.floor + 2), eye.z - cy * 24);
    const blocked = this._sleighBlocked(sleigh, this.yaw);
    if (blocked(at.x, at.y, at.z)) at.set(eye.x, Math.max(eye.y, SLEIGH.floor + 2), eye.z);
    for (let i = 0; i < 200 && blocked(at.x, at.y, at.z); i++) at.y += 4; // (between walls: up to where there is room)
    this.ride = { sleigh, pos: at, yaw: this.yaw, pitch: 0, lean: 0, speed: SLEIGH.pace, pace: SLEIGH.pace, rise: 0, held: 0, tilt: 0, camH: this.yaw, camP: 0, pull: 1 };
    this.mode = 'sleigh';
    this.pitch = 0;
    this.vel.set(0, 0, 0);
    sleigh.take();
    this._ride(0);
    return true;
  }

  // Let go of the reins: the player is left flying where the camera was, the sleigh goes back to its circuit.
  dismount() {
    if (this.mode !== 'sleigh') return;
    const r = this.ride;
    this.mode = 'fly';
    this.yaw = r.camH;
    this.pitch = Math.max(-1.2, Math.min(0.6, r.camP - 0.1));
    this.vel.set(Math.sin(r.yaw) * r.speed * 0.3, 0, -Math.cos(r.yaw) * r.speed * 0.3);
    this.ride = null;
    // (it finds its way back over the roofs, not through them)
    r.sleigh.release((x, y, z) => y < SLEIGH.floor || this._sleighSolid(x, z, y, 5));
  }

  // Is a part of the sleigh or its team, r metres across at (x, y, z), in a building or a landmark's model?
  _sleighSolid(x, z, y, r) {
    return this.colliders.hit(x, z, y - 1, y + 3.5, r) || (!!this.tops && this.tops.hit(x, z, y - 1, r));
  }

  // The sleigh and its team as two points to keep out of walls: the sleigh itself and the leading deer.
  _sleighBlocked(sleigh, yaw) {
    const nose = sleigh.reach * 0.8;
    return (x, y, z) => {
      if (y < SLEIGH.floor) return true;
      const h = this.ride ? this.ride.yaw : yaw;
      return this._sleighSolid(x, z, y, 2.6) || this._sleighSolid(x + Math.sin(h) * nose, z - Math.cos(h) * nose, y, 2.2);
    };
  }

  // Flying the sleigh. The mouse (and A/D) say where to head, and the team swings round to it with a
  // little weight and leans into the turn; W/S set the pace, Shift gives a burst, Space and Q lift and
  // sink it. A wall turns it aside and lifts it over, so a street too narrow never stops it dead.
  _ride(dt) {
    const r = this.ride, { f, r: turn, u, boost } = this._axes();
    this.yaw += turn * 0.95 * dt;
    r.pace = Math.max(SLEIGH.slow, Math.min(SLEIGH.fast, r.pace + f * 34 * dt));
    r.speed += ((boost ? SLEIGH.boost : r.pace) - r.speed) * (1 - Math.exp(-dt * 1.6));
    let swing = wrap(this.yaw - r.yaw) * (1 - Math.exp(-dt * 2.6));
    // the team cannot swing its head into a wall: it keeps its heading until there is room to turn
    const nose = r.sleigh.reach * 0.8;
    const noseHits = (h) => this._sleighSolid(r.pos.x + Math.sin(h) * nose, r.pos.z - Math.cos(h) * nose, r.pos.y, 2.2);
    if (swing && noseHits(r.yaw + swing) && !noseHits(r.yaw)) {
      swing = 0;
      this.yaw = r.yaw + Math.max(-0.4, Math.min(0.4, wrap(this.yaw - r.yaw)));
    }
    r.yaw += swing;
    r.pitch += (this.pitch - r.pitch) * (1 - Math.exp(-dt * 2.6));
    r.rise += (u * 22 - r.rise) * (1 - Math.exp(-dt * 3));
    const rate = dt > 0 ? swing / dt : 0;
    r.lean += (Math.max(-0.6, Math.min(0.6, -rate * 0.62)) - r.lean) * (1 - Math.exp(-dt * 4));

    const cp = Math.cos(r.pitch), fx = Math.sin(r.yaw) * cp, fy = Math.sin(r.pitch), fz = -Math.cos(r.yaw) * cp;
    const from = r.pos.clone(), dx = fx * r.speed * dt, dy = (fy * r.speed + r.rise) * dt, dz = fz * r.speed * dt;
    const blocked = this._sleighBlocked(r.sleigh);
    this._sweep(dx, dy, dz, blocked, r.pos);
    const b = this.bounds, m = 1800;
    r.pos.x = Math.max(b.x0 - m, Math.min(b.x1 + m, r.pos.x));
    r.pos.z = Math.max(b.z0 - m, Math.min(b.z1 + m, r.pos.z));
    r.pos.y = Math.min(r.pos.y, SLEIGH.ceiling);
    // held up by a wall: turn along it (the way it is sliding, or the freer side), slow down, and climb
    const want = Math.hypot(dx, dz), got = Math.hypot(r.pos.x - from.x, r.pos.z - from.z);
    const stopped = dt > 0 && want > 1e-4 && got < want * 0.85;
    r.held = stopped ? Math.min(r.held + dt * (1 - got / want), 2.5) : Math.max(r.held - dt * 3, 0);
    if (stopped) {
      let aside;
      if (got > want * 0.08) aside = wrap(Math.atan2(r.pos.x - from.x, -(r.pos.z - from.z)) - this.yaw);
      else {
        const open = (a) => !blocked(r.pos.x + Math.sin(r.yaw + a) * 14, r.pos.y, r.pos.z - Math.cos(r.yaw + a) * 14);
        aside = open(0.9) ? 0.9 : open(-0.9) ? -0.9 : 0;
      }
      this.yaw += aside * Math.min(1, dt * 5);
      r.speed += (SLEIGH.slow - r.speed) * (1 - Math.exp(-dt * 2.5 * (1 - got / want)));
      r.pace = Math.min(r.pace, Math.max(r.speed, SLEIGH.pace));
      // (the longer the wall goes on, the faster it goes up it)
      const climb = (24 + r.held * 34) * dt * (1 - got / want);
      if (!blocked(r.pos.x, r.pos.y + climb, r.pos.z)) r.pos.y += climb;
      if (this.pitch < 0) this.pitch *= Math.exp(-dt * 4);
    }
    this.speed = dt > 0 ? from.distanceTo(r.pos) / dt : r.speed;
    // climbing a wall the team points up it
    r.tilt += (Math.min(r.held * 1.6, 1) * 0.75 - r.tilt) * (1 - Math.exp(-dt * 5));
    const up = r.pitch + r.tilt, heading = new THREE.Vector3(Math.sin(r.yaw) * Math.cos(up), Math.sin(up), -Math.cos(r.yaw) * Math.cos(up));
    r.sleigh.fly(dt, r.pos, heading, r.lean);

    // the camera follows behind and above, swinging round a beat after the sleigh does
    r.camH += wrap(r.yaw - r.camH) * (1 - Math.exp(-dt * 3.2));
    r.camP += (r.pitch - r.camP) * (1 - Math.exp(-dt * 2.2));
    const fast = Math.min(Math.max(this.speed - SLEIGH.pace, 0) / (SLEIGH.boost - SLEIGH.pace), 1);
    const back = 24 + fast * 9, above = 10.5 + fast * 1.5; // (high enough to see the team over the sleigh)
    const cq = Math.cos(r.camP * 0.8), hx = Math.sin(r.camH), hz = -Math.cos(r.camH), hy = Math.sin(r.camP * 0.8);
    const tx = r.pos.x, ty = r.pos.y + 2.5, tz = r.pos.z;
    const ix = tx - hx * cq * back, iy = Math.max(ty - hy * back + above - 2.5, 1.6), iz = tz - hz * cq * back;
    // closer in if a building comes between the camera and the sleigh (and out again more gently)
    let t = 1;
    for (let i = 1; i <= 14; i++) {
      const k = i / 14, py = ty + (iy - ty) * k;
      if (this.colliders.hitPoint(tx + (ix - tx) * k, tz + (iz - tz) * k, py - 0.4, py + 0.4)) {
        t = Math.max((i - 1) / 14, 0.22);
        break;
      }
    }
    r.pull = t < r.pull ? t : r.pull + (t - r.pull) * (1 - Math.exp(-dt * 3));
    this.pos.set(tx + (ix - tx) * r.pull, ty + (iy - ty) * r.pull, tz + (iz - tz) * r.pull);
    this.camera.position.copy(this.pos);
    const lead = r.sleigh.reach * 0.9;
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(tx + fx * lead, ty + fy * lead - 0.5, tz + fz * lead);
  }

  // Get into a car (walk -> drive).
  enter(vehicle) {
    this.mode = 'drive';
    this.vehicle = vehicle;
    vehicle.dark = false;
    this.camH = vehicle.h;
    this.orbit = 0;
    this.orbitPitch = 0.25;
    this.orbitIdle = 9;
    this.vel.set(0, 0, 0);
  }

  // Step out beside the car (drive -> walk). Returns false if there is no room on either side.
  exit() {
    const v = this.vehicle;
    const cos = Math.cos(v.h), sin = Math.sin(v.h);
    for (const side of [-1, 1, 0]) {
      // driver's side first, then the passenger side, then behind the car
      const x = side ? v.x + cos * side * 2.1 : v.x - sin * (v.len / 2 + 1.2);
      const z = side ? v.z + sin * side * 2.1 : v.z + cos * (v.len / 2 + 1.2);
      if (this.colliders.hit(x, z, v.y + 0.7, v.y + 1.85, 0.35)) continue;
      v.vx = v.vz = 0;
      v.dark = true;
      this.vehicle = null;
      this.mode = 'walk';
      this.pos.set(x, v.y + EYE, z);
      this.yaw = v.h;
      this.pitch = -0.05;
      this.vel.set(0, 0, 0);
      this.onGround = false;
      return true;
    }
    return false;
  }

  _drive(dt) {
    const v = this.vehicle;
    const { f, r, boost } = this._axes();
    const handbrake = this.active && this.key('Space');
    v.update(dt, { f, r, handbrake, boost }, this.colliders, this.solids ? this.solids(v) : [], this.bounds, this.surfaces);
    this.speed = Math.abs(v.speed);

    // chase camera: follows the car's heading with a little lag; the mouse orbits it,
    // and it drifts back behind the car once you stop touching the mouse
    this.orbitIdle += dt;
    if (this.orbitIdle > 1.2 && this.speed > 2) this.orbit *= Math.exp(-dt * 2.5);
    this.camH += wrap(v.h - this.camH) * (1 - Math.exp(-dt * 4.5));
    const hh = this.camH + this.orbit;
    const dist = 7.2 + Math.min(this.speed, 60) * 0.045 + Math.max(0, v.len - 5) * 0.9;
    const tx = v.x, ty = v.y + 1.35, tz = v.z;
    const dx = Math.sin(hh), dz = -Math.cos(hh);
    const flat = Math.cos(this.orbitPitch) * dist;
    const ix = tx - dx * flat, iy = ty + Math.sin(this.orbitPitch) * dist, iz = tz - dz * flat;
    // pull the camera in if a building is between it and the car
    let t = 1;
    for (let i = 1; i <= 12; i++) {
      const k = i / 12;
      const py = ty + (iy - ty) * k;
      if (this.colliders.hitPoint(tx + (ix - tx) * k, tz + (iz - tz) * k, py - 0.3, py + 0.3)) {
        t = Math.max((i - 1) / 12, 0.2);
        break;
      }
    }
    this.pos.set(tx + (ix - tx) * t, ty + (iy - ty) * t, tz + (iz - tz) * t);
    this.camera.position.copy(this.pos);
    this.camera.lookAt(tx + dx * 1.5, ty, tz + dz * 1.5);
  }

  toggleMode() {
    if (this.mode === 'drive' || this.mode === 'sleigh') return;
    this.mode = this.mode === 'fly' ? 'walk' : 'fly';
    if (this.mode === 'walk') {
      this.vel.set(0, Math.min(this.vel.y, 0), 0);
      this.onGround = false;
    } else {
      this.vel.set(0, 6, 0); // a little hop into the air
    }
  }

  key(code) {
    return this.keys.has(code);
  }

  update(dt) {
    if (this.mode === 'drive') {
      this._drive(dt);
      return;
    }
    if (this.mode === 'sleigh') {
      this._ride(dt);
      return;
    }
    const before = this.pos.clone();
    if (this.mode === 'fly') this._fly(dt);
    else this._walk(dt);

    // stay near the city
    const b = this.bounds, m = 1800;
    this.pos.x = Math.max(b.x0 - m, Math.min(b.x1 + m, this.pos.x));
    this.pos.z = Math.max(b.z0 - m, Math.min(b.z1 + m, this.pos.z));

    this.speed = dt > 0 ? before.distanceTo(this.pos) / dt : 0;

    // the figure faces the way it is moving, and its walk cycle advances with the distance covered
    const fig = this.figure, pace = Math.hypot(this.vel.x, this.vel.z);
    if (this.mode === 'walk' && pace > 0.4) fig.h += wrap(Math.atan2(this.vel.x, -this.vel.z) - fig.h) * Math.min(1, dt * 10);
    fig.x = this.pos.x;
    fig.y = this.pos.y - EYE;
    fig.z = this.pos.z;
    fig.speed = this.onGround ? pace : 0;
    // time spent off the ground, for the jump animation
    fig.air = this.mode === 'walk' && !this.onGround ? (fig.air || 0) + dt : 0;
    fig.phase += pace * dt * ((2 * Math.PI) / 1.4); // same convention as the passers-by: 2*pi per 1.4 m

    this.camera.rotation.set(this.pitch, -this.yaw, 0, 'YXZ');
    if (this.mode !== 'walk' || !this.thirdPerson) {
      this.camera.position.copy(this.pos);
      return;
    }
    // third person: back along the view direction from just above the head, pulled in if a wall is in the way
    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp;
    const hx = this.pos.x, hy = this.pos.y + 0.2, hz = this.pos.z, reach = 4.6;
    let t = 1;
    for (let i = 1; i <= 10; i++) {
      const k = i / 10, py = hy - dy * reach * k + 0.45 * k;
      if (py < fig.y + 0.25 || this.colliders.hitPoint(hx - dx * reach * k, hz - dz * reach * k, py - 0.25, py + 0.25)) {
        t = Math.max((i - 1) / 10, 0.1);
        break;
      }
    }
    this.camera.position.set(hx - dx * reach * t, hy - dy * reach * t + 0.45 * t, hz - dz * reach * t);
  }

  // The player's figure, when it should be drawn (on foot in third person), else null.
  get visibleFigure() {
    return this.mode === 'walk' && this.thirdPerson ? this.figure : null;
  }

  _axes() {
    const a = this.active;
    return {
      f: a ? (this.key('KeyW') || this.key('ArrowUp') ? 1 : 0) - (this.key('KeyS') || this.key('ArrowDown') ? 1 : 0) : 0,
      r: a ? (this.key('KeyD') || this.key('ArrowRight') ? 1 : 0) - (this.key('KeyA') || this.key('ArrowLeft') ? 1 : 0) : 0,
      u: a ? (this.key('Space') || this.key('KeyE') ? 1 : 0) - (this.key('KeyQ') || this.key('KeyC') ? 1 : 0) : 0,
      boost: a && (this.key('ShiftLeft') || this.key('ShiftRight')),
    };
  }

  _fly(dt) {
    const { f, r, u, boost } = this._axes();
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const want = new THREE.Vector3(sy * cp * f + cy * r, sp * f + u, -cy * cp * f + sy * r);
    if (want.lengthSq() > 1) want.normalize();
    want.multiplyScalar(boost ? FLY_BOOST : FLY_SPEED);
    this.vel.lerp(want, 1 - Math.exp(-dt * 5));
    if (this.vel.lengthSq() < 0.0004) this.vel.set(0, 0, 0);

    // the street is solid, and so is every building
    const blocked = (x, y, z) => y < 1.2 || this.colliders.hit(x, z, y - 0.9, y + 0.4, 0.4);
    this._sweep(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt, blocked);
    this.pos.y = Math.min(this.pos.y, 2500);
  }

  _walk(dt) {
    const { f, r, boost } = this._axes();
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const want = new THREE.Vector3(sy * f + cy * r, 0, -cy * f + sy * r);
    if (want.lengthSq() > 1) want.normalize();
    want.multiplyScalar(boost ? RUN_SPEED : WALK_SPEED);
    const k = 1 - Math.exp(-dt * (this.onGround ? 12 : 2.5));
    this.vel.x += (want.x - this.vel.x) * k;
    this.vel.z += (want.z - this.vel.z) * k;

    // horizontal move: blocked by anything taller than a step
    const feet0 = this.pos.y - EYE;
    const blocked = (x, y, z) => this.colliders.hit(x, z, y - EYE + 0.7, y + 0.15, 0.35);
    this._sweep(this.vel.x * dt, 0, this.vel.z * dt, blocked);

    // vertical move: gravity, then land on whatever is underneath (street or roof)
    if (this.onGround && this.active && this.key('Space')) {
      this.vel.y = JUMP;
      this.onGround = false;
    }
    this.vel.y = Math.max(this.vel.y - GRAVITY * dt, -TERMINAL);
    let feet = feet0 + this.vel.y * dt;
    // roofs and raised road decks both count as ground
    const deck = this.surfaces ? this.surfaces.heightAt(this.pos.x, this.pos.z, feet0, 0.6) : 0;
    const floor = Math.max(this.colliders.floor(this.pos.x, this.pos.z, feet0, 0.6), deck);
    if (feet <= floor) {
      feet = floor;
      this.vel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
    this.pos.y = feet + EYE;
  }

  // Move in small steps, sliding along whichever axis is still free.
  _sweep(dx, dy, dz, blocked, p = this.pos) {
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 1e-6) return;
    const steps = Math.min(Math.ceil(dist / 1.5), 60);
    const sx = dx / steps, sy = dy / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      // If we are somehow already inside something (e.g. the collision shape changed with the mode),
      // let the move through so the player can never get stuck.
      if (blocked(p.x, p.y, p.z) || !blocked(p.x + sx, p.y + sy, p.z + sz)) {
        p.x += sx; p.y += sy; p.z += sz;
        continue;
      }
      let moved = false;
      if (sx) {
        if (!blocked(p.x + sx, p.y, p.z)) { p.x += sx; moved = true; } else this.vel.x *= 0.5;
      }
      if (sz) {
        if (!blocked(p.x, p.y, p.z + sz)) { p.z += sz; moved = true; } else this.vel.z *= 0.5;
      }
      if (sy) {
        if (!blocked(p.x, p.y + sy, p.z)) { p.y += sy; moved = true; } else this.vel.y *= 0.5;
      }
      if (!moved) break;
    }
  }
}
