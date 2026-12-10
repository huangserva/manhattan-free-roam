// Pictures of models side by side from the same cameras: unlit (base colour only) for comparing textures,
// or with --lit under one shared key light for comparing shape and baked normal maps.
//   node tools/model-compare.mjs <views.json> <out folder> a.glb b.glb [--lit] [--size 900x900] [--url http://localhost:5184]
// Per-model flags go after a colon: b.glb:nn (no normal map), b.glb:wire (draw triangles), b.glb:grey (no colour texture).
// The models are files under public/_cmp/; views.json: [{ name, az, el, dist, at: [x, y, z] }] (see compare.html).
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
const { values, positionals } = parseArgs({ allowPositionals: true, options: { lit: { type: 'boolean', default: false }, size: { type: 'string', default: '900x900' }, url: { type: 'string', default: 'http://localhost:5184' } } });
const [viewsFile, out, ...models] = positionals;
const views = JSON.parse(await readFile(viewsFile, 'utf8')), [w, h] = values.size.split('x').map(Number);
await mkdir(out, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'model-compare-'));
const page = `${values.url}/compare.html?m=${models.join(',')}${values.lit ? '&lit=1' : ''}`;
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
  for (const view of views) {
    const data = await run(`window.shot(${JSON.stringify(view)}, ${w}, ${h})`);
    await writeFile(join(out, `${view.name}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(view.name);
  }
} finally { browser.kill(); await rm(profile, { recursive: true, force: true }).catch(() => {}); }
