import test from 'node:test';
import assert from 'node:assert/strict';
import {Pedestrians} from '../../src/pedestrians.js';
import {SolidField} from '../../src/contacts.js';
import {CAR_TYPES} from '../../src/cars.js';
import {WalkVehicles, steerWalker} from '../../src/midtown/walkways.js';

// Measure in each car's local axes, independently of the walker's grid.
function clearance(p, car) {
  const t = CAR_TYPES[car.type], c = Math.cos(car.h), s = Math.sin(car.h);
  const x = p.x-car.x, z = p.z-car.z;
  return Math.hypot(Math.max(0,Math.abs(x*c+z*s)-t.w*.53),
    Math.max(0,Math.abs(x*s-z*c)-t.len/2));
}

test('Perry Street parking, both walking directions and an outlying block', () => {
  const origin = {x:-1842.85,y:0,z:2359.45,yaw:1.3811};
  const c = Math.cos(origin.yaw), s = Math.sin(origin.yaw);
  const at = (ahead,side) => ({x:origin.x+ahead*s+side*c,y:0,z:origin.z-ahead*c+side*s});
  const a = at(-18,4.1), b = at(144,3.95);
  const peds = new Pedestrians([{k:1,w:3.6,p:[a.x,a.z,b.x,b.z]}], {count:55,radius:150});
  const cars = [];
  for (let i=0;i<22;i++) cars.push({...at(4.9+i*6.2,3.13),chunk:{},type:'suv',h:origin.yaw+.01});
  const contacts = new SolidField();
  for (const [name,d,r] of [['tree trunk',5,.28],['lamp',16,.165],['iron bollard',94,.15]]) {
    const p = at(d,5.1);
    contacts.post(name,p.x,0,p.z,r,2);
  }
  const stand = at(25,5);
  contacts.box('newsboxes',stand.x,0,stand.z,1.5,1.1,.72,Math.PI/2-origin.yaw);
  peds.world = {contacts,hitPoint:()=>false};
  peds.walker = {nearVehicles:()=>cars,carTypes:CAR_TYPES};
  const random = Math.random;
  let seed = 1701;
  Math.random = () => ((seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  try {
    const dirs = new Set();
    let travelled = 0, near = 0, far = 0;
    for (let n=0;n<4;n++) {
      peds.people.length = 0;
      peds.arrive(origin);
      peds.update(0,origin,[]);
      const start = peds.people.map(p => ({p,x:p.x,z:p.z}));
      for (let i=0;i<=120;i++) {
        if (i) peds.update(.05,origin,[]);
        for (const p of peds.people) {
          if (!i) {
            dirs.add(Math.sign(Math.sin(p.h)));
            if (Math.hypot(p.x-origin.x,p.z-origin.z)<40) near++;
            if (Math.hypot(p.x-origin.x,p.z-origin.z)>90) far++;
          }
          for (const car of cars) {
            if (Math.abs(car.x-p.x)<5) assert.ok(clearance(p,car)>.32);
          }
          assert.equal(contacts.query(p.x,p.z,.12,1.64,.32),null);
        }
      }
      travelled += start.filter(({p,x,z})=>Math.hypot(p.x-x,p.z-z)>4).length;
    }
    assert.equal(dirs.size,2);
    assert.ok(near>10 && far>10 && travelled>140);
  } finally {
    Math.random = random;
  }
});

for (const fps of [15,30,60]) test('A walker can pass the end of an angled van at '+fps+' Hz', () => {
  const car = {x:-.49,z:0,y:0,type:'van',h:1.37,chunk:{}};
  const world = {hitPoint:()=>false};
  const vehicles = new WalkVehicles();
  vehicles.update({nearVehicles:()=>[car],carTypes:CAR_TYPES},{x:0,z:0},80,1/fps);
  const person = {x:0,y:0,z:-4,crossing:true};
  const m = {s:0,pace:1.43,route:{edge:{kind:2}}};
  const dt = 1/fps;
  for (let i=0;i<fps*10;i++) {
    m.s += m.pace*dt;
    const pose = {x:0,y:0,z:-4+m.s,h:Math.PI};
    steerWalker(world,null,person,m,pose,dt,1-Math.exp(-14*dt),vehicles);
    assert.ok(Math.hypot(pose.x-person.x,pose.z-person.z)<(m.pace+.81)*dt);
    assert.ok(clearance(pose,car)>.32);
    Object.assign(person,pose);
  }
  assert.ok(person.z > 3 && Math.abs(person.x)<.1, JSON.stringify(person));
});

test('Cars leave the walk grid, upper paths stay open, short unmarked crossings trigger yielding', () => {
  const car = {x:-12.1,z:24.04,y:0,type:'suv',h:0,chunk:{}};
  const vehicles = new WalkVehicles();
  const update = () => vehicles.update({nearVehicles:()=>[car],carTypes:CAR_TYPES},car,80,.05);
  update();
  assert.ok(vehicles.blocked(-11.8,0,23,.32));
  assert.ok(!vehicles.blocked(-11.8,3.2,23,.32));
  car.gone = true;
  update();
  assert.ok(!vehicles.blocked(-11.8,0,23,.32));
  Object.assign(car,{chunk:null,gone:false,de:{},v:6});
  update();
  assert.ok(vehicles.crossing({x:-12,y:0,z:11}));
  assert.ok(!vehicles.crossing({x:-12,y:0,z:30}));
  assert.ok(!vehicles.crossing({x:-15,y:0,z:11}));
  assert.ok(!vehicles.crossing({x:-12,y:4,z:11}));
});

test('A stopped bus finishing its turn does not pin a pedestrian inside its footprint', () => {
  const car = {x:0,z:0,y:0,type:'bus',h:0,de:{},v:0};
  const world = {hitPoint:()=>false};
  const vehicles = new WalkVehicles();
  const walker = {nearVehicles:()=>[car],carTypes:CAR_TYPES};
  const person = {x:1.51,y:0,z:-3.8,crossing:true};
  const m = {s:2,pace:1.45,route:{edge:{kind:2}}};
  for (let i=0;i<20;i++) {
    vehicles.update(walker,car,80,.05);
    m.s += m.pace*.05;
    const pose = {x:0,y:0,z:-3.8,h:-Math.PI/2};
    steerWalker(world,null,person,m,pose,.05,.5,vehicles);
    assert.ok(Math.hypot(pose.x-person.x,pose.z-person.z)<.115);
    Object.assign(person,pose);
  }
  assert.ok(clearance(person,car)>.32);
});

// Local survey from the last stretch of Perry. At this angle there is
// room behind the parked sedan but no straight step to the sidewalk.
test('a walker caught between the waiting truck and kerbside cars rounds the end of the row',()=>{
  const cars=[
    {x:-1522.82358,z:2297.81276,type:'truck',h:Math.acos(.189056),de:{},v:0},
    {x:-1523.43592,z:2301.11553,type:'van',h:Math.acos(.21725),chunk:{}},
    {x:-1516.66504,z:2299.77839,type:'sedan',h:Math.acos(.13924),chunk:{}}
  ];
  const world={hitPoint:()=>false};
  const v=new WalkVehicles();
  const point={x:-1518.184,z:2298.658,y:0};
  const home={x:-1522.238,z:2302.437,y:0,h:-1.765};
  for(const hz of [20,30,60]){
    const dt=1/hz,p={...point},m={route:{edge:{kind:1}},s:21,pace:1.67685,side:2.8};
    v.update({nearVehicles:()=>cars,carTypes:CAR_TYPES},point,80,dt);
    let tick=0;
    for(;tick<13*hz&&Math.hypot(p.x-home.x,p.z-home.z)>.38;tick++){
      const pose={...home};
      m.s+=dt*m.pace;
      p.crossing=v.crossing(p);
      steerWalker(world,null,p,m,pose,dt,1-Math.exp(-14*dt),v);
      assert(Math.hypot(p.x-pose.x,p.z-pose.z)<=dt*(m.pace+.8)+.00001);
      assert(!v.blocked(pose.x,0,pose.z,.34));
      p.x=pose.x;p.z=pose.z;
    }
    assert(tick<13*hz,[hz,p.x,p.z].join(' '));
    assert(!v.crossing(p));
  }
});
