import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {Scene,Vector3,PerspectiveCamera} from 'three';
import {rooftop} from '../../src/midtown/blocks-fittings.js';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {edge,move,wedge} from '../../src/island/iron-plan.js';
import {Colliders,Tops} from '../../src/collide.js';

import {portraits} from '../../src/neighbours/album.js';
import {railFront} from '../../src/valley/shutter.js';
import {nextPortrait} from '../../src/neighbours/editions.js';
import {hourFront,hourLens,faceOf} from '../../src/island/iron-lens.js';

const {buildings,landmarks}=JSON.parse(readFileSync(new URL('../../public/city.json',import.meta.url)));
const id=landmarks.findIndex(s=>s.id==='flatiron');
const wall=buildings.find(b=>b.lm===id);
const fixture={landmarks,buildings:[{...wall}],island:{}};
const scene=new Scene(),placed=placeLandmarks(scene,fixture,new Map());
const {prow}=placed;
const field=new Colliders(streetBodies(fixture.buildings,prow));

test('Street projections share the collider grid without indexing past the last roof',()=>{
  assert.deepEqual(fixture.buildings[0],wall);
  assert.equal(field.items.length,2);
  assert.equal(field.items[1].p,prow.display.p);
  rooftop({city:fixture,colliders:field,stats:{}},[],-531,1588,0,200);
});
const hit=p=>field.hitPoint(p[0],p[1],.28,1.71);

test('Only the full-island street version has a curved display on 23rd',()=>{
  const old={landmarks,buildings:[{...wall}]};
  const legacy=placeLandmarks(new Scene(),old,new Map());
  assert.equal(legacy.prow,undefined);
  assert.equal(legacy.size,0);
  assert.equal(placed.size,1);
  assert.ok(placed.has(id));
  assert.ok(scene.getObjectByName('flatiron').geometry===placed.shapes[0]);
  assert.equal(wedge([0,0,1,2,4,5]),null);
  assert.equal(wedge([0,0,5,0,5,8,0,8]),null);
  const v=wall.p;
  // No dependence on which corner was first, or way direction.
  for(const pts of [[...v.slice(4),...v.slice(0,4)],[v[6],v[7],v[4],v[5],v[2],v[3],v[0],v[1]]]){
    assert.deepEqual(wedge(pts).shell(.074),prow.plan.shell(.074));
  }
});

test('The two long streets and the shop use the same boundary as the stone and the glass',()=>{
  let points=0;
  const {sides,booth}=prow.plan;
  const sample=seg=>{
    for(let d=.6;d<seg.w-.6;d+=.085){
      const p=move(seg.a,seg.u,d);
      assert.ok(hit(move(p,seg.n,-.024)),'open seam at '+p);
      assert.ok(!hit(move(p,seg.n,.196)),'invisible wall at '+p);
      points++;
    }
  };
  for(const s of [...sides,...booth.panes])sample(s);
  const bay=booth.display(0);
  for(let i=0;i<15;i++){
    const seg=edge(bay[i],bay[i+1]);
    assert.ok(hit(seg.mid));
    assert.ok(!hit(move(seg.mid,seg.n,.138)));
  }
  assert.ok(points>1180);
  const [x,z]=booth.centre;
  assert.ok(!field.hitPoint(x,z,6.21,7));
  assert.ok(field.hitPoint(x,z,4,5));
  assert.ok(!field.hit(-461,1700,.13,1.71,.5));
  // The pose was technically free before, but inside the old mesh.
  assert.ok(prow.shape.boundingBox.max.x< -466);
});

test('The attics, spandrels and moving wheels fit bounded, indexed buffers',()=>{
  let tris=0;
  prow.update(new Vector3(-464,1.68,1689),.019);
  assert.ok(scene.getObjectByName('The Hour').visible);
  scene.updateMatrixWorld();
  scene.traverse(node=>{
    if(!node.geometry)return;
    const {attributes,index}=node.geometry;
    for(const attr of Object.values(attributes)){
      assert.ok(attr.array.every(Number.isFinite));
      assert.equal(attr.count,attributes.position.count);
    }
    assert.ok(index.array.every(i=>i<attributes.position.count));
    tris+=index.count/3;
  });
  assert.ok(tris<110000,'detail budget per landmark');
  prow.update(new Vector3(-464,1.68,751),.02);
  assert.ok(!scene.getObjectByName('Carving and type').visible);
  assert.ok(prow.root.visible);
});

test('Land on the penthouse or on the projecting bow at the correct height',()=>{
  const top=new Tops();top.add(prow.shape);
  const {prow:centre,booth}=prow.plan;
  const [x,z]=move(centre.centre,centre.normal,-31.84);
  assert.ok(Math.abs(top.top(x,z)-87)<.06);
  const [u,v]=booth.centre;
  assert.ok(top.top(u,v)>5.6&&top.top(u,v)<6.35);
  assert.ok(!top.hit(-461,1700,1.5,.3));
});

test('The brass bike rises, both hands align and either half of the sky can be raised',()=>{
  const pos=new Vector3(-462,1.5,1690);
  const device=prow.root.getObjectByName('The Hour');
  const [frame,rear,front,,h0,m0,,h1,m1,sun,moon,skyline]=device.children;
  const y=frame.position.y;
  for(const night of [false,true]){
    prow.update(pos,.015);
    assert.ok(prow.strike(night));
    assert.ok(!prow.strike(!night));
    for(let j=0;j<21;j++)prow.update(pos,.1);
    assert.equal(sun.visible,!night);
    assert.equal(moon.visible,night);
    assert.ok(skyline.visible);
    assert.ok(frame.position.y>y+.41);
    for(const hand of [h0,m0,h1,m1])assert.ok(Math.abs(Math.cos(hand.rotation.z)-1)<.0001);
    for(const wheel of [rear,front])assert.equal(wheel.position.y,frame.position.y);
    frame.updateWorldMatrix(true,true);
    for(const [wheel,x] of [[rear,-.851],[front,.835]]){
      const hub=frame.localToWorld(new Vector3(x,0,0));
      assert.ok(hub.distanceTo(wheel.position)<.0001);
    }
    for(let j=0;j<35;j++)prow.update(pos,.1);
    assert.equal(y,frame.position.y);
    assert.ok(!skyline.visible&&!sun.visible&&!moon.visible);
  }
});

test('From each approach the clock lens stays on the street and includes both dials',()=>{
  const lens=new PerspectiveCamera(45,16/11,.065,7267);
  const {x,z,a,b,side}=faceOf(prow.plan);
  const p={pos:new Vector3(x,1.7,z),cycling:true,mode:'walk'};
  assert.equal(side(p),0);
  for(const i of [-1,1]){
    p.pos.x=x-i*6*b;p.pos.z=z+i*6*a;
    assert.equal(side(p),i);
    const view={x,z,a,b,side:i};
    hourLens(lens,{view},{far:9260});
    assert.equal(lens.far,9260);
    assert.ok(!hit([lens.position.x,lens.position.z]));
    for(const w of [-3.06,3.06])for(const h of [.944,4.51]){
      const v=new Vector3(x+a*w,h,z+b*w).project(lens);
      assert.ok(Math.abs(v.x)<.91&&Math.abs(v.y)<.86);
    }
  }
  p.pos.y=10;
  assert.equal(side(p),0);
});
test('Both clock prints stay independent of the Harlem paper and the 45 portraits',t=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const person={id:'local-flatiron',key:'flatiron',kind:'paper',x:0,z:-5,normal:0};
  const backup=globalThis.document;
  let image='data:image/webp;base64,R2F0';
  globalThis.document={createElement:()=>({toDataURL:()=>image})};
  t.after(()=>{if(backup)globalThis.document=backup;else delete globalThis.document;});
  const camera=new PerspectiveCamera(70,1.6,.314,5710);
  const player={camera,pos:camera.position,colliders:{hitPoint:()=>false}};
  const restore=()=>portraits([person],storage);
  const album=restore();
  function snap(site){
    album.record(site,0);
    album.frame(.73,{width:1180,height:640},camera,true,()=>{},{player,cycle:{}});
    assert.equal(album.cover.data,image);
  }
  snap(railFront(2));
  const train=image;
  const hour=night=>({...hourFront(night),view:{...faceOf(prow.plan),side:1}});
  image='data:image/webp;base64,U3Vu';snap(hour(false));
  const day=image;
  assert.ok(!restore().hours[1]);
  image='data:image/webp;base64,TW9vbg==';snap(hour(true));
  const reload=restore();
  assert.equal(reload.cover.site.id,'flatiron-midnight');
  assert.equal(reload.hours[1].data,image);
  assert.equal(reload.hours[0].data,day);
  assert.equal(nextPortrait([person],reload,reload.cover.site),person);
  assert.equal(reload.taken.size,0);
  image='data:image/webp;base64,Qmly';snap(person);
  const roll=restore();
  assert.equal(roll.cover.data,image);assert.equal(roll.train.data,train);
  assert.equal(roll.hours[0].data,day);assert.equal(roll.taken.size,1);
  data.set('manhattan/23-street/v1/flatiron-midnight','broken');
  const partial=restore();
  assert.ok(!partial.hours[1]);assert.equal(partial.hours[0].data,day);
  assert.equal(partial.cover.data,image);
});
