import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {poseSampler, fitPosition} from '../../src/pose.js';

for (const morph of [false,true]) test('crowd sample matches world vertices' + (morph?' including blend shapes':''), ()=>{
  const g=new T.BoxGeometry(1,1.8,.65,2,3,2);
  const n=g.attributes.position.count;
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(4*n),4));
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(new Uint8Array(4*n),4,true));
  const offset=new T.Vector3(), alt=g.attributes.position.clone();
  for(let i=0;i<n;i++){
    const w=(i%9)/10;
    g.attributes.skinIndex.setXYZW(i, 0,1,2,0);
    g.attributes.skinWeight.setXYZW(i, w, .9-w,.1,0);
    offset.fromBufferAttribute(alt,i);
    alt.setXYZ(i, offset.x+i*.001,offset.y,offset.z);
  }
  if(morph) g.morphAttributes.position=[alt];
  const mesh=new T.SkinnedMesh(g);
  const hip=new T.Bone(),knee=new T.Bone(),foot=new T.Bone();
  mesh.position.set(4,3,-6);
  hip.position.set(0,.4,.2);
  knee.position.set(.2,-.4,0);
  foot.position.set(0,-.4,-.1);
  mesh.add(hip); hip.add(knee); knee.add(foot);
  mesh.bind(new T.Skeleton([hip,knee,foot]));
  const sampler=poseSampler(mesh),target=new T.Vector3();
  for(let t=0; t<21; t++) {
    knee.rotation.x=Math.sin(t/3);
    hip.rotation.y=t/9;
    foot.position.y=-.41+.04*Math.cos(t);
    mesh.rotation.z=t/25;
    if(morph) mesh.morphTargetInfluences[0]=t/22;
    mesh.updateMatrixWorld(true);
    sampler.prepare();
    for(let i=0;i<n;i++){
      mesh.getVertexPosition(i,offset).applyMatrix4(mesh.matrixWorld);
      assert.deepEqual(sampler.sample(i,target).toArray(),offset.toArray());
    }
  }
});

test('ground fit preserves float positions, bounds, lighting directions and UVs',()=>{
  const box=new T.TorusKnotGeometry(1,.28,96,10).rotateY(.61);
  const shift=new T.Vector3(3.1892,-.1239,1.3822),scale=5.2734;
  const reference=box.clone().translate(...shift).scale(scale,scale,scale);
  reference.computeBoundingBox();reference.computeBoundingSphere();
  fitPosition(box,shift,scale);
  assert.deepEqual(box.attributes.position.array,reference.attributes.position.array);
  assert.deepEqual(box.attributes.uv.array,reference.attributes.uv.array);
  assert.deepEqual(box.boundingBox,reference.boundingBox);
  assert.deepEqual(box.boundingSphere,reference.boundingSphere);
  assert.ok(box.attributes.normal.array.every((x,i)=>Math.abs(x-reference.attributes.normal.array[i])<2e-7));
});
