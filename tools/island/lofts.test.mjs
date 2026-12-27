import assert from 'node:assert/strict';
import {test} from 'node:test';
import {boroughs} from '../../src/island/boroughs.js';
import {loftPaint,loftLevels,loftBay,orderOf,apertures} from '../../src/island/lofts.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';

const site=(region,osm)=>{
  const {x,z}=boroughs.find(v=>v.id===region);
  return {p:[x,z,x+22,z,x+22,z+10,x,z+10],osm,s:71,h:25.3,st:osm%2,c:0x7a5953};
};

test('lofts preserve private homes, monuments, plant rooms and tower materials',()=>{
  const b=site('soho',721);
  assert.ok(orderOf(b,false)>0);
  assert.equal(orderOf(b,true),0);
  for(const data of [{g:1},{nr:1},{m:.03},{civic:1},{ts:true},{lm:0},{st:2},{cr:1},{h:8},{h:94}]){
    assert.equal(orderOf({...b,...data},false),0);
  }
  for(const region of ['soho','tribeca','flatiron','chelsea','harlem']){
    const seen=new Set();
    for(let i=1;i<=75;i++){
      const lot=site(region,i);
      const family=orderOf(lot,false);
      assert.equal(family,orderOf({...lot,gameShop:{}},false,region));
      if(family)seen.add(loftPaint(lot,family));
    }
    assert.ok(seen.size>=4);
  }
});

test('both high bits of the packed building code leave all pre-existing flags untouched',async t=>{
  const location=globalThis.location;
  globalThis.location={search:'?lang=zh'};
  t.after(()=>{if(location)globalThis.location=location;else delete globalThis.location;});
  const {buildingsMesh}=await import('../../src/city.js');
  const kinds=new Set();
  for(const region of ['soho','tribeca','flatiron'])for(let i=1;i<=30;i++){
    const b=site(region,i),kind=orderOf(b,false);
    kinds.add(kind);
    for(const primary of [false,true]){
      const {geometry}=buildingsMesh([b],undefined,primary);
      const {aInfo,aColor}=geometry.attributes;
      for(let k=0;k<aInfo.count;k++){
        assert.equal(Math.round(aInfo.getW(k)*255),b.st+64*(primary?kind:0));
      }
      const c=primary&&kind?loftPaint(b,kind):b.c;
      assert.equal((aColor.array[0]<<16)+(aColor.array[1]<<8)+aColor.array[2],c);
      geometry.dispose();
    }
  }
  assert.deepEqual([...kinds].sort(),[0,1,2,3]);
});

test('all near ironwork stays above a 4.16 m playable storefront and inside the outer bay',()=>{
  for(const style of [1,2,3])for(const st of [0,1])for(const bay of [1.96,2.248,2.95,3.85])for(const span of [1,3,6]){
    const b=site('soho',1350+st);
    const [jamb,sill,lintel]=apertures[style],wf=(1-2*jamb)*bay,fh=st?3:3.3;
    const g=new BlockBatch(),B={g,stats:{}};
    const width=span*bay,top=4.3+4*fh+.57;
    const angle=.807;
    g.frame(13,211,Math.cos(angle),Math.sin(angle));
    const f=loftLevels(B,b,style,width,4.3,fh,4,top);
    for(let j=0;j<span;j++)for(let k=0;k<4;k++){
      loftBay(f,(j+.5)*bay-width*.5,bay,wf,4.3+(k+sill)*fh,4.3+(k+lintel)*fh,k,j===0,j+1===span);
    }
    assert.equal(B.stats.lofts,1);
    for(let j=0;j<3*g.count;j+=3){
      const u=(g.p[j]-13)*g.a+(g.p[j+2]-211)*g.b;
      const d=(g.p[j+2]-211)*g.a-(g.p[j]-13)*g.b;
      assert.ok(Math.abs(u)<=width/2+.0001);
      assert.ok(d>=-.0001&&d<=.362);
      assert.ok(g.p[j+1]>4.16&&g.p[j+1]<top);
      assert.ok(Number.isFinite(g.p[j])&&Number.isFinite(g.p[j+2]));
    }
  }
});
