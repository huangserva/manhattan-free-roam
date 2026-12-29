import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,PerspectiveCamera,Vector3} from 'three';
import {Player} from '../../src/player.js';
import {SolidField} from '../../src/contacts.js';
import {Colliders} from '../../src/collide.js';
import {outsideBlocks,unpack} from '../../src/island/horizon/blocks.js';
import {shorePlans} from '../../src/island/horizon/quay-plans.js';
import {facadeGeometry,buildQuays} from '../../src/island/horizon/quays.js';
import {addSpans,towerFootprint} from '../../src/island/horizon/spans.js';
import {isVent} from '../../src/island/horizon/piers.js';
import {cruise,waterfront,samplePass} from '../../src/island/horizon/cruise.js';
import {viewpoints,overlooks} from '../../src/island/horizon/flights.js';

const read=path=>readFileSync(new URL('../../'+path,import.meta.url));
const banks=JSON.parse(read('public/island/banks.json'));
const source=read('src/island/horizon/banks.bin');
const raw=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength);
const original=source.readUInt32LE(4),archive=read('src/island/horizon/quays.bin');
const plan=shorePlans(archive,banks,original);
const shells=unpack(raw,plan.retire),boxes=outsideBlocks(shells);

test('Channel replacements must pair with their own plots and the active low-rise records',()=>{
  assert.throws(()=>shorePlans(archive,banks,original-1));
  assert.throws(()=>shorePlans(archive,[{...banks[0],s:-1},...banks.slice(1)],original));
  assert.throws(()=>shorePlans(archive.slice(0,174),banks,original));
  assert.throws(()=>unpack(raw,new Set([original+1000])));
  assert.equal(shells.count+plan.retire.size,original);
  assert.equal(shells.sets.reduce((t,c)=>t+c.rect.length/4,0),shells.count);
  assert.deepEqual(plan.piers,banks.filter(isVent));
  assert.ok(plan.bodies.every(b=>b.site<0||!towerFootprint(banks[b.site])));
  assert.ok(plan.stats.rendered>5000);
  assert.ok(plan.stats.parts>600);
  assert.ok(plan.tracks.length>100&&plan.streets.length>3000&&plan.parks.length>400);
  const count=new Set(plan.bodies.filter(b=>b.site>=0).map(b=>b.site));
  assert.equal(count.size,banks.filter(b=>!towerFootprint(b)&&!isVent(b)).length);
});

test('Positive wall sections, upward roofs, original lots and supports for the clock and Hudson tower',()=>{
  const body=new Colliders(plan.bodies);
  assert.ok(body.hit(-3675,2382,69,71,.15));
  assert.equal(body.floor(-3675,2382,100),72);
  assert.equal(body.hit(-3675,2382,72.1,73,.15),false);
  assert.equal(body.floor(-4199,4808,250),238);
  assert.ok(body.hit(-4199,4808,193,194,.25));
  assert.ok(!body.hit(-4199,4808,238.01,240,.25));
  const geo=facadeGeometry(plan.bodies);
  const {position:p,normal:n}=geo.attributes;
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),v=new Vector3();
  const index=geo.index.array;
  for(let k=0;k<index.length;k+=3){
    const j=index[k];
    a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,index[k+1]);c.fromBufferAttribute(p,index[k+2]);
    const normal=b.sub(a).cross(c.sub(a));
    assert.ok(normal.dot(v.fromBufferAttribute(n,j))>=-.00001,'winding '+k);
  }
  assert.ok(geo.boundingSphere.radius>1000&&Number.isFinite(geo.boundingSphere.radius));
  geo.dispose();
});

test('Waterfront decoration stays finite and both ferry sheds and shoreline walls occupy real space',()=>{
  const local=shorePlans(archive,banks,original);
  const district=buildQuays(local,null,{value:600});
  assert.ok(local.piers.length>=local.walls.length+12);
  assert.ok(district.getObjectByName('Quay lamps').geometry.attributes.position.count>=local.lights.length/2);
  district.traverse(o=>{
    if(o.geometry){
      for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
      assert.ok(!o.instanceMatrix||o.instanceMatrix.array.every(Number.isFinite));
      o.material.dispose();o.geometry.dispose();
    }
  });
});

test('All five cross-river shots are playable at 20, 30 and 60 Hz, including handoff, cuts and restart',()=>{
  const city=JSON.parse(read('public/island/island.json'));
  const field=new Colliders(city.buildings);
  const remote=new Colliders(plan.bodies.concat(plan.piers));
  const contacts=field.contacts=new SolidField();
  addSpans(new Scene(),contacts);
  field.offshore={hit:(...p)=>remote.hit(...p)||boxes.hit(...p)};
  const total=waterfront.reduce((s,p)=>s+p.seconds,0);
  for(const rate of [20,30,60]){
    const p=new Player(new PerspectiveCamera(),field,{x:0,y:87,z:0},city.bounds);
    p.active=true;
    const seen=[],tour=cruise(i=>seen.push(i));
    tour.start(p,overlooks.length);
    assert.equal(tour.route,'waterfront');
    for(let k=0;k<total*rate;k++){
      const prev=p.pos.clone(),shot=tour.shot;
      assert.ok(tour.tick(p,1/rate),'obstruction at '+(k/rate)+' seconds');
      assert.ok(p.pos.equals(p.camera.position));
      if(shot===tour.shot)assert.ok(p.pos.distanceTo(prev)*rate<140);
    }
    assert.equal(tour.progress,1);
    assert.ok(!tour.active);
    assert.deepEqual(seen,waterfront.map(v=>v.at));
    for(const step of waterfront){
      const view=samplePass(step,0,{eye:new Vector3(),target:new Vector3()});
      assert.deepEqual(view.eye.toArray(),viewpoints[step.at].eye);
    }
    tour.toggle(p,seen.at(-1));assert.ok(tour.active);
    tour.toggle(p);assert.ok(!tour.active);
    tour.toggle(p,seen[0]);assert.ok(tour.active);
    p.keys.add('KeyW');tour.tick(p,.024);assert.ok(!tour.active);
  }
});
