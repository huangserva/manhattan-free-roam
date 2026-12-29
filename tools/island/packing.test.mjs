import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {encodeGrid} from './bundle.mjs';
import {readGrid} from '../../src/island/read-grid.js';
import {writeSamples,readSamples} from '../../src/model-slices.js';
import {harborRequest,inSlices} from '../../src/island/horizon/stream.js';

const bytes=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);

for(const name of ['city','island/island']){
  test(name+' packing preserves every coordinate and feature index',()=>{
    const input=readFileSync(new URL('../../public/'+name+'.json',import.meta.url));
    const encoded=encodeGrid(input);
    assert.ok(encoded.byteLength<input.byteLength);
    // Avoid printing the entire city on an assertion failure.
    assert.ok(JSON.stringify(readGrid(bytes(encoded)))===JSON.stringify(JSON.parse(input)));
  });
}

test('grid reader handles precision fallbacks, holes and invalid records',()=>{
  const source={buildings:[{p:[-0.1,0,2.4,-456.1,100,333.4],o:[[1.33333,0.3],[5.7,-6.4]]}],
    roads:[{p:[]}],trees:[1.8,-3,3.21,-1.9,2,9.08],shore:[-178.9,50.1]};
  const encoded=encodeGrid(Buffer.from(JSON.stringify(source)));
  assert.deepEqual(readGrid(bytes(encoded)),source);
  assert.throws(()=>readGrid(bytes(encoded.subarray(0,-1))));
  assert.throws(()=>readGrid(bytes(Buffer.concat([encoded,Buffer.alloc(1)]))));
  encoded[0]=0;
  assert.throws(()=>readGrid(bytes(encoded)));
});

test('collision samples retain precision, empty cells, offsets and ownership',()=>{
  const top=new Float32Array([13,Infinity,1.004,-Infinity,-0]).subarray(1);
  const piers=new Float64Array([0,1/3,-340.1014]).subarray(1);
  const data=writeSamples({kind:'pier'}, {top,piers});
  const shifted=new Uint8Array(data.byteLength+11);
  shifted.set(data,3);
  const part=shifted.subarray(3,3+data.length);
  const state=readSamples(part);
  assert.throws(()=>readSamples(part.subarray(0,-1)));
  assert.throws(()=>readSamples(shifted.subarray(3)));
  shifted.fill(0);
  assert.deepEqual(state,{kind:'pier',top,piers});
});

test('shore loads share one request, back off on failure and stop after recovery',async()=>{
  let time=1000,calls=0;
  const {request,due}=harborRequest(async()=>++calls>=3,()=>time);
  assert.ok(due());
  const a=request();
  assert.equal(a,request());
  assert.ok(!due());
  assert.equal(await a,false);
  assert.equal(calls,1);
  time+=2099;
  assert.ok(!due());
  time++;
  assert.ok(due());
  assert.equal(await request(),false);
  time+=4199;
  assert.ok(!due());
  time++;
  assert.ok(due());
  assert.equal(await request(),true);
  time+=200000;
  assert.ok(!due());
  assert.equal(await request(),true);
  assert.equal(calls,3);
});

test('incremental builds return complete results and propagate errors',async()=>{
  function* steps(fail){
    let count=0;
    for(let i=0;i<5;i++){ yield i; count++; }
    if(fail)throw new Error('missing shore');
    return count;
  }
  assert.equal(await inSlices(steps(false),()=>false),5);
  await assert.rejects(inSlices(steps(true),()=>true),/missing shore/);
});
