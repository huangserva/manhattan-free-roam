import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as THREE from 'three';
import {CAR_TYPES} from '../../src/cars.js';
import {Player} from '../../src/player.js';
import {balance} from '../../src/coach/balance.js';
import {assemble,coachTypes,install,pressedCar} from '../../src/coach/factory.js';
import {pattern} from '../../src/coach/profile.js';

const plates=readFileSync(new URL('./plates.js',import.meta.url),'utf8');

test('custom models and emergency services stay in their original loader',()=>{
  assert.deepEqual([...coachTypes].sort(),['pickup','sedan','suv','taxi','van']);
  for(const name of Object.keys(CAR_TYPES)){
    assert.equal(pressedCar(name,name+'.glb'),coachTypes.includes(name));
    assert.equal(pressedCar(name,'police.glb'),false);
    assert.equal(pressedCar(name,'edit/'+name+'.glb'),false);
  }
});

for(const coarse of [false,true]){
  const level=coarse?'road':'kerb';
  test(level+' • four wheels touch the road and the body stays within the game footprint',()=>{
    for(const type of coachTypes){
      const d=CAR_TYPES[type],g=assemble(type,d,coarse);
      const {position:p,normal:n}=g.attributes;
      assert.ok(g.index.count/3<=(coarse?2000:14000),type);
      assert.ok(Math.abs(g.boundingBox.min.y)<1e-6);
      assert.ok(g.boundingBox.max.y<=d.h+.001);
      assert.ok(g.boundingBox.max.z<=d.len/2 && g.boundingBox.min.z>=-d.len/2);
      assert.ok(g.boundingBox.max.x<=d.w/2+.13 && g.boundingBox.min.x>=-d.w/2-.13);
      const touch=new Set();
      for(let j=0;j<p.count;j++){
        assert.ok(Math.abs(Math.hypot(n.getX(j),n.getY(j),n.getZ(j))-1)<.002);
        if(p.getY(j)<.0001)touch.add(Math.sign(p.getX(j))+','+Math.sign(p.getZ(j)));
      }
      assert.equal(touch.size,4,type);
      for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
      assert.ok(g.index.array.every(j=>j<p.count));
      g.dispose();
    }
  });

  test(level+' • the fascia is continuous behind the front and rear plates',()=>{
    const cars={models:{},dynamic:{}};
    const saved=globalThis.document;
    const context=new Proxy({},{get:()=>()=>{}});
    globalThis.document={createElement:()=>({getContext:()=>context})};
    try{
      for(const type of coachTypes){
        const m=install(type,CAR_TYPES[type],640,coarse);
        cars.models[type]=m;
        cars.dynamic[type]={hi:{geometry:m.hi}};
        assert.equal(m.hi.attributes.balance.count,640);
      }
      const result=runInNewContext(plates,{window:{__game:{cars,THREE}}})();
      assert.equal(result.errors.length,0,JSON.stringify(result.errors));
      assert.equal(result.cover,450);
    }finally{
      if(saved===undefined)delete globalThis.document;
      else globalThis.document=saved;
    }
  });
}

test('outside mirrors take up space locally, leaving a passable gap alongside doors',()=>{
  for(const type of coachTypes){
    const dims=CAR_TYPES[type],d=pattern(type,dims);
    for(const side of [-1,1])for(const h of [0,1.18,-1.93,Math.PI]){
      const car={type,x:52.3,y:2.4,z:-103.7,h};
      const state={carTypes:{[type]:{...dims,mirror:d.mirror}},nearVehicles:()=>[car]};
      const testAt=(distance,z=d.mirror.stalk,head=1.86,skip=null)=>{
        const x=side*(d.w+distance);
        return Player.prototype._carTest.call(state,
          car.x+x*Math.cos(h)-z*Math.sin(h),car.z+x*Math.sin(h)+z*Math.cos(h),
          car.y+.12,car.y+head,skip);
      };
      assert.ok(testAt(.40),type);
      assert.ok(!testAt(.40,d.mirror.stalk-.85));
      assert.ok(!testAt(.40,d.mirror.stalk,d.mirror.centre-.12));
      assert.ok(!testAt(.40,d.mirror.stalk,1.9,car));
      assert.ok(!testAt(.49));
    }
  }
});

test('turn, brake and settling follow the car across slot and yaw wrap',()=>{
  const signal=new THREE.InstancedBufferAttribute(new Float32Array(8),4);
  const a={v:10,h:Math.PI-.011},b={v:5,h:0};
  balance(signal,1,a,true,0);
  balance(signal,0,b,true,0);
  a.h=-Math.PI+.001;
  balance(signal,0,a,true,.1);
  assert.equal(signal.getW(0),0);
  for(let j=2;j<=9;j++){
    a.v-=.95;a.h+=.12;
    balance(signal,0,a,true,j*.05+.05);
    balance(signal,1,b,true,j*.05+.05);
    assert.equal(signal.getZ(1),0);
    assert.equal(signal.getW(1),0);
    assert.ok(Math.abs(signal.getX(0))<=.01081 && Math.abs(signal.getY(0))<=.01601);
  }
  assert.equal(signal.getZ(0),1);
  assert.equal(signal.getW(0),1);
  assert.ok(signal.getX(0)<-.007);
  assert.ok(signal.getY(0)>.006);
  for(let j=1;j<=140;j++)balance(signal,0,a,true,.50+j/60);
  assert.ok(signal.array.every(x=>Math.abs(x)<1e-5));
  a.braking=true;
  balance(signal,0,a,true,3);
  assert.equal(signal.getZ(0),1);
  balance(signal,0,a,false,3.02);
  assert.ok(signal.array.every(x=>x===0));
});
