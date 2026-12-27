import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {streetView} from '../../src/cycle/street-view.js';

const spot={x:5.2,z:-13.77,kind:'diabolo',poseHeight:2.71};
function rig(aspect=1.67,base=1){
  const camera=new PerspectiveCamera(69,aspect,.1,600);
  camera.zoom=base;camera.position.set(0,1.405,0);camera.updateProjectionMatrix();
  const player={cycling:true,yaw:.121,camera,keys:new Set()};
  const cycle={orbit:.156,pitch:.185,slope:.01,speed:0};
  const view=streetView({player,cycle});
  const tick=(n=1)=>{for(let k=0;k<n;k++)view.update(1/60,true);};
  return {player,cycle,view,tick,camera};
}

test('at rest both throws and both shoes fit in the same real view, including on a phone',()=>{
  for(const aspect of [1.72,390/844]){
    const {player,cycle,view,tick,camera}=rig(aspect);
    view.watch(spot);
    const home=camera.position.clone(),yaw=player.yaw;
    tick(50);
    assert(view.busy&&camera.zoom>2);
    camera.rotation.set(-cycle.pitch-.039+cycle.slope,-yaw-cycle.orbit,0,'YXZ');
    camera.updateMatrixWorld(true);
    for(const y of [0,2.88]){
      const v=new Vector3(spot.x,y,spot.z).project(camera);
      assert(Math.abs(v.x)<.001&&Math.abs(v.y)<.84);
    }
    view.watch(spot);tick(150);
    assert(view.busy&&camera.zoom>2);
    tick(95);
    assert(!view.busy);assert.equal(camera.zoom,1);
    assert.equal(cycle.pitch,.185);assert.equal(cycle.orbit,.156);
    assert(camera.position.equals(home)&&yaw===player.yaw);
  }
});

test('cycling, a rear camera, side view beyond steering range or a movement key cannot start a zoom',()=>{
  for(const fn of [r=>r.cycle.speed=-1,r=>r.player.keys.add('KeyW'),r=>r.player.thirdPerson=true,
    r=>r.player.yaw=Math.PI,r=>r.player.cycling=false]){
    const r=rig();fn(r);r.view.watch(spot);r.tick(20);assert(!r.view.busy);
    assert.equal(r.camera.zoom,1);
  }
  const r=rig();r.view.watch({...spot,x:0,z:-1.5});assert(!r.view.busy);
});

test('a moving rider leaves early and a mouse gesture always keeps its own direction',()=>{
  for(const manual of [false,true]){
    const {player,cycle,view,tick,camera}=rig(1.6,1.1);
    view.watch(spot);tick(31);
    if(manual){cycle.orbit=-.72;cycle.pitch=.096;}
    else player.keys.add('KeyA');
    tick(15);
    assert(!view.busy);assert.equal(camera.zoom,1.1);
    assert.equal(cycle.orbit,manual?-.72:.156);
    assert.equal(cycle.pitch,manual?.096:.185);
  }
});

test('no residual zoom or steering input after map, dismount or reduced motion',()=>{
  const original=globalThis.matchMedia;
  const pref={matches:true};
  globalThis.matchMedia=()=>pref;
  try{
    const {view,tick,camera,player,cycle}=rig();
    view.watch(spot);assert(!view.busy);
    pref.matches=false;view.watch(spot);tick(36);
    view.update(.02,false);assert.equal(camera.zoom,1);
    view.watch(spot);tick(36);
    player.cycling=false;tick();assert.equal(camera.zoom,1);assert.equal(cycle.orbit,.156);
    player.cycling=true;view.watch(spot);tick(36);
    pref.matches=true;tick();assert(!view.busy);assert.equal(camera.zoom,1);
  }finally{
    if(original===undefined)delete globalThis.matchMedia;
    else globalThis.matchMedia=original;
  }
});
