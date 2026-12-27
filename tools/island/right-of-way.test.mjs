import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {RoadGraph,Traffic} from '../../src/traffic.js';
import {Player} from '../../src/player.js';
import {CAR_TYPES} from '../../src/cars.js';
import {Cycle} from '../../src/cycle/motion.js';
import {queueSpeed,rearGap} from '../../src/cycle/clearance.js';
import {perry} from '../../src/island/courses.js';

test('a queue slows the bike before contact but does not control an adjacent lane',()=>{
  const car={x:0,z:-8,h:0,half:2.3,de:{},v:2};
  const ceiling=()=>queueSpeed([car],{x:0,z:0},0,Infinity);
  assert(ceiling()>2&&ceiling()<10);
  car.z=-4;
  assert.equal(ceiling(),2);
  car.v=0;
  assert.equal(ceiling(),0);
  car.x=-2;
  assert.equal(ceiling(),Infinity);
  car.x=0;car.z=7;
  assert.equal(ceiling(),Infinity);
  car.z=-5;car.h=Math.PI/2;
  assert.equal(ceiling(),Infinity);
});

test('the back of a turning bus clears the junction later than the cab in both directions',()=>{
  for(const sign of [1,-1]){
    const a=new RoadGraph([{k:0,c:1,l:2,w:10,p:[-37,0,0,0]},
      {k:0,c:1,l:2,w:10,p:[0,0,0,-37]}]);
    const one=a.edges[0].fwd,two=a.edges[1].fwd;
    const [de,next]=sign>0?[one,two]:[a.edges[1].rev,a.edges[0].rev];
    const rider=sign>0?{x:0,z:5}:{x:5,z:0},yaw=sign>0?0:-Math.PI/2;
    const bus={half:6,lat:1.3,v:7,de,next,s:36};
    assert(rearGap(bus,rider,yaw)<0);
    assert.equal(rearGap(bus,rider,yaw+Math.PI),Infinity);
    Object.assign(bus,{enteredFrom:de,de:next,next:null,s:1.7});
    assert(rearGap(bus,rider,yaw)<0);
    bus.s=9;
    assert.equal(rearGap(bus,rider,yaw),Infinity);
  }
});

test('a queued approach gets the next turn even if another lane always updates first',()=>{
  const traffic=new Traffic({}),node={phase:1,until:3};
  for(let tick=10;tick<=41;tick++){
    traffic.time=tick/10;
    traffic._turn(node,1);
    traffic._turn(node,2);
    traffic._turn(node,3);
  }
  assert.equal(node.phase,2);
  const end=node.until;
  for(let t=4.2;t<end+1.27;t+=.1){
    traffic.time=t;
    traffic._turn(node,1);
    traffic._turn(node,2);
    traffic._turn(node,3);
  }
  assert.equal(node.phase,3);
  // A driver who turned away cannot keep the next grant.
  traffic.time=node.until+2;
  assert.equal(traffic._turn(node,4),true);
});

function journey(graph,seed,hz){
  let rng=seed;
  Math.random=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);
  const dt=1/hz,traffic=new Traffic(graph);
  const p={pos:new Vector3(perry.x,1.7,perry.z),yaw:perry.yaw,vel:new Vector3(),
    active:true,mode:'walk',onGround:true,figure:{},colliders:{hit:()=>false,floor:()=>0},
    key:()=>false,_axes:()=>({f:1,r:0}),_carTest:Player.prototype._carTest,carTypes:CAR_TYPES,
    nearVehicles(x,z,y,r=8){return traffic.cars.filter(c=>(c.x-x)**2+(c.z-z)**2<r*r);}};
  const b=new Cycle(p);
  b.camera=()=>{};
  assert(b.start());
  const feet={x:perry.x,z:perry.z,y:0},obstacles=[feet,...b.wheels];
  traffic.arrive(perry,perry.opening);
  for(let k=0;k<10*hz;k++)traffic.update(dt,p.pos,obstacles,p);
  let longest=0,held=0;
  for(let k=0;k<90*hz&&b.distance<370;k++){
    b.update(dt);
    feet.x=p.pos.x;feet.z=p.pos.z;
    traffic.update(dt,p.pos,obstacles,p);
    if(b.obstacle(feet.x,feet.z,0,p.yaw)==='car')assert.fail('Contact at '+b.distance+' m, seed '+seed+', '+hz+' Hz');
    held=b.wait?held+dt:0;
    longest=Math.max(longest,held);
  }
  assert(b.distance>=370,'Stopped at '+b.distance+' m, seed '+seed+', '+hz+' Hz');
  for(const n of graph.nodes){
    n.until=0;n.phase=-1;
    for(const e of n.out)e.cars.length=0;
  }
  return longest;
}

// Repeat with e.g. TRAFFIC_SEEDS=1000 node --test tools/island/right-of-way.test.mjs
// Uses the real moving traffic and bicycle contacts. No pedestrians,
// parked cars, street furniture, graphics or user steering in this fixture.
test('Perry Street, moving traffic and the five cyclist contact points',()=>{
  const {roads}=JSON.parse(readFileSync(new URL('../../public/island/island.json',import.meta.url)));
  const graph=new RoadGraph(roads),random=Math.random;
  const repeat=Number(process.env.TRAFFIC_SEEDS||0);
  const seeds=repeat?Array.from({length:repeat},(_,i)=>i+1):[10,16,130,187,188,194,309,372,442,619];
  try{
    for(const rate of [20,30,60]){
      let longest=0;
      for(const seed of seeds)longest=Math.max(longest,journey(graph,seed,rate));
      console.log(rate+' Hz · '+seeds.length+' rides · longest stop '+longest.toFixed(2)+' s');
    }
  }finally{Math.random=random;}
});
