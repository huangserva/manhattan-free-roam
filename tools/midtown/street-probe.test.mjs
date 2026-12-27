import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Colliders} from '../../src/collide.js';
import {streetProbe,streetUniforms} from '../../src/cycle/street-probe.js';

const {uStreetOrigin:{value:origin},uStreetFacing:{value:map}}=streetUniforms;
const texel=(x,z)=>{
  const i=(Math.floor(x-origin.x)+Math.floor(z-origin.y)*map.image.width)*4;
  return Array.from(map.image.data.subarray(i,i+4));
};
const box=(x,z,w,h,base=0)=>({p:[x,z,x+w,z,x+w,z+w,x,z+w],h,m:base});

test('Car reflection field uses actual local walls, corner positions, heights and tree crowns',()=>{
  const focus=streetProbe({
    colliders:new Colliders([box(-1842,2359,7,19),box(-1857,2367,6,7),box(-1850,2341,9,42,15)]),
    trees:{sprays:true,cells:new Map(),data:[-1848.5,2361.5,1],heights:[12],nearby:()=>[0]},
  });
  focus({x:-1847.9,z:2360.2,y:1.42});
  assert.equal(origin.w,1);
  assert.deepEqual(texel(-1843.5,2362.5),[1.5,0,19,0]);
  assert.deepEqual(texel(-1843.5,2357.5),[1.5,1.5,19,0]);
  assert.equal(texel(-1858.5,2368.5)[2],7);
  assert.equal(texel(-1848.5,2361.5)[3],12);
  assert.equal(texel(-1842.5,2340.5)[2],0,'A high overhang is not a ground floor');
  assert.equal(texel(-1894.5,2360.5)[2],0);
  assert.ok(map.image.data.byteLength<=324*1024);
});

test('Grid updates stay bounded, with identical results in overlapping blocks',()=>{
  const focus=streetProbe({colliders:new Colliders([box(10,6,7,14)])});
  focus({x:0,z:0,y:1.7});
  const before=map.version,edge=texel(8.5,9.5);
  for(let x=0;x<=14;x++)focus({x,z:0,y:1.4});
  assert.equal(before,map.version);
  focus({x:14.1,z:0,y:1.4});
  assert.equal(before+1,map.version);
  assert.deepEqual(texel(8.5,9.5),edge);
  focus({x:40,z:0,y:120});
  assert.equal(origin.w,0);
  assert.equal(before+1,map.version);
  focus({x:15,z:0,y:1.4});
  assert.equal(origin.w,1);
  assert.equal(before+1,map.version);
  focus({x:270,z:270,y:1.4});
  assert.ok(map.image.data.every(x=>x===0),'No previous street left over after a jump');
  streetProbe()({x:0,z:0,y:0});
  assert.equal(origin.w,0);
});
