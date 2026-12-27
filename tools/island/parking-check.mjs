// Run from the repository root. Cross-check the live island placement with
// independently projected extents and a world-space sweep across street IDs.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {expandCity} from '../../src/island/world.js';
import {RoadGraph} from '../../src/traffic.js';
import {wireCrossing} from '../../src/midtown/crossing.js';
import {parkCars,CAR_TYPES} from '../../src/cars.js';

const data=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url),'utf8'));
const city=expandCity(...['city','island/island','island/shops','island/banks'].map(data));
const graph=new RoadGraph(city.roads);
wireCrossing(graph);
const fleet=parkCars(graph,Object.keys(data('models/cars/manifest')));

const blocked=fleet.filter(car=>graph.onCrossing(car,CAR_TYPES[car.type]));
assert.equal(blocked.length,0,'parked on a crossing or blocking a street encounter');
const cars=fleet.map(({x,z,h,type})=>{
  const {len,w}=CAR_TYPES[type],c=Math.cos(h),s=Math.sin(h);
  assert.ok([x,z,c,s,len,w].every(Number.isFinite));
  return {x,z,type,axes:[[s,-c,len/2],[c,s,w/2]],radius:Math.hypot(len,w)/2};
}).sort((a,b)=>a.x-b.x);
assert.ok(cars.length>0,'expected parked cars');
const r=cars.reduce((m,car)=>Math.max(m,car.radius),0);
const clearance=.01;
const extent=(car,u,v)=>car.axes.reduce((total,[x,z,b])=>total+Math.abs(x*u+z*v)*b,0);
const close=[];
let tested=0;
for(let i=0;i<cars.length;i++){
  const a=cars[i];
  for(let j=i+1;j<cars.length;j++){
    const b=cars[j],dx=b.x-a.x,dz=b.z-a.z;
    if(dx>a.radius+r+clearance*2)break;
    if(Math.abs(dz)>a.radius+b.radius+clearance*2)continue;
    tested++;
    if([...a.axes,...b.axes].every(([u,v])=>
      Math.abs(u*dx+v*dz)<=extent(a,u,v)+extent(b,u,v)+clearance))close.push([a,b]);
  }
}
console.log(JSON.stringify({cars:cars.length,tested,clearance,blocked:blocked.length,conflicts:close.length,examples:close.slice(0,3)}));
assert.equal(close.length,0,'overlapping parked cars on adjoining streets');
