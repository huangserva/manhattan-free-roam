import test from 'node:test';
import assert from 'node:assert/strict';
import {RoadGraph} from '../../src/traffic.js';
import {CAR_TYPES,parkCars} from '../../src/cars.js';
import {crossingTest} from '../../src/island/crosswalks.js';
import {clearViews,finishesFor,residentialRow} from '../../src/island/parking-rows.js';
import {callSheet} from '../../src/neighbours/places.js';
import {loadingBays,stopAt} from '../../src/matinee/path.js';
import {stops} from '../../src/cycle/delivery-stops.js';

const road={k:0,c:2,p:[14,720,14,987],w:8.5,l:1,o:1};
const cars=(r,s=17)=>parkCars(new RoadGraph([r]),['pickup'],s);

test('an occupied curb never swaps into a protected side, even at the start of a car row',()=>{
  for(let seed=0;seed<32;seed++){
    for(const side of ['right','left']){
      const traffic=cars({...road,bk:side},seed);
      assert.ok(traffic.length>=10);
      for(const v of traffic)assert.ok(side==='right'?v.x>14:v.x<14);
    }
    assert.equal(cars({...road,bk:'both'},seed).length,0);
  }
  for(const opts of [{cls:1},{w:8.08},{w:12},{oneway:false},{lanes:2}])
    assert.equal(residentialRow({cls:2,w:8.5,oneway:true,lanes:1,pts:[0,0],...opts}),undefined);
});

test('editing one row leaves all later variations on unrelated streets unchanged',()=>{
  const other={...road,p:[95,552,95,978],w:10.1};
  for(let seed=0;seed<12;seed++){
    const run=(w)=>parkCars(new RoadGraph([{...road,w},other]),['pickup'],seed).filter(c=>c.x>72);
    assert.deepEqual(run(8.5),run(10.5));
  }
});

test('instant photos and paper throws have a clear line across the parking strip',()=>{
  const clips=crossingTest([],clearViews()),site=callSheet();
  assert.equal(clearViews().length,site.length+stops.length+loadingBays().length);
  for(const i of [0,1]){
    const p=stopAt(i);
    assert.ok(clips({...p,h:p.yaw},CAR_TYPES.taxi));
  }
  for(const row of site){
    for(const t of [0,.12,.28,.5,.67,.95,1]){
      const pos={x:row.lead.x*(1-t)+row.tx*t,z:row.lead.z*(1-t)+row.tz*t,h:row.lead.yaw};
      assert.equal(clips(pos,CAR_TYPES.suv),true);
    }
  }
  assert.equal(clips({x:1e5,z:0,h:0},CAR_TYPES.van),false);
});

test('paint variations leave wheels in the original slots, taxis and unmarked delivery vans untouched',()=>{
  const row=['suv','sedan','sedan','pickup','van','taxi'].map((type,i)=>({s:i*6.4,
    car:{x:100,z:i*6.4,type,tint:CAR_TYPES[type].tint||[1,1,1]}}));
  const a=structuredClone(row);
  finishesFor(row,457);
  assert.deepEqual(row.slice(4),a.slice(4));
  for(let i=1;i<4;i++)assert.notDeepEqual(row[i].car.tint,row[i-1].car.tint);
  assert.deepEqual(row.map(q=>q.s),a.map(q=>q.s));
});
