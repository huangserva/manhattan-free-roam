import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BufferAttribute} from 'three';
import {balconyCast,dressWalker,panelPositions,swatches} from '../../src/neighbours/wardrobe.js';

test('balcony above the Village bubble artist has a different cast and dye',()=>{
  const c=balconyCast(771500364);
  assert.notEqual(c.kit,'hoodie');
  assert.ok(swatches[c.shade]);
  for(let i=0;i<1000;i++){
    const seed=(Math.imul(i,2654435761)>>>0);
    const choice=balconyCast(seed);
    assert.ok(swatches[choice.shade]);
    assert.deepEqual(choice,balconyCast(seed));
  }
});
test('a row of walkers varies the silhouettes before reusing a shape',()=>{
  const line=[];
  for(let i=0;i<6;i++){
    const p={kind:3,x:i,y:0,z:0,phase:1.25};
    dressWalker(p,line,6);
    line.push(p);
  }
  assert.equal(new Set(line.map(p=>p.kind)).size,6);
  const last={kind:3,x:-1,y:0,z:0,phase:1.25};
  dressWalker(last,line,6);
  assert.equal(last.kind,3);
  assert.notEqual(last.jacket,line[0].jacket);
  assert.equal(last.phase,1.25);
});
test('single available model, separate floors and distant blocks',()=>{
  const crowd=[];
  for(let i=0;i<swatches.length;i++){
    const p={kind:0,x:0,y:0,z:i,phase:0};
    dressWalker(p,crowd,1);
    crowd.push(p);
  }
  assert.equal(new Set(crowd.map(p=>p.jacket)).size,swatches.length);
  for(const [y,z] of [[3.2,0],[0,35]]){
    const p={kind:0,x:0,y,z,phase:0};
    dressWalker(p,crowd,2);
    assert.equal(p.kind,0);
    assert.equal(p.jacket,null);
  }
});
test('decals retain both sleeves, shoulder heights and part offsets in bind space',()=>{
  const v=new BufferAttribute(new Float32Array([
    0,.63,.1, -.449,.75,.08, .451,.75,.1, 0,1.0001,.12, -.07,-.001,.1,
  ]),3);
  const w=new Uint8Array(21).fill(127);
  panelPositions(v,w,1);
  assert.deepEqual([...w],[127,127,127, 128,161,153, 13,191,148, 243,191,153, 128,255,158, 110,0,153, 127,127,127]);
});
