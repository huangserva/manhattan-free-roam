import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { RoadGraph, Traffic } from '../../src/traffic.js';
import { cycleCrossing } from './cycle-crossing.js';
import { Player } from '../../src/player.js';
import { Surfaces } from '../../src/surfaces.js';
import { Colliders } from '../../src/collide.js';
import { SolidField } from '../../src/contacts.js';
import { Cycle, AXLE, CRANK, STREET_PITCH } from '../../src/cycle/motion.js';
import { walkingGap } from '../../src/cycle/clearance.js';
import { steerWalker } from '../../src/midtown/walkways.js';
import { installCycle } from '../../src/cycle/index.js';

function world({buildings=[],roads=[],visitors=[],people=[],cars=[]}={}) {
  const walls=new Colliders(buildings);
  walls.contacts=new SolidField();
  const player=new Player(new T.PerspectiveCamera(),walls,{x:0,y:1.7,z:0},
    {x0:-90,x1:90,z0:-90,z1:90});
  player.mode='walk';player.active=player.onGround=true;
  player.surfaces=new Surfaces(roads);
  player.visitors=visitors;
  player.nearVehicles=()=>cars;
  player.carTypes={sedan:{len:4.6,w:1.85,h:1.45}};
  player.cycle=new Cycle(player,{peds:{people}});
  return player;
}
function move(p,seconds,buttons=[],fps=45) {
  p.keys=new Set(buttons);
  for(let i=0;i<Math.round(seconds*fps);i++)p.update(1/fps);
}
function ride(p) {
  assert.ok(p.startCycle(),p.cycle.reason);
  assert.equal(p.mode,'walk');
  assert.equal(p.visibleFigure,null);
}
const sprint=['KeyW','ShiftLeft'];

test('look up at a balcony from the saddle without steering or sinking the chase camera',()=>{
  const p=world();ride(p);
  const ray=new T.Vector3();
  p.thirdPerson=false;
  p.look(-1400,-700);move(p,.5);
  p.camera.getWorldDirection(ray);
  assert.ok(ray.y>.82 && ray.x<0);
  assert.equal(p.yaw,0);
  assert.equal(p.cycle.orbit,-1.45);
  p.look(18,0);move(p,1.6);
  assert.ok(p.cycle.orbit>-1.45 && p.cycle.orbit<-1.36);
  assert.ok(p.cycle.pitch < -1);
  p.thirdPerson=true;move(p,.1);
  assert.ok(p.camera.position.y>.8 && p.cycle.pitch>=-.12);
  p.thirdPerson=false;
  p.look(0,-400);move(p,4,['KeyW']);
  assert.ok(Math.abs(p.cycle.pitch-STREET_PITCH)<.09 && Math.abs(p.cycle.orbit)<.001);
  assert.equal(p.yaw,0);
});

test('starts on foot, mounts once, rings without key repeat, dismounts to walk or flight',()=>{
  const p=world();
  p.onGround=false;
  assert.equal(p.startCycle(),false);
  assert.equal(p.cycle.reason,'ground');
  p.onGround=true;
  ride(p);
  assert.ok(p.ringBell());assert.equal(p.ringBell(),false);
  move(p,.5,['KeyW']);
  assert.ok(p.ringBell());
  assert.equal(p.startCycle(),true);
  const d=p.cycle.distance;
  move(p,.1,['Space']);assert.ok(p.stopCycle());
  assert.ok(p.visibleFigure && !p.cycling && !p.key('Space'));
  assert.equal(p.speed,0);
  ride(p);
  assert.ok(p.cycle.distance>=d);
  p.toggleMode();
  assert.ok(!p.cycling && p.mode==='fly');
});
test('coasting keeps the chain still, orbit does not steer, pause does not advance',()=>{
  const p=world();ride(p);
  move(p,2,sprint);
  assert.ok(p.speed>10);
  const {phase,roll,speed}=p.cycle;
  move(p,.25);
  assert.equal(p.cycle.phase,phase);
  assert.notEqual(p.cycle.roll,roll);
  assert.ok(p.speed>0 && p.speed<speed);
  p.look(95,46);p.update(.016);
  assert.ok(p.cycle.orbit>.28 && !p.yaw);
  const d=p.cycle.distance;
  p.active=false;move(p,.3);
  assert.equal(p.cycle.distance,d);
  p.active=true;move(p,.5,['KeyW','KeyD']);
  assert.ok(p.yaw>.21 && p.cycle.steer>0 && p.cycle.lean>0);
  p.pos.x+=12;
  p.update(.02);
  assert.equal(p.cycling,false);
});
test('ample braking on both surfaces, longer stopping distance on slush',()=>{
  const distance=wet=>{
    const p=world();ride(p);p.cycle.wet=wet;
    move(p,3,sprint);
    const d=p.cycle.distance;
    move(p,.2,['Space']);
    assert.ok(p.cycle.skid>.24 && p.cycle.brake);
    move(p,1.4,['Space']);
    assert.equal(p.speed,0);
    return p.cycle.distance-d;
  };
  const dry=distance(0),slush=distance(1);
  assert.ok(slush>dry && slush<15);
});
test('frame pacing does not change the trip appreciably',()=>{
  const trial=fps=>{
    const p=world();ride(p);move(p,3,sprint,fps);move(p,.5,['KeyW','KeyA'],fps);
    return p;
  };
  const slow=trial(10),fast=trial(120);
  assert.ok(fast.pos.distanceTo(slow.pos)<.2);
  assert.ok(Math.abs(slow.yaw-fast.yaw)<.03);
});
test('a bollard narrower than a frame at sprint speed blocks the whole bicycle',()=>{
  const p=world();
  p.colliders.contacts.post('post',0,0,-55,.032,.9);
  ride(p);
  move(p,6,sprint,6);
  assert.ok(p.pos.z>-54.1 && p.pos.z<-53.9);
  assert.equal(p.cycle.reason,'blocked');
  move(p,1,['KeyS']);
  assert.ok(p.pos.z>-53 && p.cycle.speed<0);
});
test('solid wall, furniture, parked car, visitor, passer-by and shop thresholds stop both wheels',()=>{
  const visitor={x:0,y:0,z:-5};
  for(const [p,reason] of [
    [world({buildings:[{h:12,p:[-5,-5,5,-5,5,-7,-5,-7]}]}),'blocked'],
    [world({cars:[{x:0,y:0,z:-7.3,h:0,type:'sedan'}]}),'car'],
    [world({visitors:[visitor]}),'pedestrian'],
    [world({people:[visitor]}),'pedestrian'],
    [world(),'door'],[world(),'bench']
  ]){
    if(reason==='door')p.cycle.door=(x,y,z)=>z< -5;
    if(reason==='bench')p.colliders.contacts.box('bench',0,0,-5.25,2,.7,.5);
    ride(p);
    move(p,1.7,sprint);
    assert.equal(p.cycle.reason,reason==='bench'?'blocked':reason);
    assert.ok(p.pos.z>=-4.11 && p.pos.z<-3.6,p.pos.z);
    assert.equal(p.speed,0);
    move(p,.95,['KeyS']);
    assert.ok(p.pos.z>-3.3 && !p.cycle.reason);
  }
});
test('shoreline blocks walking, jumping and cycling, but permits leaving the water and crossing a deck',()=>{
  const shore=(x,z)=>z< -2;
  for(const mode of ['walk','jump','cycle']){
    const p=world();p.colliders.water=shore;
    if(mode==='cycle')ride(p);
    move(p,1.7,mode==='jump'?[...sprint,'Space']:sprint);
    assert.ok(p.pos.z>=-2 && p.pos.z<-.99,p.pos.z);
    if(mode==='cycle')assert.equal(p.cycle.reason,'water');
  }
  const swimmer=world();
  swimmer.colliders.water=shore;swimmer.pos.z=-4;
  move(swimmer,1,['KeyS']);
  assert.ok(swimmer.pos.z> -2);
  for(const bike of [true,false]){
    const p=world({roads:[{p:[0,0,0,-20],w:5,y:[0,1.09]}]});
    p.colliders.water=shore;
    if(bike)ride(p);
    move(p,1.6,sprint);
    assert.ok(p.pos.z< -5 && p.pos.y>1.95);
  }
});
test('traffic at deck height blocks the bicycle, traffic under the bridge does not',()=>{
  for(const high of [true,false]){
    const p=world({roads:[{p:[0,1,0,-25],w:5,y:[7,7]}],
      cars:[{x:0,z:-7.3,y:high?7:0,h:0,type:'sedan'}]});
    p.pos.y=8.7;
    ride(p);move(p,1.7,sprint);
    assert.equal(p.cycle.reason,high?'car':'');
    assert.ok(high?p.pos.z>=-4.11:p.pos.z<-7.3);
    assert.ok(Math.abs(p.pos.y-8.7)<.001);
  }
});
test('a close car clears first, an approaching car gives way, both continue afterwards',()=>{
  const graph=new RoadGraph([{k:0,c:1,n:'5th Avenue',w:18.5,p:[419.7,51.2,380.3,120.1],o:1,l:5}]);
  const traffic=new Traffic(graph);
  const p=world({cars:traffic.cars});
  p.bounds={x0:-2000,x1:2000,z0:-2000,z1:2000};
  const results=cycleCrossing({player:p,graph,traffic});
  for(const record of results){
    assert.ok(record.resumed && record.minGap>.25,JSON.stringify(record));
    assert.ok(record.gap===11?record.bikeYielded:record.carYielded,JSON.stringify(record));
  }
});

test('both tyres touch the deck when steered, banked and pitched, pedals counter-rotate',()=>{
  const p=world(),scene=new T.Scene();
  delete p.cycle;
  installCycle({player:p,scene});
  ride(p);
  const k=p.cycle,rig=k.rig,v=new T.Vector3(),mat=new T.Matrix4();
  assert.ok(rig.firstOnly); // no GLB in this test fixture
  assert.equal(scene.children.length,1);
  for(let i=0;i<41;i++){
    const t=i*.46;
    Object.assign(k,{slope:.12*Math.sin(t),steer:.58*Math.cos(t),lean:.362*Math.sin(t),
      phase:t,roll:t*2,frontRoll:t*2.15});
    rig.pose(k,p,i%2);scene.updateMatrixWorld(true);
    assert.equal(rig.rear.material.uniforms.wet.value,i%2);
    for(const wheel of [rig.front,rig.rear]) {
      const pos=wheel.geometry.attributes.position;
      mat.copy(rig.deck.matrixWorld).invert().multiply(wheel.matrixWorld);
      let tyre=Infinity;
      for(let j=0;j<pos.count;j++)tyre=Math.min(tyre,v.fromBufferAttribute(pos,j).applyMatrix4(mat).y);
      assert.ok(Math.abs(tyre)<.0011,tyre);
    }
    assert.ok(Math.abs(rig.rear.position.z-AXLE)<.0001);
    for(const pedal of rig.pedals)assert.ok(Math.abs(pedal.rotation.x+rig.crank.rotation.x)<1e-8);
    assert.ok(Math.abs(rig.feet[0].y-rig.feet[1].y-2*CRANK*Math.cos(t))<1e-8);
  }
  p.stopCycle();assert.equal(rig.root.visible,false);
  ride(p);assert.equal(k.rig,rig);
});

test('a rider who stops for a pedestrian leaves the same clearance the walker needs',()=>{
  for(const fps of [15,30,60,120]){
    const person={x:.21,y:0,z:-5.7};
    const p=world({people:[person]});
    ride(p);
    move(p,2.2,sprint,fps);
    assert.equal(p.cycle.reason,'pedestrian');
    assert.ok(p.cycle.wait);
    assert.ok(walkingGap(person.x-p.pos.x,person.z-p.pos.z,0,1)>=0);
    person.x=1.44;
    move(p,1.05,sprint,fps);
    assert.ok(p.pos.z<person.z&&!p.cycle.wait);
  }
});

test('the Perry St pedestrian at 74.45 m can finish crossing next to the front wheel',()=>{
  // Reproduce the blocked 0.99/-0.44 offset, with both route orientations.
  for(const fps of [15,30,60,120])for(const [x,z,h] of [[.99,-.44,-.206],[-.99,.44,Math.PI-.206]]){
    const person={x,y:0,z,crossing:true},p=world();
    p.yaw=1.3811;ride(p);
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    let gap=walkingGap(x,z,s,c);
    assert.ok(gap<0);
    const dt=1/fps,m={s:0,pace:1.49,route:{edge:{kind:2}}};
    for(let i=0;i<2*fps;i++){
      m.s+=m.pace*dt;
      const pose={x:x+m.s*Math.sin(h),y:0,z:z-m.s*Math.cos(h),h};
      steerWalker(p.colliders,p,person,m,pose,dt,1-Math.exp(-13*dt));
      assert.ok(Math.hypot(pose.x-person.x,pose.z-person.z)<=dt*2.30);
      const next=walkingGap(pose.x,pose.z,s,c);
      assert.ok(next>=0||next>gap);
      Object.assign(person,pose);gap=next;
    }
    assert.ok(Math.abs(person.z-z)>1.85);
  }
});

test('a Bleecker car waiting in the crosswalk still has room to start',()=>{
  // Offsets measured at a sudden stop with a north-going sedan at rest.
  const heading=1.3811,h=2.921;
  const car={x:1.43+9*Math.sin(heading),z:-2.68-9*Math.cos(heading),
    v:0,type:'sedan',h,de:{},half:2.3,y:0};
  const p=world({cars:[car]});
  p.yaw=heading;
  ride(p);
  move(p,2.6,sprint,30);
  const lateral=a=>Math.abs((a.x-car.x)*Math.cos(h)+(a.z-car.z)*Math.sin(h));
  assert.ok(p.cycle.wait&&p.cycle.reason==='car');
  assert.ok(Math.min(...p.cycle.wheels.map(lateral))>2.1);
  const d=p.cycle.distance;
  car.v=3;
  for(let i=0;i<145;i++){
    car.x+=.1*Math.sin(h);car.z-=.1*Math.cos(h);
    move(p,1/30,sprint,30);
  }
  assert.ok(!p.cycle.wait&&p.cycle.distance>d+11);
});
