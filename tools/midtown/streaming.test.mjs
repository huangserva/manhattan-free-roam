import test from 'node:test';
import assert from 'node:assert/strict';
import {SolidField} from '../../src/contacts.js';
import {Pedestrians} from '../../src/pedestrians.js';
import {walkFree} from '../../src/midtown/walkways.js';

function street(){
  const peds=new Pedestrians([{k:1,w:3.25,p:[0,18,0,-18]}],{count:0});
  const contacts=new SolidField();
  peds.world={contacts, hitPoint:(x,z)=>x<-.17};
  const person=(x,z,y=0)=>{
    const p={x,y,z,h:0,state:'walk'};
    peds.people.push(p);
    peds._motion.set(p,{nextProbe:.1});
    return p;
  };
  return {peds,contacts,person};
}

test('late window boxes clear the walkers who arrived before the building',()=>{
  const {peds,contacts,person}=street();
  const p=person(0,0), beside=person(.75,1.34), upstairs=person(0,0,5);
  const shelf=contacts.box('flower box',-.025,1.12,0,1.27,.52,.39,-Math.PI/2,{visible:true});
  assert.equal(walkFree(peds.world,p.x,p.y,p.z),false);
  peds.fitStreet([shelf]);
  assert.equal(peds.people.length,3);
  assert.ok(walkFree(peds.world,p.x,p.y,p.z));
  assert.ok(p.x>.5 && p.x<1.21 && p.z===0);
  assert.equal(peds._motion.get(p).nextProbe,0);
  assert.deepEqual([beside.x,beside.z,upstairs.x,upstairs.z],[.75,1.34,0,0]);
  const x=p.x;
  peds.fitStreet([shelf]);
  assert.equal(p.x,x);
});

test('a blocked path is reseeded offscreen instead of moving a person into the player',()=>{
  const {peds,contacts,person}=street();
  const p=person(0,0),other=person(3,0);
  peds.walker={pos:{x:1,y:1.7,z:0}};
  peds.fitStreet([contacts.post('stand',0,0,0,.32,1.35,{visible:true})]);
  assert.deepEqual(peds.people,[other]);
  assert.equal(peds._motion.has(p),false);
});
