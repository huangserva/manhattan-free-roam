import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Colliders} from '../../src/collide.js';
import {streetClearance} from '../../src/tree-clearance.js';
import {treeGeometry,TREE_SPECIES} from '../../src/tree-geometry.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {tradeSign} from '../../src/island/hanging-signs.js';

function storefront(trees=[],gap=4){
  const g=new BlockBatch(),plates=[];
  return {
    g,plates,streetTrees:trees,street:()=>({gap}),
    stats:{},clear:()=>true,solid:(...a)=>plates.push(a)
  };
}
test('each shop has two legible enamel faces with outward winding on one collision volume',()=>{
  for(let k=0;k<8;k++){
    const B=storefront(),{g,plates}=B;
    assert.ok(tradeSign(B,9,3.18,k,0,4));
    assert.equal(plates.length,1);
    const [,x,y,z,w,h,d]=plates[0];
    assert.ok(y>2.65);
    const normals=new Set();
    for(let i=0;i<g.count*3;i+=3){
      if(g.attrib[i+2]===230+k)normals.add(g.n[i]);
      assert.ok(Math.abs(g.p[i]-x)<=w*.5+.001);
      assert.ok(g.p[i+1]>=y-.001&&g.p[i+1]<=y+h+.001);
      assert.ok(Math.abs(g.p[i+2]-z)<=d*.5+.001);
    }
    assert.deepEqual(normals,new Set([-127,127]));
  }
});
test('brackets prefer a clear view and give way to corners, vehicles and trees on either end',()=>{
  const left=[-4.28,1],right=[4.28,1];
  const add=b=>tradeSign(b,9,3.18,6,0,4);
  const a=storefront([left]);
  assert.ok(add(a));assert.ok(a.plates[0][1]>0);
  const b=storefront([right]);
  assert.ok(add(b));assert.ok(b.plates[0][1]<0);
  const obstacle=storefront();
  obstacle.clear=()=>false;
  for(const store of [storefront([left,right]),storefront([], .64),obstacle]){
    assert.ok(!add(store));assert.equal(store.g.count,0);assert.equal(store.plates.length,0);
  }
});
test('street crown allowance covers the actual maximum horizontal reach of all five species',()=>{
  for(const [i,s] of TREE_SPECIES.entries()){
    let r=0;
    for(const geo of Object.values(treeGeometry(i))){
      const p=geo.attributes.position;
      for(let j=0;j<p.count;j++)r=Math.max(r,Math.hypot(p.getX(j),p.getZ(j)));
    }
    assert.ok(r<.65*s.height,s.id);
  }
});
test('street trees can spread into the lane only until the other facade or an intersecting wall',()=>{
  const wall=(x,z,X,Z)=>({h:14,p:[x,z,X,z,X,Z,x,Z]});
  const row=wall(-19,-13,19,-2);
  const crown=(...houses)=>streetClearance(new Colliders([row,...houses]),0,0,10);
  assert.ok(crown()[3]>2.6);
  assert.equal(crown(wall(-12,6,19,22))[3],0);
  assert.ok(Math.abs(crown(wall(-12,8,19,22))[3]-1.08)<.001);
  assert.equal(crown(wall(4,-12,8,12))[3],0);
  assert.equal(streetClearance(new Colliders([]),0,0,10),null);
});
