import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene,PerspectiveCamera,Vector3} from 'three';
import {Cycle,STREET_PITCH,saddle} from '../../src/cycle/motion.js';
import {handlebarLens} from '../../src/cycle/visor.js';
import {buildCycle} from '../../src/cycle/bicycle.js';
function rider(){
  const camera=new PerspectiveCamera(70,1.697,.106,20000);
  const p={camera,thirdPerson:false,yaw:1.3811,pos:new Vector3(-1842.85,1.7,2359.45),speed:0};
  const b=new Cycle(p);
  const rig=buildCycle(new Scene(),null,null,true);
  Object.assign(b,{rig,speed:0,impact:0,lean:0,height:0,pitch:STREET_PITCH,orbit:0,lookAge:1,
    camH:p.yaw,slope:0,pull:1,shoulder:.54,steer:0,active:true});
  return {p,b,camera,rig};
}
function project({b,p,camera:c,rig:r}){
  b.camera(1/60);r.pose(b,p,0);
  r.root.updateMatrixWorld(true);
  c.updateMatrixWorld(true);
  return r.grips.map(g=>{
    const q=g.clone().applyMatrix4(r.bank.matrixWorld);
    const v=q.clone().applyMatrix4(c.matrixWorldInverse);
    q.project(c);
    return {x:(1+q.x)*.5,y:(1-q.y)*.5,d:-v.z};
  });
}
test('Both grips are below the sightline but on screen at the natural resting angle',()=>{
  const s=rider();
  for(const aspect of [1.33,1.6,16/9,2.07]){
    s.camera.aspect=aspect;s.camera.updateProjectionMatrix();
    const [left,right]=project(s);
    assert.ok(left.x>.21&&left.x<.42&&Math.abs(left.x+right.x-1)<.001);
    assert.ok(left.y>.785&&right.y<.82);
    const horizon=s.p.pos.clone().add(new Vector3(Math.sin(s.p.yaw),0,-Math.cos(s.p.yaw)).multiplyScalar(10000));
    const row=(1-horizon.project(s.camera).y)/2;
    assert.ok(row>.41&&row<.44);
  }
});

test('A bridge transition does not throw the downhill hand off the bottom of the picture',()=>{
  // Use the actual steering stem, tyre and roll transforms. Include even
  // opposing lock/lean pairs a rider would only see during recovery.
  const s=rider();let n=0;
  for(const lean of [0,-.195,.195,.36,-.36]){
    for(const steer of [0,-.12,.12,-.29,.29,-.58,.58]){
      for(const slope of [0,.15,-.15])for(const phase of [0,.785,2.36,4.71]){
        Object.assign(s.b,{lean,steer,slope,phase,pump:1,rolling:true,speed:10});
        for(const {x,y,d} of project(s)){
          assert.ok(x>.21&&x<.79&&y>.58&&y<.972&&d>.48,
            JSON.stringify({lean,steer,slope,phase,x,y,d}));
          ++n;
        }
      }
    }
  }
  assert.equal(n,840);
});

test('The effort follows pedal position, eases out on coasting and is optional',()=>{
  const {b}=rider();
  const home=saddle(b,.1,false);
  Object.assign(b,{rolling:true,speed:7,pump:1,phase:.785});
  const left=saddle(b,.1,false);
  b.phase+=Math.PI;
  const right=saddle(b,.1,false);
  assert.ok(left.shift>0&&right.shift<0&&Math.abs(left.shift+right.shift)<1e-6);
  assert.ok(Math.abs(left.h-home.h)<.006&&Math.abs(left.h-right.h)<.0001);
  assert.deepEqual(saddle(b,.1,true),home);
  b.rolling=false;b.brake=true;
  const squeezed=saddle(b,.35,false);
  assert.ok(squeezed.h<home.h-.014&&squeezed.back<home.back-.012);
  b.brake=false;
  const coast=saddle(b,1.6,false);
  assert.ok(Math.abs(coast.h-home.h)<.0001);
});

test('The first-person rest angle does not take over a manual look or pull third-person down',()=>{
  const {p,b,camera:c}=rider();
  b.pitch=-.56;b.orbit=.6;b.lookAge=0;p.speed=6;
  b.camera(.09);
  assert.equal(b.pitch,-.56);assert.equal(b.orbit,.6);
  b.lookAge=2;
  for(let i=0;i<480;i++)b.camera(1/60);
  assert.ok(Math.abs(b.pitch-STREET_PITCH)<.001);
  p.thirdPerson=true;b.rig.firstOnly=false;p.colliders={};
  p._wallCamera=()=>1;p._cameraCars=()=>1;
  for(let i=0;i<480;i++)b.camera(1/60);
  assert.ok(Math.abs(b.pitch-.185)<.001&&c.position.distanceTo(p.pos)>3);
});

test('Upright phones show both grips and revert on turning the screen or leaving the bike',()=>{
  const s=rider(),c=s.camera;
  const fresh=c.projectionMatrix.clone();
  let changes=0;
  const fit=handlebarLens(c,()=>changes++);
  c.aspect=390/844;fit(true);
  assert.ok(c.fov>86&&c.fov<95&&c.zoom===1);
  for(const pt of project(s))assert.ok(pt.x>.09&&pt.x<.91&&pt.y<.76);
  c.zoom=1.2;
  fit(true);assert.equal(changes,1);
  c.aspect=1.697;fit(true);
  assert.equal(c.fov,70);assert.equal(c.zoom,1.2);
  c.aspect=390/844;fit(true);fit(false);
  assert.equal(c.fov,70);assert.equal(changes,4);
  c.zoom=1;c.aspect=1.697;c.updateProjectionMatrix();
  assert.ok(c.projectionMatrix.equals(fresh));
  c.aspect=390/844;fit(true);c.fov=42;fit(false);
  assert.equal(c.fov,42);
});
