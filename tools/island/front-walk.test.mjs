import test from 'node:test';
import assert from 'node:assert/strict';
import {pastTrees} from '../../src/island/porches.js';

test('the opening has room for the full projected tree bed even across a tile seam',()=>{
  const at={x:-1828.881239688132,z:2350.4693431413407};
  for(const yaw of [0,Math.PI/4,Math.PI/2,Math.PI,4.83]){
    const a=Math.cos(yaw),b=Math.sin(yaw);
    const B={g:{...at,a,b},street:()=>({ux:a,uz:b}),streetTrees:[]};
    assert.equal(pastTrees(B,0,2,2.2),2.2);
    B.streetTrees.push([at.x-2.74*b,at.z+2.74*a]);
    assert.ok(Math.abs(pastTrees(B,0,2,2.2)-1.22)<1e-6);
    assert.equal(pastTrees(B,3,2,2.2),2.2);
    B.street=()=>({ux:(a-b)*Math.SQRT1_2,uz:(a+b)*Math.SQRT1_2});
    assert.ok(Math.abs(pastTrees(B,0,2,2.2)-(2.74-.814-.706*Math.SQRT2))<1e-6);
    assert.equal(pastTrees(B,0,2,.8),.8);
  }
});
test('the projection of the actual Perry Street well clears the shortened or relocated stair',()=>{
  const a=Math.cos(.186979),b=-Math.sin(.186979),depth=1.58;
  const B={g:{a,b,x:-1828.881+b*depth,z:2350.469-a*depth},
    streetTrees:[[-1829,2351.30]],street:()=>({ux:a,uz:b})};
  const limit=pastTrees(B,0,2,depth);
  assert.ok(limit<.89&&limit>.8);
  assert.equal(pastTrees(B,2.68,2,depth),depth);
});
