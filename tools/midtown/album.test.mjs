import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Colliders} from '../../src/collide.js';
import {albumPlaces,destinations,inFrameArea,photoHeightLimit} from '../../src/midtown/album-places.js';
import {hasArrived} from '../../src/midtown/guide.js';

const city=JSON.parse(readFileSync(new URL('../../public/city.json',import.meta.url)));
const places=albumPlaces(city.landmarks);

test('Each of the 45 city landmarks and 6 scenes has a unique bilingual postmark',()=>{
  assert.equal(places.length,51);
  assert.equal(new Set(places.map(s=>s.id)).size,places.length);
  for (const landmark of city.landmarks) assert.ok(places.some(p=>p.id===landmark.id),landmark.id);
  for (const site of places) {
    assert.ok(site.n && site.zh);
    assert.ok(Number.isFinite(site.x+site.z+photoHeightLimit(site)+site.reach));
    assert.ok(site.reach>10);
  }
});

test('The OSM solid footprints leave space for taking a photo at each postmark',()=>{
  const world=new Colliders(city.buildings);
  for(const site of places){
    let clear=false;
    for(const ratio of [.95,.7,.5,.3,.1]) {
      for(let i=0;i<48;i++){
        const radius=ratio*site.reach,theta=i*Math.PI/24;
        const x=site.x+radius*Math.cos(theta),z=site.z+radius*Math.sin(theta);
        const y=site.altitude??1.7;
        if(world.hit(x,z,y-1.4,y+.2,.42))continue;
        clear=true;
        assert.ok(inFrameArea(site,{x,y,z}));
        assert.ok(hasArrived(site,{x,y,z},'walk'));
        break;
      }
      if(clear)break;
    }
    assert.ok(clear,site.id);
  }
});

test('Shooting from high above a street or below a roof never claims arrival',()=>{
  const deck=places.find(s=>s.id==='deck'),street=places[0];
  for(const site of places) {
    const {x,z}=site;
    const high={x,z,y:photoHeightLimit(site)+99};
    assert.ok(!inFrameArea(site,high));
    assert.ok(!hasArrived(site,high,'fly'));
    assert.ok(destinations([site],high)[0].distance>=99);
    assert.ok(!inFrameArea(site,{x:x+site.reach+1,z,y:site.altitude??1.7}));
  }
  assert.ok(!inFrameArea(deck,{...deck,y:1.7}));
  assert.ok(inFrameArea(deck,{...deck,y:191.72}));
  const next=destinations(places,street)[0];
  assert.equal(next.site,street);
  assert.equal(next.distance,0);
  assert.equal(next.near,true);
});
