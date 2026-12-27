import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,BoxGeometry,Mesh,PerspectiveCamera,Vector3} from 'three';
import {streetWindow,closedWalls} from '../../src/island/sightlines.js';
import {Colliders} from '../../src/collide.js';

function facade(options={}){
  return {p:[-4,-4,4,-4,4,-2,-4,-2],h:8,s:124,...options};
}
function setup(b=facade()){
  const scene=new Scene(),city={buildings:[b]},colliders=new Colliders(city.buildings);
  function batch(kind,x,y,z,dy=1){
    const m=new Mesh(new BoxGeometry(2,dy,2));
    m.geometry.translate(x,y,z);
    m.userData.cluster=kind;
    m.layers.enable(1);scene.add(m);
    return m;
  }
  const street=batch('street',0,.34,-16,.05),tower=batch('buildings',0,15,-7,30);
  const actor=batch('cast',0,1,-16),near=batch('buildings',0,2,-1.5);
  const sky=batch('buildings',-10,3,-4);
  const partial=batch('buildings',11,1.5,-6);
  const masked=batch('street',0,1,-14);
  masked.layers.disable(0);
  const view=streetWindow(scene,city,colliders);
  const eye=new PerspectiveCamera(80,5,.1,5000);eye.position.y=1.5;
  return {view,eye,street,near,actor,masked,tower,sky,partial,city,colliders};
}

test('a wall must cover the whole batch, leaving corners, roofs and the foreground intact',()=>{
  const {view,eye,street,tower,sky,actor,near,partial,masked}=setup();
  view.apply(eye);
  assert.equal(street.layers.isEnabled(0),false);
  assert.equal(street.visible,true);
  assert.equal(street.layers.isEnabled(1),true);
  for(const o of [tower,sky,actor,near,partial])assert.equal(o.layers.isEnabled(0),true);
  view.restore();
  assert.equal(street.layers.mask,3);
  assert.equal(masked.layers.mask,2);
  eye.position.x=5.7;
  view.apply(eye);assert.equal(street.layers.mask,3);view.restore();
});

test('closed walls exclude arcades, arcaded bases, openings, cutaways and replacement landmarks',()=>{
  for(const option of [{lm:0},{m:.6},{h:20},{o:[[1,-3,2,-3,2,-2.5]]},{gameShop:{matches:()=>true}},{r:7}]){
    const {city,colliders,eye}=setup(facade(option));
    assert.deepEqual(closedWalls(eye.position,city,colliders),[]);
  }
  const {city,colliders,eye,street,view}=setup();
  view.apply(eye);assert.equal(street.layers.mask,2);view.restore();
  colliders.doors.push({seed:124});
  view.apply(eye);assert.equal(street.layers.mask,3);view.restore();
  colliders.doors.pop();
  colliders.items[0].p=[];
  assert.deepEqual(closedWalls(eye.position,city,colliders),[]);
});

test('every new lens retests the cached plane including a tilted or shifted near plane',()=>{
  const {view,eye,street}=setup();
  view.apply(eye);assert.equal(street.layers.mask,2);view.restore();
  eye.position.z=-1.66;
  eye.setViewOffset(1024,512,307,60,518,300);
  eye.near=.38;
  eye.updateProjectionMatrix();
  view.apply(eye);assert.equal(street.layers.mask,3);view.restore();
  eye.near=.1;
  eye.clearViewOffset();
  eye.position.z=-2.5;
  view.apply(eye);assert.equal(street.layers.mask,3);view.restore();
  eye.position.set(0,17,0);eye.lookAt(0,0,-16);
  view.apply(eye);assert.equal(street.layers.mask,3);view.restore();
});

test('outward wall normals agree for either footprint winding',()=>{
  const eye=new Vector3(0,2,0);
  for (const p of [[-4,-4,4,-4,4,-2,-4,-2],[-4,-2,4,-2,4,-4,-4,-4]]){
    const city={buildings:[facade({p})]};
    const planes=closedWalls(eye,city,new Colliders(city.buildings));
    assert.equal(planes.length,1);
    assert.equal(planes[0].z,-2);
    assert.equal(planes[0].c,1);
    assert.equal(planes[0].half,3.96);
  }
});
