import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh,BufferGeometry,BoxGeometry,PerspectiveCamera,Vector3} from 'three';
import {streetWindow} from '../../src/island/sightlines.js';
import {cityFocus} from '../../src/island/draw.js';
import {stageBlock,districtRange} from '../../src/island/block-range.js';
import {Colliders} from '../../src/collide.js';
import {frontagePlan,openFrontage} from '../../src/midtown/frontage-plan.js';
import {plots} from '../../src/midtown/addresses.js';
import {districtPlaces} from '../../src/midtown/guide.js';

function setup(){
  const scene=new Scene(),m=new Mesh(new BufferGeometry());
  m.userData.cluster='buildings';scene.add(m);m.layers.enable(1);
  const camera=new PerspectiveCamera(65,1.9,.1,4500);
  camera.position.y=1.7;
  const view=streetWindow(scene,{buildings:[]},new Colliders([]));
  return {scene,m,camera,view};
}
test('Unbuilt, materialized, evicted and reloaded blocks use the right bounds even at rest',()=>{
  const {m,camera,view}=setup();
  const g=m.geometry;
  for(const [x,shouldSee] of [[0,true],[200,false],[0,true]]){
    m.geometry=new BoxGeometry(10,18,8).translate(x,9,-11);
    m.geometry.computeBoundingBox();
    m.geometry.attributes.position.array=null; // already sent to the GPU
    view.apply(camera);
    assert.equal(m.layers.isEnabled(0),shouldSee);
    assert(m.layers.isEnabled(1));view.restore();assert.equal(m.layers.mask,3);
    m.geometry=g;
    view.apply(camera);view.restore();
  }
});
test('No position data is not evidence of complete occlusion',()=>{
  const {m,camera,view}=setup();
  m.geometry=new BoxGeometry();
  m.geometry.attributes.position.array=null;
  view.apply(camera);assert.equal(m.layers.mask,3);view.restore();
});
test('A map jump can install a host before a frame. It is built exactly once and retains its draw order',()=>{
  const {scene,m,camera,view}=setup();
  const spot={x:-9500,z:-4800},store={};
  let list=[{p:[-51,-15,5,-15,5,-1,-51,-1],h:12,gameShop:store}],counter=0;
  stageBlock(list,spot,m,()=>{
    m.geometry=new BoxGeometry(56,12,14).translate(-23,6,-8);
    m.geometry.computeBoundingSphere();counter++;
  });
  const focus=cityFocus(scene);
  focus({...spot,y:2});assert(!m.visible);assert.equal(counter,0);
  const load=store.loadHost;
  load();load();assert.equal(counter,1);assert(!store.loadHost);
  focus(camera.position);view.apply(camera);
  assert(m.visible&&m.layers.isEnabled(0));view.restore();
  assert.equal(counter,1);assert.equal(scene.children[0],m);
});
test('Aviation, the plaza and elongated blocks retain their full extents',()=>{
  const {scene,m,view}=setup();
  const rows=[{p:[4999,100,5081,100,5081,740,4999,740],h:115}];
  const sphere=districtRange(rows);
  for(const z of [100,740])for(const y of [0,115])for(const x of [4999,5081])
    assert(sphere.containsPoint(new Vector3(x,y,z)));
  let count=0;
  stageBlock(rows,{x:-2500,z:-190},m,()=>{
    m.geometry=new BoxGeometry(82,115,640).translate(5040,57.5,420);
    m.geometry.computeBoundingSphere();count++;
  });
  const focus=cityFocus(scene);
  focus({x:-2500,y:2,z:-190});assert(!m.visible);assert.equal(count,0);
  focus({x:-2500,y:1500,z:-190});assert(m.visible);assert.equal(count,1);
  stageBlock([{p:[470,-210,480,-209,470,-200],h:44}],{x:-2000,z:2300},m,()=>count++);
  stageBlock(rows,null,m,()=>count++);
  assert.equal(count,3);view.restore();
});
test('West 50th street names, door offsets, counter and directions survive the deferred opening',()=>{
  function face(site,e,length=71){
    const x=465+.8746*e,z=-239.5+.4848*e,m=length*.5;
    return {site,x0:x+.8746*m,x1:x-.8746*m,z0:z+.4848*m,z1:z-.4848*m};
  }
  const faces=[...[-181,-163,-112,-57,-8].map(n=>face('west',n)),face('terrace',43),face('terrace',71),face('post',81),face('gate',86),face('court',19),face('sixth',-219)];
  const plan=frontagePlan(faces);
  assert.equal(plan.byId.size,32);
  const missions=plan.rows.filter(s=>s.mission).map(s=>s.id).sort((a,b)=>a-b);
  assert.deepEqual(missions,[1,4,10]);
  const targets=districtPlaces(plan.rows);
  assert.equal(targets.filter(t=>t.placeType==='stamp').length,3);
  for(const f of faces)for(const plot of plots(f)){
    const s=plan.byId.get(plot.id);
    assert(!s.contains(s.counter));
    assert.equal(s.spawn.y,1.7);assert(Math.abs(Math.hypot(s.door.x-s.spawn.x,s.door.z-s.spawn.z)-2.343)<1e-8);
    assert.equal(openFrontage(plan,{...plot,contains:p=>p===s.counter}),s);
    assert(s.contains(s.counter));
  }
  assert.deepEqual(districtPlaces(plan.rows),targets);
  assert.throws(()=>frontagePlan(faces.concat(faces[0])),/Duplicate/);
  assert.throws(()=>openFrontage(plan,{id:4,x:NaN}),/changed/);
});
