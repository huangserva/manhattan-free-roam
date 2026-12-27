import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BufferGeometry,Float32BufferAttribute,Int8BufferAttribute,Uint8BufferAttribute,Mesh,Scene} from 'three';
import {wallFace,unseal} from '../../src/island/passage.js';
import {closedWalls} from '../../src/island/sightlines.js';
import {Colliders} from '../../src/collide.js';
import {fitsHall} from '../../src/neighbours/subscriber.js';
import {morning} from '../../src/cycle/morning.js';

function walls(...quads){
  const p=[],n=[],uv=[],i=[];
  for(const [x,w,y,h,z] of quads){
    const base=p.length/3;
    p.push(x+w/2,y,z,x-w/2,y,z,x-w/2,y+h,z,x+w/2,y+h,z);
    for(let j=0;j<4;j++)n.push(0,0,127);
    uv.push(0,0,1,0,1,1,0,1);
    for(const k of [0,2,1,0,3,2])i.push(base+k);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.setAttribute('normal',new Int8BufferAttribute(n,3,true));
  g.setAttribute('tile',new Uint8BufferAttribute(uv,2));
  g.setIndex(i);
  return new Mesh(g);
}
function front(){
  const scene=new Scene(),main=walls([20,14,0,13,0],[0,14,0,13,0]);
  main.userData.cluster='buildings';
  const mesh=walls([0,6,0,4.25,.03],[0,1.71,.855,2.59,.061],[0,1.36,.855,2.218,.088],
    [.546,.085,1.76,.094,.117],[2,.87,1.46,1.68,.086]);
  const building={h:13,p:[-7,-13,7,-13,7,0,-7,0],s:1234};
  const world=new Colliders([building]);
  const entry={x:0,z:0,s:0,c:1,n:5,w:1.36,building,slot:{mesh},start:0,reveal:4,first:12,end:16};
  scene.add(main,mesh);
  return {scene,entry,main,mesh,world};
}
function snapshots(...meshes){
  return meshes.map(({geometry:g})=>[g.index,...Object.values(g.attributes)].map(a=>a.array.slice()));
}
test('one door cuts only its own wall, return and liner, then restores every vertex and index',()=>{
  const {scene,entry,main,mesh}=front();
  const before=snapshots(main,mesh);
  const aperture=unseal(scene,entry);
  assert.equal(scene.children.length,5);
  assert.equal(scene.userData.hallOpen,entry.building);
  assert.equal(unseal(scene,entry),undefined);
  const tile=scene.children[2].geometry.getAttribute('tile');
  assert.ok(tile.array.some(x=>x>0&&x<1));
  aperture.turn(Math.PI/2);
  const {position:p,normal:q}=mesh.geometry.attributes;
  assert.ok(Math.abs(p.getX(8)+.68)<.0001&&Math.abs(p.getZ(8)+1.272)<.0001);
  assert.ok(q.getX(8)>.99);
  assert.ok(Math.abs(p.getZ(16)-.086)<.0001);
  assert.ok(p.getZ(12)<-1);
  aperture.close();aperture.close();
  assert.equal(scene.children.length,2);
  assert.equal(scene.userData.hallOpen,undefined);
  assert.deepEqual(snapshots(main,mesh),before);
});
test('ambiguous facade, short reveal and misaligned street fail without altering the building',()=>{
  const {scene,entry,main,mesh}=front();
  const before=snapshots(main,mesh);
  assert.equal(wallFace(main,{...entry,z:.012}),undefined);
  const second=main.clone();scene.add(second);
  assert.equal(unseal(scene,entry),undefined);
  scene.remove(second);
  assert.equal(unseal(scene,{...entry,reveal:16}),undefined);
  assert.deepEqual(snapshots(main,mesh),before);
  assert.equal(scene.children.length,2);
});
test('reject small, marked, hollow and tenanted homes and keep player collision across the threshold',()=>{
  const {scene,entry,world}=front(),{building:b}=entry;
  assert.equal(fitsHall(world,entry),true);
  for(const extra of [{gameShop:true},{lm:0},{m:1},{h:4},{o:[[-1,-2,0,-2,0,-1]]}]){
    assert.equal(fitsHall(world,{...entry,building:{...b,...extra}}),false);
  }
  assert.equal(fitsHall(world,{...entry,s:0,c:-1}),false);
  world.venues={reserved:(x,z)=>Math.abs(x)<.1&&z<-.4};
  assert.equal(fitsHall(world,entry),false);
  const eye={x:0,y:1.5,z:3},city={buildings:[b]};
  const occludes=()=>closedWalls(eye,city,world,scene.userData.hallOpen).length;
  const count=occludes();assert.ok(count>0);
  const opening=unseal(scene,entry);
  assert.equal(occludes(),0);
  assert.ok(world.hit(0,-.13,.46,1.85,.28));
  opening.close();assert.equal(occludes(),count);
});

function audience(){
  const camera={position:{x:0,y:1.42,z:0},zoom:1,aspect:1.5,updateProjectionMatrix(){}};
  const player={camera,cycling:true,thirdPerson:false,keys:new Set(),yaw:0};
  const cycle={orbit:0,pitch:.19,slope:0,speed:0};
  const carrier={mover:{x:1.3,z:-10},post:{elapsed:0}};
  const subscriber={};
  const m=morning({cycle,player},carrier,subscriber);
  m.arm();
  function advance(n){
    for(let i=0;i<n;i++){carrier.post.elapsed+=1/60;m.update(1/60,true);}
  }
  function ring(){
    m.invite();
    carrier.post.delivery={landing:{x:-6,z:-9},duration:1,sample:()=>({y:2})};
    advance(96);
  }
  return {cycle,player,m,advance,ring,camera};
}
test('a parked rider may watch the throw. Forward input restores the view without steering',()=>{
  const {cycle,player,m,advance,ring,camera}=audience();
  assert.equal(m.stage,'offer');
  ring();assert.equal(m.stage,'look');
  assert.ok(camera.zoom>1.38&&cycle.orbit<-.39);
  assert.equal(player.yaw,0);
  player.keys.add('KeyW');advance(32);
  assert.equal(camera.zoom,1);assert.equal(cycle.orbit,0);
  assert.equal(m.stage,'');assert.equal(player.yaw,0);
});
test('the rider owns the view when moving, looking around, changing cameras or leaving',()=>{
  const q=audience();q.cycle.speed=1;q.ring();
  assert.equal(q.camera.zoom,1);assert.equal(q.cycle.orbit,0);
  const u=audience();u.ring();u.cycle.orbit=.527;u.advance(33);
  assert.equal(u.cycle.orbit,.527);assert.equal(u.camera.zoom,1);
  for(const event of ['pause','dismount','switch','leave']){
    const {player,m,camera,ring}=audience();ring();
    player.cycling=event!=='dismount';player.thirdPerson=event==='switch';
    if(event==='leave')m.cancel();else m.update(1/60,event!=='pause');
    assert.equal(camera.zoom,1);assert.equal(m.stage,'');
  }
});

test('a stopped rider can aim manually, take a new front page and leave without any camera assist',()=>{
  const camera={position:{x:0,y:1.42,z:0},zoom:1,aspect:.68};
  const player={camera,cycling:true,thirdPerson:false,keys:new Set(),yaw:0};
  const cycle={orbit:.6,pitch:.14,speed:0};
  const current={entry:{x:0,z:-9,s:0,c:1,run:1.5},pose:{read:1},elapsed:7};
  const m=morning({cycle,player},{},{current});
  const cover={site:{kind:'reader'}},later={site:{kind:'reader'}};
  assert.equal(m.stage,'');
  cycle.orbit=.05;
  assert.equal(m.stage,'hello');
  m.greeting(cover);
  assert.ok(!m.issued(cover));
  assert.ok(!m.issued({site:{kind:'lens'}}));
  assert.ok(m.issued(later));
  m.update(.2,true);
  assert.equal(camera.zoom,1);
  assert.equal(cycle.orbit,.05);
  player.keys.add('KeyW');m.update(.15,true);
  player.keys.clear();
  assert.ok(!m.issued(later));
  m.greeting(cover);current.elapsed+=5.5;m.update(.2,true);
  assert.ok(!m.issued(later));
  camera.position.z=-10;
  assert.equal(m.stage,'');
});
