import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {Player} from '../../src/player.js';
import {Surfaces} from '../../src/surfaces.js';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {Cycle} from '../../src/cycle/motion.js';
import {foldedEdition} from '../../src/cycle/edition.js';
import {doorLens} from '../../src/cycle/door-lens.js';
import {stops,startFor,toStop,paceTo,frontStep} from '../../src/cycle/delivery-stops.js';
import {flight,openArc,sendTo} from '../../src/cycle/broadsheet.js';

test('a rolled edition fits the swept bundle and prints one side of the local spread',()=>{
  const geom=foldedEdition(),{position:p,uv,color}=geom.attributes;
  assert.equal(p.count,uv.count);
  assert.equal(p.count,color.count);
  let radius=0,x=0;
  for(let k=0;k<p.count;k++){
    x=Math.max(x,Math.abs(p.getX(k)));
    radius=Math.max(radius,Math.hypot(p.getY(k),p.getZ(k)));
    assert.ok(uv.getY(k)>=0&&uv.getY(k)<=1);
  }
  assert.ok(radius<=.049001&&radius>=.048999&&x<=.171);
  assert.ok(uv.getX(0)>.5&&uv.getX(1)>.99);
  assert.equal(uv.getY(0),1);
  assert.equal(uv.getY(88),0);
  assert.ok(geom.index.array.every(i=>i<p.count));
  geom.dispose();
});

function route(index=0){
  const walls=new Colliders([]);
  walls.contacts=new SolidField();
  const at=startFor(index);
  const p=new Player(new PerspectiveCamera(),walls,{...at,y:1.7},
    {x0:-2800,x1:2800,z0:-4800,z1:4800});
  p.mode='walk';p.active=p.onGround=true;p.yaw=at.yaw;
  p.surfaces=new Surfaces([]);p.nearVehicles=()=>[];
  const b=p.cycle=new Cycle(p,{peds:{people:[]}});
  assert.ok(p.startCycle());
  p.thirdPerson=false;p.update(0);
  b.paperCoach=(pos,yaw)=>paceTo(stops[index],pos,yaw,false);
  return {player:p,cycle:b};
}
test('the first delivery cue at a guided stop keeps the wheels parked while the reader answers',()=>{
  for(const rate of [15,24,30,50,60,75,90,120,144])for(let i=0;i<3;i++){
    const {cycle:b,player:p}=route(i);
    const stop=stops[i];
    p.keys.add('KeyW');
    let answered=false;
    for(let j=0;j<rate*8;j++){
      p.update(1/rate);
      if(!b.brake||Math.abs(b.speed)>=.105||!toStop(stop,p.pos,p.yaw).close)continue;
      const at=p.pos.clone(),v=b.speed;
      p.keys.delete('KeyW');
      b.paperCoach=(pos,yaw)=>paceTo(stop,pos,yaw,true);
      for(let f=0;f<rate;f++)p.update(1/rate);
      assert.equal(at.distanceTo(p.pos),0,
        'No. '+stop.number+' at '+rate+' Hz, speed '+v+', drift '+at.distanceTo(p.pos));
      answered=true;break;
    }
    assert.ok(answered);
  }
});

test('forward alone brakes on all three approaches without faking an obstruction',()=>{
  for(const rate of [15,24,30,60,120])for(const sprint of [true,false]){
    const {cycle:b,player:p}=route();
    p.keys.add('KeyW');
    if(sprint)p.keys.add('ShiftLeft');
    for(const stop of stops){
      b.paperCoach=(pos,yaw)=>paceTo(stop,pos,yaw,false);
      for(let i=0;i<rate*24;i++)p.update(1/rate);
      const {remaining,cross,close}=toStop(stop,p.pos,p.yaw);
      assert.ok(close&&Math.abs(remaining)<.19&&Math.abs(cross)<.05);
      assert.equal(Math.abs(b.speed),0);assert.ok(b.brake&&!b.wait&&!b.reason);
      const at=p.pos.clone();
      b.paperCoach=(pos,yaw)=>paceTo(stop,pos,yaw,true);
      for(let i=0;i<rate;i++)p.update(1/rate);
      assert.equal(at.distanceTo(p.pos),0);
    }
  }
});

test('coasting still honours the delivery stop. Brake assist never reverses the bicycle',()=>{
  for(const rate of [15,30,60]){
    const {cycle:b,player:p}=route();
    p.keys.add('KeyW');
    for(let i=0;i<rate*2;i++)p.update(1/rate);
    p.keys.clear();
    for(let i=0;i<rate*4;i++)p.update(1/rate);
    const gap=()=>toStop(stops[0],p.pos,p.yaw).remaining;
    assert.ok(gap()>-.2&&b.speed>=0);
    p.keys.add('KeyW');
    for(let i=0;i<rate*2;i++)p.update(1/rate);
    assert.ok(gap()<.2&&gap()>-.2);
    p.keys.clear();p.keys.add('KeyS');
    for(let i=0;i<rate;i++)p.update(1/rate);
    assert.ok(b.speed<0&&gap()>.95);
  }
});
test('an actual wall still stops the rider well before a guided stop',()=>{
  const {cycle:b,player:p}=route(),{x,z,yaw}=startFor(0);
  p.colliders.contacts.box('delivery test wall',x+Math.sin(yaw)*7,0,z-Math.cos(yaw)*7,9,3,.7,-yaw);
  p.keys.add('KeyW');
  for(let i=0;i<400;i++)p.update(1/24);
  assert.ok(b.distance<7&&b.distance>2&&b.wait);
  assert.ok(b.reason);
});
test('select a visible loaded tread by footprint, plate, side and position',()=>{
  const {x,z,yaw}=startFor(0);
  for(const stop of stops){
    const v=6.35*stop.side;
    const step={x:x+Math.sin(yaw)*stop.u+Math.cos(yaw)*v,z:z-Math.cos(yaw)*stop.u+Math.sin(yaw)*v,
      owner:{visible:true},entry:{building:{osm:stop.osm},number:stop.number,street:'Perry Street'}};
    const tile={mesh:{visible:true},landings:[{...step,x:step.x+1},{...step,entry:{...step.entry,number:35}},
      {...step,entry:{...step.entry,building:{osm:1}}},step]};
    const blocks={tiles:new Map([['lot',tile]])};
    assert.equal(frontStep(blocks,stop),step);
    step.owner.visible=false;assert.equal(frontStep(blocks,stop),undefined);
    step.owner.visible=true;tile.mesh.visible=false;assert.equal(frontStep(blocks,stop),undefined);
  }
});

test('release from either hand clears the rider outwards but never crosses a person or a solid wall',()=>{
  for(const side of [-1,1]){
    const step={x:6.5*side,y:.171,z:-2,angle:-side*Math.PI*.5};
    const field=new SolidField();
    field.box('stoop',step.x,0,step.z,1.94,.171,.267,step.angle);
    const ctx={player:{pos:{x:0,z:0},yaw:0,colliders:{hit:()=>false,contacts:field}},peds:{people:[]}};
    const start={x:.517*side,y:1.46,z:-.426};
    const arc=flight(start,step,0);
    assert.ok(!openArc(arc,ctx));
    assert.equal(sendTo(ctx,start,0,step).landing,step);
    assert.equal(sendTo(ctx,{...start,x:-start.x},0,step),undefined);
    ctx.peds.people=[{x:step.x-side*.32,z:-1.94,y:0,speed:0}];
    assert.equal(sendTo(ctx,start,0,step),undefined);
    ctx.peds.people=[];
    field.box('wall',side*4,0,-1,1,9,6,0);
    assert.equal(sendTo(ctx,start,0,step),undefined);
  }
});

test('a glance gives the view back on movement, manual look, or reduced motion',t=>{
  const saved=globalThis.matchMedia;
  t.after(()=>{if(saved)globalThis.matchMedia=saved;else delete globalThis.matchMedia;});
  const pref={matches:false};
  globalThis.matchMedia=()=>pref;
  const ctx=route(),{player:p,cycle:b}=ctx,lens=doorLens(ctx);
  const step={x:p.pos.x+4,z:p.pos.z+5,entry:{x:p.pos.x+5,z:p.pos.z+6,n:5}},a=b.orbit;
  const run=leave=>{for(let i=0;i<45;i++)lens.update(1/45,null,0,null,leave);};
  lens.start(step);run(false);
  assert.ok(p.camera.zoom>1.15&&Math.abs(b.orbit-a)>.45);
  run(true);assert.equal(p.camera.zoom,1);assert.equal(b.orbit,a);
  lens.start(step);run(false);b.orbit=-.28;run(false);
  assert.equal(p.camera.zoom,1);assert.equal(b.orbit,-.28);
  pref.matches=true;lens.start(step);run(false);
  assert.equal(p.camera.zoom,1);assert.equal(b.orbit,-.28);
});
