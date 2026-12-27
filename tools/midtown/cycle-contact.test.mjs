import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { streetContacts } from '../../src/cycle/contact.js';
import { Surfaces } from '../../src/surfaces.js';

function setup(roads=[]){
  const scene=new T.Scene(),cars={models:{},closeList:[]},loose=[],traffic={cars:[]};
  const player={surfaces:new Surfaces(roads)},study={avenue:{on:false},street:{on:false}};
  const contact=streetContacts({scene,cars,traffic,loose,player,study});
  return {...contact,scene,cars,traffic,loose,study,props:contact.mesh.geometry.attributes.contact};
}
const eye={x:0,y:1.7,z:0};
const sedan=(x=0,y=0,z=0)=>({x,y,z,h:0,type:'sedan'});
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} != ${b}`);

test('One contact batch includes moving, parked, driven cars and visible feet',()=>{
  const {scene,update,cars,traffic,loose,mesh,props}=setup();
  loose.push(sedan(1));cars.closeList.push(sedan(2),{...sedan(3),gone:true});
  traffic.cars.push(sedan(4),{...sedan(5),done:true});
  update(eye,[{x:6,z:0,y:0},{x:7,z:0,y:.04},{x:8,z:0,y:.5,air:.2}]);
  assert.equal(scene.children.length,1);
  assert.equal(mesh.count,5);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(mesh.material.depthTest,true);
  for(let i=0;i<3;i++)assert.ok(props.getX(i)>.5);
  for(let i=3;i<5;i++)assert.equal(props.getX(i),0);
  const transform=new T.Matrix4();mesh.getMatrixAt(4,transform);
  assert.ok(transform.elements[13]>.042,'Visible on the shop interior floor');
  update({...eye,y:70},[]);
  assert.equal(mesh.visible,false);
});

test('Fade at distance, cull footprints out of view and bound the upload',()=>{
  const {mesh,cars,update,props}=setup();
  cars.closeList.push(sedan(42),sedan(57));
  update(eye,[]);
  assert.equal(mesh.count,1);assert.ok(props.getW(0)>0&&props.getW(0)<1);
  update(eye,[],()=>false);assert.equal(mesh.count,0);
  update(eye,Array(720).fill({x:6,y:0,z:1}));
  assert.equal(mesh.count,mesh.instanceMatrix.count);
  assert.equal(props.updateRanges.length,1);
});

test('Old West 50th and promenade foot passes each keep ownership of their zones',()=>{
  const {study,mesh,update,cars}=setup();
  const world=(e,n)=>({x:465+.8746*e+.4848*n,z:-239.5+.4848*e-.8746*n,y:0});
  const avenue=world(0,40),garden=world(46,0);
  cars.closeList.push({...avenue,type:'taxi'});
  study.avenue.on=true;
  update({...avenue,y:1.7},[avenue]);assert.equal(mesh.count,0);
  study.avenue.on=false;
  update({...avenue,y:1.7},[avenue]);assert.equal(mesh.count,2);
  study.street.on=true;
  update({...garden,y:1.7},[garden]);assert.equal(mesh.count,0);
  study.street.on=false;
  update({...garden,y:1.7},[garden]);assert.equal(mesh.count,1);
});

test('Underpass stays flat, diagonally crossing car follows the sloped deck, airborne cars leave no mark',()=>{
  const {mesh,update,cars}=setup([{w:10,p:[0,-10,0,10],y:[3,5]}]);
  const heading=Math.PI/4;
  cars.closeList.push(sedan(),{...sedan(0,4),h:heading},sedan(0,5),sedan(18,4));
  update({...eye,y:5},[]);assert.equal(mesh.count,2);
  const m=new T.Matrix4();
  mesh.getMatrixAt(0,m);eq(m.elements[13],.018);
  mesh.getMatrixAt(1,m);eq(m.elements[13],4.024);
  for(const [x,z] of [[.7,-.4],[-.75,.6]]){
    const p=new T.Vector3(x,0,z).applyMatrix4(m);
    eq(p.y,4.024+.1*p.z);
  }
});

test('Wheel centres follow the model geometry, even after a streamed replacement',()=>{
  const {cars,update,props}=setup();
  cars.closeList.push(sedan());update(eye,[]);
  assert.ok(props.getZ(0)>1.25);
  const hi=new T.BufferGeometry();
  hi.setAttribute('position',new T.Float32BufferAttribute([.69,0,-1.3,-.71,0,1.2,.91,1,2.1],3));
  cars.models.sedan={hi};
  update(eye,[]);
  eq(props.getX(0),.7);eq(props.getY(0),-1.3);eq(props.getZ(0),1.2);
});
