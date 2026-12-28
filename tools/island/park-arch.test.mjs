import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BoxGeometry,PerspectiveCamera,Scene} from 'three';
import {Player} from '../../src/player.js';
import {Surfaces} from '../../src/surfaces.js';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {Cycle} from '../../src/cycle/motion.js';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {archPlan,atBend,clearClock,local,makeRoom,openings,place,ranges,sconce,site} from '../../src/island/park-arch-plan.js';
import {guardLandmarks,outsidePiers} from '../../src/island/landmark-piers.js';

const map=JSON.parse(readFileSync('public/city.json'));
const index=map.landmarks.findIndex(lm=>lm.id==='helmsley');
const city={
  buildings:map.buildings.filter(b=>b.lm===index).map(b=>({...b,lm:0})),
  landmarks:[map.landmarks[index]],island:{},areas:[]
};
const candidates=structuredClone(city.buildings);
const placed=placeLandmarks(new Scene(),city,new Map());
const {parkArch:arch}=placed;
const bodies=streetBodies(city.buildings,null,null,null,arch);
const walls=new Colliders(bodies);
walls.contacts=new SolidField();
const extra=guardLandmarks(city,placed,walls);
const eye=(u,v,y=1.7)=>{const [x,z]=place(u,v);return {x,z,y};};
const solid=(u,v,h=.24)=>walls.hit(...place(u,v),h,h+1,.32)||walls.contacts.hit(...place(u,v),h,h+1,.32);

test('Avenue openings apply only to the matching map and leave adjacent shop data intact',()=>{
  assert.ok(arch&&placed.has(0));
  assert.deepEqual(city.buildings,candidates);
  assert.equal(placed.shapes.length,1);
  assert.equal(arch.plan.street.length,10);
  assert.equal(bodies.length,city.buildings.length+arch.plan.upper.length);
  assert.equal(archPlan({...city,island:null}),undefined);
  assert.equal(archPlan({...city,landmarks:[{...city.landmarks[0],a:0}]}),undefined);
  assert.equal(archPlan({...city,buildings:city.buildings.slice(1)}),undefined);
  assert.equal(archPlan({...city,island:{shops:[eye(42,10)]}}),undefined);
  assert.ok(archPlan({...city,island:{shops:[eye(75,10)]}}));
  assert.equal(guardLandmarks({...city,island:null},placed,walls),0);
  assert.equal(typeof extra,'number');
  assert.equal(city.island.sconce,sconce);
});
test('Four continuous clearances, five real piers and an elevated transverse hall',()=>{
  assert.equal(openings.length,4);
  assert.equal(openings.filter(d=>d.road).length,2);
  for(const {x,r,road} of openings){
    for(let z=-38;z<=38;z+=.25)for(const offset of [-.5,0,.5]){
      assert.ok(!solid(x+r*offset,z),[x,r,offset,z].join(' / '));
    }
    assert.equal(solid(x,0,road?9:4),false);
    assert.equal(solid(x,0,road?14:7.9),true);
  }
  for(const [a,b] of ranges){
    assert.equal(solid((a+b)*.5,0),true);
    assert.equal(solid((a+b)*.5,22),false);
    assert.equal(solid((a+b)*.5,22,12),true);
  }
  assert.ok(walls.floor(...place(6.1,-3.5),180)>171);
});
function pedal(u,v,direction,hz){
  const p=new Player(new PerspectiveCamera(),walls,eye(u,v),{x0:-2600,x1:2600,z0:-4800,z1:4800});
  p.mode='walk';p.active=p.onGround=true;p.yaw=site.angle+(direction===1?-Math.PI:0);
  p.surfaces=new Surfaces([]);p.nearVehicles=()=>[];
  p.cycle=new Cycle(p,{peds:{people:[]}});
  assert.ok(p.startCycle());
  p.thirdPerson=false;p.update(0);
  p.keys.add('KeyW');
  for(let i=0;i<17*hz;i++){
    p.update(1/hz);
    if(p.cycle.distance>115)break;
  }
  const [x,z]=local(p.pos.x,p.pos.z);
  assert.ok(direction*(z-v)>76&&Math.abs(x-u)<.1&&p.cycle.speed>2,[u,v,direction,hz,x,z,p.cycle.speed].join(' / '));
}
test('Real keyboard controller traverses the four passages in both directions without traffic',()=>{
  for(const {x} of openings)for(const sign of [1,-1])for(const hz of [12,24,60]){
    pedal(x,-38*sign,sign,hz);
  }
  for(const i of [0,1,2]){
    const spot=arch.view(i),[x,z]=local(spot.x,spot.z);
    assert.ok(spot.orbit<0&&spot.pitch<0&&Math.abs(spot.yaw-site.angle+Math.PI)<1e-7);
    pedal(x,z,1,24);
  }
});
test('A lamp on the western walk becomes a sconce, clearing a continuous path',()=>{
  const mounted=sconce(...place(-14.3,-6.45));
  const [x,z]=local(mounted[0],mounted[2]);
  assert.ok(mounted[1]>3&&Math.abs(x-openings[0].x)>1.5&&Math.abs(z+6.45)<3.1);
  assert.equal(sconce(...place(-14.3,-42)),undefined);
  assert.equal(sconce(...place(0,0)),undefined);
  assert.equal(atBend(eye(46,25)),true);
  assert.equal(atBend(eye(7,0)),true);
  assert.equal(atBend(eye(-7.8,-61.7)),false);
  const trees=[...place(8.5,-30.9),1.6,...place(9,-30.9),.9];
  clearClock(trees);clearClock(trees);
  assert.equal(trees[2],.54);assert.equal(trees[5],.9);
});
test('The bell gives a walker time to step aside, without clearing people in a different lane',()=>{
  const p={cycle:{ring:0,speed:0},pos:eye(28,10),yaw:site.angle};
  const w=eye(28,8,0);
  assert.equal(makeRoom(p,w,.13,w.x,w.z),undefined);
  p.cycle.ring=.32;
  assert.equal(makeRoom(p,eye(19,8,0),.13,w.x,w.z),undefined);
  assert.equal(makeRoom(p,eye(28,12,0),.13,w.x,w.z),undefined);
  assert.equal(makeRoom(p,eye(28,8,5),.13,w.x,w.z),undefined);
  const goal=eye(28,7.96,0);
  for(let i=0;i<12;i++){
    const next=makeRoom(p,w,.13,goal.x,goal.z);
    assert.ok(next&&!solid(...local(next.x,next.z)));
    assert.ok(Math.hypot(next.x-w.x,next.z-w.z)<.131);
    Object.assign(w,next);
  }
  const [x]=local(w.x,w.z);
  assert.ok(Math.abs(x-28)>1);
  assert.equal(makeRoom({...p,yaw:site.angle+Math.PI/2},w,.13,w.x,w.z),undefined);
  assert.ok(atBend(eye(-16.6,35.9)));
  assert.ok(!atBend(eye(-10,43.6)));
});
test('Ringing on the avenue moves the train once, respects reduced motion and ends out of view',()=>{
  const p=eye(-5.4,-57),stage=arch.near.children.at(-1),train=stage.children[0];
  assert.equal(arch.approach(p),'clock');
  assert.equal(arch.approach(eye(-14.4,0)),'gallery');
  assert.equal(arch.approach(eye(-45,-90)),undefined);
  assert.equal(arch.approach(eye(-7,-122)),undefined);
  assert.equal(arch.ring(eye(0,-200)),false);
  assert.equal(arch.ring(eye(0,23)),false);
  assert.equal(arch.ring(eye(0,0,26)),false);
  assert.equal(arch.ring(p,false),true);
  arch.update(p,2);const start=train.position.x;
  assert.ok(train.visible&&start<0);
  assert.equal(arch.ring(p,false),false);
  arch.update(p,2);
  assert.ok(train.position.x>start+14);
  arch.update(p,7);
  assert.ok(arch.dispatch.x<0&&!train.visible);
  assert.ok(arch.ring(p,true));
  arch.update(p,1);
  assert.equal(train.position.x,3);
  arch.update(p,6);assert.equal(train.position.x,3);
  arch.update(eye(0,380),.1);
  assert.ok(!arch.near.visible&&arch.dispatch.x<0&&!train.visible);
});
test('Pavement collision follows indexed or plain geometry without filling a door or a high canopy',()=>{
  const f=new SolidField(),w=new Colliders([]);
  function trace(x,y,h,indexed){
    const shape=new BoxGeometry(.32,h,.5).translate(x,y,0);
    return outsidePiers(indexed?shape:shape.toNonIndexed(),w,f,'test');
  }
  assert.ok(trace(-1.7,1,2,true)>0);
  assert.ok(trace(1.7,1,2,false)>0);
  assert.equal(trace(0,3,1,true),0);
  assert.equal(f.hit(0,0,.02,1.79,.4),false);
  for(const x of [-1.7,1.7])assert.ok(f.hit(x,0,.02,1.79,.34));
  trace(5,.5,.9,true);trace(8,1.5,.48,false);
  assert.ok(f.hit(5,0,.3,.9,.32)&&!f.hit(5,0,1.1,1.7,.32));
  assert.ok(f.hit(8,0,1.3,1.7,.32)&&!f.hit(8,0,.1,.9,.32));
  const inside=new Colliders([{p:[-2,-2,-2,2,2,2,2,-2],h:5}]);
  assert.equal(outsidePiers(new BoxGeometry(1,2,1),inside,f,'covered'),0);
});
