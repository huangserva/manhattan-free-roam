import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry} from 'three';
import {SolidField} from '../../src/contacts.js';
import {Colliders} from '../../src/collide.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {stackClearance} from '../../src/midtown/blocks-stacks.js';
import {addRoofDetails,roofParts} from '../../src/roofs.js';
import {tank,towerGeometry,ties} from '../../src/water-tower.js';
import {plantGrid} from '../../src/plant-clearance.js';

const rect=(x,z,h=18,w=5)=>({p:[x-w,z-w,x+w,z-w,x+w,z+w,x-w,z+w],h,s:5});
const plant=(i,x,z,angle=.4)=>({x,z,angle,i,y:18,w:4,h:2,d:2.4});
const barrel=(i,x,z)=>({x,z,i,s:1,y:18,angle:.25});

test('a rooftop reservation covers holes, concave lots and the underside of elevated floors',()=>{
  const h=rect(0,0,18,2.6);
  const ok=b=>plantGrid(new Colliders(b))(barrel(0,0,0));
  assert.ok(ok([h]));
  assert.ok(!ok([{...h,o:[rect(1.57,.21,1,.1).p]}]));
  assert.ok(!ok([{p:[-2.6,-2.6,2.6,-2.6,2.6,2.6,1,2.6,1,.9,.8,.9,.8,2.6,-2.6,2.6],h:18}]));
  assert.ok(ok([h,{...rect(0,0,40,1.5),m:25}]));
  assert.ok(!ok([h,{...rect(0,0,40,1.5),m:24}]));
  assert.ok(!ok([h,rect(-1.68,0,20,.19)]));
  assert.ok(!plantGrid(new Colliders([{...h,o:[rect(.71,.64,1,.1).p]}]))(plant(0,0,0)));
});

test('a lid just over a grid boundary cannot share space with a vent or the neighbouring roof',()=>{
  for(const x of [-40,0,40]){
    const deck=rect(x,0,18,8),cap=barrel(0,x,0);
    const resolve=plantGrid(new Colliders([deck,rect(x-1,0,45,.48)]));
    assert.ok(resolve(cap));
    assert.ok(Math.hypot(cap.x-x+1,cap.z)>2.5);
    const vent=plant(0,cap.x,cap.z,Math.PI/4);
    assert.ok(resolve(vent));
    assert.ok(Math.hypot(vent.x-cap.x,vent.z-cap.z)>=2.1+vent.d*.5);
    const upper={...barrel(0,cap.x,cap.z),y:36};
    assert.ok(resolve(upper));
    assert.equal(upper.x,cap.x);
  }
});

test('a water tower seen from the street has open legs, eighty stable staves and one closed underside',()=>{
  const g=towerGeometry(),p=g.attributes.position,n=g.attributes.normal,grain=g.attributes.plank;
  assert.ok(p.count/3<=190);
  assert.ok(!g.index);
  const seams=new Set();let closed=0;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    assert.ok(Math.hypot(x,z)<1.96);
    assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.99);
    if(grain.getX(i)>=0){
      seams.add(grain.getX(i));
      assert.ok(x*n.getX(i)+z*n.getZ(i)>1.6);
    }
    if(n.getY(i)<-.99&&y>2.3)closed++;
    if(y<2.4)assert.ok(Math.abs(x)<.2||Math.abs(x)>.92);
  }
  assert.equal(seams.size,21);assert.equal(Math.max(...seams),80);
  assert.equal(closed,60);
  assert.equal(ties.length,7);
  assert.ok(ties[1]-ties[0]<ties.at(-1)-ties.at(-2));
  g.dispose();
});

test('the ladder, coupling, plate and hoops stay inside the reservation at all yaws and scales',()=>{
  const g=new BlockBatch();
  for(const a of [0,.515,1.11,-2.86])for(const k of [.85,.994,1.197]){
    g.reset();tank(g,130.5,23.684,-3426.7,Math.cos(a),Math.sin(a),k);
    assert.ok(g.count>400&&g.count<5100);
    for(let i=0;i<g.count*3;i+=3){
      assert.ok(Math.hypot(g.p[i]-130.5,g.p[i+2]+3426.7)<1.965*k);
      assert.ok(g.p[i+1]>=23.683&&g.p[i+1]<=23.684+6.68*k);
    }
  }
});

test('a holiday chimney clears the structure and contact together and restores both after delivery',()=>{
  const homes=Array.from({length:88},(_,i)=>rect(21*i,9,26,9));
  const world=new Colliders(homes);world.contacts=new SolidField();
  const scene=new Group(),result=addRoofDetails(scene,homes,world);
  const list=scene.children,mesh=list.find(m=>m.userData.plantType==='tank');
  assert.ok(mesh&&result.count>100);
  const o=roofParts(mesh)[0],body=new Mesh(new BoxGeometry(1.24,1.9,1.3));
  const t={x:o.x,z:o.z,top:o.y0,group:new Group(),body};
  const reg=stackClearance(list,[t]),hit=()=>world.contacts.query(t.x,t.z,26,28,.33);
  assert.equal(hit(),o);
  assert.ok(reg.sync(true));
  assert.equal(mesh.instanceMatrix.array[13],-8192);assert.ok(!hit());
  assert.ok(!reg.sync(true));
  assert.ok(reg.sync(false));assert.equal(mesh.instanceMatrix.array[13],26);
  assert.equal(hit(),o);
  for(const m of list){
    assert.equal(roofParts(m).length,m.count);
    m.material.dispose();m.geometry.dispose();m.dispose();
  }
  body.geometry.dispose();body.material.dispose();
});
