import test from 'node:test';
import assert from 'node:assert/strict';
import { Traffic, RoadGraph } from '../../src/traffic.js';
import { Pedestrians } from '../../src/pedestrians.js';

// Two similar grids far enough apart to invalidate every old entity.
const origin={x:0,y:0,z:0,yaw:0},target={x:1830,y:0,z:2500,yaw:0};
const roads=[];
for(const {x,z} of [origin,target])for(let i=-5;i<=5;i++){
  for(let j=-5;j<=5;j++)for(const sign of [-1,1]){
    const u=x+42*i,v=z+65*j;
    for(const k of [0,1]){
      const offset=k?sign*7.4:0;
      const p=sign>0?[u+offset,v,u+offset,v+65]:[u,v+offset,u+42,v+offset];
      roads.push({k,p,w:k?2.6:11,l:2,c:1});
    }
  }
}
function trial(seed,jump){
  const random=Math.random;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  try{
    const graph=new RoadGraph(roads),traffic=new Traffic(graph),peds=new Pedestrians(roads);
    function frame(dest){
      peds.update(0,dest,traffic.cars);traffic.update(0,dest,[]);
    }
    frame(origin);
    const cars=traffic.cars.slice(),walkers=peds.people.slice();
    if(jump){traffic.arrive(target);peds.arrive(target);}
    frame(target);
    assert.ok(cars.every(c=>!c.de.cars.includes(c)));
    assert.ok(walkers.every(p=>!peds.people.includes(p)));
    const range=o=>Math.hypot(o.x-target.x,o.z-target.z);
    const corridor=o=>o.z<=target.z && o.z>target.z-12 && Math.abs(o.x-target.x)<2;
    if(jump){
      assert.ok(peds.people.some(p=>range(p)<36));
      assert.ok(traffic.cars.some(c=>range(c)<69));
      assert.ok(peds.people.every(p=>range(p)>=4.5 && !corridor(p)));
      assert.ok(traffic.cars.every(c=>range(c)>=17 && !corridor(c)));
      assert.ok(traffic.cars.every(c=>c.de.cars.includes(c)));
      const same=peds.people.slice(),flow=traffic.cars.slice();
      frame({...target,x:target.x+.02});
      assert.ok(same.every(p=>peds.people.includes(p)));
      assert.ok(flow.every(c=>traffic.cars.includes(c)));
    }else{
      // Unflagged movement (including the director) must remain unchanged.
      assert.ok(peds.people.every(p=>range(p)>=110));
      assert.ok(traffic.cars.length<=8);
    }
  }finally{Math.random=random;}
}
test('A flagged jump populates real new lanes beyond a clear rider corridor',()=>{
  for(let seed=1;seed<=12;seed++)trial(seed,true);
});
test('A camera cut alone does not trigger visible spawns',()=>trial(17,false));
