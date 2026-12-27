import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {portraits} from '../../src/neighbours/album.js';
import {riderGlance} from '../../src/neighbours/glance.js';
import {frameBike} from '../../src/neighbours/keepsake.js';
import {callSheet} from '../../src/neighbours/places.js';

const instant={id:'p',x:0,z:-7.5,normal:0,kind:'lens'};

test('the stopped rider acknowledges the shutter with one hand only and immediately yields to controls',()=>{
  const player={pos:{x:0,z:0},yaw:0};
  for(const sign of [-1,1]){
    const photo={...instant,x:sign*5},state={speed:0,steer:0};
    for(const hz of [24,30,60,120]){
      let last=0,peak=0,regrip=false;
      for(let k=0;k<2*hz;k++){
        const age=k/hz;
        riderGlance(state,player,photo,age,1/hz);
        if(state.wave>0){
          assert.equal(state.waveSide,sign);
          assert.ok(state.wave>=0&&state.wave<=1);
          assert.equal(state.waveAge,age);
        }
        if(age>=.46&&age<.818)assert.equal(state.wave,1);
        if(age>1.25)assert.equal(state.wave,0);
        assert.ok(Math.abs(state.wave-last)<5/hz);
        if(state.wave<last)regrip=true;
        last=state.wave;peak=Math.max(peak,state.wave);
      }
      assert.equal(peak,1);assert.ok(regrip);
    }
    for(const interrupt of [{speed:4.5},{brake:true},{steer:-.3},{wait:1},{speed:-.81},{}]){
      const c={...state,...interrupt};
      const focus=Object.keys(interrupt).length?photo:{...photo,kind:'court'};
      riderGlance(c,player,focus,.545,1/60);
      assert.equal(c.wave,0);
      const {speed,steer}=c;
      riderGlance(c,player,null,0,.032);
      assert.equal(c.speed,speed);assert.equal(c.steer,steer);
    }
    riderGlance(state,player,photo,.56,.016);
    riderGlance(state,player,null,0,.18);
    assert.equal(state.wave,0);
    assert.deepEqual(player,{pos:{x:0,z:0},yaw:0});
  }
});
const front='data:image/webp;base64,Rg==',back='data:image/webp;base64,Qg==';
function street(){
  const source=new PerspectiveCamera(45,16/11,.065,6700);
  source.position.set(0,1.6,0);source.updateMatrixWorld();
  const pose={shutter:()=>new Vector3(0,1.56,-7.2)};
  const ctx={peds:{people:[]},player:{pos:new Vector3(),colliders:{hitPoint:()=>false}},
    cycle:{height:0,rig:{root:{visible:true},rider:{outside:draw=>draw()}}}};
  return {source,pose,ctx};
}
test('the six photographers use the position of the lens and keep the whole bicycle in frame',()=>{
  assert.equal(callSheet().filter(o=>o.kind==='lens').length,6);
  const {source,pose,ctx}=street();
  for(const d of [2.2,3,6,9,15,20]){
    const eye=pose.shutter();eye.z=-d;
    const lens=frameBike(eye,ctx,source);
    assert.deepEqual(lens.position,eye);
    assert.equal(lens.far,source.far);
    for(const [x,y,z] of [[0,1.84,0],[0,0,-.65],[0,0,.65],[1.02,.35,0],[-1.02,.35,0]]){
      const projected=new Vector3(x,y,z).project(lens);
      assert.ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1);
    }
  }
});
test('no picture through vehicle traffic, a person in the way, a wall or from inside the bike',()=>{
  const {source,pose,ctx}=street();
  const aim=()=>frameBike(pose.shutter(),ctx,source);
  ctx.player.nearVehicles=()=>[{x:0,y:0,z:-3,h:1.13}];
  assert.equal(aim(),null);
  ctx.player.nearVehicles=()=>[{x:4,y:0,z:-3,h:1.13}];
  ctx.peds.people.push({x:.06,y:0,z:-2});
  assert.equal(aim(),null);
  ctx.peds.people[0].x=1.1;assert.ok(aim());
  ctx.player.colliders.hitPoint=(x,z)=>z<-4;
  assert.equal(aim(),null);
  ctx.player.colliders.hitPoint=()=>false;
  ctx.player.pos.z=-6;
  assert.equal(aim(),null);
});

function cameras(t,quota=false){
  const original=globalThis.document,received=[],reported=[];
  const {ctx,source,pose}=street();
  const storage=new Map();
  storage.getItem=storage.get.bind(storage);
  storage.setItem=(key,img)=>{if(quota)throw Error('storage unavailable');storage.set(key,img);};
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  globalThis.document={createElement:()=>({toDataURL(){return this.data;}})};
  const album=portraits([instant],storage,(...args)=>reported.push(args));
  let resolveBack;
  pose.receive=paper=>received.push(paper.data);
  const expose=(lens,paper)=>{
    if(ctx.cycle.rig.root.visible)return {
      ready:new Promise(resolve=>{resolveBack=resolve;}),
      now(){paper.data=back;}
    };
    paper.data=front;
  };
  album.record(instant,0);
  const shot=t=>album.frame(t,{},source,true,expose,ctx,pose);
  return {ctx,storage,shot,reported,received,album,release:()=>resolveBack(()=>received.push('stale'))};
}

test('shared render target drains before the forward photo, including delayed GPU reads',async t=>{
  const {shot,reported,received,album,storage,release,ctx}=cameras(t);
  shot(.51);
  assert.ok(album.active);assert.equal(storage.size,0);
  shot(.73);
  assert.ok(!album.active);assert.equal(reported.length,1);
  assert.deepEqual(received,[back]);
  assert.equal(reported[0][4],back);
  assert.ok(ctx.cycle.rig.root.visible);
  assert.equal(album.saved(instant.id),front);
  assert.equal(album.saved(instant.id,true),back);
  const fresh=portraits([instant],storage);
  assert.equal(fresh.taken.size,1);
  assert.equal(fresh.saved(instant.id,true),back);
  release();await Promise.resolve();
  assert.deepEqual(received,[back]);
});
test('storage denied still keeps the pair in this tab',t=>{
  const {shot,reported,album,storage}=cameras(t,true);
  shot(.51);shot(.79);
  assert.equal(storage.size,0);assert.equal(album.taken.size,1);
  assert.equal(album.saved(instant.id),front);
  assert.equal(album.saved(instant.id,true),back);
  assert.equal(reported[0][2],false);
});
test('a blocked return frame never costs the ordinary portrait',t=>{
  const {shot,ctx,album,received}=cameras(t);
  ctx.peds.people.push({x:0,y:0,z:-5});
  shot(.51);shot(1.18);
  assert.equal(album.saved(instant.id),front);
  assert.equal(album.saved(instant.id,true),undefined);
  assert.deepEqual(received,[]);
});

test('the rider returns a glance on the correct side without steering or turning the camera',()=>{
  const pose=(x,z,speed,yaw=0,age=.55)=>{
    const cycle={speed,steer:0};
    const player=Object.freeze({pos:Object.freeze({x:0,z:0}),yaw});
    for(let i=0;i<=age*60;i++)riderGlance(cycle,player,{x,z},i/60,1/60);
    assert.equal(cycle.steer,0);assert.equal(cycle.speed,speed);
    return cycle;
  };
  const a=pose(3,-5,0),b=pose(-3,-5,0);
  assert.ok(a.glance<-.31&&b.glance>.31&&a.nod>.06);
  assert.ok(Math.abs(a.glance+b.glance)<1e-8);
  assert.ok(Math.abs(a.glance-pose(5,3,0,Math.PI/2).glance)<1e-8);
  assert.equal(pose(4,6,1).glance,0);
  assert.ok(pose(3,-5,11).glance>a.glance);
  assert.ok(pose(3,-5,0,0,.92).nod<-.03);
  assert.ok(Math.abs(pose(3,-5,0,0,2).glance)<.001);
});
