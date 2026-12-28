import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,PerspectiveCamera,Matrix4} from 'three';
import {Surfaces} from '../../src/surfaces.js';
import {SolidField} from '../../src/contacts.js';
import {Colliders} from '../../src/collide.js';
import {Player} from '../../src/player.js';
import {Cycle} from '../../src/cycle/motion.js';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {guardLandmarks} from '../../src/island/landmark-piers.js';
import {place,local,site} from '../../src/island/park-arch-plan.js';
import {planLobby,piers,wall,axis,soffit} from '../../src/island/concourse-plan.js';

const map=JSON.parse(readFileSync('public/city.json'));
const id=map.landmarks.findIndex(l=>l.id==='metlife');
const city={landmarks:[map.landmarks[id]],island:{},areas:[],
  buildings:map.buildings.filter(x=>x.lm===id).map(x=>({...x,lm:0}))};
const source=structuredClone(city);
const placed=placeLandmarks(new Scene(),city,new Map());
const {concourse:hall}=placed;
const bodies=streetBodies(city.buildings,null,null,null,null,hall);
const c=new Colliders(bodies);
c.contacts=new SolidField();
guardLandmarks(city,placed,c);
const eye=(u,v,y=1.7)=>{const [x,z]=place(u,v);return {x,y,z};};
const solid=(u,v,h=.24)=>Boolean(c.hit(...place(u,v),h,h+.92,.32)||c.contacts.hit(...place(u,v),h,h+.92,.32));

test('The recessed frontage is limited to the surveyed podium without a new shop',()=>{
  assert.deepEqual(source,city);
  assert.equal(placed.size,1);
  assert.equal(placed.shapes[0],hall.shape);
  assert.equal(bodies.length,city.buildings.length+12);
  assert.equal(planLobby({...city,island:null}),undefined);
  assert.equal(planLobby({...city,landmarks:[{...city.landmarks[0],h:17}]}),undefined);
  assert.equal(planLobby({...city,buildings:city.buildings.slice(1)}),undefined);
  assert.equal(planLobby({...city,island:{shops:[eye(-4,54)]}}),undefined);
  assert.ok(planLobby({...city,island:{shops:[eye(71,53)]}}));
});
test('Longitudinal clearance, individual columns, glass, canopy and tower',()=>{
  assert.equal(piers.length,10);
  for(let u=-38;u<52.5;u+=.19){
    for(const v of [54.78,55.85,57.66])assert.ok(!solid(u,v),[u,v].join(' / '));
    assert.ok(solid(u,wall+.24));
    assert.ok(solid(u,55.85,soffit+.12));
  }
  for(const x of piers)assert.ok(solid(x,53.25));
  for(const [i,u] of piers.slice(1).entries()){
    const x=(piers[i]+u)*.5;
    for(let v=49;v<57.9;v+=.14)assert.ok(!solid(x,v),[x,v].join(' / '));
  }
  assert.ok(!solid(axis,51,4));
  assert.ok(solid(axis,51,5.59));
  assert.equal(c.floor(...place(axis,113),330),246);
});
function arrive(u,v,d){
  const p=new Player(new PerspectiveCamera(),c,eye(u,v),{x0:-2600,x1:2600,z0:-4800,z1:4800});
  p.mode='walk';p.active=p.onGround=true;p.yaw=site.angle+d;
  p.surfaces=new Surfaces([]);p.nearVehicles=()=>[];
  p.cycle=new Cycle(p,{peds:{people:[]}});
  assert.ok(p.startCycle());p.thirdPerson=false;p.update(0);p.keys.add('KeyW');
  return p;
}
test('A rider crosses behind the columns, stops at both obstacles and can back up',()=>{
  for(const hz of [12,24,60]){
    for(const direction of [-1,1]){
      const start=axis-direction*47;
      const p=arrive(start,55.85,direction*Math.PI/2);
      for(let i=0;i<18*hz&&p.cycle.distance<97;i++)p.update(1/hz);
      const [u,v]=local(p.pos.x,p.pos.z);
      assert.ok((u-start)*direction>96&&Math.abs(v-55.85)<.09&&p.cycle.speed>3);
    }
    for(const [u,stop] of [[axis,wall],[piers[4],52.5]]){
      const p=arrive(u,47.1,-Math.PI);
      for(let i=0;i<hz*5;i++)p.update(1/hz);
      const [,v]=local(p.pos.x,p.pos.z);
      assert.ok(v<stop&&v>stop-2.2&&p.cycle.speed===0);
      p.keys.clear();p.keys.add('KeyS');
      for(let i=0;i<hz*1.4;i++)p.update(1/hz);
      assert.ok(local(p.pos.x,p.pos.z)[1]<v-1.12);
    }
  }
});
test('The bell turns both skylines once, pauses with play and honours reduced motion',()=>{
  const q=eye(-3,46);
  const blade=hall.root.getObjectByName('Day and night / 3');
  const at=()=>{const m=new Matrix4();blade.getMatrixAt(0,m);return m.elements[0];};
  assert.ok(at()>.99);
  for(const i of [0,1,2]){
    const a=hall.view(i);
    assert.ok(hall.approach({...a,y:1.65}));
    assert.ok(!solid(...local(a.x,a.z)));
  }
  for(const bad of [eye(4,-12),eye(5,67),eye(3,36,8)])assert.ok(!hall.ring(bad));
  assert.ok(hall.ring(q,false));assert.ok(!hall.ring(q,false));
  hall.update(q,1.1);hall.update(q,0);
  assert.equal(hall.arrival.x,1.1);
  hall.update(q,7.81);assert.equal(hall.arrival.x,-1);assert.ok(at()<-.99);
  assert.ok(hall.ring(q,true));hall.update(q,.016);assert.ok(at()>.99);
  hall.update(eye(23,-615),.12);
  assert.ok(!hall.near.visible&&hall.root.visible&&hall.arrival.x<0);
  hall.update(eye(1,-3410),.1);
  assert.ok(!hall.root.visible);
});
test('The near geometry is batched and independent of the skyline silhouette',()=>{
  let count=0,cells=0;
  hall.root.traverse(m=>{
    if(!m.isMesh)return;
    if(m.isInstancedMesh)cells+=m.count;
    const p=m.geometry.attributes.position;
    count+=p.count;assert.ok(p.array.every(Number.isFinite));
    assert.ok(m.geometry.index.array.every(x=>x<p.count));
  });
  assert.equal(cells,78);assert.ok(count<125000);
  assert.equal(hall.shape.boundingBox.max.y,246);
  assert.equal(hall.near.getObjectByName('Glazing').material.transparent,true);
});
