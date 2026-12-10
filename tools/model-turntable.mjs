// A turntable of models side by side under the same light (compare.html with lit=1), as numbered JPEG frames.
//   node tools/model-turntable.mjs <out folder> a.glb b.glb [--frames 240] [--size 640x720] [--from=-70] [--to=70]
//        [--el 8] [--dist 2.4] [--url http://localhost:5184]
// The camera swings from --from to --to degrees and back (a smooth there-and-back, so the clip loops).
// Per-model flags as in model-compare.mjs (b.glb:nn, :wire, :grey). Then e.g.
//   ffmpeg -framerate 30 -i <out>/f%04d.jpg -c:v libx264 -pix_fmt yuv420p clip.mp4
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  frames: { type: 'string', default: '240' }, size: { type: 'string', default: '640x720' }, from: { type: 'string', default: '-70' },
  to: { type: 'string', default: '70' }, el: { type: 'string', default: '8' }, dist: { type: 'string', default: '2.4' },
  at: { type: 'string', default: '0.5,0.5,0.5' }, url: { type: 'string', default: 'http://localhost:5184' } } });
const [out, ...models] = positionals;
const [w, h] = values.size.split('x').map(Number), frames = Number(values.frames);
await mkdir(out, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'model-turntable-'));
const page = `${values.url}/compare.html?m=${models.join(',')}&lit=1`;
const browser = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--disable-extensions', `--window-size=${w * models.length},${h}`, '--enable-gpu', '--use-angle=metal', '--ignore-gpu-blocklist', page], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
  let errors = '';
  const port = await new Promise((found, failed) => {
    const timer = setTimeout(() => failed(new Error('Chrome did not start')), 30000);
    browser.stderr.on('data', (chunk) => { errors = (errors + chunk).slice(-1500); const m = errors.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//); if (m) { clearTimeout(timer); found(Number(m[1])); } });
  });
  let target = null;
  for (let i = 0; i < 50 && !target; i++) { target = (await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json(), () => [])).find((t) => t.type === 'page' && t.url.startsWith(values.url)); if (!target) await new Promise((r) => setTimeout(r, 200)); }
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((open) => { socket.onopen = open; });
  const waiting = new Map(); let serial = 0;
  socket.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
  const run = (expression) => new Promise((done) => { const id = ++serial; waiting.set(id, done); socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); }).then((m) => m.result?.result?.value);
  let sizes = null;
  for (let i = 0; i < 600 && !sizes; i++) { sizes = await run('window.ready ? JSON.stringify(window.ready) : null'); if (!sizes) await new Promise((r) => setTimeout(r, 500)); }
  if (!sizes) throw new Error('the models did not load');
  console.log('sizes', sizes);
  const from = Number(values.from), to = Number(values.to), at = values.at.split(',').map(Number);
  for (let i = 0; i < frames; i++) {
    const swing = (1 - Math.cos((i / frames) * 2 * Math.PI)) / 2;   // 0 → 1 → 0, eased
    const view = { az: from + (to - from) * swing, el: Number(values.el), dist: Number(values.dist), at };
    const data = await run(`(() => { window.shot(${JSON.stringify(view)}, ${w}, ${h}); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); })()`);
    await writeFile(join(out, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
  }
  console.log(frames, 'frames');
} finally { browser.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {}); }
