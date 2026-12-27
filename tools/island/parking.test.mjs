import test from 'node:test';
import assert from 'node:assert/strict';
import {CAR_TYPES,parkCars} from '../../src/cars.js';
import {RoadGraph} from '../../src/traffic.js';
import {distinctSpaces,settleKerb} from '../../src/island/parallel-parking.js';

test('reject duplicates across block boundaries and on the return leg of a corner',()=>{
  const a={x:-.1,z:7.1,h:0,type:'pickup'};
  const b={x:.1,z:6.75,h:.03,type:'sedan'};
  const across={x:1.96,z:5.5,h:Math.PI/2,type:'taxi'};
  const clear={...across,x:3.87};
  const gap={x:-.1,z:13.16,h:.01,type:'suv'};
  assert.deepEqual(distinctSpaces([a,b,across,clear,gap],CAR_TYPES),[a,clear,gap]);
  assert.deepEqual(distinctSpaces([{...a,z:0},{...a,z:5.89}],CAR_TYPES).length,1);
});
test('a protected side or an illegal move retains the original position and paint',()=>{
  const row=[{s:15,car:{x:4,z:17,h:0,type:'sedan',tint:[1,1,1]}}];
  const before=structuredClone(row);
  const de={edge:{w:8.5,pts:[0,0,0,0,-120,0],len:120,bikeway:'right'}};
  const graph={pose:()=>assert.fail('no repositioning in bike lane')};
  settleKerb(row,de,graph,CAR_TYPES,1);
  de.edge.bikeway=null;
  graph.pose=(d,s,lat,p)=>Object.assign(p,{x:lat,z:-s,h:0});
  graph.onCrossing=()=>true;
  settleKerb(row,de,graph,CAR_TYPES,1);
  assert.deepEqual(row,before);
});
test('all four corners stay within the parking strip on either side',()=>{
  const widths=[7.75,8.5,9.2],seen=new Set(),tilt=new Set();
  for(const w of widths)for(let k=0;k<17;k++){
    const angle=k*.417,c=Math.cos(angle),s=Math.sin(angle);
    const graph=new RoadGraph([{p:[0,0,400*s,-400*c],c:2,k:0,w,o:1,l:1}]);
    const cars=parkCars(graph,['pickup'],139+k);
    assert.ok(cars.length>=11);
    assert.deepEqual(cars,parkCars(graph,['pickup'],139+k));
    for(const car of cars){
      const {w:width,len}=CAR_TYPES[car.type];
      const a=car.h-angle;
      const d=Math.abs(car.x*c+car.z*s);
      const r=(width*Math.abs(Math.cos(a))+len*Math.abs(Math.sin(a)))*.5;
      assert.ok(d+r<w*.5-.035);
      assert.ok(d-r>w*.5-2.25+.035);
      const u=car.x*s-car.z*c;
      assert.ok(u>12.99&&u<387.01);
      tilt.add(Math.round(a*1000));
      seen.add(car.type);
    }
  }
  assert.equal(seen.size,5);
  assert.ok(tilt.size>40);
});
