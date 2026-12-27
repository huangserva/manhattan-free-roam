import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {cabinetStyle,mountCabinet} from '../../src/island/shop-lanterns.js';

function street(gap=3) {
  const g=new BlockBatch(),bodies=[];
  return {g,street:()=>({gap}),clear:()=>true,streetTrees:[],stats:{},
    solid:(...shape)=>bodies.push(shape),bodies};
}
test('signage is local to the two districts and preserves eight different storefront trades',()=>{
  for(let i=0;i<8;i++){
    assert.equal(cabinetStyle('village',i,0),null);
    assert.equal(cabinetStyle('chinatown',i,0).id,i);
    assert.equal(cabinetStyle('korea',i,0).id,8+i);
    const cases=Array.from({length:60},(_,s)=>cabinetStyle('korea',i,s));
    assert.ok(cases.includes(null)&&cases.some(Boolean));
  }
});
test('each backlit cabinet has a left and a right face attached to its own pier and one bounding volume',()=>{
  for(const H of [4.3,5.8])for(let id=0;id<16;id++)for(const key of [0,291,7597]){
    const B=street(),g=B.g;
    assert.equal(mountCabinet(B,6,H,4,{id,key}),true);
    assert.equal(B.bodies.length,1);
    const [,x,y,z,w,h,d]=B.bodies[0];
    assert.ok(Math.abs(x)>2.8&&Math.abs(x)+w*.5<3);
    assert.ok(y>2.7&&y+h<H-.2&&z+d*.5<1.2);
    const sides=new Set();
    for(let i=0;i<g.count*3;i+=3){
      assert.ok(Math.abs(g.p[i]-x)<w*.5+.001);
      assert.ok(g.p[i+1]>=y-.001&&g.p[i+1]<=y+h+.001);
      assert.ok(Math.abs(g.p[i+2]-z)<d*.5+.001);
      if(g.attrib[i+2]!==249)continue;
      assert.equal(g.rgb[i],id);
      sides.add(Math.sign(g.n[i]));
    }
    assert.deepEqual(sides,new Set([1,-1]));
  }
});
test('the backplate gives way to branches, older fixtures, narrow walks and shallow lots',()=>{
  const test=B=>mountCabinet(B,6,4.3,4,{id:1,key:0});
  const b=street();
  b.streetTrees=[[-2.844,1]];
  assert.equal(test(b),false);
  b.streetTrees=[];
  b.clear=x=>x>0;
  assert.equal(test(b),false);
  assert.equal(test(street(.27)),false);
  assert.equal(mountCabinet(street(),5,4.3,1.2,{id:4,key:11}),false);
  assert.equal(mountCabinet(street(),5,4.3,4,null),false);
});
