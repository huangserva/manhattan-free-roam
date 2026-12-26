import test from 'node:test';
import assert from 'node:assert/strict';
import {grid} from '../../src/xmas-circuit.js';
import {advance, attempt, itinerary, snowmen, within} from '../../src/midtown/encounters-route.js';

const spots = itinerary(zh => zh);
const vec = ([x,y,z]) => ({x,y,z});
function trial(id) {
  const spot = spots.find(s => s.id === id);
  const p = {pos:{...spot,y:spot.air || id==='roof' ? spot.y : 1.7}, mode:spot.air?'fly':'walk',
    yaw:0,pitch:0,onGround:true,vel:{y:0},key:() => false};
  const a = attempt();
  function step(tap=false,hold=false,dt=.05) { return advance(spot,a,p,dt,tap,hold); }
  function move(e,n) { p.pos = vec(grid(e,n,1.7)); }
  function aim(at=spot) {
    const dx = at.x-p.pos.x, dz = at.z-p.pos.z;
    p.yaw = Math.atan2(dx,-dz);
    p.pitch = Math.atan2(at.y-p.pos.y,Math.hypot(dx,dz));
  }
  return {spot,p,step,move,a,aim};
}

test('journal entries are distinct and passers-by never get a free completion',()=>{
  assert.equal(new Set(spots.map(s=>s.id)).size,18);
  for (const spot of spots) {
    const {step} = trial(spot.id);
    for (let i=0; i<110; i++) assert.equal(step(),false,spot.id);
    assert.equal(within(spot,spot,'sleigh'),false);
  }
});

test('opening bookmark and Broadway echo count distinct takeoffs',()=>{
  for (const id of ['page','echo']) {
    const {step,p,move,spot} = trial(id);
    if (id === 'page') move(-144,47.26);
    assert.equal(within(spot,p.pos,p.mode),true);
    p.key = k => k==='Space';
    p.vel.y = 8; p.onGround = false;
    assert.equal(step(),id==='page');
    if (id==='echo') {
      assert.equal(step(),false);
      p.onGround = true; p.vel.y = 0; step();
      p.onGround = false; p.vel.y = 8;
      assert.equal(step(),true);
    }
  }
});

test('clock, theatre and express require accurate timing on independent sweeps',()=>{
  for (const id of ['clock','show','express']) {
    const {step,a} = trial(id);
    assert.equal(step(true),false);
    for (let i=0; i<200 && a.value<1; i++) step(a.lit);
    assert.equal(a.part,id==='show'?3:1);
    assert.ok(a.value>=1);
    if (id==='show') assert.ok(a.elapsed>4);
  }
});

test('running, driving and crossing measure real motion, not jump cuts',()=>{
  const {step,move,a} = trial('run');
  move(53.5,.2); step(); move(29,.2);
  assert.equal(step(),false);
  for (let i=0; i<42; i++) { move(74-.4*i,.2); step(); }
  assert.ok(a.value>=1);
  const mile=trial('mile');
  mile.p.mode='drive';
  for (let i=0; i<60; i++) {
    mile.move(-80+.8*i,-118); mile.p.vehicle=mile.p.pos; mile.step();
  }
  assert.ok(mile.a.value>=1);
  const cross=trial('cross');
  cross.move(91,48.4);cross.step();cross.move(111,48.4);
  assert.equal(cross.step(),false);
  for (let i=0;i<105;i++) { cross.move(111-.2*i,48.4); cross.step(); }
  assert.ok(cross.a.value>=1);
});

test('mailboxes require two separate deliveries before time expires',()=>{
  const {step,move,a} = trial('post');
  move(94,11);
  assert.equal(step(true),false);
  assert.equal(step(true),false);
  for(let j=0;j<401;j++) step();
  assert.equal(a.part,0);
  move(94,-11);
  assert.equal(step(true),false);
  for (let j=0;j<110;j++) { move(94,-11+j*.2); step(); }
  assert.equal(step(true),true);
});

test('tree, train and cocoa use hold, distinct taps and waiting respectively',()=>{
  const tree=trial('tree');
  for (let i=0;i<22;i++) tree.step(false,true);
  tree.step();
  assert.equal(tree.a.value,0);
  for (let i=0;i<37;i++) tree.step(false,true);
  assert.ok(tree.a.value>=1);
  const train=trial('train');
  train.step(true);train.step(true);
  for (let j=0;j<61;j++) train.step();
  assert.equal(train.step(true),false);
  train.step(true);assert.equal(train.step(true),true);
  const cocoa=trial('cocoa');
  cocoa.step(true); cocoa.p.pos.x+=2; cocoa.step();
  assert.equal(cocoa.a.part,0);
  cocoa.step(true);
  for(let i=0;i<61;i++) cocoa.step();
  assert.ok(cocoa.a.value>=1);
});

test('looking at the right place and visiting each snowman matter',()=>{
  for (const id of ['tower','sky','balloon','roof']) {
    const {step,p,a,aim} = trial(id);
    assert.equal(step(true),false);
    p.pos.x+=14;
    if (id==='roof') p.pitch=.5;
    else aim(id==='sky'?spots.find(s=>s.id==='spire'):undefined);
    for (let i=0;i<45;i++) step(true);
    assert.ok(a.value>=1,id);
  }
  const snow=trial('snow');
  for (const xyz of snowmen) {
    snow.p.pos = vec(xyz);
    snow.p.pos.x+=6; snow.p.pos.y=1.7;
    snow.step(true); snow.step(true);
  }
  assert.equal(snow.a.value,1);
});

test('quarter orbit only advances at the right height and radial distance',()=>{
  const {step,p,a,spot} = trial('spire');
  for (const height of [200,415]) {
    p.pos.y=height;
    for(let i=0;i<60;i++) {
      p.pos.x=spot.x+80*Math.cos(i*.028);
      p.pos.z=spot.z+80*Math.sin(i*.028);
      step();
    }
    assert.equal(a.value>=1,height===415);
  }
});

test('three keepsakes change later activities without making them mandatory',()=>{
  const seen = new Set(['page','train','cocoa']);
  const show=trial('show');
  const stub=attempt(show.spot,seen);
  assert.equal(stub.part,1);
  assert.equal(stub.value,1/3);
  const express=trial('express');
  const pass=attempt(express.spot,seen);
  advance(express.spot,pass,express.p,.01,false,false);
  express.step();
  assert.ok(pass.window > express.a.window);
  const family=trial('snow');
  const sweet=attempt(family.spot,seen);
  family.move(8,921);
  assert.equal(family.step(true),false);
  assert.equal(family.a.part,0);
  advance(family.spot,sweet,family.p,.05,true,false);
  assert.equal(sweet.part,1);
});

test('rooftop landing uses the player gravity step before stargazing',async()=>{
  const {Player} = await import('../../src/player.js');
  const T = await import('three');
  const p = new Player(new T.PerspectiveCamera(),{floor:()=>190,hit:()=>false},
    {x:655.74,y:191.72,z:-289.43},{x0:-2000,x1:2000,z0:-2000,z1:2000});
  Object.assign(p,{active:true,mode:'walk',pitch:.6,thirdPerson:false});
  const {spot,a}=trial('roof');
  p.update(0);
  assert.equal(p.onGround,false);
  for (let i=0;i<41;i++) {
    p.update(.05);
    advance(spot,a,p,.05,false,false);
  }
  assert.equal(p.onGround,true);
  assert.ok(a.value>=1);
});
