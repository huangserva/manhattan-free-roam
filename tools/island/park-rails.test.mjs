import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {parkRails} from '../../src/island/park-rails.js';

test('iron pickets return for nearby cyclists and long lenses, with the same solid rails',()=>{
  const scene=new Scene(), camera=new PerspectiveCamera(77,1.6,.2,22000);
  const walls=[];
  const rim=[1,1,1,7,5,0, 41,1,41,7,7,0];
  const update=parkRails(scene,{box(...v){walls.push(v);}},[{rim,drive:true}],[]);
  const mesh=scene.children[0],full=mesh.count,n=walls.length;
  assert.ok(full>n*10&&n>2);
  camera.position.set(1,1,601);
  update(camera);
  assert.ok(mesh.visible);
  assert.equal(mesh.count,5*n);
  camera.fov=15;
  update(camera);
  assert.equal(mesh.count,full);
  camera.fov=77;
  camera.position.z=1600;
  update(camera);
  assert.ok(!mesh.visible);
  camera.position.z=5;
  update(camera);
  assert.ok(mesh.visible);
  assert.equal(mesh.count,full);
  assert.equal(walls.length,n);
});
