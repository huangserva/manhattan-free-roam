import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {Player} from '../../src/player.js';
import {Surfaces} from '../../src/surfaces.js';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {Cycle} from '../../src/cycle/motion.js';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {circlePlan,polarRadius,radial} from '../../src/island/circle-plan.js';
import {boatTrip,drift,station} from '../../src/island/circle-boat.js';
import {steerWalker} from '../../src/midtown/walkways.js';
import {courtesy,pierCoach,launchPoint,lap,locate,start,radius,islandPoint,mayJoin} from '../../src/island/circle-path.js';

const old=JSON.parse(readFileSync('public/city.json'));
const group=old.landmarks.findIndex(x=>x.id==='deutschebank');
function fixture(){
  const buildings=old.buildings.filter(b=>b.lm===group||polarRadius(b.p[0],b.p[1])<7)
    .map(b=>({...b,lm:b.lm==null?null:0}));
  return {buildings,areas:old.areas,island:{},landmarks:[old.landmarks[group]]};
}
const city=fixture();
const placed=placeLandmarks(new Scene(),city,new Map());
const {circle}=placed;
const {plan}=circle;
const solids=streetBodies(city.buildings,undefined,circle);
function rider(at){
  const walls=new Colliders(solids);
  walls.contacts=new SolidField();
  const p=new Player(new PerspectiveCamera(),walls,{...at,y:1.7},{x0:-2800,x1:2800,z0:-4800,z1:4800});
  p.mode='walk';p.active=p.onGround=true;p.yaw=at.yaw;
  p.surfaces=new Surfaces([]);p.nearVehicles=()=>[];
  const b=p.cycle=new Cycle(p,{peds:{people:[]}});
  assert.ok(p.startCycle());
  p.thirdPerson=false;p.update(0);
  return {p,b};
}
test('Only the complete set of pools, monument and tower outlines can replace the old model',()=>{
  const v=fixture();
  assert.equal(circlePlan({...v,island:null}),undefined);
  assert.equal(circlePlan({...v,areas:[]}),undefined);
  assert.equal(circlePlan({...v,buildings:v.buildings.slice(1)}),undefined);
  assert.equal(plan.centre.length,5);
  assert.equal(plan.group.length,16);
  assert.equal(plan.tower.filter(t=>t.h===228).length,2);
  assert.ok(placed.has(0));
  assert.equal(placed.shapes.length,1);
  assert.equal(solids[city.buildings.indexOf(plan.body)].h,35);
  assert.equal(plan.body.h,228);
  assert.ok(circle.shape.boundingBox.max.x<184);
  assert.ok(circle.shape.boundingBox.max.y<229);
  const sites=new Set(plan.centre);
  for(const b of city.buildings)if(!sites.has(b))assert.equal(solids[city.buildings.indexOf(b)].p,b.p);
  circle.root.traverse(o=>{
    if(!o.geometry)return;
    const g=o.geometry;
    const p=g.attributes.position;
    assert.ok(p.array.every(Number.isFinite));
    assert.ok(g.index.array.every(x=>x<p.count));
  });
});
test('The bicycle can pass through the opening and turn around inside, but not through the glass or escalators',()=>{
  const c=new Colliders(solids),at=(d,u,y=1)=>c.hitPoint(...plan.span.at(plan.span.w/2+u,d),y,y+.62);
  for(let d=10;d> -15.41;d-=.3)for(const u of [-2,-1,0,1,2])assert.ok(!at(d,u));
  for(const side of [-1,1]){
    assert.ok(at(-.11,side*4));
    assert.ok(!at(-2,side*7.6));
    assert.ok(at(-5,side*7.6));
    assert.ok(at(-6,side*2,5.61));
  }
  const {p,b}=rider(islandPoint(plan.span,13));
  p.keys.add('KeyW');
  let end;
  for(let i=0;i<300;i++){
    p.update(1/60);
    end=plan.span.toLocal(p.pos.x,p.pos.z)[1];
    if(end< -11)break;
  }
  assert.ok(end< -11&&b.speed>8);
  assert.ok(plan.reserved(...plan.span.at(plan.span.w*.5,9.67)));
  assert.ok(!plan.reserved(0,0));
});
test('Pedalling alone can follow three jets, cross the angular seam, and coast back to the boat',()=>{
  for(const hz of [12,15,24,30,60,90,120,144]){
    const at=launchPoint();
    const {p,b}=rider(at);
    const spot=locate(at,at.yaw);
    assert.ok(mayJoin(spot));
    const course=lap(spot,plan.pools);
    b.paperCoach=(pos,h)=>course.coach(pos,h,b.speed);
    p.keys.add('KeyW');
    let end=false,worst=0;
    for(let i=0;i<hz*20;i++){
      const old=b.distance;
      p.update(1/hz);
      worst=Math.max(worst,Math.abs(polarRadius(p.pos.x,p.pos.z)-radius));
      if(course.tick(p.pos,p.yaw,b.distance-old)&&b.speed<.13){end=true;break;}
    }
    assert.ok(end,[hz,b.distance,course.left(),worst,b.speed,b.reason].join(' '));
    assert.equal(course.stamp,3);
    assert.ok(worst<.27,worst);
    assert.ok(b.distance>64&&b.distance<66);
  }
});
test('Crossing the seam backwards does not count as another turn and cutting across the centre cancels',()=>{
  const at=launchPoint(),lap1=lap(locate(at,at.yaw),plan.pools);
  let d=0;
  for(let i=0;i<180;i++){
    d+=i<90?.011:-.011;
    const spot=launchPoint(start+d);
    assert.ok(!lap1.tick(spot,spot.yaw,.13));
  }
  assert.ok(Math.abs(lap1.left()-radius*Math.PI*2)<.001);
  const [x,z]=radial(start,6);
  assert.ok(!lap1.tick({x,z},at.yaw,1));
  assert.ok(lap1.lost);
  assert.ok(!lap1.coach(at,at.yaw,3));
});

test('Marking the monument as built leaves the original sixteen mall pieces reproducible',()=>{
  const second=circlePlan(city);
  assert.equal(second.group.length,16);
  assert.deepEqual(second.centre,plan.centre);
  assert.equal(second.extras.length,plan.extras.length);
  assert.ok(second.reserved(station.x,station.z));
  assert.ok(polarRadius(station.x,station.z)<radius-2);
});
test('The boat starts in the palm, arcs over the lip and stays afloat in the same bank',()=>{
  const from=new Vector3(station.x+.2,1.557,station.z-.26);
  const p=new Vector3();
  assert.ok(boatTrip(from,0,p).distanceTo(from)<1e-12);
  const old=p.clone();
  const walls=new Colliders(circle.plan.pools.map(({outline})=>({p:outline.flat(),h:.47})));
  const inside=(x,z)=>walls.hitPoint(x,z,.01,.245);
  for(let i=1;i<=600;i++){
    const t=i*drift/180;
    boatTrip(from,t,p);
    assert.ok(p.distanceTo(old)<.147);
    old.copy(p);
    if(i===90)assert.ok(p.y>4);
    if(polarRadius(p.x,p.z)>13.9&&polarRadius(p.x,p.z)<15.75)assert.ok(p.y>1.03);
    if(i>=180){
      assert.ok(p.y>.242&&p.y<.29);
      assert.ok(inside(p.x,p.z));
    }
  }
});

test('Walkers approaching a curved lap yield on either side, stop at obstructions and can cross behind',()=>{
  const at=launchPoint();
  const {p,b}=rider(at);
  const world=p.colliders;
  b.yieldStep=(person,step,x,z)=>courtesy(plan.span,'ride',p.pos,person,step,x,z);
  const angle=start+.372;
  for(const sign of [-1,1]){
    const [x,z]=radial(angle,radius+.19*sign);
    const m={pace:1.4,s:4};
    const person={x,z,y:0};
    for(let i=0;i<90;i++){
      const pose={x,z,y:0,h:at.yaw};
      steerWalker(world,p,person,m,pose,1/60,.22);
      assert.ok(Math.hypot(pose.x-person.x,pose.z-person.z)<.041);
      Object.assign(person,pose);
    }
    assert.ok(Math.abs(polarRadius(person.x,person.z)-(radius+sign*1.321))<.002);
    assert.equal(courtesy(plan.span,'ride',launchPoint(angle+.43),person,.075),undefined);
    assert.equal(courtesy(plan.span,'card',p.pos,person,.075),undefined);
  }
  const [x,z]=radial(angle,radius+.1);
  const [u,v]=radial(angle,radius+.991);
  world.contacts.post('waste bin',u,0,v,.38,1.05);
  const person={x,z,y:0},m={pace:1.312,s:2};
  for(let i=0;i<50;i++){
    const pose={x,z,y:0,h:at.yaw};
    steerWalker(world,p,person,m,pose,1/48,.24);
    assert.ok(Math.hypot(pose.x-u,pose.z-v)>.719);
    Object.assign(person,pose);
  }
  const who=islandPoint(plan.span,7,.29);
  const next=courtesy(plan.span,'hall',islandPoint(plan.span,12),who,.108);
  assert.ok(Math.abs(plan.span.toLocal(next.x,next.z)[0]-plan.span.w/2-.398)<.0001);
});

test('A steady pedal reaches the centre aisle, holds short of the ferry and releases on a turn',()=>{
  const display=circle.display;
  for(const hz of [12,20,30,60,144]){
    const {p,b}=rider(islandPoint(plan.span,12));
    b.paperCoach=(pos,h)=>pierCoach(plan.span,pos,h);
    p.keys.add('KeyW');
    for(let i=0;i<hz*9;i++)p.update(1/hz);
    const [x,v]=plan.span.toLocal(p.pos.x,p.pos.z);
    assert.ok(Math.abs(x-plan.span.w/2)<.01);
    assert.ok(v< -7.25&&v> -7.65,v);
    assert.equal(b.speed,0);
    assert.equal(b.reason,'');
    p.keys.clear();p.keys.add('KeyA');
    for(let i=0;i<hz;i++)p.update(1/hz);
    assert.equal(b.paperCoach(p.pos,p.yaw),undefined);
  }
  display.set(1,0);display.salute();display.set(2,0);
  assert.equal(Math.abs(display.vane.rotation.x),Math.PI);
  display.set(17,0);assert.ok(!display.vane.rotation.x);
});
