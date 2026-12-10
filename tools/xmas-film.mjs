// Films the game as a film camera would: 24 pictures a second, each exposed over half its time (motion
// blur), from any camera, at any speed. Like tools/xmas-capture.mjs a headless Chrome runs the game and a
// page script plays it through the player's own controls; here the script also lists the shots to take.
//
//   node tools/xmas-film.mjs <out folder> <page script.js> [more scripts, run in order ...]
//        [--size 2560x1072] [--ui 1920x804] [--fps 24] [--sub 8] [--shutter 0.5] [--samples 6]
//        [--only shot,shot] [--crf 12] [--url http://localhost:5184]
//
// The game always moves in the same steps (60 x sub a second, the controls worked 60 times a second), so
// what happens does not depend on what is filmed: a second pass over the same script sees the same game,
// and the same moment can be taken from two cameras. The page script leaves
//   window.__capture = {
//     frame(i)   the controls, before the i-th sixtieth of a second: returns a line to print, or 'done'
//     shots: [{ name, from       the game second it begins at; written to <out folder>/<name>.mp4
//               frames           how many frames of film it is
//               cam(t, u, live)  the camera, { pos, quat, fov }, at game time t (u: 0..1 through the shot's
//                                film; live: false in the run-up to the shot); without it the player's own
//               speed(u)         game seconds a film second: 1 as it happens, 0.2 a fifth of the speed
//               hud: true        with the game's panels (they are hidden otherwise, as the H key does)
//               pass: 2 }]       shots of one pass must not overlap; put a second view of a moment in another
//   }
// Before a shot the game runs on unfilmed with the camera already where the shot begins, so the city has
// gathered round it. <name>.json: each frame's game time, and what the controls said during the shot;
// plan.json: every shot's [name, pass, from, to (game seconds), frames].
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    size: { type: 'string', default: '2560x1072' }, ui: { type: 'string', default: '1920x804' }, fps: { type: 'string', default: '24' }, sub: { type: 'string', default: '8' },
    shutter: { type: 'string', default: '0.5' }, samples: { type: 'string', default: '6' }, only: { type: 'string', default: '' }, crf: { type: 'string', default: '12' },
    url: { type: 'string', default: 'http://localhost:5184' },
  },
});
if (positionals.length < 2) {
  console.error('Usage: node tools/xmas-film.mjs <out folder> <page script.js> [more scripts ...] [--size 2560x1072] [--only shot,shot]');
  process.exit(1);
}
const [folder, ...files] = positionals;
const script = (await Promise.all(files.map((f) => readFile(f, 'utf8')))).join('\n;\n');
const [width, height] = values.size.split('x').map(Number), [pageWidth, pageHeight] = values.ui.split('x').map(Number), fps = Number(values.fps), sub = Number(values.sub);
const only = values.only.split(',').filter(Boolean);
await mkdir(folder, { recursive: true });

const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!chrome) throw new Error('No Chrome found to run the game in');
if (!(await fetch(values.url).then((r) => r.ok, () => false))) throw new Error(`The dev server is not answering at ${values.url}`);

// the page's side: steps the game and exposes each frame
const driver = (pass) => `window.__film = (() => {
  const g = window.__game, post = g.post, rec = g.recorder, cap = window.__capture;
  const SUB = ${sub}, HZ = 60 * SUB, DT = 1 / HZ, PER = HZ / ${fps}, SHUTTER = ${Number(values.shutter)}, LEAST = ${Number(values.samples)};
  const ONLY = ${JSON.stringify(only)}, BASE = g.camera.fov, size = new g.THREE.Vector2();
  const all = (cap.shots || []).filter((s) => !ONLY.length || ONLY.includes(s.name));
  // each frame's steps of the game are settled beforehand, so a shot's end in game time is known
  for (const s of all) {
    s.plan = [];
    for (let f = 0; f < s.frames; f++) s.plan.push(Math.max(1, Math.round(PER * (s.speed ? s.speed(f / s.frames) : 1))));
    s.to = s.from + s.plan.reduce((a, b) => a + b, 0) / HZ;
  }
  const shots = all.filter((s) => (s.pass || 1) === ${pass}).sort((a, b) => a.from - b.from);
  shots.forEach((s, i) => { if (i && shots[i - 1].to > s.from + 1e-9) throw new Error('shots ' + shots[i - 1].name + ' (to ' + shots[i - 1].to.toFixed(2) + ' s) and ' + s.name + ' (from ' + s.from.toFixed(2) + ' s) overlap in pass ${pass}'); });
  let k = 0, at = 0, fi = 0, done = false, posed = false, said = [];
  const tick = (shot, u, live = false) => {
    if (done) return;
    if (k % SUB === 0) {
      const line = cap.frame(k / SUB);
      if (line === 'done') return void (done = true);
      if (line) said.push([+(k / HZ).toFixed(4), line]);
    }
    let pose;
    if (shot && shot.cam) {
      // (asked for once the game has moved, so a camera that follows something is exactly on it)
      const t = Math.max(shot.from, (k + 1) / HZ);
      let now = null;
      pose = { get pos() { now = shot.cam(t, u, live); return now.pos; }, get quat() { return now.quat; }, get fov() { return now.fov; } };
      posed = true;
    } else if (posed) {
      posed = false;
      g.camera.fov = BASE;
      g.camera.updateProjectionMatrix();
      g.world.lights.material.uniforms.uScale.value = (g.renderer.getDrawingBufferSize(size).y * post.scale) / (2 * Math.tan((BASE * Math.PI) / 360));
    }
    rec.playTick(DT, pose, k % SUB !== SUB - 1);
    k++;
  };
  return {
    passes: Math.max(1, ...all.map((s) => s.pass || 1)),
    plan: all.map((s) => [s.name, s.pass || 1, +s.from.toFixed(3), +s.to.toFixed(3), s.frames]),
    step() {
      said = [];
      const shot = shots[at], t = k / HZ;
      if (done || !shot) return JSON.stringify({ done: true, t, said });
      if (t < shot.from - 1e-9) {
        const until = Math.min(shot.from, t + 0.5);
        while (!done && k / HZ < until - 1e-9) tick(shot, 0);
        return JSON.stringify({ skipped: true, t: k / HZ, said });
      }
      const n = shot.plan[fi], open = Math.max(1, Math.round(n * SHUTTER)), samples = Math.max(LEAST, open), u = (j) => (fi + j / n) / shot.frames;
      let j = 0;
      document.body.classList.toggle('no-hud', !shot.hud);
      for (let i = 0; i < n - open; i++) tick(shot, u(++j), true);
      post.renderExposure(samples, (i) => { if (Math.floor(((i + 1) * open) / samples) > Math.floor((i * open) / samples)) tick(shot, u(++j), true); });
      const end = done || ++fi >= shot.frames;
      if (end) { at++; fi = 0; }
      return JSON.stringify({ shot: shot.name, t: k / HZ, end, said });
    },
  };
})(); JSON.stringify({ passes: window.__film.passes, plan: window.__film.plan })`;

const profile = await mkdtemp(join(tmpdir(), 'manhattan-film-'));
const browser = spawn(chrome, [
  '--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', `--window-size=${pageWidth},${pageHeight}`, '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--hide-scrollbars',
  values.url,
], { stdio: ['ignore', 'ignore', 'pipe'] });
let film = null;
try {
  let errors = '';
  const port = await new Promise((found, failed) => {
    const timer = setTimeout(() => failed(new Error('Chrome did not start')), 30000);
    browser.stderr.on('data', (chunk) => {
      errors = (errors + chunk).slice(-1500);
      const m = errors.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        clearTimeout(timer);
        found(Number(m[1]));
      }
    });
    browser.once('exit', () => failed(new Error(`Chrome exited: ${errors.slice(-300)}`)));
  });
  let page = null;
  for (let i = 0; i < 50 && !page; i++) {
    const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json(), () => []);
    page = list.find((t) => t.type === 'page' && t.url.startsWith(values.url));
    if (!page) await new Promise((r) => setTimeout(r, 200));
  }
  if (!page) throw new Error('The game page did not open');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open, failed) => {
    socket.onopen = open;
    socket.onerror = () => failed(new Error('could not reach the page'));
  });
  const waiting = new Map(), problems = [];
  let serial = 0;
  const lost = (why) => {
    for (const entry of waiting.values()) entry.failed(new Error(why));
    waiting.clear();
  };
  socket.onclose = () => lost('the connection to the game page closed');
  browser.once('exit', () => lost('Chrome stopped'));
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Inspector.targetCrashed') return lost('the game page crashed');
    if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) problems.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 600));
    if (msg.method === 'Runtime.exceptionThrown') problems.push(String(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text).slice(0, 600));
    const entry = waiting.get(msg.id);
    if (!entry) return;
    waiting.delete(msg.id);
    if (msg.error) entry.failed(new Error(msg.error.message));
    else if (msg.result.exceptionDetails) entry.failed(new Error(msg.result.exceptionDetails.exception?.description || msg.result.exceptionDetails.text));
    else entry.done(msg.result);
  };
  const send = (method, params = {}) =>
    new Promise((done, failed) => {
      const id = ++serial;
      waiting.set(id, { done, failed });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const run = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }).then((r) => r.result?.value);
  await send('Runtime.enable');
  await send('Inspector.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: pageWidth, height: pageHeight, deviceScaleFactor: width / pageWidth, mobile: false });

  const began = Date.now();
  let passes = 1, total = 0;
  for (let pass = 1; pass <= passes; pass++) {
    await send('Page.reload');
    let ready = false;
    for (let i = 0; i < 240 && !ready; i++) {
      await new Promise((r) => setTimeout(r, 500));
      ready = await run(`!!window.__game && !window.__film`).catch(() => false);
    }
    if (!ready) throw new Error(`The game did not finish loading\n${problems.join('\n')}`);
    // the player clicks to begin, as anyone would; then the game is stepped from here
    await run(`document.querySelector('#overlay').click(); window.__game.recorder.playStart(${JSON.stringify({ width, height })}); document.querySelector('#help').style.display = 'none'; 0`);
    await run(script + '\n;0');
    const planned = JSON.parse(await run(driver(pass)));
    passes = planned.passes;
    if (pass === 1) await writeFile(join(folder, 'plan.json'), JSON.stringify(planned.plan));
    if (passes > 1) console.log(`pass ${pass} of ${passes}`);
    let name = null, filmed = null, frames = [], lines = [], shotBegan = 0;
    const close = async () => {
      film.stdin.end();
      await filmed;
      await writeFile(join(folder, `${name}.json`), JSON.stringify({ fps, frames, said: lines }));
      console.log(`  ${name}.mp4: ${frames.length} frames, ${(frames.length / fps).toFixed(2)} s of film from ${frames[0].toFixed(2)} to ${frames[frames.length - 1].toFixed(2)} s of the game, ${((Date.now() - shotBegan) / frames.length).toFixed(0)} ms a frame`);
      film = name = null;
    };
    for (;;) {
      const did = JSON.parse(await run(`window.__film.step()`));
      for (const [t, line] of did.said) {
        console.log(`${t.toFixed(2)} s: ${line}`);
        if (name) lines.push([frames.length, t, line]);
      }
      if (did.done) break;
      if (did.skipped) continue;
      if (did.shot !== name) {
        name = did.shot;
        frames = [];
        lines = did.said.map(([t, line]) => [0, t, line]);
        shotBegan = Date.now();
        film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', values.crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(folder, `${name}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
        const making = film;
        filmed = new Promise((done, failed) => making.once('exit', (code) => (code ? failed(new Error(`ffmpeg exited with ${code}`)) : done())));
      }
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 97, optimizeForSpeed: true });
      const picture = Buffer.from(shot.data, 'base64');
      if (!film.stdin.write(picture)) await new Promise((r) => film.stdin.once('drain', r));
      frames.push(did.t);
      total++;
      if (did.end) await close();
    }
    if (film) await close();
    await run(`window.__game.recorder.playEnd()`).catch(() => {});
  }
  console.log(`${total} frames filmed in ${((Date.now() - began) / 60000).toFixed(1)} min`);
  if (problems.length) console.log(`the page reported ${problems.length} problem(s):\n` + [...new Set(problems)].slice(0, 8).join('\n'));
  socket.close();
} finally {
  if (film && film.exitCode === null) film.stdin.destroy();
  browser.kill();
  await new Promise((done) => (browser.exitCode === null ? browser.once('exit', done) : done()));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
