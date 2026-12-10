// Writes a views file that tries the rules of a round of presents without a screen (tools/still.mjs, "play"):
//   node tools/xmas-rules-test.mjs shots/xmas/rules.json
//   node tools/still.mjs shots/xmas/rules.json renders/xmas-rules --size 1280x720 --url http://localhost:5184
// A present let go with nothing in reach costs time; the last ten seconds are counted out; the time up,
// the round is lost and begins again.
import fs from 'node:fs';
import { grid } from '../src/xmas-circuit.js';

const G = 'window.__game', P = `${G}.player`, X = `${G}.xmas.gifts`;
const start = grid(40, -60, 150).map((v) => v.toFixed(1)).join(', ');
const status = `(() => { const s = ${X}.status(); return JSON.stringify({ round: s.round, delivered: s.delivered, total: s.total, seconds: +s.seconds.toFixed(1), left: +s.left.toFixed(1), missed: s.missed, won: !!s.won, lost: s.lost, waiting: ${X}.waiting().length, ticks: window.__ticks, fails: window.__fails, panel: document.querySelector('#gifts').innerText.replace(/\\s+/g, ' '), low: document.querySelector('#g-time').classList.contains('low'), toast: document.querySelector('#toast').textContent }); })()`;
const play = [
  { name: '0-placed', seconds: 1, run: `${P}.active = true; ${P}.mode = 'fly'; ${P}.pos.set(${start}); ${P}.yaw = 0.5; ${P}.pitch = -0.1; window.__ticks = window.__fails = 0; const a = ${G}.audio, tick = a.tick.bind(a), fail = a.fail.bind(a); a.tick = (x) => { window.__ticks++; tick(x); }; a.fail = () => { window.__fails++; fail(); }; 'placed'`, picture: false },
  // the sleigh taken as the player takes it (R), high over the roofs, flying a slow circle
  { name: '1-begun', seconds: 2, run: `window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR' })); ${P}.keys.delete('KeyR'); ${P}.ride.pos.y = 700; 'on the sleigh: ' + ${P}.mode`, picture: false },
  { name: '1b', seconds: 0.1, run: status, picture: false },
  { name: '2-wasted', seconds: 10, run: `${P}.keys.add('KeyS'); ${X}.drop(${P}.ride)`, picture: false },
  { name: '2b', seconds: 0.1, run: status, picture: false },
  { name: '3-to-the-last-seconds', seconds: 150, run: `'flying on'`, picture: false },
  { name: '3b-low', seconds: 0.1, run: status },
  { name: '4-time-up', seconds: 14.5, run: `'to the end'`, picture: false },
  { name: '4b-lost', seconds: 1.5, run: status },
  { name: '4c-no-present-now', seconds: 0.1, run: `String(${X}.drop(${P}.ride))`, picture: false },
  { name: '5-again', seconds: 9, run: `'waiting for the round to begin again'`, picture: false },
  { name: '5b', seconds: 0.5, run: status },
];
fs.writeFileSync(process.argv[2], JSON.stringify([{ name: 'rules', play }], null, 1));
console.log(`${process.argv[2]}: ${play.length} steps, ${play.reduce((s, p) => s + p.seconds, 0).toFixed(0)} s of play`);
