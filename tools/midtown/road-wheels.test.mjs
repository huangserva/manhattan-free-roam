import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Cars,CAR_TYPES} from '../../src/cars.js';
import {fitTrim} from '../../src/midtown/coachwork.js';
import {streetContacts} from '../../src/cycle/contact.js';

const types=['sedan','suv','taxi','van','pickup'];
function setup(){
  const scene=new T.Scene();
  const cars=new Cars(scene);
  const doc=globalThis.document;
  // Only the procedural plate atlas needs canvas calls in this geometry test.
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};
  try{
    for(const type of Object.keys(CAR_TYPES)){
      const m=cars.models[type];
      m.hi=new T.BoxGeometry(1.8,1.3,4.4);
      m.hiMaterial=new T.ShaderMaterial();
      m.plates=fitTrim(type,m,640);
      cars.dynamic[type].hi.material=m.hiMaterial;
      cars.dynamic[type].hi.geometry=m.hi;
    }
  }finally{if(doc===undefined)delete globalThis.document;else globalThis.document=doc;}
  return {cars,scene};
}
const car=type=>({type,tint:[1,1,1],x:0,y:0,z:0,h:0,steer:0});
const eye={x:0,z:4,y:1.62};
const eq=(a,b)=>assert.ok(Math.abs(a-b)<.00001, a+' != '+b);

test('Four independent wheels fit each body, flash the same plate, and use the existing contact batch',()=>{
  const {cars,scene}=setup();
  const loose=types.map(car);
  const contact=streetContacts({cars,scene,loose,player:{},traffic:{cars:[]}});
  cars.drawDynamic(loose,eye,1);
  contact.update(eye,[]);
  const {mesh}=cars.wheels;
  assert.equal(mesh.count,20);
  assert.equal(cars.lights.count,5);
  const transform=new T.Matrix4(), v=new T.Vector3();
  for(const [i,b] of loose.entries()){
    const m=cars.models[b.type],u=m.hiMaterial.uniforms.uAxle.value;
    const a=contact.mesh.geometry.attributes.contact;
    eq(a.getX(i),u.w);eq(a.getY(i),u.x);eq(a.getZ(i),u.y);
    for(let k=0;k<4;k++){
      mesh.getMatrixAt(i*4+k,transform); v.setFromMatrixPosition(transform);
      assert.ok(transform.determinant()>0);
      eq(v.y,u.z);eq(v.z,k%2?u.y:u.x);eq(v.x,k<2?-u.w:u.w);
    }
    eq(m.plates.getY(0),1);
    assert.ok(m.plates.getX(0)>=32);
  }
  const attr=cars.models.taxi.plates, plate=attr.getX(0);
  cars.drawDynamic(loose,{...eye,z:40},0);
  eq(attr.getX(0),plate-32); assert.equal(mesh.visible,false);
  assert.equal(cars.lights.count,0);
});
test('Rolling direction, reverse, steering and stability across instance reorder',()=>{
  const {cars}=setup(),a=car('pickup'),b=car('taxi');b.x=3;
  const m=cars.wheels.mesh.geometry.attributes.motion;
  const r=cars.models.pickup.hiMaterial.uniforms.uAxle.value.z;
  cars.drawDynamic([a,b],eye,0);
  a.z-=r;a.steer=.45;
  cars.drawDynamic([b,a],eye,0);
  eq(m.getX(4),Math.sin(1));eq(m.getX(6),-Math.sin(1));
  assert.ok(m.getZ(4)>.32&&m.getZ(6)>m.getZ(4));
  eq(m.getZ(5),0);eq(m.getZ(7),0);
  eq(m.getX(0),0);
  a.z=0;a.steer=0;
  cars.drawDynamic([a,b],eye,1);
  for(let i=0;i<8;i++){eq(m.getX(i),0);eq(m.getZ(i),0);}
  cars.closeSet.add(a);cars.closeList=[a];cars.drawDynamic([],eye,1);
  assert.equal(cars.lights.count,0);
  assert.equal(cars.wheels.mesh.count,4);
  assert.equal(cars.models.pickup.plates.getY(0),0);
});
test('Tread contacts the ground for the complete revolution and steering stays inside vehicle radius',()=>{
  const {cars}=setup(), {mesh}=cars.wheels, {position,part}=mesh.geometry.attributes;
  for(const type of types){
    const {z:r,w:track}=cars.models[type].hiMaterial.uniforms.uAxle.value;
    let greatest=0;
    for(let n=0;n<120;n++){
      let bottom=Infinity;
      const a=n*Math.PI/60, c=Math.cos(a),s=Math.sin(a);
      for(let i=0;i<position.count;i++){
        if(part.getX(i)!==8)continue;
        const y=position.getY(i)*c-position.getZ(i)*s;
        bottom=Math.min(bottom,r*(1+Math.max(-1,y)));
        const z=position.getY(i)*s+position.getZ(i)*c;
        for(const u of [0,-.625,.625]){
          greatest=Math.max(greatest,track+r*(position.getX(i)*Math.cos(u)-z*Math.sin(u)));
        }
      }
      eq(bottom,0);
    }
    assert.ok(greatest<CAR_TYPES[type].w/2+.15);
  }
});
test('Budget overflow retains all original tyres, culling removes both visual and moving parts',()=>{
  const {cars}=setup();
  const all=Array.from({length:64},()=>car('suv'));
  const m=cars.models.suv,mesh=cars.wheels.mesh;
  cars.drawDynamic(all,eye,0);
  assert.ok(mesh.count/4<all.length);
  for(let i=0;i<all.length;i++)assert.equal(m.plates.getX(i)>=32,i<mesh.count/4);
  cars.drawDynamic(all,{...eye,z:20},1,()=>false);
  assert.equal(mesh.count,0);
  assert.equal(cars.dynamic.suv.hi.count,0);
  assert.equal(cars.lights.count,0);
});

test('All 11 close models use their own lens positions and carry a plate on both faces',()=>{
  const {cars}=setup();
  const types=Object.keys(CAR_TYPES);
  const traffic=types.map(car);
  cars.drawDynamic(traffic,eye,1);
  assert.equal(cars.lights.count,types.length);
  assert.equal(cars.wheels.mesh.count,20);
  for(const [i,type] of types.entries()){
    const m=cars.models[type], p=m.hi.attributes;
    assert.equal(cars.surfaceLamp.getX(i),1);
    const {uHead,uTail,uLensFit}=m.hiMaterial.uniforms;
    for(const uniform of [uHead,uTail,uLensFit]){
      assert.ok(uniform.value.x>0 && uniform.value.y>0);
    }
    const sides=new Set();
    for(let k=0;k<p.aPanel.count;k++){
      if(p.aPanel.getX(k)===2)sides.add(Math.sign(p.position.getZ(k)));
    }
    assert.deepEqual([...sides].sort(),[-1,1]);
  }
  cars.drawDynamic(traffic,{...eye,z:119},1);
  assert.equal(cars.lights.count,types.length);
  for(let i=0;i<types.length;i++)assert.equal(cars.surfaceLamp.getX(i),0);
  cars.drawDynamic(traffic,eye,0);
  assert.equal(cars.lights.visible,false);
  for(const c of traffic)c.dark=true;
  cars.drawDynamic(traffic,eye,1);
  assert.equal(cars.lights.visible,false);
});

test('Wheel housing stays on the body, caliper clears the spinning fins',()=>{
  const {cars}=setup(), {position:p,part}=cars.wheels.mesh.geometry.attributes;
  const ranges=Array.from({length:9},()=>[Infinity,-Infinity]);
  for(let i=0;i<p.count;i++){
    const q=ranges[part.getX(i)];
    q[0]=Math.min(q[0],p.getX(i));q[1]=Math.max(q[1],p.getX(i));
  }
  // 1=caliper and 6=the machined spoke face. Also check the buried side
  // of each blade; its return flanks are coded as the dark pocket finish.
  assert.ok(ranges[1][1]<ranges[6][0]);
  for(let i=0;i<p.count;i++){
    if(part.getX(i)!==3)continue;
    const r=Math.hypot(p.getY(i),p.getZ(i));
    if(r>.31&&r<.557)assert.ok(p.getX(i)>ranges[1][1]||p.getX(i)<0);
  }
});

test('Nearby offscreen bodies skip the wheel pass without dropping the headlight fan',()=>{
  const {cars}=setup(), c=car('taxi');
  c.z=-6;
  let reach;
  const visible=(o,r)=>{reach=r;return r>12;};
  cars.drawDynamic([c],eye,0,visible);
  assert.ok(reach>2.8 && reach<4);
  assert.equal(cars.dynamic.taxi.hi.count,0);
  assert.equal(cars.wheels.mesh.count,0);
  cars.drawDynamic([c],eye,1,visible);
  assert.ok(reach>=4*CAR_TYPES.taxi.len);
  assert.equal(cars.lights.count,1);
  assert.equal(cars.wheels.mesh.count,4);
  cars.closeSet.add(c);cars.closeList=[c];
  cars.drawDynamic([],eye,1,visible);
  assert.equal(cars.lights.count,0);
  assert.equal(cars.wheels.mesh.count,0);
  cars.drawDynamic([],eye,1,()=>true);
  assert.equal(cars.wheels.mesh.count,4);
  const bus=car('bus');
  cars.drawDynamic([bus],eye,1,(o,r)=>{if(o===bus)reach=r; return true;});
  assert.ok(reach>=4*CAR_TYPES.bus.len);
  assert.equal(cars.lights.count,1);
});
