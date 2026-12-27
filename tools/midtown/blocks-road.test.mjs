import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';

// lang.js reads the query string on import. No DOM or WebGL context is needed.
globalThis.location = {search: '?lang=zh'};
const {buildCity} = await import('../../src/city.js');

function path(z=7.02) { return {k:1,w:3.6,p:[10,z,96,z]}; }
function lane() { return {k:0,w:8.5,o:1,l:1,c:2,p:[0,0,106,0]}; }
async function street(roads,island=true){
  const scene=new Scene();
  const input={roads,areas:[],trees:[],buildings:[]};
  if(island) input.island={grid:{reserved:()=>false}};
  const {stats}=await buildCity(input,scene);
  const layer=order=>scene.children.find(o=>o.renderOrder===order).geometry.attributes;
  return {layer,stats};
}

test('Only extend paving toward the kerb, without moving the walk line or adding triangles',async()=>{
  const roads=[lane(),path()];
  const before=JSON.stringify(roads);
  const {layer,stats}=await street(roads);
  const {position,aWalk}=layer(-46);
  assert.equal(stats.triangles,4);
  assert.equal(position.getZ(1),4.25);
  assert.ok(Math.abs(position.getZ(0)-8.82)<.001);
  assert.equal(aWalk.count,position.count);
  assert.equal(aWalk.array.byteLength,4*position.count);
  assert.equal(aWalk.getY(3)/16,86);
  assert.equal(JSON.stringify(roads),before);
  const legacy=await street(roads,false);
  assert.ok(Math.abs(legacy.layer(-46).position.getZ(1)-5.22)<.001);
});

test('Preserve zebra crossings, cycle tracks and park paths, including wide ones',async()=>{
  const roads=[{...lane(),bk:'right'}, {...path(),bk:'path'}, {...path(9),parkWalk:true},
    {...path(10),w:2.4}, {...path(),k:2,p:[50,0,50,10]}];
  const {layer}=await street(roads);
  const {aWalk,position}=layer(-46);
  assert.equal(aWalk.count,12);
  for(let i=0;i<aWalk.count;i++) assert.equal(aWalk.getX(i),65535);
  assert.ok(Math.abs(position.getZ(1)-5.22)<.001);
  assert.equal(layer(-45).aMarkB.getW(1),-128-4.25);
  assert.equal(layer(-44).aMarkB.getW(1),2);
});

test('Do not bridge a wide gap or fill an apron at an orthogonal crossing',async()=>{
  const {layer}=await street([lane(),path(10),{...path(),p:[38,7,38,14]},
    {...path(),p:[49,7.02,51,7.02,51.8,8.2]}]);
  const {position}=layer(-46);
  assert.ok(Math.abs(position.getZ(1)-8.2)<.001);
  assert.ok(Math.abs(position.getX(4)-36.2)<.001);
  assert.ok(Math.abs(position.getX(5)-39.8)<.001);
  assert.ok(Math.abs(position.getZ(9)-5.22)<.001);
});

test('leaf drifts follow the real curb of either side, never a bridge or bike path',async()=>{
  const {roadEdge}=await import('../../src/island/kerbs.js');
  const {leafDrift}=await import('../../src/island/autumn.js');
  const road=lane();
  const scatter=(r,z=5.4)=>{
    const list=[];
    leafDrift(roadEdge([r]),21,z,114,(...q)=>list.push(q));
    return list;
  };
  const leaves=scatter(road);
  assert.ok(leaves.length>=16&&leaves.length<=108);
  assert.deepEqual(leaves,scatter(road));
  for(const sign of [-1,1])for(const [x,z] of scatter(road,sign*5.42)){
    assert.ok(Math.abs(x-21)<=6.22);
    assert.ok(z*sign>=3.69&&z*sign<=4.18);
  }
  assert.deepEqual(scatter({...road,k:1,bk:true}),[]);
  assert.deepEqual(scatter({...road,y:[1,1]}),[]);
});
