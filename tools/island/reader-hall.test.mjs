// Exercise the actual hinge's saved position buffer, both door faces,
// the hall floor and the closing path when the room is unloaded mid-swing.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Group,BufferGeometry,BufferAttribute,Mesh,Raycaster,Vector3} from 'three';
import {fitDoor,hallway} from '../../src/neighbours/hall.js';
import {hinge} from '../../src/island/passage.js';

function mock(n,w){
 const y=n*.171,g=new BufferGeometry();
 const p=new BufferAttribute(new Float32Array(12*3),3);
 const normal=new BufferAttribute(new Int8Array(12*3),3,true);
 g.setAttribute('position',p);g.setAttribute('normal',normal);
 for(let i=0;i<12;i++){
   p.setXYZ(i,i%4===1||i%4===2?w*.5:-w*.5,y+(i%4<2?.001:2.219),.088);
   normal.setXYZ(i,0,0,1);
 }
 const mesh=new Mesh(g);
 const entry={n,w,seed:1,x:0,z:0,c:1,s:0,reveal:0,first:8,end:12,slot:{mesh},paint:0x333344};
 return {y,p,normal,mesh,entry};
}
test('Exterior threshold gap on every hinge angle, exact restoration on close and early release',()=>{
 for(const n of [4,5,6,7,8])for(const w of [1.248,1.36]){
  const {y,p,entry,mesh}=mock(n,w);
  const original=p.array.slice();
  for(const count of [0,1,32,96,0,72]){
   const door=fitDoor(entry,()=>{
    const turn=hinge(mesh,entry);
    return {turn,close(){turn(0);}};
   });
   assert.ok(door.trimmed);
   for(let i=0;i<=count;i++){
    door.turn(1.598*Math.sin(Math.PI*i/96));
    for(const k of [4,5])assert.ok(Math.abs(p.getY(k)-y-.011-.005)<1e-6);
    for(const k of [6,7,8,9,10,11])assert.equal(p.getY(k),original[k*3+1]);
   }
   door.close();door.close();
   assert.deepEqual(p.array,original);
  }
  assert.equal(fitDoor(entry,()=>undefined),undefined);
  assert.deepEqual(p.array,original);
  assert.throws(()=>fitDoor(entry,()=>{throw Error('abort opening')}),/abort opening/);
  assert.deepEqual(p.array,original);
 }
});
test('A released CPU buffer is never inspected. The existing recovery path still runs.',()=>{
 const {p,entry}=mock(7,1.36);
 const source=p.array.slice();
 p.array=null;
 let hits=0;
 const fallback={turn(){},close(){}};
 assert.equal(fitDoor(entry,()=>{hits++;return fallback}),fallback);
 assert.equal(hits,1);
 p.array=source.slice();
 const door=fitDoor(entry,()=>({turn(){},close(){}}));
 p.array=null;
 assert.doesNotThrow(()=>door.close());
});
test('Raycast the actual support surfaces, insets, trim and clear line under the inside leaf',()=>{
 for(const n of [4,5,6,7,8])for(const w of [1.248,1.36])for(const trimmed of [true,false]){
  const {entry,y}=mock(n,w);
  const hall=hallway(new Group(),entry,trimmed);
  hall.root.updateMatrixWorld(true);
  const room=hall.root.getObjectByName('Early light • front hall');
  const panel=hall.leaf.getObjectByName('Inside panel • thumb latch');
  panel.geometry.computeBoundingBox();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.04);
  function height(x,z){
   ray.ray.origin.set(x,y+.025,z);
   return ray.intersectObject(room,false)[0]?.point.y-y;
  }
  for(const x of [-.52,-.418,-.389,-.373,-.218,0,.192,.361,.381,.396,.419,.45]){
    for(const z of [-2.41,-2.19,-1.697,-1.201,-.8376,-.76,-.312,-.23,-.095,-.046]){
      assert.ok(Math.abs(height(x,z))<1e-6,[n,w,x,z,height(x,z)].join(' '));
    }
  }
  const sill=height(0,.03);
  assert.ok(Math.abs(sill-(trimmed?.011:.0005))<1e-6);
  assert.ok(panel.geometry.boundingBox.min.y-sill>.00599);
  assert.ok(Number.isNaN(height(0,.088)),'no floor on exterior landing');
  assert.ok(Number.isNaN(height(0,.113)),'no rug on outdoor stone');
 }
});
