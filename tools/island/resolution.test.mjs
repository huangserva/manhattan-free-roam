import test from 'node:test';
import assert from 'node:assert/strict';
import {RideResolution} from '../../src/cycle/resolution.js';

const good = Array(30).fill(1000/60);
const mixed = [...good.slice(0,14), ...Array(16).fill(1000/30)];
const slow = Array(30).fill(1000/30);
const severe = Array(30).fill(55);
const judder = [...good.slice(0,16),...Array(14).fill(68)];

function ride(start) {
  const q = new RideResolution();
  let step = start;
  return {
    press(times,count=1) {
      for (let i=0; i<count; i++) step=q.sample(step,times,7);
      return step;
    },
    q
  };
}

test('one mixed batch at a corner keeps the windows clear, persistent pressure still reduces cost',()=>{
  const r=ride(2);
  assert.equal(r.press(mixed),2);
  assert.equal(r.press(good),2);
  assert.equal(r.press(mixed),2);
  assert.equal(r.press(mixed),3);
  assert.equal(r.press(slow),4);
  assert.equal(r.press(severe),6);
  assert.equal(r.press(severe),7);
  assert.equal(r.press(slow,60),7);
});

test('a sustained recovery restores the pixel grid before spending on 4x antialiasing',()=>{
  const r=ride(7);
  assert.equal(r.press(good,2),7);
  assert.equal(r.press(good),6);
  assert.equal(r.press(good,9),3);
  assert.equal(r.press(good,8),1);
  assert.equal(r.press(good,7),1);
  assert.equal(r.press(good),0);
  assert.equal(r.press(good,80),0);
});

test('an unsuccessful trial backs off at the failing level but not below it',()=>{
  const r=ride(4);
  assert.equal(r.press(good,3),3);
  assert.equal(r.press(severe),5);
  assert.equal(r.press(good,3),4);
  assert.equal(r.press(good,6),4);
  assert.equal(r.press(good,3),3);
  assert.equal(r.press(slow),4);
  assert.equal(r.press(good,16),4);
  r.q.reset();
  assert.equal(r.press(good,3),3);
});

test('near-majority hitches do not earn credit, a fast refresh alone cannot compress the trial interval',()=>{
  const r=ride(7);
  assert.equal(r.press(judder,20),7);
  assert.equal(r.press(Array(30).fill(1000/120),5),7);
  assert.equal(r.press(Array(30).fill(1000/120)),6);
});

test('a stable trial clears its own past failure even when fast recovery advances again',()=>{
  const r=ride(5);
  assert.equal(r.press(good,3),4);
  assert.equal(r.press(slow),5);
  assert.equal(r.q.delay[4],6);
  assert.equal(r.press(good,12),4);
  assert.equal(r.press(good,3),3);
  assert.equal(r.q.delay[4],0);
  assert.equal(r.press(severe),5);
  assert.equal(r.press(good,3),4);
  assert.equal(r.press(slow),5);
  assert.equal(r.q.delay[4],6);
});
