import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {gardenPlan,buildGardenRoom} from '../../src/island/garden-room.js';

const facade=()=>{
  const g=new BlockBatch(),walls=[];
  g.frame(128.22,-604.44,Math.cos(1.1),Math.sin(1.1));
  return {g,walls,solid:(...v)=>walls.push(v),stats:{}};
};
const palette=[0x884231,0xebd5c1,0xdec7ac,0x664540,0x805040,0x222222];
const always=()=>true;

test('projecting rooms leave the steps clear on either side, and yield to entrances and trees',()=>{
  const B=facade(),{g}=B;
  const seen=new Set();
  for(const side of [-1,1])for(let i=0;i<90;i++){
    const slots=i%4+2,bay=2.31+i%7*.17,room=.871+i%6*.29;
    const plan=n=>gardenPlan(B,i,slots,bay,side,room,n);
    assert.equal(plan(()=>false),null);
    const a=plan(always);
    if(!a)continue;
    seen.add(side*a.span);
    assert.ok(a.length+(a.bloom ? .47 : .249)<=room);
    assert.ok(Math.abs(a.u)+a.w/2<slots*bay/2-.174);
    assert.ok(Math.abs(a.u-side*(slots-1)*bay/2)-a.w/2>1.3);
    assert.equal(plan((x,w,d,h)=>h<3.9),null);
    const noFlowers=plan((x,w,d,h)=>h>2);
    assert.ok(noFlowers&&!noFlowers.bloom);
    B.streetTrees=[[g.x+g.a*a.u-g.b*a.length,g.z+g.b*a.u+g.a*a.length]];
    assert.equal(plan(always),null);
    B.streetTrees=[];
    assert.deepEqual(plan(always),a);
  }
  assert.equal(seen.size,4);
  assert.equal(gardenPlan(B,7,2,2.01,1,1.4,always),null);
  assert.equal(gardenPlan(B,7,3,2.81,-1,.85,always),null);
});

test('both returns face outwards, respect the collision envelope and restore the wall frame',()=>{
  const directions=new Set();
  for(let i=0;i<44;i++){
    const B=facade(),{g}=B,side=i%2?1:-1;
    const a=gardenPlan(B,i,3,2.517,side,2.21,always);
    if(!a)continue;
    const {x,z,a:ux,b:uz}=g;
    const windows=[];
    buildGardenRoom(B,a,palette,1.382,(u,base)=>{
      windows.push(u);
      assert.ok(base>0&&base<.55);
      assert.ok(Math.abs(g.x-x+uz*a.length)<1e-6&&Math.abs(g.z-z-ux*a.length)<1e-6);
    },!!(i&4));
    assert.deepEqual([g.x,g.z,g.a,g.b],[x,z,ux,uz]);
    assert.equal(windows.length,a.span);
    assert.ok(Math.abs(windows.reduce((s,u)=>s+u,0)/a.span-a.u)<1e-7);
    assert.equal(B.walls.length,1);
    const [name,cx,cy,cz,w,h,d]=B.walls[0];
    assert.equal(name,'garden room');
    assert.equal(cy,0);
    assert.ok(h<=3.87,'allow space under the balcony brackets');
    for(let j=0;j<g.count*3;j+=3){
      const X=g.p[j]-x,Z=g.p[j+2]-z,id=g.attrib[j+2];
      const u=X*ux+Z*uz,v=Z*ux-X*uz,y=g.p[j+1];
      assert.ok(Number.isFinite(u+v+y));
      assert.ok(y>=-.001&&y<=h+.001);
      if(id>=108&&id<=111)continue; // trailing foliage
      assert.ok(Math.abs(u-cx)<=w*.5+.001);
      assert.ok(Math.abs(v-cz)<=d*.5+.001);
      if(id===11){
        const nx=g.n[j],nz=g.n[j+2];
        assert.ok((nx*ux+nz*uz)*side>125);
        directions.add(side);
      }
    }
  }
  assert.equal(directions.size,2);
});
