import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Scene} from 'three';
import {Player} from '../../src/player.js';
import {Surfaces} from '../../src/surfaces.js';
import {Colliders,Tops} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {Cycle} from '../../src/cycle/motion.js';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {datum,placed,rail,radius,rollers,shedPlan,station,tracks,trucks} from '../../src/island/shed-plan.js';
import {cushion} from '../../src/island/shed-foil.js';
import {Kit} from '../../src/island/icons-kit.js';

const map=JSON.parse(readFileSync('public/city.json'));
const index=map.landmarks.findIndex(lm=>lm.id==='shed');
const city={
  buildings:map.buildings.filter(b=>b.lm===index).map(b=>({...b,lm:0})),
  landmarks:[map.landmarks[index]],island:{},areas:[]
};
const model=placeLandmarks(new Scene(),city,new Map());
const {shed}=model;
const solids=streetBodies(city.buildings,null,null,shed);
const c=new Colliders(solids);
const eye=(u,v,y=1.7)=>{const [x,z]=placed(u,v);return {x,z,y};};
const inside=(u,v,y=.2)=>c.hitPoint(...placed(u,v),y,y+.95);

test('The Shed needs its own site, both source heights and no conflicting front door',()=>{
  assert.ok(model.has(0));
  assert.equal(model.shapes.length,1);
  assert.equal(shed.plan.solids.length,5);
  assert.deepEqual(solids.slice(0,2),city.buildings);
  assert.equal(streetBodies(city.buildings),city.buildings);
  assert.equal(shedPlan({...city,island:null}),undefined);
  assert.equal(shedPlan({...city,landmarks:[{...city.landmarks[0],x:100}]}),undefined);
  assert.equal(shedPlan({...city,buildings:city.buildings.slice(1)}),undefined);
  assert.equal(shedPlan({...city,island:{shops:[eye(33,1)]}}),undefined);
  assert.ok(shedPlan({...city,island:{shops:[eye(-13,54)]}}));
});
test('Every triangular cushion returns to the frame at all three edges, with outward normals',()=>{
  for(const flip of [false,true]){
    const k=new Kit({x:0,z:0,angle:0},null);
    const a=[0,0],b=[9,0],d=[0,9];
    cushion(k,a,flip?d:b,flip?b:d);
    const m=k.b;
    assert.equal(m.count,55);
    assert.equal(m.indices,81*3);
    let edge=0,centre=0;
    for(let i=0;i<m.count*3;i+=3){
      const x=m.p[i],y=m.p[i+1],z=m.p[i+2];
      if(x<.01||y<.01||x+y>8.99){assert.ok(Math.abs(z)<1e-5);edge++;}
      if(x===3&&y===3){assert.ok(Math.abs(z-.545)<1e-5);centre++;}
      assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-127)<1&&m.n[i+2]>0);
    }
    assert.equal(edge,27);assert.equal(centre,1);
  }
});
test('A single outer shell with a nearby detail batch, six bogies and sixteen wheels on two tracks',()=>{
  let triangles=0,models=0;
  shed.root.traverse(o=>{
    if(!o.geometry)return;
    const g=o.geometry;
    const p=g.attributes.position;
    models++;
    assert.ok(p.array.every(Number.isFinite));
    assert.ok(g.index.array.every(x=>x<p.count));
    triangles+=g.index.count/3;
  });
  assert.ok(models<=2&&triangles>20000&&triangles<45000,[models,triangles].join(' / '));
  assert.equal(rollers.flat().length*tracks.length,16);
  assert.equal(trucks.length*tracks.length,6);
  const p=shed.shape.attributes.position;
  for(const z of tracks)for(const [j,offsets] of rollers.entries())for(const r of offsets){
    const x=trucks[j]+.993*r;
    let count=0;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      if(y<rail||y>rail+2*radius)continue;
      const [u,v]=station(p.getX(i),p.getZ(i));
      if(Math.abs(v-z)<.36&&Math.abs(Math.hypot(u-x,y-rail-radius)-radius)<.001)count++;
    }
    assert.ok(count>=54,[x,z,count].join(' / '));
  }
  const tops=new Tops();
  tops.add(shed.shape);
  assert.ok(tops.top(...placed(14,0))>47);
  assert.ok(tops.top(...placed(-22,0))>39);
});
test('Glass and rails stop street traffic, with a recessed door and separate upper levels',()=>{
  const prior=new Colliders(city.buildings);
  for(let u=-40;u<39;u+=2)for(let v=-28;v<11;v+=2){
    assert.equal(prior.hitPoint(...placed(u,v),.2,1.7),false);
    assert.ok(inside(u,v)&&inside(u,v,17));
  }
  for(const z of tracks)for(let u=0;u<41;u+=2)assert.ok(inside(u,z));
  assert.ok(!inside(40,0)&&inside(40,0,10));
  assert.ok(!inside(43,0)&&!inside(43,0,15));
  assert.ok(!inside(2,14)&&!inside(2,21)&&!inside(2,28));
  assert.ok(inside(-12,29)&&!inside(-12,31));
  assert.equal(c.floor(...placed(11,5),50),48);
  assert.equal(c.floor(...placed(-15,18),10),5.5);
});
function rider(u,v,yaw){
  const walls=new Colliders(solids);
  walls.contacts=new SolidField();
  const p=new Player(new PerspectiveCamera(),walls,eye(u,v),{x0:-2800,x1:2800,z0:-4800,z1:4800});
  p.mode='walk';p.active=p.onGround=true;p.yaw=yaw+datum.angle;
  p.surfaces=new Surfaces([]);p.nearVehicles=()=>[];
  p.cycle=new Cycle(p,{peds:{people:[]}});
  assert.ok(p.startCycle());
  p.thirdPerson=false;p.update(0);
  p.keys.add('KeyW');
  return p;
}
test('The leading tyre stops at the glass and the south track over a range of frame rates',()=>{
  for(const hz of [12,24,60,120])for(const east of [true,false]){
    const p=east?rider(54,0,-Math.PI/2):rider(2,28,0);
    for(let i=0;i<4*hz;i++)p.update(1/hz);
    const [x,z]=station(p.pos.x,p.pos.z);
    const gap=east?x-39.25:z-13.24;
    assert.ok(gap>.49&&gap<2.1,[hz,east,x,z,p.cycle.speed].join(' / '));
    assert.ok(p.cycle.speed<1);
  }
});
test('The rider looks at the light but pedals parallel to the exhibition wall',()=>{
  const spot=shed.view();
  const [u,v]=station(spot.x,spot.z);
  // A post near (50.7, -6.4) stopped the previous launch after 2.4 m.
  const p=rider(u,v,spot.yaw-datum.angle);
  const [postX,postZ]=placed(50.7,-6.4);
  p.colliders.contacts.post('street lamp',postX,0,postZ,.13,6);
  p.cycle.orbit=spot.orbit;p.cycle.pitch=spot.pitch;
  for(let i=0;i<260;i++)p.update(1/60);
  const [x,z]=station(p.pos.x,p.pos.z);
  assert.ok(z<v-18&&Math.abs(x-u)<.01);
  assert.ok(Math.abs(p.cycle.orbit)<.05);
});
test('The local bell response expires, respects reduced motion, and stops when leaving',()=>{
  const local=eye(58,16);
  assert.ok(!shed.strike(eye(97,5))&&!shed.strike(eye(0,0,20)));
  assert.ok(shed.strike(local,true));
  assert.equal(shed.score.w,1);
  assert.ok(!shed.strike(local,false));
  shed.update(local,2);
  shed.update(local,0);
  assert.equal(shed.score.x,2);
  shed.update(local,9.01);
  assert.ok(shed.score.x<0);
  assert.ok(shed.strike(local,false));
  assert.equal(shed.score.w,0);
  shed.update(eye(380,0),.1);
  assert.ok(shed.score.x<0);
});
