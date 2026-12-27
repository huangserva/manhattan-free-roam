import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {Vector3,PerspectiveCamera} from 'three';
import {works} from '../../src/passing/catalog.js';
import {spots,corners} from '../../src/passing/sites.js';
import {stream} from '../../src/passing/stream.js';
import {workshop,barriers} from '../../src/passing/workshop.js';
import {casual} from '../../src/passing/everyday.js';

const root=process.env.GAME_PATH?resolve(process.env.GAME_PATH):fileURLToPath(new URL('../../',import.meta.url));
const source=name=>import(join(root,'src',name+'.js'));
const {Shell}=await source('island/icons-pack');
const {Cycle}=await source('cycle/motion');
const {expandCity,waterfront}=await source('island/world');
const {boroughs}=await source('island/boroughs');
const {SolidField}=await source('contacts');
const {Colliders}=await source('collide');
const data=n=>JSON.parse(readFileSync(join(root,'public',n+'.json')));
const city=expandCity(...['city','island/island','island/shops','island/banks'].map(data));
const w=new Colliders(city.buildings);
w.water=waterfront(city);w.venues=city.island.grid;
const perry={x:-1842.85,z:2359.45,yaw:1.3811};
function ride(){
  const p={active:true,pos:new Vector3(perry.x,1.7,perry.z),vel:new Vector3(),camera:new PerspectiveCamera(),
    colliders:w,mode:'walk',onGround:true,figure:{},keys:new Set(),yaw:perry.yaw,
    _axes:()=>({f:1,r:0}),key:()=>false,_carTest:()=>false,_wallCamera:()=>1,_cameraCars:(x,y,z,X,Y,Z,t)=>t,
    get cycling(){return this.cycle.mounted;}};
  p.cycle=new Cycle(p);w.contacts=new SolidField();
  return p;
}
function story(player,found=new Set()){
  const hits=[],objects=new Map(),rooms={inside:null};
  let peak=0,scenes=0;
  const s=stream({city,player,rooms,found,onFind:e=>hits.push(e.id)},site=>{
    const rig=workshop(new Shell(),site);
    const clear=barriers(w.contacts,site,rig.solids,{visible:true});
    const a={age:-1,bell:0,site};
    objects.set(site,a);peak=Math.max(peak,objects.size);scenes++;
    return {animate(t,age,bell){a.age=age;a.bell=bell;rig.animate(t,age,bell);},
      dispose(){clear();objects.delete(site);rig.geo.dispose();}};
  });
  return {s,hits,objects,rooms,get peak(){return peak;},get scenes(){return scenes;}};
}

test('Names, variant actions and save keys are unique. Ordinary corners never appear in the passport.',()=>{
  const {s}=story(ride());
  assert.equal(new Set(works.map(([id,kind,v])=>kind+'-'+v)).size,works.length);
  for(const name of ['id','n','zh','description','detail'])assert.equal(new Set(s.entries.map(e=>e[name])).size,works.length);
  assert.equal(s.entries.length,37);
  for(const b of boroughs)assert.ok(s.entries.some(e=>e.id==='passing-'+b.id));
  assert.equal(new Set(s.entries.map(e=>e.kind)).size,12);
  const blank=stream({city:{},player:ride()},()=>assert.fail('spawned without island'));
  assert.equal(blank.entries.length,0);
  blank.update(.02,false);
  assert.equal(blank.ring(),false);
  s.dispose();blank.dispose();
});

test('Animated shapes, indices, moving transforms, compact bounds and registration',()=>{
  const items=works.map(([key,kind,v])=>({key,kind,v,entry:true}));
  for(let i=0;i<casual.length;i++)items.push({kind:'corner',v:i});
  let maxTris=0,maxSize=0;
  for(const site of items){
    const {geo,matrices,animate,solids}=workshop(new Shell(),site);
    const {position,hinge}=geo.attributes;
    const n=position.count;
    assert.ok([...geo.index.array].every(i=>i<n));
    assert.ok(hinge.array.every(i=>i<matrices.length));
    assert.ok(solids.length>0);
    for(const a of Object.values(geo.attributes))assert.ok(a.array.every(Number.isFinite));
    const groups=Array.from({length:matrices.length},()=>[]);
    for(let j=0;j<n;j++)groups[hinge.getX(j)].push(j);
    const changes=new Set(),p=new Vector3();
    for(let j=-1;j<=26;j++){
      const t=j*.248;
      animate(t+3,t,j===6?1:0);
      for(let h=0;h<matrices.length;h++){
        if(!groups[h].length)continue;
        const m=matrices[h];
        assert.ok(m.elements.every(Number.isFinite));
        if(h)changes.add(m.elements.join());
        for(const i of groups[h]){
          p.fromBufferAttribute(position,i).applyMatrix4(m);
          if(!geo.boundingSphere.containsPoint(p))assert.fail([site.key||site.v,h,t,p.toArray()]);
        }
      }
    }
    assert.ok(changes.size>=10,'static fixture '+(site.key||site.v));
    maxTris=Math.max(maxTris,geo.index.count/3);
    maxSize=Math.max(maxSize,Object.values(geo.attributes).reduce((u,x)=>u+x.array.byteLength,geo.index.array.byteLength));
    geo.dispose();
  }
  console.log('Maximum triangles / buffer bytes per display',maxTris,maxSize);
});

test('Unboosted Cycle, actual Perry centreline. Both pieces visible beside a clear path; turn and ring to replay.',()=>{
  for(const freq of [24,60,120]){
    const p=ride(),run=story(p),times=[];
    assert.equal(p.cycle.start(),true);p.thirdPerson=false;
    assert.equal(run.scenes,0);
    for(let i=1;i<=16*freq;i++){
      p.cycle.update(1/freq);run.s.update(1/freq,false);
      if(times.length<run.hits.length)times.push(i/freq);
    }
    assert.deepEqual(run.hits,['passing-village','passing-perry']);
    assert.ok(Math.abs(times[0]-6)<.12&&Math.abs(times[1]-14)<.12);
    assert.ok(p.cycle.speed>10.8);
    assert.equal(run.s.ring(),true);
    run.s.update(.01,false);
    assert.ok([...run.objects.values()].some(m=>m.bell>.9));
    assert.equal(run.hits.length,2);
    assert.ok(run.peak<=5);
    run.s.dispose();
    assert.equal(w.contacts.grid.size,0);
    console.log('Fixed steps/s, discovery seconds, peak nearby',freq,times,run.peak);
  }
});

test('37 collection points, target and prop coordinates distinct, bell replay, real Cycle collision, high-flight cleanup',()=>{
  const p=ride(),run=story(p);
  for(const e of run.s.entries){
    const [x,z]=spots[e.id.slice('passing-'.length)];
    p.pos.set(e.x,1.7,e.z);
    p.yaw=Math.atan2(x-e.x,e.z-z);
    assert.equal(p.cycle.start(),true,e.id+' failed to mount');
    run.s.update(.02,false);
    assert.equal(run.hits.at(-1),e.id);
    assert.equal(run.s.ring(),true);
    assert.equal(w.contacts.query(x,z,.13,1.44,.31)?.name,'street art',e.id);
    assert.ok(!p.cycle.obstacle(e.x,e.z,0,p.yaw),e.id+' blocked destination');
    for(let i=0;i<120;i++)p.cycle.update(.03);
    assert.equal(p.cycle.speed,0,e.id+' rode through support');
    assert.ok(Math.hypot(p.pos.x-x,p.pos.z-z)>.5,e.id+' clipped support');
    p.cycle.stop();
  }
  assert.equal(run.hits.length,37);
  p.pos.y=85;run.s.update(.016,false);
  assert.equal(run.objects.size,0);assert.equal(w.contacts.grid.size,0);
  run.s.dispose();run.s.dispose();
  assert.equal(run.s.ring(),false);
  console.log('37 approaches / streamed scenes / peak concurrently',run.scenes,run.peak);
});

test('No accidental discovery through cover, while walking, indoors, paused or airborne, or after a reload',()=>{
  const p=ride(),r=story(p);
  const e=r.s.entries[0];
  p.pos.set(e.x,1.7,e.z);
  r.s.update(.1,false);
  assert.equal(r.s.ring(),false);
  p.cycle.mounted=true;
  r.s.update(.1,true);assert.equal(r.s.ring(),false);
  p.active=false;r.s.update(.1,false);
  p.active=true;r.rooms.inside={};r.s.update(.1,false);
  r.rooms.inside=null;p.pos.y=9;r.s.update(.1,false);
  p.pos.y=1.7;
  const original=w.hitPoint;
  w.hitPoint=()=>true;r.s.update(.1,false);
  assert.equal(r.s.ring(),false);
  w.hitPoint=original;
  assert.deepEqual(r.hits,[]);
  r.s.update(.1,false);
  assert.deepEqual(r.hits,[e.id]);
  r.s.dispose();
  const saved=story(p,new Set([e.id]));
  saved.s.update(.1,false);assert.deepEqual(saved.hits,[]);
  assert.ok(saved.s.ring());saved.s.dispose();
});

test('Repeatable sites stay out of shop entrances, buildings and water',()=>{
  for(const [x,z] of corners){
    assert.equal(w.hit(x,z,.05,4,.785),false);
    assert.ok(!w.water(x,z));
    assert.ok(!city.island.grid.reserved(x,z,.785));
  }
  assert.equal(new Set(corners.map(([x,z])=>[x,z].join())).size,corners.length);
});

test('All eight ordinary actions animate, replay on the bell and leave the passport alone',()=>{
  const p=ride(),r=story(p),kinds=new Set();
  p.cycle.mounted=true;
  for(const [x,z,deg] of corners){
    const a=deg*Math.PI/180;
    p.pos.set(x+5*Math.sin(a),1.7,z+5*Math.cos(a));
    r.s.update(.125,false);
    const actor=[...r.objects].find(([s])=>s.x===x&&s.z===z)?.[1];
    if(!actor||actor.age<0)continue;
    assert.ok(r.s.ring());
    r.s.update(.125,false);
    assert.ok(actor.bell>.5);
    assert.ok(w.contacts.hit(x,z,.031,.693,.21));
    kinds.add(actor.site.v%casual.length);
    if(kinds.size===casual.length)break;
  }
  assert.equal(kinds.size,8);assert.deepEqual(r.hits,[]);
  r.s.dispose();assert.equal(w.contacts.grid.size,0);
});

test('A low rail may sit below a vane but can never intersect the support',()=>{
  const p=ride(),[x,z,deg]=spots.perry,a=deg*Math.PI/180;
  p.pos.set(x+Math.sin(a)*6,1.7,z+Math.cos(a)*6);
  const fence=w.contacts.post('temporary rail',x-1.03*Math.sin(a),0,z-1.03*Math.cos(a),.125,.711);
  assert.ok(w.contacts.hit(x,z,0,4,1.32));
  const points=[];
  const create=()=>stream({city,player:p},site=>{
    if(site.key==='perry')points.push([site.x,site.z]);
    return {animate(){},dispose(){}};
  },s=>{
    const rig=workshop(new Shell(),s);rig.geo.dispose();return rig.solids;
  });
  const a1=create();a1.update(.02,false);a1.dispose();w.contacts.remove(fence);
  assert.deepEqual(points,[[x,z]]);
  const obstacle=w.contacts.post('temporary post',x,0,z,.303,2);
  const a2=create();a2.update(.02,false);a2.dispose();w.contacts.remove(obstacle);
  assert.equal(points.length,2);assert.notDeepEqual(points[0],points[1]);
  assert.equal(w.contacts.grid.size,0);
});

test('Discover at walking pace on a bike, allow a bell encore even after ten seconds at rest',()=>{
  const p=ride(),r=story(p),[x,z,deg]=spots.village;
  const a=deg*Math.PI/180;
  p.cycle.mounted=true;p.speed=0;
  p.pos.set(perry.x+36*Math.sin(perry.yaw),1.7,perry.z-36*Math.cos(perry.yaw));
  r.s.update(.1,false);
  const first=[...r.objects.values()].find(m=>m.site.key==='village');
  assert.ok(first.age<0);assert.deepEqual(r.hits,[]);
  p.pos.set(x+6*Math.sin(a),1.7,z+6*Math.cos(a));
  for(let i=0;i<100;i++)r.s.update(.1,false);
  assert.ok(first.age>7);assert.ok(r.s.ring());
  r.s.update(.1,false);assert.ok(first.age<.2&&first.bell>.7);
  assert.deepEqual(r.hits,['passing-village']);
  r.s.dispose();
});

test('Sugar Hill mug handle stays fixed, and six linked windsock sections share endpoints',()=>{
  const mug=workshop(new Shell(),{key:'sugar',kind:'steam',v:2,entry:true});
  const p=new Vector3(),q=new Vector3(),{position,hinge}=mug.geo.attributes;
  let handle=0;
  for(let i=0;i<position.count;i++)if(position.getX(i)>.625&&position.getY(i)>1.16&&position.getY(i)<1.472){
    assert.equal(hinge.getX(i),0,'cup handle bound to sliding pot');
    handle++;
  }
  assert.ok(handle>4);
  const sock=workshop(new Shell(),{key:'washington',kind:'kite',v:2,entry:true});
  for(let frame=0;frame<360;frame++){
    const t=frame/60;
    sock.animate(t,t,0);
    for(let i=2;i<7;i++){
      p.set(.293,0,0).applyMatrix4(sock.matrices[i]);
      q.set(0,0,0).applyMatrix4(sock.matrices[i+1]);
      assert.ok(p.distanceTo(q)<1e-6);
    }
  }
  mug.geo.dispose();sock.geo.dispose();
});
