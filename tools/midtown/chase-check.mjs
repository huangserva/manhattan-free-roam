// Orbit and launch sweeps in the real street grid, against OSM prisms only.
// For prop silhouettes, doors and nearby vehicles see verify.py and egress.py.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {Colliders} from '../../src/collide.js';
import {Player} from '../../src/player.js';
import {Vehicle} from '../../src/drive.js';
import {CAR_TYPES} from '../../src/cars.js';
import {grid} from '../../src/xmas-circuit.js';

const city=JSON.parse(readFileSync(new URL('../../public/city.json',import.meta.url)));
const c=new Colliders(city.buildings);
function player(x,y,z,yaw){
  const p=new Player(new PerspectiveCamera(),c,{x,y,z,yaw},city.meta.bounds);
  p.active=true;
  p.carTypes=CAR_TYPES;
  return p;
}
const stats={};
const issues=[];
function check(p,type,pad,vehicle){
  const {x,y,z}=p.camera.position;
  const m=stats[type]??={samples:0,inWall:0,inCar:0};
  ++m.samples;
  if(c.hitPoint(x,z,y-pad,y+pad)) {
    ++m.inWall;
    if(issues.length<3) issues.push({type,x,y,z});
  }
  if(vehicle) {
    const v=vehicle,dx=x-v.x,dz=z-v.z,C=Math.cos(v.h),S=Math.sin(v.h);
    if(Math.abs(dx*C+dz*S)<CAR_TYPES[v.type].w/2 && Math.abs(dz*C-dx*S)<v.len/2 &&
       y-v.y<CAR_TYPES[v.type].h+.1) {
      ++m.inCar;
      if(issues.length<3) issues.push({type,inCar:vehicle.type,x,y,z});
    }
  }
}
const roadHeading=Math.atan2(.8746,-.4848);
for(let u=-138;u<110;u+=3) for(const lane of [47,-111]) for(let n=lane;n<lane+9;n++) {
  for(const type of ['sedan','van','taxi','suv','pickup']) {
    const [x,y,z]=grid(u,n,1.7);
    const v=new Vehicle(type,[1,1,1],x,z,roadHeading);
    if(v._blocked(c,x,z)) continue;
    const p=player(x,y,z,0);
    p.enter(v);
    for(let deg=0;deg<360;deg+=15){
      p.orbit=deg*Math.PI/180;
      p.update(1/60);
      check(p,type,.1,v);
    }
  }
}
// Measured extent of the harnessed team for the shipped reindeer model.
const reach=28.04838;
for(let u=-138;u<110;u+=5) for(const n of [48,39,0,-116]) {
  const [x,y,z]=grid(u,n,1.7);
  if(c.hit(x,z,.3,2,.35)) continue;
  for(let deg=0;deg<360;deg+=15){
    const p=player(x,y,z,deg);
    assert.ok(p.mount({reach,take(){},fly(){}}));
    check(p,'mount',.25);
    for(let frame=0;frame<12;frame++){
      p.update(1/60);
      check(p,'flight',.25);
    }
  }
}
console.log(JSON.stringify(stats));
assert.equal(Object.keys(stats).length,7);
assert.deepEqual(issues,[]);
