import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareTerraces} from '../../src/island/terraces.js';
import {callSheet} from '../../src/neighbours/places.js';
import {RoadGraph} from '../../src/traffic.js';
import {Colliders} from '../../src/collide.js';

const read=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url)));
const island=read('island/island');
const roads=[...island.roads,...read('city').roads];

test('extra wings stay on their lot and leave the base building and indices in place',()=>{
  const src=island.buildings.find(b=>b.osm===556067260);
  const base=structuredClone(src),old=new Colliders([src]);
  const lot=[base];
  const [{layers}]=prepareTerraces(lot);
  assert.equal(lot[0],base);
  assert.equal(base.h,13);
  assert.equal(base.t,278);
  assert.deepEqual(base.p,src.p);
  assert.ok(layers.every(l=>l.m>=13&&l.h>l.m&&l.terrace===base.osm));
  const now=new Colliders(lot);
  for(let x=-2452;x<-2398;x+=.56)for(let z=5211;z<5270;z+=.56){
    const street=old.hitPoint(x,z,.12,1.91);
    assert.equal(now.hitPoint(x,z,.12,1.91),street);
    if(!street)assert.ok(!now.hitPoint(x,z,20,230));
  }
  assert.deepEqual(prepareTerraces(lot),[]);
});

test('redrawn, raised and independently modelled footprints do not receive stale survey parts',()=>{
  const src=island.buildings.find(b=>b.osm===556067260);
  const altered=structuredClone(src);
  altered.p[3]-=.4;
  const lot=[altered,{...src,m:3},{...src,lm:0},{...src,wtc:'custom'},{...src,h:103}];
  assert.deepEqual(prepareTerraces(lot),[]);
  assert.equal(lot.length,5);
});

test('imperial road tags leave space for sidewalks in the financial district',()=>{
  const by=(name,x,z)=>island.roads.find(r=>r.n===name&&r.p[0]===x&&r.p[1]===z);
  assert.equal(by('Pine Street',-2108.4,5478.1).w,7.8);
  assert.equal(by('Rector Street',-2561.6,5337.2).w,5.9);
  assert.equal(by('Broome Street',-803.2,4131.7).w,8.7);
  assert.ok(island.roads.some(r=>r.n==='Brooklyn Bridge Bicycle Path'&&r.w===2.4));
});

test('portrait starts follow their street direction and use the correct side of two-way traffic',()=>{
  const cast=callSheet(),streets=new Set(cast.map(s=>s.street));
  const graph=new RoadGraph(roads.filter(r=>streets.has(r.n)));
  let streetsChecked=0;
  for(const {street,key,lead,x,z} of cast){
    if(key==='park')continue; // West Drive, no through motor traffic
    let best=Infinity,target;
    for(const e of graph.edges){
      if(e.elevated||e.name!==street)continue;
      const p=e.pts;
      for(let i=3;i<p.length;i+=3){
        const X=p[i-3],Z=p[i-2],dx=p[i]-X,dz=p[i+1]-Z;
        const L=Math.hypot(dx,dz);
        if(L<.1)continue;
        const u=dx/L,v=dz/L,along=(x-X)*u+(z-Z)*v;
        const lateral=(z-Z)*u-(x-X)*v;
        const d=Math.hypot(lateral,Math.max(0,-along,along-L));
        if(d>=best)continue;
        best=d;
        target={e,lateral,direction:u*Math.sin(lead.yaw)-v*Math.cos(lead.yaw)};
      }
    }
    assert.ok(target&&best<4.1,key);
    const {e,lateral,direction}=target;
    assert.ok(Math.abs(direction)>.98,key+' parallel');
    if(e.oneway)assert.ok(direction>0,key+' one-way');
    else assert.ok(lateral*direction>.8,key+' right hand travel');
    const offset=e.oneway?lateral:Math.abs(lateral);
    assert.ok(Array.from({length:graph.laneCount(e)},(_,i)=>graph.laneOffset(e,i))
      .some(k=>Math.abs(k-offset)<.32),key+' marked lane');
    streetsChecked++;
  }
  assert.equal(streetsChecked,39);
});
