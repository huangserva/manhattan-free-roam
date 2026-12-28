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

  get cycling() { return !!this.cycle?.mounted; }
  startCycle() { return this.cycle?.start() ?? false; }
  stopCycle() { return this.cycle?.stop() ?? false; }
  ringBell() { return this.cycle?.bell() ?? false; }

  look(dx, dy) {
    if (this.cycling) return this.cycle.look(dx, dy);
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
  mount(sleigh, fromDeck=false) {
    if (this.mode === 'drive' || this.mode === 'sleigh') return false;
    this.stopCycle();
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const eye = this.mode === 'walk' ? this.camera.position : this.pos;
    const at = new THREE.Vector3(eye.x + sy * 24, Math.max(eye.y - 10.5, SLEIGH.floor + 2), eye.z - cy * 24);
    // This close rooftop start needs lift before forward travel. The
    // ordinary street/flight start keeps its original position and pace.
    if(fromDeck){at.copy(this.pos);at.y+=17;}
    const pace=fromDeck?SLEIGH.slow:SLEIGH.pace;
    const blocked = this._sleighBlocked(sleigh, this.yaw);
    if (!fromDeck && blocked(at.x, at.y, at.z)) at.set(eye.x, Math.max(eye.y, SLEIGH.floor + 2), eye.z);
    for (let i = 0; i < 200 && blocked(at.x, at.y, at.z); i++) at.y += 4; // (between walls: up to where there is room)
    this.ride = { sleigh, pos: at, yaw: this.yaw, pitch: 0, lean: 0, speed: pace, pace, rise: 0, held: 0, tilt: 0, camH: this.yaw, camP: 0, pull: 1 };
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
    return this.colliders.contacts?.hit(x,z,y-1,y+3.5,r) || this.colliders.hit(x, z, y - 1, y + 3.5, r) || (!!this.tops && this.tops.hit(x, z, y - 1, r));
  }

  // Sweep the team along its entire length, including when it banks and turns.
  _sleighBlocked(sleigh, yaw) {
    return (x,y,z) => this._teamHit(x,y,z,sleigh,this.ride?.yaw??yaw,this.ride?.pitch??0);
  }

  _teamHit(x,y,z,sleigh,h,pitch){
    if(y<SLEIGH.floor || this._sleighSolid(x,z,y,2.6))return true;
    const cp=Math.cos(pitch),sx=Math.sin(h)*cp,sz=-Math.cos(h)*cp,sy=Math.sin(pitch);
    const n=Math.ceil(sleigh.reach/2.45);
    for(let i=1;i<=n;i++){
      const t=sleigh.reach*i/n;
      if(y+t*sy<.75||this._sleighSolid(x+sx*t,z+sz*t,y+sy*t,i===n?1.1:1.85))return true;
    }
    return false;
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
    const pitchStep=(this.pitch-r.pitch)*(1-Math.exp(-dt*2.6));
    const n=Math.max(1,Math.ceil((Math.abs(swing)+Math.abs(pitchStep))*r.sleigh.reach/.32));
    for(let j=0;j<n;j++){
      if(!this._teamHit(r.pos.x,r.pos.y,r.pos.z,r.sleigh,r.yaw+swing/n,r.pitch))r.yaw+=swing/n;
      else {this.yaw=r.yaw+Math.max(-.4,Math.min(.4,wrap(this.yaw-r.yaw)));swing=0;}
      if(!this._teamHit(r.pos.x,r.pos.y,r.pos.z,r.sleigh,r.yaw,r.pitch+pitchStep/n))r.pitch+=pitchStep/n;
    }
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
      this._sweep(0,climb,0,blocked,r.pos);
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
    let t = this._wallCamera(tx,ty,tz,ix,iy,iz,.4);
    t=Math.min(t,this.colliders.contacts?.camera(tx,ty,tz,ix,iy,iz,.28)??1);
    r.pull = t < r.pull ? t : r.pull + (t - r.pull) * (1 - Math.exp(-dt * 3));
    this.pos.set(tx + (ix - tx) * r.pull, ty + (iy - ty) * r.pull, tz + (iz - tz) * r.pull);
    if (r.pull*back < 6) this._liftLens(ty + 2.15, .32);
    this.camera.position.copy(this.pos);
    const lead = r.sleigh.reach * 0.9;
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(tx + fx * lead, ty + fy * lead - 0.5, tz + fz * lead);
  }

  // Get into a car (walk -> drive).
  // Enter/exit crosses the short space between a seat and the pavement.
  // Testing just the destination would allow shortcuts through railings or glass.
  clearBoardingPath(x,z,y,X,Z,Y) {
    const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.14));
    for(let i=1;i<n;i++){
      const t=i/n,u=x+(X-x)*t,v=z+(Z-z)*t,h=y+(Y-y)*t;
      if(this.colliders.hitPoint(u,v,h+.32,h+1.54) ||
        this.colliders.contacts?.hit(u,v,h+.32,h+1.54,.159))return false;
    }
    return true;
  }

  enter(vehicle) {
    this.stopCycle();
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
      if(this.colliders.hit(x,z,v.y+.7,v.y+1.85,.35)||this.colliders.contacts?.hit(x,z,v.y+.22,v.y+1.85,.35)||this._carTest(x,z,v.y+.22,v.y+1.85,v))continue;
      if(this._crowdHit(x,v.y,z)||!this.clearBoardingPath(v.x,v.z,v.y,x,z,v.y))continue;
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
    let t = this._wallCamera(tx,ty,tz,ix,iy,iz,.32);
    t=Math.min(t,this.colliders.contacts?.camera(tx,ty,tz,ix,iy,iz,.23)??1);
    t=this._cameraCars(tx,ty,tz,ix,iy,iz,t,v);
    this.pos.set(tx + (ix - tx) * t, ty + (iy - ty) * t, tz + (iz - tz) * t);
    // When a wall retracts the boom, lift over our roof rather than showing
    // the camera the inside of the vehicle. Leave a free orbit unchanged.
    const margin = Math.max(Math.abs(Math.sin(hh-v.h)*flat*t)-v.radius,
      Math.abs(Math.cos(hh-v.h)*flat*t)-v.len/2);
    const lift = margin < 1.25 ? this._liftLens(
      v.y + (v.height ?? 1.75) + .64, .28, Math.min(1,(1.25-margin)/.85),v) : 0;
    this.camera.position.copy(this.pos);
    this.camera.lookAt(tx + dx * 1.5, ty+lift, tz + dz * 1.5);
  }

  toggleMode() {
    this.stopCycle();
    if (this.mode === 'drive' || this.mode === 'sleigh') return;
    this.mode = this.mode === 'fly' ? 'walk' : 'fly';
    if (this.mode === 'walk') {
      // In flight the lowest point is 0.9 m below the eye. Give the taller
      // walking capsule room to land without starting inside a spire.
      if(this.pos.y>48 && this.tops){
        const top=this.tops.support(this.pos.x,this.pos.z,.35);
        if(top<=this.pos.y) this.pos.y=Math.max(this.pos.y,top+EYE);
      }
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
    if (this.cycling && this.cycle.update(dt)) return;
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
      this._follow=null; this.hideNear=false;
      return;
    }
    // A fully retracted lens must be inside the player's clear capsule. Start
    // at eye height, and apply the extra height over the boom instead. The
    // extended viewpoint stays exactly 0.65 m above the original sight line.
    const cp = Math.cos(this.pitch), dx = Math.sin(this.yaw) * cp, dy = Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp;
    const hx = this.pos.x, hy = this.pos.y, hz = this.pos.z, reach = 4.6;
    const rise = .65 - dy * reach;
    let t = 1;
    for (let i = 1; i <= 30; i++) {
      const k = i / 30, py = hy + rise * k;
      const px=hx-dx*reach*k, pz=hz-dz*reach*k;
      if (py < fig.y+.25 || this.colliders.hitPoint(px,pz,py-.25,py+.25) ||
          (py>48 && this.tops?.hit(px,pz,py-.25,.23))) {
        t = Math.max((i - 2) / 30, 0);
        break;
      }
    }
    t=Math.min(t,this.colliders.contacts?.camera(hx,hy,hz,hx-dx*reach,hy+rise,hz-dz*reach,.22)??1);
    t=this._cameraCars(hx,hy,hz,hx-dx*reach,hy+rise,hz-dz*reach,t);
    // Snap in before an obstruction and ease back out after clearing it.
    if(this._follow!=null&&t>this._follow&&dt>0)t=this._follow+(t-this._follow)*(1-Math.exp(-dt*9));
    this._follow=t;
    this.hideNear=t<.22;
    this.camera.position.set(hx - dx * reach * t, hy + rise * t, hz - dz * reach * t);
  }

  // The player's figure, when it should be drawn (on foot in third person), else null.
  get visibleFigure() {
    return this.mode === 'walk' && !this.cycling && this.thirdPerson && !this.hideNear ? this.figure : null;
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
    const blocked = (x, y, z) => y < 1.2 ||
      (y>48 && this.tops?.hit(x,z,y-.9,.4)) ||
      this.colliders.hit(x, z, y - 0.9, y + 0.4, 0.4) ||
      this.colliders.contacts?.hit(x,z,y-.9,y+.4,.4) ||
      (y<4 && this._carTest(x,z,y-.9,y+.4));
    this._sweep(this.vel.x * dt, this.vel.y * dt, this.vel.z * dt, blocked);
    this.pos.y = Math.min(this.pos.y, 2500);
  }

  _crowdHit(x,feet,z){
    const people=this.visitors;
    if(!people||feet>2.5)return false;
    for(const a of people){
      if(Math.abs(feet-a.y)>1.49)continue;
      // A visitor is a round obstacle. Return its centre so the same tangent
      // solver used at the rounded edge of a kiosk can slide around a shoulder.
      // Report initial overlaps too. On a teleport, only testing whether the
      // next step is closer can wedge a player between two readers and glass.
      if((a.x-x)**2+(a.z-z)**2<.49*.49)
        return {x:a.x,z:a.z,hw:0,hd:0,c:1,s:0,visitor:true};
    }
    return false;
  }
  // No positive minimum arm length: a wall can start less than a metre
  // behind the car or sleigh. Sweep the near plane as well as its centre.
  _wallCamera(x,y,z,X,Y,Z,r){
    const n=Math.ceil(Math.hypot(X-x,Y-y,Z-z)/.34);
    for(let i=1;i<=n;i++){
      const k=i/n,py=y+(Y-y)*k;
      const px=x+(X-x)*k,pz=z+(Z-z)*k;
      if(this.colliders.hit(px,pz,py-r,py+r,r) || (py>48 && this.tops?.hit(px,pz,py-r,r)))return (i-1)/n;
    }
    return 1;
  }
  _liftLens(roof, r, weight=1, vehicle=null){
    const {x,y,z}=this.pos;
    if (roof<=y) return 0;
    const height=y+(roof-y)*weight;
    const t=Math.min(this._wallCamera(x,y,z,x,height,z,r),
      this.colliders.contacts?.camera(x,y,z,x,height,z,r) ?? 1);
    this.pos.y+=(height-y)*this._cameraCars(x,y,z,x,height,z,t,vehicle);
    return this.pos.y-y;
  }

  _cameraCars(x,y,z,X,Y,Z,t,ignore=null){
    if(!this.nearVehicles||Math.min(y,Y)>4)return t;
    // Include long vehicles whose centre is beyond the end of the boom.
    const vx=X-x,vy=Y-y,vz=Z-z;
    const range=Math.max(8,Math.hypot(vx,vz)*.5+6.6);
    const list=this.nearVehicles((x+X)*.5,(z+Z)*.5,Math.min(y,Y),range);
    if(!list.length)return t;
    for(const car of list){
      if(car===ignore)continue;
      const spec=this.carTypes[car.type];if(!spec)continue;
      const top=(car.y||0)+spec.h+.19,lo=(car.y||0)-.12;
      if(Math.min(y,Y)>top||Math.max(y,Y)<lo)continue;
      // Intersect the whole camera segment with the vehicle in its own
      // orientation. Use the same lateral clearance as a pedestrian instead
      // of stepping over a glancing contact at the edge of the vehicle.
      const c=Math.cos(car.h),s=Math.sin(car.h),w=spec.w*.5+.34,d=spec.len*.5+.34;
      const ox=x-car.x,oz=z-car.z;
      let near=0,far=t;
      const slab=(o,v,l,h)=>{
        if(Math.abs(v)<1e-10)return o>=l&&o<=h;
        const a=(l-o)/v,b=(h-o)/v;
        near=Math.max(near,Math.min(a,b));
        far=Math.min(far,Math.max(a,b));
        return near<=far;
      };
      if(slab(y,vy,lo,top) &&
        slab(ox*c+oz*s,vx*c+vz*s,-w,w) &&
        slab(oz*c-ox*s,vz*c-vx*s,-d,d)){
        t=Math.max(0,near-.001);
        if(!t)return 0;
      }
    }
    return t;
  }

  _carTest(x,z,low,high,ignore=null,floor=false) {
    let top=-Infinity;
    if(this.nearVehicles)for(const v of this.nearVehicles(x,z,high)){
      if(v===ignore)continue;
      const t=this.carTypes[v.type],b=v.y||0;
      if(!t||b>=high||b+t.h<=low)continue;
      const c=Math.cos(v.h),s=Math.sin(v.h),px=x-v.x,pz=z-v.z;
      const side=Math.abs(px*c+pz*s),along=pz*c-px*s;
      const dx=Math.max(side-t.w/2,0),dz=Math.max(Math.abs(along)-t.len/2,0);
      if(dx*dx+dz*dz>.34*.34){
        // Test the small mirror pod only at its own height and longitudinal
        // position. Enlarging the whole car would close narrow cycle gaps.
        const pod=t.mirror;
        if(floor||!pod||high<b+pod.centre-.104||low>b+pod.centre+.104)continue;
        const X=Math.max(0,side-pod.x-.119),Z=Math.max(0,Math.abs(along-pod.stalk+.037)-.082);
        if(X*X+Z*Z>.34*.34)continue;
      }
      if(!floor)return true;
      if(b+t.h<=high)top=Math.max(top,b+t.h);
    }
    return floor?top:false;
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
    const field=this.colliders.contacts,step=this.onGround ? .255 : .05;
    // Stop at the shoreline, including during an ordinary jump. Low bridge
    // decks stay usable and someone who landed in water can walk back out.
    const blocked=(x,y,z)=>(y>=EYE && y<=EYE+1.68 && this.colliders.water?.(x,z)
        && !this.colliders.water(this.pos.x,this.pos.z)
        && !(this.surfaces?.heightAt(x,z,y-EYE,.6)>0))
      || this.colliders.hit(x,z,y-EYE+.7,y+.15,.35)
      || (y>48 && this.tops?.hit(x,z,y-EYE+step,.35))
      || field?.query(x,z,y-EYE+.001,y+.15,.34,0,step)
      || this._carTest(x,z,y-EYE+step,y+.15)
      || !!this.walkFurniture?.(x,y-EYE,z)
      || this._crowdHit(x,y-EYE,z);
    const ox=this.pos.x,oz=this.pos.z;
    this._sweep(this.vel.x*dt,0,this.vel.z*dt,blocked);
    const feet0=this.pos.y-EYE;
    if(dt>0){
      const vx=(this.pos.x-ox)/dt,vz=(this.pos.z-oz)/dt;
      if(Math.hypot(vx,vz)<RUN_SPEED+1){this.vel.x=vx;this.vel.z=vz;}
    }

    // vertical move: gravity, then land on whatever is underneath (street or roof)
    if (this.onGround && this.active && this.key('Space')) {
      this.vel.y = JUMP;
      this.onGround = false;
    }
    this.vel.y = Math.max(this.vel.y - GRAVITY * dt, -TERMINAL);
    let feet = feet0 + this.vel.y * dt;
    if(field && feet>feet0){
      const height=EYE+.15;
      const ceiling=field.head(this.pos.x,this.pos.z,feet0+height,feet+height,.34);
      if(feet+height>=ceiling){feet=ceiling-height;this.vel.y=0;}
    }
    // roofs and raised road decks both count as ground
    const deck = this.surfaces ? this.surfaces.heightAt(this.pos.x, this.pos.z, feet0, 0.6) : 0;
    // Do not project elevated façades onto sidewalk gameplay.
    const crown = this.pos.y>48 && this.tops ? this.tops.support(this.pos.x,this.pos.z,.35) : 0;
    const floor = Math.max(this.colliders.floor(this.pos.x, this.pos.z, feet0, 0.6), deck,
      crown<=feet0+step ? crown : 0,
      field?.floor(this.pos.x,this.pos.z,feet0,step,.34)??-Infinity,
      this._carTest(this.pos.x,this.pos.z,feet0-5,feet0+step,null,true));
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
    // A teleport, a change of mode or a moving balloon may start in contact.
    // Resolve to the nearest free space once. Never waive the next sweep.
    const overlap=blocked(p.x,p.y,p.z);
    if(overlap){
      let clear=false;
      if(overlap.visitor){
        // Keep both feet on the same floor. Prefer open space in front of
        // the group over the narrow gap between their backs and a window.
        for(let ring=1;!clear&&ring<=22;ring++){
          const d=ring*.05;
          for(let j=0;j<24;j++){
            const a=j*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
            if(blocked(p.x+c*d,p.y,p.z+s*d))continue;
            if(blocked(p.x+c*(d+.19),p.y,p.z+s*(d+.19)))continue;
            if(blocked(p.x+c*(d+.38),p.y,p.z+s*(d+.38)))continue;
            p.x+=c*d;p.z+=s*d;clear=true;break;
          }
        }
      }
      for(let ring=1;!clear&&ring<=32;ring++){
        const d=ring*.12;
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d;
          if(!blocked(x,p.y,z)){p.x=x;p.z=z;clear=true;break;}
        }
        if(!clear&&!blocked(p.x,p.y+d,p.z)){p.y+=d;clear=true;}
      }
      if(!clear){
        for(let h=4;h<1100;h+=.5)if(!blocked(p.x,p.y+h,p.z)){p.y+=h;break;}
      }
    }
    if (dist < 1e-6) return;
    const steps=Math.ceil(dist/(p===this.pos ? .13 : .31));
    const sx = dx / steps, sy = dy / steps, sz = dz / steps;
    for (let i = 0; i < steps; i++) {
      const hit = blocked(p.x + sx, p.y + sy, p.z + sz);
      if (!hit) {
        p.x += sx; p.y += sy; p.z += sz;
        continue;
      }
      // A shop wall or newsstand can be diagonal to both world axes.
      // Project the intent on the tangent of its nearest face or rounded
      // corner. A direct hit has no tangent. A second obstacle still wins.
      if (!sy && hit.hw != null) {
        const dx=p.x-hit.x,dz=p.z-hit.z;
        const u=dx*hit.c-dz*hit.s,v=dz*hit.c+dx*hit.s;
        const a=u-Math.max(-hit.hw,Math.min(u,hit.hw));
        const b=v-Math.max(-hit.hd,Math.min(v,hit.hd));
        const nx=a*hit.c+b*hit.s,nz=b*hit.c-a*hit.s;
        const len2=nx*nx+nz*nz;
        if(len2>1e-10){
          const into=Math.min(0,(nx*sx+nz*sz)/len2);
          const tx=sx-nx*into,tz=sz-nz*into;
          if(tx*tx+tz*tz<.0025*(sx*sx+sz*sz))break;
          if(!blocked(p.x+tx,p.y,p.z+tz)){
            p.x+=tx;p.z+=tz;
            continue;
          }
          break;
        }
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
