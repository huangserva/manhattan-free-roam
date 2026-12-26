// node --test tools/midtown/view.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, BoxGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { behindWall, winterView } from '../../src/midtown/view.js';
import { SolidField } from '../../src/contacts.js';

const wall = {x:0, z:0, c:1, s:0, half:5, height:4};
const eye = new Vector3(0, 2, 4);
const box = (x=0, y=2, z=-4) => new Box3().setFromCenterAndSize(new Vector3(x,y,z), new Vector3(1,1,1));

test('Only an entire projected box behind the slab can be skipped', () => {
  assert.ok(behindWall(box(), eye, wall, .4));
  assert.ok(!behindWall(box(9.1), eye, wall, .4));       // around a side
  assert.ok(!behindWall(box(0,5.51), eye, wall, .4));    // top edge over the coping
  assert.ok(!behindWall(box(0,-1.5), eye, wall, .4));    // below the footprint
  assert.ok(!behindWall(box(0,2,-.25), eye, wall, .4));  // straddles the wall
  assert.ok(!behindWall(box(), new Vector3(0,2,-2), wall, .4));
  assert.ok(!behindWall(box(), new Vector3(0,2,.25), wall, .4));
  assert.ok(behindWall(box(-4,2,0), new Vector3(4,2,0), {...wall,s:1,c:0}, .4));
});

test('Only main-view submissions change, even during a collision query', () => {
  const geo = new BoxGeometry(1,1,1);
  geo.computeBoundingBox();
  const node = new InstancedMesh(geo, undefined, 2);
  node.setMatrixAt(0, new Matrix4().makeTranslation(0,2,-4));
  node.setMatrixAt(1, new Matrix4().makeTranslation(0,2,6));
  node.layers.enable(6);
  const scenery = [{node, model:{geo, file:'stall.glb'}, role:'prop'}];
  const field = new SolidField();
  field.install(scenery, []);
  const camera = new PerspectiveCamera(54,16/9,.1,1100);
  camera.position.copy(eye);
  const avenue = {on:true, mesh:{userData:{podium:wall}}};
  const view = winterView(scenery, avenue);
  const mask = node.layers.mask;
  view.apply(camera);
  assert.equal(node.layers.isEnabled(0), false);
  assert.equal(node.layers.isEnabled(6), true);
  assert.equal(node.visible, true);
  assert.equal(node.count, 2);
  assert.equal(field.hit(0,-4,1.65,2.35,.23), true);
  view.restore();
  assert.equal(node.layers.mask, mask);
  avenue.on=false;
  view.apply(camera);
  assert.equal(node.layers.mask, mask);
  view.restore();
  avenue.on=true;
  node.setMatrixAt(1,new Matrix4().makeTranslation(0,2,2)); // one visible member keeps the batch
  view.apply(camera);
  assert.equal(node.layers.mask, mask);
  view.restore();
});

test('Flight, a moving group and a previously disabled layer retain their state', () => {
  const geo=new BoxGeometry(1,1,1);
  geo.computeBoundingBox();
  const prop=new Mesh(geo), rig=new Mesh(geo), disabled=new Mesh(geo);
  for (const obj of [prop, rig, disabled]) obj.position.set(0,2,6);
  disabled.layers.set(7);
  const view=winterView([{node:prop}, {node:rig,role:'rig'}, {node:disabled}], {on:false});
  const camera=new PerspectiveCamera(60,1,.4,2000);
  camera.position.copy(eye);
  view.apply(camera);
  assert.ok(!prop.layers.isEnabled(0));
  assert.ok(rig.layers.isEnabled(0));
  view.restore();
  assert.equal(disabled.layers.mask, 128);
  prop.position.z=-6;
  view.apply(camera);
  assert.ok(prop.layers.isEnabled(0));
  view.restore();
});
