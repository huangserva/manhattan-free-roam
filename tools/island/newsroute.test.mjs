import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SolidField} from '../../src/contacts.js';
import {paperLine,roomToPass} from '../../src/cycle/paper-route.js';
import {streetCarrier} from '../../src/cycle/paper-rider.js';
import {RADIUS} from '../../src/cycle/motion.js';

const road={k:0,c:2,w:8.5,l:1,o:1,n:'Perry Street',p:[0,8,0,0,0,-10,0,-50,0,-50,.42,-184]};
test('morning route follows the original direction, rejects high roads and stops before corners',()=>{
  const from={x:-.55,z:0};
  for(const field of [{k:1},{w:6},{o:0},{l:3},{y:[0,0,.11]},{n:''},{p:[0,-4,0,-20]}])
    assert.equal(paperLine({...road,...field},from,0),undefined);
  assert.equal(paperLine(road,from,Math.PI),undefined);
  const line=paperLine(road,from,0);
  assert.equal(line.at,8);
  assert.ok(line.sample(24).x>1&&line.sample(24).x<1.4);
  assert.equal(line.sample(24).z,-16);
  assert.equal(line.sample(24).yaw,0);
  const corner=paperLine({...road,p:[0,4,0,-124,93,-128]},from,0);
  assert.ok(corner.length<122&&corner.length>118);
});
test('both wheelbases and rider lean matter when passing a crossing cyclist',()=>{
  const carrier={x:0,z:0,yaw:0};
  const nearby=(x,z,yaw,lean=0)=>roomToPass(carrier,{pos:{x,z},yaw,cycling:true,cycle:{lean}});
  assert.ok(nearby(.93,0,0));
  assert.ok(!nearby(.93,0,0,.32));
  assert.ok(!nearby(.93,0,Math.PI*.5));
  assert.ok(!nearby(0,-1.85,0));
  assert.ok(nearby(0,-2.05,0));
});
function fixture(){
  const field=new SolidField(),heard=[];
  const player={mode:'walk',cycling:true,pos:{x:-.65,y:1.7,z:0},yaw:0,colliders:{contacts:field}};
  const cycle={speed:0,distance:0,ground:()=>0,obstacle:(x,z,y)=>field.hit(x,z,y,1.83,.35)};
  const peds={people:[]},nav={streets:{snap:()=>({road})}};
  const model={root:{},rider:true,pose(){this.visible=true;},hide(){this.visible=false;}};
  const bag={show(){this.visible=true;},hide(){this.visible=false;}};
  const audio={streetSound:s=>heard.push(s)};
  const rider=streetCarrier({player,cycle,peds,nav,audio},()=>model,null,()=>bag);
  rider.reset();rider.opening();
  function tick(n=1){for(let i=0;i<n;i++)rider.update(1/60,true);}
  tick();
  return {player,cycle,rider,heard,field,tick,peds,model,bag};
}
test('the paper route uses a moving contact, real wheel rotation and a single bell reply',()=>{
  const {rider,field,tick,cycle,heard,model,bag}=fixture();
  const at=rider.body;
  assert.ok(at&&model.visible&&bag.visible&&field.hit(at.x,at.z,0,.9,.1));
  const initial=at.z;
  assert.ok(rider.reply());assert.ok(!rider.reply());
  tick(61);
  assert.deepEqual(heard,['reply']);assert.ok(rider.motion.greet>.9&&rider.motion.glance>.8);
  assert.equal(rider.body.z,initial);
  cycle.speed=7;tick(230);
  assert.ok(at.z<initial-8&&rider.motion.rolling);
  assert.ok(Math.abs(Math.sin(rider.motion.roll)+Math.sin(rider.motion.distance/RADIUS))<1e-6);
  assert.equal(field.hit(at.x,initial,0,.9,.1),false);
  assert.ok(field.hit(at.x,at.z,0,.9,.1));
  assert.equal(rider.mover.z,at.z);
  assert.ok(rider.motion.greet<.001);
  const z=at.z;
  rider.update(.2,false);
  assert.equal(at.z,z);
  rider.update(.016,true,{timed:true});
  assert.ok(!field.hit(at.x,at.z,0,.9,.1)&&!rider.mover&&!model.visible&&!bag.visible);
});
test('pedestrians and a stopped rider can hold the courier back, without making the courier intangible',()=>{
  const {rider,field,tick,cycle,peds,player}=fixture();
  const {x,z}=rider.body;
  cycle.speed=4;
  peds.people.push({x,z:z-6});
  tick(196);
  assert.ok(rider.body.z>z-4.62&&rider.motion.speed<.05);
  assert.ok(field.hit(x,rider.body.z,0,.9,.1));
  peds.people=[];
  player.pos.x=x;player.pos.z=z-12;
  tick(212);
  assert.ok(rider.body.z>player.pos.z+1.91&&rider.motion.speed<.05);
  player.pos.x=-.72;
  tick(166);
  assert.ok(rider.body.z<player.pos.z-2.44);
  rider.reset();
  assert.equal(field.grid.size,0);
});
test('the cyclist restores contacts when a surface check fails',()=>{
  const {rider,field,tick,cycle}=fixture();
  cycle.speed=8;
  cycle.ground=()=>{throw Error('height unavailable');};
  assert.throws(()=>tick(12),/height unavailable/);
  assert.ok(field.hit(rider.body.x,rider.body.z,0,2,.1));
});
