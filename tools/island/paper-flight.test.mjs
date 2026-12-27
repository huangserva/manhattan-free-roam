import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SolidField} from '../../src/contacts.js';
import {flight,openArc,doorstep} from '../../src/cycle/broadsheet.js';

const start={x:0,z:0,y:1.48},step={x:-6.7,z:-2,y:.171,angle:Math.PI*.5,owner:{visible:true}};
function setup(){
  const contacts=new SolidField();
  const shape=contacts.box('stoop tread',step.x,0,step.z,1.85,.171,.267,step.angle);
  const colliders={contacts,hit:()=>false};
  const tile={mesh:{visible:true},landings:[step]};
  const blocks={tiles:new Map([[0,tile]]),enabled:true};
  const cars=[],player={colliders,nearVehicles:()=>cars,yaw:0,pos:{x:0,z:12},carTypes:[{h:1.7,w:1.86,len:4.1}]};
  return {player,blocks,tile,peds:{people:[]},cars,shape};
}

test('paper leaves the animated hand, lands parallel to the tread, rebounds briefly and settles',()=>{
  for(let i=-6;i<=6;i++){
    const q={...step,angle:step.angle+i*.401};
    const f=flight(start,q,i*.401+.042*i);
    const from=f.sample(0),land=f.sample(f.duration);
    assert.equal(from.x,0);assert.equal(from.y,start.y);
    assert.equal(land.x,q.x);assert.equal(land.z,q.z);assert.ok(Math.abs(land.y-.22)<1e-8);
    assert.ok(Math.abs(Math.sin(land.angle-q.angle))<1e-8);
    const a=f.sample(.1),b=f.sample(.2),c=f.sample(.3);
    assert.ok(Math.abs((c.y-2*b.y+a.y)*100+9.81)<1e-7);
    const rebound=f.sample((f.duration+f.settle)*.5).y-land.y;
    assert.ok(rebound>0&&rebound<.04);
    assert.deepEqual(f.sample(9.8),f.sample(121));
    assert.ok(Math.abs(f.sample(5).y-.22)<1e-9);
  }
});

test('a release requires an actual visible stair, with an unobstructed landing',()=>{
  const ctx=setup(),f=doorstep(ctx,start,0);
  assert.ok(f);
  assert.equal(doorstep(ctx,start,Math.PI),undefined);
  ctx.tile.mesh.visible=false;
  assert.equal(doorstep(ctx,start,0),undefined);
  ctx.tile.mesh.visible=true;
  const field=ctx.player.colliders.contacts;
  const railing=field.post('handrail',step.x,0,step.z,.07,1);
  assert.equal(openArc(f,ctx),false);
  field.remove(railing);field.remove(ctx.shape);
  assert.equal(openArc(f,ctx),false);
});

test('a person, passing van or tree under the low part of the arc prevents delivery',()=>{
  const ctx=setup(),f=flight(start,step,0);
  assert.ok(openArc(f,ctx));
  const a=f.sample(f.duration*.84);
  ctx.peds.people.push(a);
  assert.equal(openArc(f,ctx),false);
  ctx.peds.people=[];
  ctx.cars.push({x:a.x,z:a.z+5*f.duration*.84,h:0,type:0,v:5});
  assert.equal(openArc(f,ctx),false);
  ctx.cars.length=0;
  ctx.player.colliders.contacts.post('tree',a.x,0,a.z,.094,5);
  assert.equal(openArc(f,ctx),false);
});

test('the courier can aim beside a tree, but never past a solid wall or onto an occupied tread',()=>{
  const ctx=setup(),field=ctx.player.colliders.contacts;
  const straight=flight(start,step,0),a=straight.sample(straight.duration*.78);
  const tree=field.post('street tree',a.x,0,a.z,.067,5);
  assert.equal(openArc(straight,ctx),false);
  const next=doorstep(ctx,start,0);
  assert.ok(next&&next.landing===step);
  assert.ok(Math.abs(next.step.z-step.z)>.3&&Math.abs(next.step.z-step.z)<.41);
  assert.equal(next.step.x,step.x);
  field.remove(tree);
  ctx.tile.landings=[{...step,delivered:true}];
  assert.equal(doorstep(ctx,start,0),undefined);
  ctx.tile.landings=[step];
  field.box('wall',-3,0,-1,1,8,9,0);
  assert.equal(doorstep(ctx,start,0),undefined);
});

test('traffic approaching from beyond the local parking query is included in a throw',()=>{
  const ctx=setup(),arc=flight(start,step,0);
  const q=arc.sample(arc.duration*.89),car={x:q.x,z:q.z+13*arc.duration*.89,h:0,type:0,v:13};
  ctx.player.nearVehicles=(x,z,y,r=8)=>Math.hypot(x-car.x,z-car.z)<=r?[car]:[];
  assert.ok(Math.hypot(step.x-car.x,step.z-car.z)>8);
  assert.equal(openArc(arc,ctx),false);
});

test('a receding walker can clear the line, but a walker who might stop on it holds the delivery',()=>{
  const ctx=setup(),arc=flight(start,step,0);
  const person={x:step.x,z:step.z-1.85,h:0,state:'walk',speed:1.65};
  ctx.peds.people.push(person);
  assert.equal(openArc(arc,ctx),true);
  person.h=Math.PI;
  assert.equal(openArc(arc,ctx),false);
  person.z=step.z-.22;
  person.h=0;
  assert.equal(openArc(arc,ctx),false);
});
