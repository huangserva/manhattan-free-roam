import test from 'node:test';
import assert from 'node:assert/strict';
import {SolidField} from '../../src/contacts.js';
import {WalkBuffers, steerWalker, walkFree} from '../../src/midtown/walkways.js';

test('plaza buffers on both sides of a tile and on the exact centre', () => {
  const buffers = new WalkBuffers([-11.8,12,1.8,22,-23,1.2]);
  for (const [x,z] of [[-12.3,11.9],[-11.8,12],[-11.4,12.3]]) {
    const person = {x,z};
    buffers.clear(person);
    assert.ok(Math.hypot(person.x+11.8,person.z-12)>=1.8-1e-7);
  }
  const person = {x:0,z:0};
  buffers.clear(person);
  assert.deepEqual(person,{x:0,z:0});
});

for (const fps of [20,30,60]) {
  for (const kind of ['bollard','planter','player']) {
    test('walk past a '+kind+' at '+fps+' Hz without cutting a corner', () => {
      const world = {contacts:new SolidField(),hitPoint:()=>false};
      const person = {x:0,y:0,z:4};
      const player = {mode:'walk',pos:{x:kind==='player'?0:5,y:1.7,z:0}};
      if (kind === 'bollard') world.contacts.post('iron',0,0,0,.145,1);
      if (kind === 'planter') world.contacts.box('planter',0,0,0,1,.77,.52,.22);
      const m = {s:0,pace:1.5};
      const dt = 1/fps;
      for (let i=0;i<fps*6;i++) {
        m.s+=m.pace*dt;
        const pose = {x:0,y:0,z:4-m.s,h:0};
        steerWalker(world, player, person, m, pose, dt, 1-Math.exp(-14*dt));
        assert.ok(walkFree(world, pose.x, pose.y, pose.z));
        assert.ok(Math.hypot(pose.x-player.pos.x,pose.z-player.pos.z)>=.586);
        assert.ok(Math.hypot(pose.x-person.x,pose.z-person.z)<2.31*dt);
        Object.assign(person,pose);
      }
      assert.ok(person.z<-3 && Math.abs(person.x)<.08,JSON.stringify(person));
    });
  }
}
