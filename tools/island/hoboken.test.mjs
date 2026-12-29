import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {structureBoxes} from '../../src/bridges.js';
import {Colliders} from '../../src/collide.js';
import {shorePlans} from '../../src/island/horizon/quay-plans.js';
import {facadeGeometry} from '../../src/island/horizon/quays.js';
import {terminalDetails} from '../../src/island/horizon/hoboken.js';
import {location,length} from '../../src/island/horizon/ferries.js';

const bytes=path=>readFileSync(new URL('../../'+path,import.meta.url));
const read=name=>JSON.parse(bytes('public/'+name+'.json'));
const horizon='src/island/horizon/';
const source=bytes(horizon+'banks.bin').readUInt32LE(4);
const plan=shorePlans(bytes(horizon+'quays.bin'),read('island/banks'),source);
const sections=plan.bodies.filter(b=>b.site===-2);
const hull=new Colliders(sections);
const kit=structureBoxes('Station',false),group=new T.Group(),lamps=[],piers=[];
terminalDetails(group,kit,lamps,piers,sections);
kit.flush(group);
const roof=new Colliders(piers),details=group.children.find(o=>!o.isInstancedMesh);
const main=new T.Mesh(facadeGeometry(sections),new T.MeshBasicMaterial({side:T.DoubleSide}));
group.add(main);
group.updateMatrixWorld(true);

test('Hoboken clock, glass, ironwork and landings batch into three finite meshes',()=>{
  const objects=group.children.filter(o=>o!==main);
  assert.equal(objects.length,3);
  let triangles=0;
  for(const obj of objects){
    const geo=obj.geometry;
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(!obj.instanceMatrix||obj.instanceMatrix.array.every(Number.isFinite));
    triangles+=geo.index.count*(obj.count||1)/3;
    const normal=geo.getAttribute('normal'),v=new T.Vector3();
    for(let i=0;i<normal.count;i++)assert.ok(Math.abs(v.fromBufferAttribute(normal,i).length()-1)<.01);
  }
  assert.ok(triangles<22000);
  assert.ok(lamps.length>0&&lamps.length%3===0&&lamps.every(Number.isFinite));
});

test('Thirteen skylights are supported at all corners; the sloped landing field follows the actual panes',()=>{
  const supports=piers.filter(a=>a.m===20||a.m===14);
  assert.equal(supports.length,13);
  const ray=new T.Raycaster();
  ray.ray.direction.set(0,-1,0);
  for(const slab of supports){
    for(let i=0;i<8;i+=2)assert.equal(hull.floor(slab.p[i],slab.p[i+1],slab.m),slab.m);
    const [a,b,c,d,e,f,g,h]=slab.p;
    for(let j=0;j<20;j++){
      const t=(j+.5)/20;
      const x=.5*((a+g)*(1-t)+(c+e)*t),z=.5*((b+h)*(1-t)+(d+f)*t);
      ray.ray.origin.set(x,100,z);
      const hit=ray.intersectObjects(group.children)[0];
      assert.ok(hit);
      const y=roof.floor(x,z,100);
      assert.ok(y>=hit.point.y-.10&&y<hit.point.y+.17);
    }
  }
});

test('The old white boarding lines now sit under supported decks, clear of the ferry channel',()=>{
  const roads=[...read('city').roads,...read('island/island').roads].filter(r=>
    r.k===1&&r.w===2.4&&r.p[0]>-3720&&r.p[0]<-3510&&r.p[1]>2270&&r.p[1]<2530);
  assert.equal(roads.length,3);
  for(const {p:[x,z,X,Z]} of roads){
    const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);
    for(let j=0;j<=100;j++)for(const offset of [-1.2,0,1.2]){
      const u=x+dx*j/100+dz*offset/L,v=z+dz*j/100-dx*offset/L;
      const y=roof.floor(u,v,2);
      assert.ok(y>=1.73&&y<=1.82);
      assert.equal(roof.hitPoint(u,v,y+.01,y+2),false);
    }
  }
  const p=new T.Vector3();
  for(let m=0;m<length;m+=3){
    location(m,p);
    assert.equal(roof.hit(p.x,p.z,0,11,6),false);
  }
});

test('From the water the dial, its hands, arched glazing and timber are in front of the coarse shell',()=>{
  const eye=new T.Vector3(-3412,63,2472),ray=new T.Raycaster();
  function first(x,y,z){
    ray.set(eye,new T.Vector3(x,y,z).sub(eye).normalize());
    return ray.intersectObjects(group.children)[0];
  }
  assert.equal(first(-3668.97,51.7,2382).object,details);
  assert.ok(first(-3668.7,50.5,2382).object.isInstancedMesh);
  assert.equal(first(-3609.8,6.7,2412.5).object,details);
  assert.ok(first(-3588.3,1.74,2417.4).object.isInstancedMesh);
});
