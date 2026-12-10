// Films the game being played, without a screen: a headless Chrome runs the game, a page script plays it
// through the player's own controls one frame at a time, and every frame of the page (the game's picture
// with its panels over it) goes straight into ffmpeg.
//
//   node tools/xmas-capture.mjs <page script.js> <out.mp4> [--size 1920x1080] [--fps 60] [--sub 4]
//                               [--seconds 20] [--url http://localhost:5184] [--stills folder] [--crf 15]
//                               [--sound out.wav] [--no-picture] [--events-only] [--without jingle,toss] [--ui 1920x1080]
//
// The page script is run once in the game's page and must leave window.__capture = { frame(i) }: called
// before each frame to work the controls; it returns a string to print (or nothing), or 'done' to end.
// --seconds: stop there at the latest. --stills: also keep every 120th frame as a JPEG, to look at.
// --ui: the page's size in its own units when the film is larger (--size 2560x1440 --ui 1920x1080 films
// at 2560x1440 with the panels as large in the picture as at 1920x1080); the two must have the same shape.
// --sound: also the game's sound, as a WAV: every call the game makes to its audio (audio.js) is noted with
// its frame, and afterwards the same calls are made to the same audio code rendering offline. The flight is
// the same every time it is run, so --no-picture --sound gives the sound for a film already made (only the
// game is stepped, nothing is drawn or filmed: <out.mp4> is not written). --events-only leaves out the
// continuous sounds (wind, the city, engines) and keeps what is struck: bells, presents, the light show.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    size: { type: 'string', default: '1920x1080' }, ui: { type: 'string', default: '' }, fps: { type: 'string', default: '60' }, sub: { type: 'string', default: '4' },
    seconds: { type: 'string', default: '600' }, url: { type: 'string', default: 'http://localhost:5184' }, stills: { type: 'string' }, crf: { type: 'string', default: '15' },
    sound: { type: 'string' }, 'no-picture': { type: 'boolean', default: false }, 'events-only': { type: 'boolean', default: false }, without: { type: 'string', default: '' },
  },
});
if (positionals.length !== 2) {
  console.error('Usage: node tools/xmas-capture.mjs <page script.js> <out.mp4> [--size 1920x1080] [--fps 60] [--seconds 20]');
  process.exit(1);
}
const script = await readFile(positionals[0], 'utf8');
const [width, height] = values.size.split('x').map(Number), [pageWidth, pageHeight] = (values.ui || values.size).split('x').map(Number), fps = Number(values.fps), sub = Number(values.sub), most = Math.round(Number(values.seconds) * fps);
if (values.stills) await mkdir(values.stills, { recursive: true });

const chrome = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!chrome) throw new Error('No Chrome found to run the game in');
if (!(await fetch(values.url).then((r) => r.ok, () => false))) throw new Error(`The dev server is not answering at ${values.url}`);
const profile = await mkdtemp(join(tmpdir(), 'manhattan-capture-'));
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
  await send('Page.reload');
  let ready = false;
  for (let i = 0; i < 240 && !ready; i++) {
    await new Promise((r) => setTimeout(r, 500));
    ready = await run(`!!window.__game`).catch(() => false);
  }
  if (!ready) throw new Error(`The game did not finish loading\n${problems.join('\n')}`);

  // the player clicks to begin, as anyone would; then the game is stepped from here
  await run(`document.querySelector('#overlay').click(); window.__game.recorder.playStart(${JSON.stringify({ width, height })}); 0`);
  await run(script + '\n;0');
  const filming = !values['no-picture'];
  if (values.sound) {
    await run(`(() => {
      const a = window.__game.audio, tape = (window.__tape = []);
      window.__tapeAt = 0;
      for (const name of ['update', 'toss', 'chime', 'ring', 'fanfare', 'jingle', 'burst', 'impact', 'door', 'fire', 'miss', 'tick', 'fail']) {
        const real = a[name].bind(a);
        a[name] = (...args) => {
          tape.push([window.__tapeAt, name, name === 'update' ? [${1 / fps}, { ...args[1] }] : args]);
          return real(...args);
        };
      }
    })(); 0`);
  }
  if (filming) film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', values.crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', positionals[1]], { stdio: ['pipe', 'inherit', 'inherit'] });
  const filmed = film ? new Promise((done, failed) => film.once('exit', (code) => (code ? failed(new Error(`ffmpeg exited with ${code}`)) : done()))) : null;
  const began = Date.now();
  let count = 0;
  for (; count < most; count++) {
    const said = await run(`(() => { window.__tapeAt = ${count}; const said = window.__capture.frame(${count}); if (said === 'done') return said; window.__game.recorder.playFrame(${fps}, ${sub}, ${filming}); return said || ''; })()`);
    if (said === 'done') break;
    if (said) console.log(`${(count / fps).toFixed(2)} s: ${said}`);
    if (!filming) continue;
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 97, optimizeForSpeed: true });
    const picture = Buffer.from(shot.data, 'base64');
    if (!film.stdin.write(picture)) await new Promise((r) => film.stdin.once('drain', r));
    if (values.stills && count % 120 === 0) await writeFile(join(values.stills, `frame-${String(count).padStart(5, '0')}.jpg`), picture);
    if (count % 300 === 299) console.log(`  (${count + 1} frames, ${((Date.now() - began) / (count + 1)).toFixed(0)} ms a frame)`);
  }
  if (film) {
    film.stdin.end();
    await filmed;
  }
  await run(`window.__game.recorder.playEnd()`).catch(() => {});
  console.log(`${filming ? positionals[1] : '(no picture)'}: ${count} frames, ${(count / fps).toFixed(1)} s, ${filming ? 'filmed' : 'played'} in ${((Date.now() - began) / 60000).toFixed(1)} min`);
  if (values.sound) {
    // the sound: the noted calls made again, each at its frame's time, to the game's audio rendering offline
    const made = await run(`(async () => {
      const { GameAudio } = await import('/src/audio.js');
      const rate = 48000, frames = ${count}, fps = ${fps}, tape = window.__tape.filter((e) => (${!values['events-only']} || e[1] !== 'update') && !${JSON.stringify(values.without.split(',').filter(Boolean))}.includes(e[1]));
      const context = new OfflineAudioContext(2, Math.ceil((frames / fps) * rate), rate), audio = new GameAudio();
      audio.renderInto(context);
      const byFrame = new Map();
      for (const entry of tape) {
        if (!byFrame.has(entry[0])) byFrame.set(entry[0], []);
        byFrame.get(entry[0]).push(entry);
      }
      const counts = {};
      for (const [frame, list] of byFrame) {
        const play = () => { for (const [, name, args] of list) { audio[name](...args); counts[name] = (counts[name] || 0) + 1; } };
        if (frame <= 0) play();
        else if (frame < frames) context.suspend(frame / fps).then(() => { play(); context.resume(); });
      }
      const buffer = await context.startRendering();
      // 16-bit WAV
      const n = buffer.length, left = buffer.getChannelData(0), right = buffer.getChannelData(1), wav = new DataView(new ArrayBuffer(44 + n * 4));
      const text = (at, s) => { for (let i = 0; i < s.length; i++) wav.setUint8(at + i, s.charCodeAt(i)); };
      text(0, 'RIFF'); wav.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 2, true);
      wav.setUint32(24, rate, true); wav.setUint32(28, rate * 4, true); wav.setUint16(32, 4, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, n * 4, true);
      let peak = 0;
      for (let i = 0; i < n; i++) {
        peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
        wav.setInt16(44 + i * 4, Math.max(-1, Math.min(1, left[i])) * 32767, true);
        wav.setInt16(46 + i * 4, Math.max(-1, Math.min(1, right[i])) * 32767, true);
      }
      window.__wav = new Uint8Array(wav.buffer);
      return JSON.stringify({ bytes: window.__wav.length, peak: +peak.toFixed(3), calls: counts });
    })()`).then(JSON.parse);
    const parts = [];
    for (let at = 0; at < made.bytes; at += 3 * 1024 * 1024) {
      parts.push(Buffer.from(await run(`(() => { const part = window.__wav.subarray(${at}, ${at} + 3 * 1024 * 1024); let s = ''; for (let i = 0; i < part.length; i += 32768) s += String.fromCharCode(...part.subarray(i, i + 32768)); return btoa(s); })()`), 'base64'));
    }
    await writeFile(values.sound, Buffer.concat(parts));
    // (the calls themselves, without the 60-a-second mixing updates: what sounded when, for laying other sounds on the same times)
    const cues = JSON.parse(await run(`JSON.stringify(window.__tape.filter((e) => e[1] !== 'update' && e[1] !== 'jingle').map(([frame, name, args]) => ({ seconds: +(frame / ${fps}).toFixed(3), sound: name, args })))`));
    await writeFile(values.sound.replace(/\.wav$/, '') + '.cues.json', JSON.stringify(cues, null, 1));
    console.log(`${values.sound}: ${(made.bytes / 1e6).toFixed(1)} MB, loudest sample ${made.peak}, calls made: ${JSON.stringify(made.calls)}`);
  }
  if (problems.length) console.log(`the page reported ${problems.length} problem(s):\n` + [...new Set(problems)].slice(0, 8).join('\n'));
  socket.close();
} finally {
  if (film && film.exitCode === null) film.stdin.destroy();
  browser.kill();
  await new Promise((done) => (browser.exitCode === null ? browser.once('exit', done) : done()));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
