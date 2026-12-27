import test from 'node:test';
import assert from 'node:assert/strict';
import {address} from '../../src/midtown/sites.js';
import {plots,tenants} from '../../src/midtown/addresses.js';
import {doorway,walkOut,entrance} from '../../src/midtown/entrances.js';
import {lampSites} from '../../src/island/kerbs.js';

const west={site:'west',x0:414.6,z0:-323.3,x1:352.9,z1:-357.3};
test('shared storefront widths preserve the arrival position at The Lantern',()=>{
  const row=plots(west);
  assert.deepEqual(row.map(p=>p.id),[0,1,2,3,4,5,6]);
  const s=row[0],x=entrance(s.id,s.kind).doorX;
  const door=doorway(s,x,0,1.7),spawn=doorway(s,x,walkOut,1.7);
  assert.ok(Math.abs(spawn.x-355.83855242)<.000001);
  assert.ok(Math.abs(spawn.z+353.00551158)<.000001);
  assert.ok(Math.abs(Math.hypot(door.x-spawn.x,door.z-spawn.z)-walkOut)<1e-7);
  assert.deepEqual(plots({...west,site:'partition'}),[]);
  assert.deepEqual(plots({...west,site:'return'}),[]);
  assert.deepEqual(tenants('south',-101),[]);
  assert.equal(address(282,328.2,-348.8,450.1,-280.6),'');
});

test('keep the streetlight and its collision off both ends and the middle of the approach',()=>{
  const s=plots(west)[0],x=entrance(s.id,s.kind).doorX;
  const old={x:355.5438071019227,z:-352.8209197903856};
  for(const p of [old,...[0,.25,.5,.75,1].map(t=>doorway(s,x,t*walkOut,1.7))]){
    const fit=lampSites({trees:[]},()=>1,[],[west]);
    const at=fit(p.x,8,p.z,s.s,s.c);
    assert.ok(at);
    for(let i=0;i<=50;i++){
      const sample=doorway(s,x,walkOut*i/50,1.7);
      assert.ok(Math.hypot(at.x-sample.x,at.z-sample.z)>=1.08);
    }
  }
});
