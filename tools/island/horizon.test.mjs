import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {unpack,outsideBlocks} from '../../src/island/horizon/blocks.js';
import {spans,frame,addSpans,towerFootprint} from '../../src/island/horizon/spans.js';
import {addFerries,stations,pace,length,course,location} from '../../src/island/horizon/ferries.js';
import {overlooks,placeOverlook,flightLens,flightStreet} from '../../src/island/horizon/flights.js';
import {waterways} from '../../src/island/horizon/estuary.js';
import {SolidField} from '../../src/contacts.js';
import {Colliders} from '../../src/collide.js';
import {Player} from '../../src/player.js';
import {cruise,passages,duration} from '../../src/island/horizon/cruise.js';
import {prepareTerraces} from '../../src/island/terraces.js';
import {grove} from '../../src/island/horizon/river-park.js';
import {isVent} from '../../src/island/horizon/piers.js';
import {bakeStreetLight} from '../../src/shaders.js';

const file=path=>readFileSync(new URL('../../'+path,import.meta.url));
const data=JSON.parse(file('public/island/island.json'));
const source=JSON.parse(file('public/island/banks.json'));
const banks=new Colliders(source.filter(b=>!towerFootprint(b)));
const bin=file('src/island/horizon/banks.bin');
const buffer=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
const raw=unpack(buffer),chart=outsideBlocks(raw);

test('The view layer uses intact 8-byte records, shares the GPU shape and rejects partial data',()=>{
  assert.equal(buffer.byteLength,8+8*raw.count);
  assert.ok(raw.count>50000);
  assert.throws(()=>unpack(buffer.slice(0,-1)));
  assert.throws(()=>unpack(new ArrayBuffer(8)));
  assert.ok(raw.sets.length>1);
  assert.equal(raw.sets.reduce((n,t)=>n+t.rect.length/4,0),raw.count);
  for(const t of raw.sets){
    assert.equal(t.rect.buffer,raw.rect.buffer);
    assert.equal(t.roof.buffer,raw.roof.buffer);
    for(let j=0;j<t.rect.length;j+=4){
      const x=t.rect[j],z=t.rect[j+1],h=t.roof[j+2];
      assert.ok(x>t.x&&x<t.X&&z>t.z&&z<t.Z&&h>0);
      assert.ok(chart.hit(x,z,.4,1,.05));
      assert.ok(chart.top(x,z,0,h)>=h-.091);
      assert.ok(!chart.hit(x,z,547,549,1));
    }
  }
});

test('Rotated shell: both faces and the corner use the same cylinder radius as the flyer',()=>{
  const a=Math.PI*.237,c=Math.cos(a),s=Math.sin(a);
  const field=outsideBlocks({count:1,rect:[79,79,32,24],roof:[c,s,47,0]});
  const solid=(u,v,r=.4)=>field.hit(79+u*c-v*s,79+u*s+v*c,4,6,r);
  for(const i of [-1,1])for(const j of [-1,1]){
    assert.ok(solid(16.39*i,5*j));
    assert.ok(!solid(16.41*i,5*j));
    assert.ok(solid(16.23*i,12.23*j));
    assert.ok(!solid(16.3*i,12.3*j));
  }
  assert.equal(field.top(79,79,0,46),0);
  assert.ok(Math.abs(field.top(79,79,0,47)-46.91)<1e-6);
});

test('The upriver surface continues past the tidal cut without covering Manhattan',()=>{
  // Use the existing footprint test to check the new surface and its holes.
  const river=new Colliders(waterways.map(poly=>({...poly,h:1})));
  for(const [x,z] of [[4300,-14000],[4820,-15600],[5660,-18800],[7020,-23600]]){
    assert.ok(river.hit(x,z,.2,.5,.1));
    assert.ok(!chart.hit(x,z,0,1,.4));
  }
  for(let i=0;i<data.shore.length;i+=2)
    assert.ok(!river.hit(data.shore[i],data.shore[i+1],.2,.5,1));
});

test('Street traffic follows the view over the river and returns to the player before landing',()=>{
  const eye=new Vector3(...overlooks[1].eye),out=new Vector3();
  const dir=new Vector3(...overlooks[1].target).sub(eye).normalize();
  flightStreet(eye,dir,out);
  assert.equal(out.y,eye.y);
  assert.ok(out.distanceTo(eye)>550&&out.distanceTo(eye)<900);
  assert.ok(out.x>eye.x&&out.z<eye.z);
  eye.y=60;
  assert.ok(flightStreet(eye,dir,out).equals(eye));
  eye.y=1200;
  assert.ok(flightStreet(eye,new Vector3(1,0,0),out).distanceTo(eye)<=2300);
});

test('A suspension tower has solid piers and an open centre. Neither the tower nor a shore box may block an elevated lane',()=>{
  const scene=new Scene(),contacts=new SolidField();
  const entry=addSpans(scene,contacts);
  assert.equal(entry.built.length,spans.length);
  for(const s of spans){
    const {L,at}=frame(s);
    for(const u of [0,L]){
      const bay=at(u,0);
      assert.equal(contacts.hit(bay.x,bay.z,s.deck+.3,s.deck+3.5,.5),false);
      for(const edge of [-s.side,s.side]){
        const post=at(u,edge);
        assert.ok(contacts.hit(post.x,post.z,14,16,.4),s.id);
      }
    }
  }
  // The first Brooklyn anchorage intersected an unnamed ramp here.
  assert.equal(contacts.hit(-1383.6744,5295.3023,8.5,12.3,1.16),false);
  let samples=0;
  for(const r of data.roads){
    if(!r.y)continue;
    for(let i=2;i<r.p.length;i+=2){
      const dx=r.p[i]-r.p[i-2],dz=r.p[i+1]-r.p[i-1],dist=Math.hypot(dx,dz);
      const steps=Math.ceil(dist);
      if(!steps)continue;
      for(let j=0;j<=steps;j++)for(const off of [-.42*r.w,0,.42*r.w]){
        const t=j/steps,x=r.p[i-2]+t*dx+off*dz/dist,z=r.p[i-1]+t*dz-off*dx/dist;
        const y=(1-t)*r.y[i/2-1]+t*r.y[i/2];
        const args=[x,z,y+.01,y+(r.k===0?3.8:2.4),r.k===0?1.16:.52];
        if(contacts.hit(...args)||chart.hit(...args)||banks.hit(...args)){
          assert.fail('Aerial scenery obstructs '+(r.n||'ramp')+' at '+[x,y,z]);
        }
        samples++;
      }
    }
  }
  assert.ok(samples>420000);
});

test('Shuttle wake is behind the vessel, contact follows the deck and no stale box survives a move',()=>{
  const field=new SolidField(),scene=new Scene();
  const {hulls,update}=addFerries(scene,field);
  assert.equal(hulls.length,stations.length);
  const camera=new Vector3(),direction=new Vector3(),hit=(x,z)=>field.hit(x,z,.15,2,.2);
  for(let i=0;i<36;i++){
    const s=i*length/36;
    const p=location(s,camera);
    const yaw=course(s,new Vector3(),direction);
    update(s/pace,p);
    const a=hulls[0];
    assert.ok(a.boat.position.distanceTo(camera)<.001);
    assert.ok(Math.abs(a.boat.rotation.y-yaw)<.00001);
    assert.ok(hit(p.x,p.z));
    assert.ok(field.hit(a.cabin.x,a.cabin.z,4.56,5,.16));
    const wake=a.foam.geometry.attributes.position;
    assert.ok((wake.getX(0)-p.x)*direction.x+(wake.getZ(0)-p.z)*direction.z< -11.);
    update((s+67)/pace,p);
    assert.ok(!hit(p.x,p.z));
  }
  assert.ok(location(length).distanceTo(location(0))<.001);
  assert.ok(location(-1).distanceTo(location(1))<2.02);
  assert.equal(field.counts['ferry hull'],hulls.length);
});

test('Only active flight owns the four shortcuts and the lens returns to 70 degrees',()=>{
  const camera=new PerspectiveCamera(70,16/9,.4,20000);
  const player=new Player(camera,new Colliders([]),{x:0,y:50,z:0},data.bounds);
  const lens=flightLens(camera,()=>{});
  assert.equal(new Set(overlooks.map(s=>s.key)).size,4);
  for(const spot of overlooks){
    assert.ok(placeOverlook(player,spot));lens(spot);
    assert.ok(camera.position.equals(new Vector3(...spot.eye)));
    assert.ok(camera.getWorldDirection(new Vector3()).dot(
      new Vector3(...spot.target).sub(camera.position).normalize())>.9999);
    assert.ok(Math.abs(camera.fov-spot.fov)<1e-6);
  }
  player.mode='walk';
  assert.equal(placeOverlook(player,overlooks[0]),false);
  lens(null);
  assert.equal(camera.fov,70);
  camera.fov=43;
  lens(overlooks[1]);
  assert.equal(camera.fov,43);
});


test('One Manhattan Square has a real podium and two wings, with no new street obstruction',()=>{
  const site=data.buildings.find(b=>b.osm===34493235);
  const lot=[structuredClone(site)],original=new Colliders([site]);
  const [{b,layers}]=prepareTerraces(lot);
  assert.equal(lot[0],b);
  assert.deepEqual(lot.map(v=>v.h),[9,44.8,258]);
  assert.ok(layers.every(v=>v.m===9));
  const test=new Colliders(lot);
  for(let x=-661;x<-560;x+=.73)for(let z=5031;z<5144;z+=.73){
    assert.equal(test.hitPoint(x,z,0,2),original.hitPoint(x,z,0,2));
    if(test.hitPoint(x,z,100,102))assert.ok(test.hitPoint(x,z,0,2));
  }
  assert.equal(test.floor(-625,5113,270),258);
  assert.equal(test.floor(-584,5073,270),44.8);
  assert.equal(test.floor(-612,5128,270),9);
  assert.equal(prepareTerraces(lot).length,0);
});

test('The vent house and bridge piers share their ground footprint. Rails leave room for a walker',()=>{
  const field=new SolidField();
  const result=addSpans(new Scene(),field);
  assert.ok(result.shaft.triangles>0);
  assert.equal(source.filter(isVent).length,1);
  assert.ok(banks.hit(-2610,3312,1,2,.25));
  const {L,at}=frame(spans[0]);
  for(const u of [0,L]){
    // Both sides of the former 35 m gap are supported even below the median opening.
    for(const y of [1,6,14,18,29,34,41])for(const v of [-1.1,.92]){
      const p=at(u,v);
      assert.ok(field.hit(p.x,p.z,y,y+.2,.11));
    }
  }
  for(let i=0;i<=95;i++){
    const t=i/95;
    assert.equal(field.hit(-2585+190*t,3337.18+25.34*t,.06,1.7,.38),false);
  }
  assert.equal(grove.length%3,0);
  assert.ok(grove.length/3>500);
});

function cityFlight(){
  const buildings=structuredClone(data.buildings);
  prepareTerraces(buildings);
  const c=new Colliders(buildings);
  c.contacts=new SolidField();
  addSpans(new Scene(),c.contacts);
  c.offshore={hit:(...args)=>banks.hit(...args)||chart.hit(...args)};
  const p=new Player(new PerspectiveCamera(),c,{x:0,y:87,z:0},data.bounds);
  p.active=true;
  return p;
}

test('All continuous flyover moves have clearance at 20, 30 and 60 Hz; each cut starts in flight',()=>{
  const p=cityFlight();
  for(const rate of [20,30,60]){
    const seen=[],guide=cruise(i=>seen.push(i));
    guide.start(p);
    let peak=0;
    for(let i=0;i<duration*rate;i++){
      assert.ok(guide.active,'stopped at '+i/rate);
      const shot=guide.shot,from=p.pos.clone();
      assert.ok(guide.tick(p,1/rate));
      assert.equal(p.mode,'fly');
      assert.ok(p.pos.equals(p.camera.position));
      if(shot===guide.shot)peak=Math.max(peak,from.distanceTo(p.pos)*rate);
    }
    assert.ok(!guide.active);
    assert.deepEqual(seen,passages.map(s=>s.at));
    assert.ok(peak>40&&peak<210);
    assert.equal(guide.time,passages.at(-1).seconds);
  }
});

test('Guided flight stops for a blocked path, keyboard movement, manual look or landing; pause retains the view',()=>{
  const p=cityFlight(),guide=cruise(()=>{});
  guide.start(p);
  guide.tick(p,.04);
  const before=p.pos.clone();
  guide.toggle(p);
  assert.equal(guide.tick(p,.04),null);
  assert.ok(p.pos.equals(before));
  guide.toggle(p);
  assert.ok(guide.tick(p,.04));
  assert.ok(p.pos.distanceTo(before)<10);
  guide.interrupt('KeyW');
  assert.ok(!guide.active);
  guide.start(p);
  p.look(5,0);
  assert.equal(guide.tick(p,.03),null);
  guide.start(p);
  p.keys.add('KeyQ');
  assert.equal(guide.tick(p,.03),null);
  p.keys.clear();
  guide.start(p);
  const a=p.pos.clone(),v=passages[0].eye.getPoint(.024/passages[0].seconds);
  p.colliders.contacts.box('fixture',v.x,v.y-2,v.z,1,4,1);
  assert.equal(guide.tick(p,.05),null);
  assert.ok(p.pos.equals(a));
  p.mode='walk';
  guide.start(p);
  assert.ok(!guide.active);
});

test('Only a running tour looks ahead and each preview centres on the next cut',()=>{
  const camera=new PerspectiveCamera(70,16/9,.4,20000);
  const p=new Player(camera,new Colliders([]),{x:0,y:100,z:0},data.bounds);
  p.active=true;
  const tour=cruise(()=>{}),previews=new Set();
  assert.equal(tour.ahead,null);
  tour.start(p);
  for(let i=0;i<duration*20;i++){
    const next=tour.ahead;
    if(next){
      assert.equal(next,passages[tour.shot+1].eye.points[0]);
      assert.ok(passages[tour.shot].seconds-tour.time<=2.6);
      if(!previews.has(tour.shot)){
        tour.toggle(p);
        assert.equal(tour.ahead,null);
        tour.toggle(p);
        assert.equal(tour.ahead,next);
      }
      previews.add(tour.shot);
    }
    tour.tick(p,1/20);
  }
  assert.equal(previews.size,4);
  assert.equal(tour.progress,1);
  assert.equal(tour.ahead,null);
});

test('The street light brush keeps its shader across cuts and restores the target on an error',()=>{
  const tile={},frames=[],point=[0,0,10,.5,.3,.1];
  let target=tile,alpha=.17,disposed=0;
  const renderer={
    getRenderTarget:()=>target,setRenderTarget:q=>{target=q;},
    getClearColor:q=>q.setHex(0x788899),getClearAlpha:()=>alpha,
    setClearColor:(_,a)=>{alpha=a;},clear(){},
    render(mesh){
      frames.push([mesh.material,mesh.material.uniforms.uBox.value.toArray(),mesh.geometry.instanceCount]);
      mesh.geometry.addEventListener('dispose',()=>disposed++);
      if(frames.length===3)throw Error('test');
    }
  };
  const local=x=>({x0:x,z0:-100,x1:x+200,z1:100});
  bakeStreetLight(renderer,local(0),point);
  bakeStreetLight(renderer,local(-960),[...point,...point]);
  assert.equal(frames[0][0],frames[1][0]);
  assert.deepEqual(frames.map(v=>v[2]),[1,2]);
  assert.equal(frames[1][1][0]-frames[0][1][0],-960);
  assert.throws(()=>bakeStreetLight(renderer,local(100),point),/test/);
  assert.equal(disposed,3);
  assert.equal(target,tile);
  assert.equal(alpha,.17);
});
