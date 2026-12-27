import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { SunShadow } from '../../src/shadows.js';
import { env, SUN_DIR, AUTUMN_SUN } from '../../src/shaders.js';
import { patchCentre } from '../../src/canopy.js';

const renderer = () => ({
  target: 'outer', calls: [],
  getRenderTarget(){return this.target;},
  setRenderTarget(value){this.target=value;},
  clear(){},
  render(scene,camera){
    this.calls.push([this.target.width,camera.layers.isEnabled(11)]);
  }
});

test('Canopy tiles stay aligned to the same 12.5 cm texels through negative coordinates',()=>{
  for(const x of [-12124.3,-1842.85,-1800,-8.00001,0,7.99997,8,1516.83,2359.45]) {
    const at=patchCentre(x);
    assert(Math.abs(x-at)<=8);
    assert(Number.isInteger(at*8));
    assert.equal(patchCentre(x+16)-at,16);
  }
});

test('Only the local canopy moves between tiles. Summer and high cameras use coarse trees',()=>{
  const r=renderer(),s=new T.Scene(),samples=[];
  const trees={local:[],shadowBatches(){return (...args)=>samples.push(args);}};
  const light=new SunShadow(r,s,trees);
  const p={x:-1842.85,z:2359.45};
  env.uAutumn.value=1;
  light.update(p,0,0);
  assert.deepEqual(r.calls,[[1024,false],[4096,false]]);
  assert.ok(env.uSunDir.value.distanceTo(AUTUMN_SUN)<1e-8);
  light.update(p,0,0);
  assert.equal(r.calls.length,2);
  p.x+=16;
  light.update(p,0,0);
  assert.equal(samples.length,2);
  assert.equal(samples[1][0]-samples[0][0],16);
  assert.deepEqual(r.calls.slice(2),[[1024,false]]);
  light.update(p,60,0);
  assert.equal(env.uLeafInfo.value.w,0);
  assert.deepEqual(r.calls.at(-1),[4096,true]);
  light.update(p,0,0);
  assert.equal(env.uLeafInfo.value.w,1);
  env.uAutumn.value=0;
  light.update(p,0,0);
  assert.ok(env.uSunDir.value.distanceTo(SUN_DIR)<1e-8);
  assert.equal(r.target,'outer');
  assert.deepEqual(r.calls.at(-1),[4096,true]);
});

test('Pedals, wheels and rider share live transforms. No cast left after dismounting or changing rigs',()=>{
  const r=renderer(),scene=new T.Scene(),light=new SunShadow(r,scene);
  const root=new T.Group(),wheel=new T.Mesh(new T.BoxGeometry()),skin=new T.SkinnedMesh(new T.BoxGeometry());
  const bone=new T.Bone();
  skin.add(bone);
  skin.bind(new T.Skeleton([bone]));
  root.add(wheel,skin);
  root.position.set(1012,3,-1471);
  const p=root.position;
  for(const lean of [0,.18,-.32]){
    root.rotation.y=lean;
    wheel.rotation.x=lean*5;
    light.update(p,0,0,{root});
    assert.equal(env.uRiderInfo.value.w,1);
    for(const [src,proxy] of light.rider.casters) {
      assert.ok(src.matrixWorld.equals(proxy.matrixWorld));
      if(src===skin) {
        assert.equal(proxy.skeleton,skin.skeleton);
        assert.ok(skin.bindMatrixInverse.equals(proxy.bindMatrixInverse));
      }
    }
  }
  assert.equal(r.calls.filter(([w])=>w===320).length,3);
  assert.equal(r.calls.filter(([w])=>w===4096).length,1);
  light.update(p,0,0,null);
  assert.equal(env.uRiderInfo.value.w,0);
  const other=new T.Group();
  light.update(p,0,0,{root:other});
  assert.equal(light.rider.source,other);
  light.update(p,0,1,{root:other});
  assert.equal(env.uRiderInfo.value.w,0);
  assert.equal(r.target,'outer');
});

test('A failed shadow render restores the original target and override',()=>{
  const r=renderer(),scene=new T.Scene(),prior=new T.MeshBasicMaterial();
  const light=new SunShadow(r,scene);
  scene.overrideMaterial=prior;
  r.render=()=>{throw new Error('cancelled frame');};
  assert.throws(()=>light.update({x:0,z:0},0,0),/cancelled frame/);
  assert.equal(scene.overrideMaterial,prior);
  assert.equal(r.target,'outer');
});

test('nearby people and moving props use their own half of the depth texture, even on foot',()=>{
  const r=renderer(),scene=new T.Scene(),light=new SunShadow(r,scene);
  const root=new T.Group(),group=new T.Group(),clip=new T.Group();
  const hat=new T.Mesh(new T.BoxGeometry());
  clip.add(hat);group.add(clip);group.position.set(4,.039,7);
  const skin=new T.SkinnedMesh(new T.BoxGeometry()),bone=new T.Bone();
  skin.add(bone);skin.bind(new T.Skeleton([bone]));group.add(skin);
  const people=new Map([[1,{site:{x:4,z:7},group}]]);
  const tiles=[];
  r.clear=function(){
    if(r.target.width===320){
      assert.equal(r.target.scissorTest,true);
      assert.equal(r.target.height,640);
      assert.ok(r.target.viewport.equals(r.target.scissor));
      tiles.push(r.target.viewport.toArray());
    }
  };
  light.update({x:0,z:0},1,0,null,people);
  assert.equal(env.uRiderInfo.value.w,0);
  assert.equal(env.uStageInfo.value.w,1);
  assert.deepEqual(tiles,[[0,320,320,320]]);
  hat.position.x=1.27;root.position.set(0,0,1);clip.visible=false;
  light.update({x:0,z:0},1,0,{root},people);
  assert.equal(env.uRiderInfo.value.w,1);
  assert.deepEqual(tiles.slice(1),[[0,0,320,320],[0,320,320,320]]);
  assert.equal(light.rider.neighbours.find(([o])=>o===hat)[1].visible,false);
  assert.equal(light.rider.neighbours.find(([o])=>o===skin)[1].skeleton,skin.skeleton);
  clip.visible=true;light.update({x:0,z:0},1,0,{root},people);
  assert.ok(light.rider.neighbours.find(([o])=>o===hat)[1].matrixWorld.equals(hat.matrixWorld));
  light.update({x:4,z:30},1,0,{root},people);
  assert.ok(env.uStageInfo.value.w>0&&env.uStageInfo.value.w<1);
  light.update({x:4,z:43},1,0,{root},people);
  assert.equal(env.uStageInfo.value.w,0);
  assert.equal(light.rider.stage.children.length,0);
  light.update({x:0,z:0},1,1,{root},people);
  assert.equal(env.uRiderInfo.value.w,0);
  assert.equal(env.uStageInfo.value.w,0);
  assert.equal(r.target,'outer');
});
