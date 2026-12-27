import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { prepareTradeCenter } from '../../src/island/trade-plans.js';
import { tradeBuilding } from '../../src/island/trade-building.js';
import { Kit, worldPoint } from '../../src/island/icons-kit.js';
import { Colliders } from '../../src/collide.js';
import { venue } from '../../src/island/world.js';

function fixture(){
  const data=file=>JSON.parse(readFileSync(new URL('../../public/'+file,import.meta.url)));
  const ids=new Set([555809436,555781008,556067200,556067174]);
  const all=data('island/island.json').buildings, offset=data('city.json').buildings.length;
  const buildings=all.filter(b=>ids.has(b.osm));
  const shops=[];
  for(const row of data('island/shops.json')){
    const b=all[row[0]-offset];
    if(!buildings.includes(b))continue;
    b.gameShop=venue(row);
    shops.push([b,b.gameShop]);
  }
  const sites=prepareTradeCenter(buildings);
  const hits=new Colliders(buildings);
  const entries=new Map();
  let bytes=0;
  const material=new MeshBasicMaterial({side:DoubleSide});
  for(const site of sites){
    const model=new Kit(site,null,material,null);
    tradeBuilding(model);
    const {root}=model.build();
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.geometry)return;
      const g=o.geometry;
      const vertices=g.getAttribute('position').count;
      assert.ok(g.index.array.every(x=>x<vertices));
      for(const attr of Object.values(g.attributes)){
        assert.equal(attr.count,vertices);
        assert.ok(attr.array.every(Number.isFinite));
        bytes+=attr.array.byteLength;
      }
      bytes+=g.index.array.byteLength;
    });
    entries.set(site.id,{site,root});
  }
  return {hits,entries,buildings,shops,bytes};
}
const {hits,entries,buildings,shops,bytes}=fixture();

test('Four sets of plain street outlines become stepped walls and solid, walkable roofs',t=>{
  assert.equal(entries.size,4);
  assert.equal(buildings.filter(b=>!b.m).length,4);
  assert.ok(buildings.every(b=>b.nr&&b.wtc));
  t.diagnostic(`${buildings.length} physical levels, ${bytes} bytes of indexed trim and structure`);
  assert.ok(bytes<5_000_000);
  const down=new Vector3(0,-1,0);
  const tests=[
    ['church',60,-10,36],['church',60,-28,72],['church',25,-26,78],
    ['west',4,-29,48],['west',26,-9,91],['west',26,-30,152],
    ['pac',27,-24,42],['pac',11,-52,8.4],
    ['four',-5,-43,220],['four',28,-34,298],['four',65,-28,25]
  ];
  for(const [id,u,v,h] of tests){
    const {site,root}=entries.get(id);
    const [x,z]=worldPoint(site,u,v);
    assert.equal(hits.floor(x,z,600),h,id+' '+u);
    assert.ok(hits.hitPoint(x,z,h-.08,h-.02));
    assert.ok(!hits.hitPoint(x,z,h+.01,h+1.8));
    const ray=new Raycaster(new Vector3(x,600,z),down);
    const [roof]=ray.intersectObject(root,true);
    assert.ok(roof&&Math.abs(roof.point.y-h)<.003,id+' '+u+' roof '+roof?.point.y);
  }
});

test('Both real street portals remain physically and visually open across the doorway',()=>{
  assert.equal(shops.length,2);
  for(const [host,s] of shops){
    const {root}=entries.get(host.wtc);
    const inward=new Vector3(-s.nx,0,-s.nz).normalize();
    for(const u of [-.59,0,.59]){
      const p=s.along(u,2.72);
      for(const y of [.4,1.74,2.24]){
        const ray=new Raycaster(new Vector3(p.x,y,p.z),inward,0,5.8);
        assert.equal(ray.intersectObject(root,true).length,0,s.name);
      }
    }
    const p=s.along(0,-1);
    assert.ok(hits.hitPoint(p.x,p.z,.2,1.8));
    s.room={userData:{openAmount:1}};
    assert.ok(!hits.hitPoint(p.x,p.z,.2,1.8));
    assert.ok(hits.hitPoint(p.x,p.z,4.18,5.2));
    s.room=null;
    for(const u of [-4.16,4.16]){
      const q=s.along(u,2.72);
      const ray=new Raycaster(new Vector3(q.x,1.55,q.z),inward,0,3);
      assert.ok(ray.intersectObject(root,true).length,s.name+' wall');
    }
  }
});

test('An unrelated export or a changed portal falls back to its ordinary city block',()=>{
  const other=[
    {osm:555809436,p:[0,0,0,-22,16,-22,16,0],h:14},
    {osm:556067200,p:[-2414.7,4869,-2403.2,4823.4,-2368.4,4880.6],h:8.4,gameShop:{matches:()=>false}}
  ];
  assert.deepEqual(prepareTradeCenter(other),[]);
  assert.ok(other.every(b=>!b.wtc));
});
