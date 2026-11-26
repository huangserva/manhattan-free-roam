// Records shots to video from the command line. The game runs in a headless Chrome of its own (with a
// throwaway profile, so nothing of yours is touched) and records itself, frame by exact frame
// (src/recorder.js); the dev server receives the frames and writes renders/capture/<shot>.mp4.
//
//   node tools/record.mjs <shots.json> [shot numbers, from 1; default: all]
//        [--width 2560] [--height 1440] [--samples 16] [--shutter 0.5] [--supersample 1] [--fps 60] [--lead 6] [--prefix name-]
// samples: renders averaged into each frame (motion blur and smooth edges; 1 = none); shutter: the part of
// each frame's time they are spread over.
//        [--url http://localhost:5183]
//
// The dev server must be running (npm run dev -- --port 5183).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    width: { type: 'string', default: '2560' },
    height: { type: 'string', default: '1440' },
    supersample: { type: 'string', default: '1' },
    samples: { type: 'string', default: '16' },
    shutter: { type: 'string', default: '0.5' },
    fps: { type: 'string', default: '60' },
    lead: { type: 'string', default: '6' },
    prefix: { type: 'string', default: '' },
    url: { type: 'string', default: 'http://localhost:5183' },
  },
});
if (!positionals.length) {
  console.error('Usage: node tools/record.mjs <shots.json> [shot numbers] [--width 2560 --height 1440 --supersample 1.5 --fps 60]');
  process.exit(1);
}
const source = JSON.parse(await readFile(positionals[0], 'utf8'));
if (source?.version !== 1 || !Array.isArray(source.shots)) throw new Error('Expected a shots file as the shot panel saves it');
const wanted = positionals.slice(1).map(Number);
if (wanted.some((n) => !Number.isInteger(n) || n < 1 || n > source.shots.length)) throw new Error(`Shot numbers run from 1 to ${source.shots.length}`);
const indices = wanted.length ? wanted.map((n) => n - 1) : source.shots.map((_, i) => i);
const options = { width: Number(values.width), height: Number(values.height), supersample: Number(values.supersample), samples: Number(values.samples), shutter: Number(values.shutter), fps: Number(values.fps), lead: Number(values.lead) };

const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!chrome) throw new Error('No Chrome found to run the game in');
if (!(await fetch(values.url).then((r) => r.ok, () => false))) throw new Error(`The dev server is not answering at ${values.url}`);

const profile = await mkdtemp(join(tmpdir(), 'manhattan-record-'));
const browser = spawn(chrome, [
  '--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--mute-audio', '--window-size=1280,720',
  // the real graphics card, and no slowing down of a page nobody is looking at
  '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  // lets the recorder free each uploaded frame promptly (see recorder.js); without it memory climbs by gigabytes
  '--js-flags=--expose-gc',
  values.url,
], { stdio: ['ignore', 'ignore', 'pipe'] });
const quit = async () => {
  browser.kill();
  await new Promise((done) => (browser.exitCode === null ? browser.once('exit', done) : done()));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
};

try {
  // Chrome says on stderr where its debugging port is
  const port = await new Promise((found, failed) => {
    let text = '';
    const timer = setTimeout(() => failed(new Error('Chrome did not start')), 30000);
    browser.stderr.on('data', (chunk) => {
      text += chunk;
      const m = text.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) {
        clearTimeout(timer);
        found(Number(m[1]));
      }
    });
    browser.once('exit', () => failed(new Error(`Chrome exited: ${text.slice(-300)}`)));
  });
  let page = null;
  for (let i = 0; i < 50 && !page; i++) {
    const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json(), () => []);
    page = list.find((t) => t.type === 'page' && t.url.startsWith(values.url));
    if (!page) await new Promise((r) => setTimeout(r, 200));
  }
  if (!page) throw new Error('The game page did not open');

  // a very small DevTools client: run an expression in the page and wait for what it resolves to
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open, failed) => {
    socket.onopen = open;
    socket.onerror = () => failed(new Error('could not reach the page'));
  });
  const waiting = new Map();
  let serial = 0, errors = '';
  browser.stderr.on('data', (chunk) => (errors = (errors + chunk).slice(-1500)));
  const lost = (why) => {
    for (const entry of waiting.values()) entry.failed(new Error(why));
    waiting.clear();
  };
  socket.onclose = () => lost('the connection to the game page closed');
  browser.once('exit', (code, signal) => lost(`Chrome stopped (${signal || `exit code ${code}`}): ${errors.trim().split('\n').slice(-3).join(' | ')}`));
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Inspector.targetCrashed') return lost('the game page crashed (most often: out of memory)');
    const entry = waiting.get(msg.id);
    if (!entry) return;
    waiting.delete(msg.id);
    if (msg.error) entry.failed(new Error(msg.error.message));
    else if (msg.result.exceptionDetails) entry.failed(new Error(msg.result.exceptionDetails.exception?.description || msg.result.exceptionDetails.text));
    else entry.done(msg.result.result?.value);
  };
  const run = (expression) =>
    new Promise((done, failed) => {
      const id = ++serial;
      waiting.set(id, { done, failed });
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });

  socket.send(JSON.stringify({ id: ++serial, method: 'Inspector.enable' })); // to be told if the page crashes
  // wait for the city to finish loading
  let ready = false;
  for (let i = 0; i < 240 && !ready; i++) {
    const state = await run(`JSON.stringify({ ready: !!window.__game, text: document.querySelector('#overlay')?.innerText || '' })`).then(JSON.parse);
    if (/加载失败/.test(state.text)) throw new Error(`The game failed to load: ${state.text.replace(/\s+/g, ' ')}`);
    ready = state.ready;
    if (!ready) await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) throw new Error('The game did not finish loading');
  const card = await run(`(() => { const gl = window.__game.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); })()`);
  console.log(`graphics: ${card}`);
  if (/swiftshader|llvmpipe|software/i.test(card)) console.log('  (this is software drawing: it works, slowly)');

  for (const index of indices) {
    const shot = source.shots[index];
    const name = `${values.prefix}${String(index + 1).padStart(2, '0')}-${String(shot.name || 'shot').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'shot'}`;
    process.stdout.write(`${name}: ${shot.duration} s `);
    const job = run(`window.__game.record(${JSON.stringify(source)}, ${index}, ${JSON.stringify({ ...options, name })}).then(JSON.stringify)`).then(JSON.parse);
    // a dot every ten seconds, so a long shot is visibly alive
    const dots = setInterval(() => process.stdout.write('.'), 10000);
    job.catch(() => {}); // (reported below; this only stops Node complaining first)
    const result = await job.finally(() => clearInterval(dots));
    if (result.error) throw new Error(`${name}: ${result.error}`);
    console.log(` ${result.sent} frames in ${result.seconds.toFixed(0)} s, drawn at ${result.drawn.join('x')} -> ${result.file} (${(result.bytes / 1e6).toFixed(1)} MB)`);
  }
  socket.close();
} finally {
  await quit();
}
