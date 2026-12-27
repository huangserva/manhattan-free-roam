import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Vector3} from 'three';
import {extraScans} from '../../src/island/weathering.js';
import {soilMap} from '../../src/island/soil.js';

function maps(){
  const env={};
  for(const key of ['uRepair','uTurf','uFinish','uPlane']){
    env[key]={value:null};
    env[key+'On']={value:0};
  }
  return env;
}

test('A quick start loads no optional surface until the detail layer and autumn are both on',async ()=>{
  const urls={uRepair:'road',uTurf:'park',uFinish:'wall',uPlane:'bark'},env=maps(),calls=[];
  const step=extraScans(async url=>{calls.push(url);return {value:url};},urls,env);
  step(true,0,40);step(false,1,100);step(true,0,150);
  assert.deepEqual(calls,[]);
  step(true,1,210);step(true,1,211);
  await Promise.resolve();
  step(true,1,250);
  assert.equal(env.uRepairOn.value,0);
  step(true,1,660);
  assert.equal(env.uTurfOn.value,.5);
  step(true,1,1070);
  assert.equal(env.uFinishOn.value,1);
  step(true,0,1080);
  assert.equal(env.uFinishOn.value,0);
  step(false,1,1100);
  assert.equal(env.uRepairOn.value,0);
  step(true,1,1800);
  for(const [key,url] of Object.entries(urls)){
    assert.equal(env[key].value,url);
    assert.equal(env[key+'On'].value,1);
  }
  assert.deepEqual(calls,Object.values(urls));
});

test('Failed and late maps cannot block another finish or tint a winter session',async t=>{
  const warnings=t.mock.method(console,'warn',()=>{});
  const env=maps();
  let arrive;
  const step=extraScans(async url=>{
    if(url==='road'||url==='bark')throw Error('offline');
    if(url==='wall')return new Promise(done=>{arrive=done;});
    return {value:'leaves'};
  },{uRepair:'road',uTurf:'park',uFinish:'wall',uPlane:'bark'},env);
  step(true,1,0);
  await new Promise(setImmediate);
  step(true,1,10);
  step(true,1,885);
  assert.equal(env.uTurfOn.value,1);
  assert.equal(env.uFinishOn.value,0);
  arrive({value:'masonry'});
  await new Promise(setImmediate);
  step(true,0,1300);
  assert.equal(env.uFinishOn.value,0);
  assert.equal(env.uTurfOn.value,0);
  step(true,1,1500);
  step(true,1,1910);
  assert.equal(env.uFinishOn.value,.5);
  assert.equal(env.uRepairOn.value,0);
  assert.equal(env.uPlaneOn.value,0);
  assert.equal(warnings.mock.callCount(),2);
});

test('A root plate stays at the same world texels, including at negative tile boundaries',()=>{
  const env={uSoil:{},uRootSite:{value:new Vector3()}};
  const trees={data:[-6.375,-11.875,1,10.625,7.875,1,8.375,0,0],heights:[13,17,0],
    nearby:()=>[2,1,0]};
  const update=soilMap(trees,env),tex=env.uSoil.value,origin=env.uRootSite.value;
  const {width,data}=tex.image;
  const byte=(x,z)=>data[Math.floor(((x-origin.x)*origin.z+.5)*width)+width*Math.floor(((z-origin.y)*origin.z+.5)*width)];
  update({x:-4,z:-4,y:2},true);
  assert.equal(byte(-6.375,-11.875),255);
  assert.equal(byte(10.625,7.875),255);
  assert.equal(byte(8.375,0),0);
  assert(byte(-6.875,-11.875)>byte(-7.125,-11.875));
  const v=tex.version;
  const patch=()=>Array.from({length:160**2},(_,i)=>byte((i%160-80+.5)/4,(Math.floor(i/160)-80+.5)/4));
  const before=patch();
  update({x:-5,z:3,y:1},true);
  assert.equal(tex.version,v);
  update({x:16,z:-17,y:3},true);
  assert(tex.version>v);
  assert.deepEqual(patch(),before);
  update({x:16,z:-17,y:60},true);
  assert.equal(origin.z,0);
  update({x:16,z:-17,y:2},false);
  assert.equal(origin.z,0);
  update({x:16,z:-17,y:2},true);
  assert.deepEqual(patch(),before);
  update({x:2990,z:-4111,y:1.3},true);
  assert(data.every(v=>v===0));
});

test('All four optional map files together stay below 450 kB',async()=>{
  let total=0;
  for(const name of ['turf','repairs','patina','platanus']){
    const bytes=await readFile(new URL('../../src/midtown/maps/'+name+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    total+=bytes.length;
  }
  assert(total<450000,total+' bytes');
});
