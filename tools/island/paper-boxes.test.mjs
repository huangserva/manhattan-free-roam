import assert from 'node:assert/strict';
import {test} from 'node:test';
import {atPaperBox,pages,newsBoxes,fitsNewsBoxes} from '../../src/island/paper-boxes.js';

test('metal, foot plates and handles stay in the old four-box collision envelope',()=>{
  const box=[];
  newsBoxes({box:(x,y,z,w,h,d)=>box.push([x-w/2,y,z-d/2,x+w/2,y+h,z+d/2])});
  const limits=[-1.01,0,-.2,1.01,1.04,.22];
  limits.forEach((n,i)=>{
    const fn=i<3?Math.min:Math.max;
    assert.ok(Math.abs(fn(...box.map(d=>d[i]))-n)<1e-8);
  });
  assert.equal(box.filter(b=>!b[1]).length,4);
  const {positions,indices,uv}=pages();
  assert.equal(indices.length,48);
  for(let side=0;side<2;side++)for(let title=0;title<4;title++){
    const i=(side*4+title)*4;
    const x=positions[i*3],z=positions[i*3+2];
    for(let u=0;u<4;u++){
      assert.equal(Math.floor(4*uv[(i+u)*2]),title);
      assert.equal(positions[(i+u)*3+2],z);
    }
    // The drawing faces outward and cannot intersect painted steel.
    assert.ok((positions[(i+1)*3]-x)*z>0);
    const min=Math.min(x,positions[(i+1)*3]),max=Math.max(x,positions[(i+1)*3]);
    for(const [l,b,back,r,t,front] of box){
      if(max<=l||min>=r||b>=positions[i*3+7]||t<=positions[i*3+1])continue;
      assert.ok(side?z<back:z>front);
    }
  }
});

test('a stone wall at the centre or either end excludes the whole bank',()=>{
  for(const a of [.3,1.4,2.6]){
    const ux=Math.cos(a),uz=Math.sin(a);
    const fits=(u,v)=>fitsNewsBoxes({query(x,z,lo,hi,r){
      assert.ok(lo<.02&&hi>=1.04);
      return Math.hypot(x-u*ux+v*uz,z-u*uz-v*ux)<r;
    }},0,0,ux,uz);
    for(const u of [-1.01,-.86,0,.36,.78,1.01])for(const v of [-.2,.01,.22])assert.equal(fits(u,v),false);
    assert.equal(fits(1.32,.1),true);
  }
});

test('the bell can read a rack from both sides, never from beyond a wall or at speed',()=>{
  const p={pos:{x:0,y:1.7,z:3},cycling:true,yaw:0};
  const c={orbit:0,speed:0},r=[{x:0,z:0,ux:1,uz:0}];
  const look=(v=true)=>atPaperBox(p,c,r,()=>v);
  assert.equal(look(),true);
  assert.equal(look(false),false);
  p.pos.z=-3;assert.equal(look(),false);
  c.orbit=Math.PI;assert.equal(look(),true);
  c.speed=1.25;assert.equal(look(),false);
  c.speed=-1;assert.equal(look(),false);
  c.speed=0;p.pos.z=-5;assert.equal(look(),false);
  p.pos.z=0;p.pos.x=-2;c.orbit=Math.PI/2;assert.equal(look(),false);
  p.pos.z=2;p.pos.x=0;c.orbit=0;p.cycling=false;assert.equal(look(),false);
});
