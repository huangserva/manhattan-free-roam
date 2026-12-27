// Exhaustive check against the published island. node tools/island/terraces-check.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {expandCity} from '../../src/island/world.js';
import {prepareTerraces} from '../../src/island/terraces.js';
import {Colliders} from '../../src/collide.js';
globalThis.location={search:'?lang=zh'};
const {buildingsMesh}=await import('../../src/city.js');

const read=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url)));
const city=expandCity(read('city'),read('island/island'),read('island/shops'),read('island/banks'));
const {terraces,shops}=city.island;
const material=new MeshBasicMaterial();
const stats={tall:0,hosts:terraces.length,contacts:0,slabs:0,doors:0,courts:0,bytes:0,triangles:0};
const fall=new Raycaster(new Vector3(),new Vector3(0,-1,0));
function area(p){
  let twice=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)twice+=p[j]*p[i+1]-p[j+1]*p[i];
  return Math.abs(twice/2);
}
for(const {b,layers} of terraces){
  assert.ok(b.terraced&&!b.m&&!b.wtc);
  if(b.t-b.h>24)stats.tall++;
  if(b.gameShop){
    assert.ok(shops.includes(b.gameShop));
    stats.doors++;
  }
  const obstacles=new Colliders([b,...layers]);
  const block=buildingsMesh([b,...layers],material);
  for(const item of layers){
    assert.ok(item.m>=b.h&&item.h>item.m&&item.t===b.t&&item.s===b.s);
    assert.ok(item.nr&&!item.gameShop&&item.terrace===b.osm);
    stats.slabs++;stats.courts+=item.o?.length||0;
    const geom=buildingsMesh([item],material).geometry;
    const pos=geom.getAttribute('position'),tris=geom.index.array;
    stats.bytes+=tris.byteLength;
    for(const attr of Object.values(geom.attributes)){
      assert.equal(attr.count,pos.count);
      stats.bytes+=attr.array.byteLength;
    }
    stats.triangles+=tris.length/3;
    let surface=0,biggest=0,u=0,v=0;
    for(let i=0;i<tris.length;i+=3){
      const a=tris[i],d=tris[i+1],e=tris[i+2];
      if([a,d,e].some(j=>Math.abs(pos.getY(j)-item.h)>.001))continue;
      const x=pos.getX(a),z=pos.getZ(a);
      const patch=((pos.getX(e)-x)*(pos.getZ(d)-z)-(pos.getZ(e)-z)*(pos.getX(d)-x))*.5;
      assert.ok(patch>=-.025,b.osm+' inverted cap');
      surface+=patch;
      if(patch>biggest){
        u=(x+pos.getX(d)+pos.getX(e))/3;v=(z+pos.getZ(d)+pos.getZ(e))/3;biggest=patch;
      }
    }
    const measure=area(item.p)-(item.o||[]).reduce((total,p)=>total+area(p),0);
    assert.ok(Math.abs(surface-measure)<Math.max(.04,measure*.0003),b.osm+' cap area '+surface+' '+measure);
    // The highest downward visible pixel at this point may be another
    // stepped wing. The floor query has to find precisely that wing.
    fall.ray.origin.set(u,620,v);
    const hit=fall.intersectObject(block,false)[0];
    const high=obstacles.floor(u,v,620);
    assert.ok(hit&&Math.abs(high-hit.point.y)<.002&&high>=item.h,b.osm+' roof');
    assert.equal(obstacles.floor(u,v,item.m-.32),item.m,b.osm+' unsupported');
    assert.ok(obstacles.hitPoint(u,v,item.h-.1,item.h-.01),b.osm+' collision');
    stats.contacts++;
    geom.dispose();
  }
  block.geometry.dispose();
}
material.dispose();
assert.equal(prepareTerraces(city.buildings).length,0);
assert.ok(stats.hosts>300&&stats.slabs>1000);
console.log(JSON.stringify(stats));
