// Offline right-of-way regression, complementary to last-cup-check.py.
// Replay the blocked crossing cases at their original tick rates, or run
// 240 deterministic arrivals with TRAFFIC_SEEDS=240. Uses the real island
// and its vehicle definitions. Walkers and parked cars have separate tests.
import {readFileSync} from 'node:fs';
import {expandCity} from '../../src/island/world.js';
const load=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url)));
const city=expandCity(load('city'),load('island/island'),load('island/shops'),load('island/banks'));

import {Vector3} from 'three';
import {RoadGraph,Traffic} from '../../src/traffic.js';
import {Player} from '../../src/player.js';
import {CAR_TYPES} from '../../src/cars.js';
import {Cycle} from '../../src/cycle/motion.js';
import {pilot,opening42,measure} from '../../src/matinee/path.js';
import {wireCrossing} from '../../src/midtown/crossing.js';
import assert from 'node:assert/strict';
const graph=new RoadGraph(city.roads);
wireCrossing(graph);
const cars=Object.keys(load('models/cars/manifest'));
const dtSeed=(seed,hz)=>{
  for(const n of graph.nodes){
    if(n.until)n.until=0;
    n.phase=-1;
    for(const e of n.out)if(e.cars.length)e.cars.length=0;
  }
  let rng=seed;
  Math.random=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);
  const start=opening42(),dt=1/hz,traffic=new Traffic(graph,cars);
  const p={pos:new Vector3(start.x,1.7,start.z),yaw:start.yaw,vel:new Vector3(),
    active:true,mode:'walk',onGround:true,figure:{},colliders:{hit:()=>false,floor:()=>0},
    key:()=>false,_axes:()=>({f:1,r:0,boost:false}),_carTest:Player.prototype._carTest,carTypes:CAR_TYPES,
    nearVehicles(x,z,y,r=8){return traffic.cars.filter(c=>(c.x-x)**2+(c.z-z)**2<r*r);}};
  const b=new Cycle(p);
  b.camera=()=>{};
  assert(b.start());
  const feet={x:start.x,z:start.z,y:0},obstacles=[feet,...b.wheels];
  traffic.arrive(start,start.opening);
  for(let k=0;k<(1+seed%9)*hz;k++)traffic.update(dt,p.pos,obstacles,p);
  let longest=0,held=0,i=0,stop=-1,where=0;
  b.paperCoach=(pos,h)=>pilot(i,pos,h,b.speed);
  let k=0;
  for(;k<85*hz&&b.distance<365;k++){
    b.update(dt);
    feet.x=p.pos.x;feet.z=p.pos.z;
    traffic.update(dt,p.pos,obstacles,p);
    assert.notEqual(b.obstacle(feet.x,feet.z,0,p.yaw),'car','rider contact, seed '+seed);
    held=b.wait?held+dt:0;
    if(held>longest)where=b.distance;
    longest=Math.max(longest,held);
    if(i!==2&&b.speed===0&&measure(i,p.pos,p.yaw).at){
      if(stop===-1)stop=k;
      if(k-stop>=hz*[3+seed%3,6][i]){
        i++;stop=-1;
      }
    }
  }
  assert.ok(i===2&&b.distance>364,'missed a stop or exit, seed '+seed);
  assert.ok(longest<30,'car and rider stuck at '+where+' m, seed '+seed);
  return longest;
};

const count=Number(process.env.TRAFFIC_SEEDS||0);
const seeds=count?Array.from({length:count},(_,i)=>i+1):[8,42,51,57,61,62,78,88,106,150,152,163,199,220,239,398,483,584,725,772];
const random=Math.random;
let maximum=0;
try{
  for(const seed of seeds)maximum=Math.max(maximum,dtSeed(seed,[20,30,24,60][seed%4]));
}finally{Math.random=random;}
console.log(seeds.length+' trips completed, longest stop for cars '+maximum.toFixed(2)+' s');
