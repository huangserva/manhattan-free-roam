// Records a designed shot to video, exactly. The game is stepped by a fixed 1/fps for every frame, so
// the result does not depend on how fast this machine draws: no dropped or uneven frames. Each frame is
// drawn larger than the video (for clean edges and calm window grids), read back, and sent to the dev
// server (vite.config.js), which feeds ffmpeg and writes renders/capture/<name>.mp4.
//
// A shot is a Director shot (director.js) plus two optional fields the recorder understands:
//   night:  true to record it at night
//   events: [{ t: seconds from the shot's start (negative: before the first frame), and one of
//              fire: true         launch a ball of light from the camera, along its view
//              fire: [x, y, z]    ... towards that point
//              from: [x, y, z]    (with fire) launch it from there instead of from the camera
//              burst: [x, z]      start a wave of the light show at that spot at once
//              drones: {...}      send up a drone formation (planDrones() in showfx.js: text, centre, yaw, width, from) }]

import * as THREE from 'three';
import { Director } from './director.js';
import { env } from './shaders.js';

const slug = (name) =>
  String(name || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'shot';
// give the page a moment without a timer (timers crawl when the page is in the background)
const breathe = () =>
  new Promise((done) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = done;
    channel.port2.postMessage(0);
  });

// tick(dt, pose): advance the whole game by dt with the camera at pose ({ pos, quat, fov }), without drawing
// viewport(w, h): draw at exactly w x h pixels; returns a function that puts the window's own size back
// night(v): read the game's day (0) or night (1) with no argument, or switch to it at once
// post: the picture pipeline (post.js): render() for one sample, renderExposure() for a frame exposed over time
export function createRecorder({ renderer, scene, camera, tick, viewport, night, lightShow, post, xmas, player: who }) {
  const badge = document.createElement('div');
  badge.style.cssText =
    'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:50;padding:8px 14px;border-radius:10px;' +
    'background:rgba(12,14,20,.82);color:#ffd76a;font:600 13px/1.4 system-ui,sans-serif;pointer-events:none;display:none';
  document.body.append(badge);
  let hideTimer = 0;
  let flight = null, played = null;
  const show = (text, seconds = 0) => {
    clearTimeout(hideTimer);
    badge.textContent = text;
    badge.style.display = 'block';
    if (seconds) hideTimer = setTimeout(() => (badge.style.display = 'none'), seconds * 1000);
  };

  const send = async (path, body) => {
    const res = await fetch(`/__capture/${path}`, { method: 'POST', body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `录制服务没有响应（HTTP ${res.status}）；录制只在开发服务器下可用`);
    return data;
  };

  const self = {
    busy: false,
    cancel() {
      self.cancelled = true;
    },

    // One picture of the game from a given view, as a PNG data URL: for checking how things look without
    // a screen (tools/still.mjs). view: { pos: [x, y, z], yaw, pitch (degrees), fov, night: true|false,
    // bursts: [[x, z, seconds ago], ...] for a light show already under way;
    // drones: { ...as planDrones() in showfx.js, ago: seconds since they left } for a formation in the sky }.
    // settle: seconds the city runs at that view first, so nearby detail has been swapped in.
    async still(view, { width = 1600, height = 900, settle = 1.5 } = {}) {
      if (self.busy) throw new Error('正在录制');
      const rad = THREE.MathUtils.degToRad;
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(view.pitch || 0), -rad(view.yaw || 0), 0, 'YXZ'));
      const pose = { pos: view.pos, quat: turn.toArray(), fov: view.fov || 60 };
      self.busy = true;
      const before = night(), restore = viewport(width, height);
      try {
        night(view.night ? 1 : 0);
        lightShow.reset();
        const steps = Math.round(settle * 60);
        // sleigh: where round its circuit (0..1) the sleigh is when the picture is taken;
        // chase: [right, above, behind] in metres, a camera flying with it; aim: { lead, lift }
        if (xmas && view.sleigh != null) {
          xmas.sleigh.arriveAt(view.sleigh, steps / 60);
          if (view.chase) Object.assign(pose, xmas.sleigh.chase(view.sleigh, view.chase, view.aim));
        }
        if (view.drones) lightShow.startDrones(view.drones, env.uTime.value + settle - (view.drones.ago || 0));
        for (let i = steps; i > 0; i--) {
          tick(1 / 60, pose);
          for (const b of view.bursts || []) if (Math.round(b[2] * 60) === i) lightShow.burst(b[0], b[1]);
        }
        self.lastPose = { pos: Array.from(pose.pos), quat: Array.from(pose.quat), fov: pose.fov, night: !!view.night };
        // sixteen jittered renders of the still scene: smooth edges and calm window grids
        post.renderExposure(16, () => {});
        return renderer.domElement.toDataURL('image/png');
      } finally {
        restore();
        night(before);
        self.busy = false;
      }
    },

    // A flight: the sleigh's run past a designed camera, stepped frame by frame and written down for the
    // offline renderer (tools/still.mjs --export, then tools/bake-shots.mjs and tools/blender_scene.py).
    // spec: { sleigh: where round its circuit (0..1) the sleigh is in the first frame, seconds, fps, warm: seconds
    //   of run-up (so its dust is already trailing), ease: 0 a steady move .. 1 from rest to rest,
    //   keys: [{ t: 0..1, fov, and either
    //            chase: [right, above, behind] metres from the sleigh, lead, lift (see xmas.sleigh.chase), or
    //            from: [x, y, z] the camera, at: [x, y, z] what it looks at,
    //            track: 0..1 how far the look is pulled from `at` to the sleigh, lift: metres above it }] }
    // flightStart returns the scene as the first frame has it; flightStep(n) the next n frames, each
    // { cam: { pos, quat, fov }, xmas: what moved }; with picture, also the game's own picture of the last.
    flightStart(spec, { width = 1280, height = 720 } = {}) {
      if (self.busy) throw new Error('正在录制');
      if (!xmas) throw new Error('no Christmas layer');
      self.busy = true;
      const fps = spec.fps || 24, frames = Math.round(spec.seconds * fps), sleigh = xmas.sleigh;
      const lerp = (a, b, k) => a + (b - a) * k, eye = new THREE.Vector3(), target = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
      const cameraAt = (i, u) => {
        let k = frames > 1 ? i / (frames - 1) : 0;
        k = lerp(k, k * k * (3 - 2 * k), spec.ease || 0);
        // between keys every setting follows a smooth curve through its values (no jolt as a key goes by)
        const keys = spec.keys, last = keys.length - 1;
        let b = keys.findIndex((key) => key.t >= k);
        if (b < 0) b = last;
        const a = Math.max(0, b - 1), span = keys[b].t - keys[a].t, w = span > 0 ? (k - keys[a].t) / span : 0;
        const through = (value) => {
          const v = (i) => value(keys[Math.max(0, Math.min(last, i))]);
          const slope = (i) => (i <= 0 || i >= last ? (i <= 0 ? (v(1) - v(0)) / (keys[1].t - keys[0].t) : (v(last) - v(last - 1)) / (keys[last].t - keys[last - 1].t)) : (v(i + 1) - v(i - 1)) / (keys[i + 1].t - keys[i - 1].t));
          if (!last || span <= 0) return v(a);
          const w2 = w * w, w3 = w2 * w;
          return (2 * w3 - 3 * w2 + 1) * v(a) + (w3 - 2 * w2 + w) * span * slope(a) + (-2 * w3 + 3 * w2) * v(b) + (w3 - w2) * span * slope(b);
        };
        const A = keys[a];
        const mix = (name, fallback) => through((key) => key[name] ?? fallback);
        const mix3 = (name) => A[name].map((_, j) => through((key) => key[name][j]));
        const fov = mix('fov', 50);
        if (A.chase) return { ...sleigh.chase(u, mix3('chase'), { lead: mix('lead', 6), lift: mix('lift', 1.5) }), fov };
        eye.fromArray(mix3('from'));
        target.fromArray(mix3('at')).lerp(sleigh.poseAt(u).pos.clone().addScaledVector(UP, mix('lift', 0)), mix('track', 0));
        return { pos: eye.toArray(), quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, target, UP)).toArray(), fov };
      };
      const step = sleigh.speed / fps / sleigh.length, warm = Math.round((spec.warm ?? 4) * fps);
      flight = { fps, frames, at: 0, cameraAt, step, from: spec.sleigh, restore: viewport(width, height), before: night() };
      night(1);
      lightShow.reset();
      sleigh.arriveAt(spec.sleigh, warm / fps);
      const first = cameraAt(0, spec.sleigh);
      for (let i = 0; i < warm; i++) tick(1 / fps, first);
      return { frames, fps, scene: xmas.exportScene() };
    },
    flightStep(count, picture = false) {
      const out = [];
      let pose = null;
      for (let n = 0; n < count && flight.at < flight.frames; n++, flight.at++) {
        pose = flight.cameraAt(flight.at, flight.from + flight.at * flight.step);
        tick(flight.at ? 1 / flight.fps : 0, pose);
        out.push({ cam: { pos: Array.from(pose.pos), quat: Array.from(pose.quat), fov: pose.fov }, xmas: xmas.movingState() });
      }
      const result = { frames: out };
      if (picture && pose) {
        post.renderExposure(16, () => {});
        result.picture = renderer.domElement.toDataURL('image/png');
      }
      return result;
    },
    flightEnd() {
      if (!flight) return;
      flight.restore();
      night(flight.before);
      flight = null;
      self.busy = false;
    },

    // The game played with the player's own camera, a stretch at a time, with a picture after each: for
    // trying controls without a screen (tools/still.mjs, a view with "play": [...]). Between the stretches
    // the caller presses keys and so on through window.__game.player; the game stands still meanwhile.
    playStart({ width = 1280, height = 720, dark = true } = {}) {
      if (self.busy) throw new Error('正在录制');
      self.busy = self.playing = true;
      played = { restore: viewport(width, height), before: night() };
      night(dark ? 1 : 0);
    },
    // One frame of a capture (tools/xmas-capture.mjs): the game moves on 1/fps second and is drawn on the
    // page, exposed over `sub` renders across that time (motion blur, smooth edges). The caller photographs
    // the page, so the picture has the game's own panels on it.
    // draw: false only moves the game on, in the same steps (for a second pass that needs no picture).
    playFrame(fps = 60, sub = 4, draw = true) {
      const step = (i) => tick(1 / fps / sub, undefined, i < sub - 1);
      if (draw) post.renderExposure(sub, step);
      else for (let i = 0; i < sub; i++) step(i);
    },
    // One step of the game for a film (tools/xmas-film.mjs): on by dt, with the camera at pose
    // ({ pos, quat, fov }) if one is given, else where the player's own camera is.
    playTick(dt, pose, fine = false) {
      tick(dt, pose || undefined, fine);
    },
    playStep(seconds, { fps = 60, look = null, picture = true } = {}) {
      const frames = Math.round(seconds * fps), player = who();
      for (let i = 0; i < frames; i++) {
        if (look) player.look(look[0] / frames, look[1] / frames); // (the mouse moved this far, in pixels, over the stretch)
        tick(1 / fps);
      }
      if (picture) post.renderExposure(16, () => {});
      const round = (v) => +v.toFixed(2), ride = player.ride, rig = xmas?.sleigh.rig.position;
      return {
        picture: picture ? renderer.domElement.toDataURL('image/png') : null,
        state: {
          mode: player.mode, speed: round(player.speed), camera: camera.position.toArray().map(round),
          ...(ride ? { sleigh: ride.pos.toArray().map(round), yaw: round(ride.yaw), lean: round(ride.lean), pace: round(ride.pace) } : rig ? { rig: rig.toArray().map(round), u: +xmas.sleigh.u.toFixed(4) } : {}),
        },
      };
    },
    playEnd() {
      if (!played) return;
      played.restore();
      night(played.before);
      played = null;
      self.busy = self.playing = false;
    },

    // How long the game takes to draw a frame from a given view, in milliseconds (the median of `frames`
    // frames drawn the way the game draws them, each forced to finish before the clock is read).
    // samples, scale: the game's picture quality to time it at (see `quality` in main.js).
    bench(view, { width = 1920, height = 1080, frames = 120, samples = 4, scale = 1 } = {}) {
      const rad = THREE.MathUtils.degToRad;
      const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(view.pitch || 0), -rad(view.yaw || 0), 0, 'YXZ'));
      const pose = { pos: view.pos, quat: turn.toArray(), fov: view.fov || 60 };
      self.busy = true;
      const before = night(), restore = viewport(width, height), gl = renderer.getContext(), px = new Uint8Array(4), times = [], thinking = [];
      try {
        night(view.night ? 1 : 0);
        post.samples = samples;
        post.scale = scale;
        for (let i = 0; i < 60; i++) tick(1 / 60, pose);
        for (let i = 0; i < frames + 10; i++) {
          const t0 = performance.now();
          tick(1 / 60, pose);
          const t1 = performance.now();
          post.render();
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          if (i >= 10) {
            times.push(performance.now() - t0);
            thinking.push(t1 - t0);
          }
        }
      } finally {
        restore();
        night(before);
        self.busy = false;
      }
      times.sort((x, y) => x - y);
      thinking.sort((x, y) => x - y);
      // update: the part of each frame spent moving the world on, before any drawing
      return { median: times[times.length >> 1], update: thinking[thinking.length >> 1], p95: times[Math.floor(times.length * 0.95)], calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },

    // source: what director.toJSON() gives; index: which of its shots.
    // The video is width x height at fps. Each frame is the average of `samples` renders spread over the
    // time the shutter is open (shutter: the fraction of a frame's duration, 0.5 = a film camera's 180
    // degrees), each nudged by a fraction of a pixel: that gives motion blur and smooth edges together.
    // supersample: draw larger than the video as well (rarely needed with many samples).
    // lead: seconds the city runs around the first view before the first frame, so streets are not empty.
    async record(source, index, { width = 2560, height = 1440, supersample = 1, samples = 16, shutter = 0.5, fps = 60, lead = 6, name } = {}) {
      if (self.busy) throw new Error('正在录制');
      const director = new Director(new THREE.PerspectiveCamera());
      director.fromJSON(source);
      const shot = director.shots[index];
      if (!shot || !shot.keys?.length) throw new Error('没有这个镜头，或者它还没有关键帧');
      // the camera's path in fine steps: `sub` of them per frame, of which the last `samples` are exposed
      const sub = samples > 1 ? Math.max(samples, Math.round(samples / Math.min(Math.max(shutter, 0.05), 1))) : 1;
      const path = director.bake(fps * sub).frames.filter((f) => f.shot === index);
      const frames = path.filter((_, i) => i % sub === 0);
      const gl = renderer.getContext(), most = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
      const scale = Math.min(supersample, most / width, most / height);
      const w = 2 * Math.floor((width * scale) / 2), h = 2 * Math.floor((height * scale) / 2);
      const title = name || `${String(index + 1).padStart(2, '0')}-${slug(shot.name)}`;
      const dt = 1 / fps, fineDt = dt / sub, aim = new THREE.Vector3(), origin = new THREE.Vector3();
      const events = (shot.events || []).map((e) => ({ ...e, done: false }));
      const run = (time) => {
        for (const e of events) {
          if (e.done || e.t > time + 1e-6) continue;
          e.done = true;
          if (e.burst) lightShow.burst(e.burst[0], e.burst[1]);
          else if (e.drones) lightShow.startDrones(e.drones);
          else if (e.fire) {
            const from = e.from ? origin.fromArray(e.from) : camera.position;
            if (Array.isArray(e.fire)) aim.fromArray(e.fire).sub(from).normalize();
            else camera.getWorldDirection(aim);
            lightShow.fire(from, aim);
          }
        }
      };

      self.busy = true;
      self.cancelled = false;
      const before = night(), restore = viewport(w, h);
      const pixels = new Uint8Array(w * h * 4);
      let started = false, sent = 0, result = {};
      const began = performance.now();
      try {
        night(shot.night ? 1 : 0);
        lightShow.reset(); // no light show left over from before
        show(`准备录制「${shot.name || title}」…`);
        await breathe();
        // long enough for the streets to fill, and for anything the shot wants to have happened already
        const ahead = Math.max(lead, ...events.map((e) => 0.5 - e.t));
        for (let i = Math.round(ahead * fps); i > 0 && !self.cancelled; i--) {
          tick(dt, frames[0]);
          run(-i * dt);
          if (i % 60 === 0) await breathe();
        }
        await send(`start?name=${title}&w=${w}&h=${h}&ow=${width}&oh=${height}&fps=${fps}`);
        started = true;
        for (let i = 0; i < frames.length && !self.cancelled; i++) {
          if (sub === 1) {
            tick(dt, frames[i]);
            run(i * dt);
            post.render();
          } else {
            // the fine steps that lead up to this frame: shutter closed for the first of them...
            const at = (j) => path[Math.max(0, Math.min(path.length - 1, (i - 1) * sub + j))];
            const step = (j) => {
              tick(fineDt, at(j), j < sub);
              run((i - 1) * dt + j * fineDt);
            };
            for (let j = 1; j <= sub - samples; j++) step(j);
            // ...and open for the rest, one render after each
            post.renderExposure(samples, (k) => step(sub - samples + 1 + k));
          }
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          await send('frame', pixels);
          sent++;
          // Each upload leaves a copy of the frame behind until the garbage collector happens to run, and it
          // has no idea how big those are. Where it can be asked to (tools/record.mjs starts Chrome that way), ask.
          if (i % 6 === 5 && typeof globalThis.gc === 'function') globalThis.gc();
          if (i % 10 === 0) show(`录制中 ${i + 1} / ${frames.length} 帧 · ${width}×${height} · Esc 取消`);
        }
      } finally {
        if (started) result = await send('end').catch((err) => ({ error: err.message }));
        restore();
        night(before);
        self.busy = false;
      }
      result = { ...result, sent, total: frames.length, cancelled: self.cancelled, seconds: (performance.now() - began) / 1000, drawn: [w, h] };
      if (result.error) show(`录制失败：${result.error}`, 12);
      else show(self.cancelled ? `已取消，录到第 ${sent} 帧：${result.file}` : `已保存 ${result.file}（${sent} 帧）`, 10);
      return result;
    },
  };
  return self;
}
