import test from 'node:test';
import assert from 'node:assert/strict';
import {FlightResolution} from '../../src/island/horizon/resolution.js';

function run(initial=0){
  const q=new FlightResolution();
  let step=initial;
  return (ms,rounds=1)=>{
    const timings=Array.isArray(ms)?ms:Array(30).fill(ms);
    for(let i=0;i<rounds;i++)step=q.sample(step,timings,7);
    return step;
  };
}

test('30 Hz remains full width with two edge samples, even after a long flight',()=>{
  const steady=run();
  assert.equal(steady(1000/30,25),1);
  assert.equal(steady(1000/60,7),1);
  assert.equal(steady(1000/60),0);
  const recovering=run(7);
  assert.equal(recovering(1000/30,30),2);
});

test('a single cut or mixed late frame cannot collapse the picture',()=>{
  const press=run();
  assert.equal(press(32),0);
  assert.equal(press([...Array(28).fill(16.7),104,215],5),0);
  assert.equal(press(23,3),1);
  assert.equal(press(24,20),1);
});

test('sustained overload can still reach the lowest setting and then recover',()=>{
  const press=run();
  assert.equal(press(44),2);
  assert.equal(press(43,5),7);
  assert.equal(press(16.7,80),0);
  assert.equal(press([...Array(20).fill(25),...Array(10).fill(52)],6),3);
});

test('a failed return to a higher setting cools down without blocking other steps',()=>{
  const press=run(2);
  assert.equal(press(20,3),1);
  assert.equal(press(28,2),2);
  assert.equal(press(16,6),2);
  assert.equal(press(16,3),1);
});
