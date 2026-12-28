import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bake} from '../../src/cars.js';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {placeLandmarks} from '../../src/landmarks.js';
import {guardLandmarks} from '../../src/island/landmark-piers.js';
import {fitPodium} from '../../src/island/lot-edge.js';
import {venue} from '../../src/island/world.js';

const data=JSON.parse(readFileSync('public/city.json'));
const row=JSON.parse(readFileSync('public/island/shops.json')).find(a=>a[6]===418408741);
const shop=venue(row);
const lm=data.landmarks.find(m=>m.id==='chrysler');

// Parse the checked-in geometry. No browser, image decoding or fixture
// substituting a simplified box for the overhanging corner.
async function load(suffix){
  const bytes=readFileSync('public/models/landmarks/chrysler'+suffix+'.glb');
  const n=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+n));
  delete json.images;delete json.samplers;delete json.textures;delete json.materials;
  for(const m of json.meshes)for(const p of m.primitives)delete p.material;
  const str=JSON.stringify(json);
  bytes.write(str+' '.repeat(n-Buffer.byteLength(str)),20);
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
  const {scene}=await new GLTFLoader().parseAsync(buffer,'');
  return bake(scene).geo;
}
async function assemble(shops){
  const model={geo:await load(''),farGeo:await load('.far')};
  const city={landmarks:[lm],island:shops?{shops}:undefined,buildings:[]};
  const placed=placeLandmarks(new Scene(),city,new Map([['chrysler',model]]));
  return {model,city,placed};
}
const base=await assemble(),now=await assemble([shop]);

test('both detail levels fit the shop frontage without altering the upper tower, UVs or topology',()=>{
  for(const key of ['geo','farGeo']){
    const a=base.model[key],b=now.model[key];
    assert.deepEqual(a.attributes.uv.array,b.attributes.uv.array);
    assert.deepEqual(a.index?.array,b.index?.array);
    const p=b.attributes.position,q=a.attributes.position,n=b.attributes.normal;
    let prev=0;
    const overlaps=(g,i)=>g.getY(i)<4.2&&Math.abs(shop.u(g.getX(i),g.getZ(i)))<3.6&&
      shop.d(g.getX(i),g.getZ(i))>=-6&&shop.d(g.getX(i),g.getZ(i))<=2;
    for(let i=0;i<p.count;i++){
      prev+=Number(overlaps(q,i));
      assert.ok(!overlaps(p,i));
      assert.equal(p.getY(i),q.getY(i));
      if(p.getY(i)>=22){
        assert.equal(p.getX(i),q.getX(i));assert.equal(p.getZ(i),q.getZ(i));
      }
      assert.ok(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));
    }
    assert.ok(prev>0);
    assert.equal(fitPodium(a,{...shop,x:shop.x+1}),0);
  }
});
test('the real bicycle shop door, side window and inner aisle retain separate collision states',()=>{
  const c=new Colliders([{...data.buildings[shop.host],gameShop:shop}]);
  c.contacts=new SolidField();
  guardLandmarks(now.city,now.placed,c);
  const probe=(u,d)=>{
    const {x,z}=shop.along(u,d);
    return !!(c.hit(x,z,.71,1.85,.34)||c.contacts.query(x,z,.001,1.85,.34,0,.255));
  };
  assert.ok(probe(0,-.08));
  shop.room={userData:{openAmount:1}};
  try{
    for(let j=0;j<17;j++){
      const depth=2.7-j*.4;
      for(const u of (depth<-.78?[-1.13,0,1.13]:[-.612,0,.612])){
        assert.ok(!probe(u,depth),u+' / '+depth);
      }
    }
    assert.ok(probe(-2.3,-.06));
    assert.ok(probe(2.3,-.06));
  }finally{shop.room=null;}
});
