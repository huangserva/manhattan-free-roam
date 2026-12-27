import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {boxwood} from '../../src/island/boxwood.js';

test('foliage and brass surrounds stay inside both existing planter solids',()=>{
  const g=new BlockBatch();
  for(const piece of ['planter','pairedPlanter'])for(let i=0;i<54;i++){
    const angle=.281*i,ux=Math.cos(angle),uz=Math.sin(angle);
    const x=-1657.3+i*31.2,z=2325.9-2.001*i;
    const paired=piece==='pairedPlanter',k=paired ? .545 : 1;
    g.reset();g.frame(1,2,.8,.6);
    boxwood(g,{piece,x,z,ux,uz});
    assert.deepEqual([g.x,g.z,g.a,g.b],[1,2,.8,.6]);
    let foliage=0;
    for(let j=0;j<g.count*3;j+=3){
      const X=g.p[j]-x,Z=g.p[j+2]-z;
      const u=X*ux+Z*uz,v=Z*ux-X*uz;
      const a=paired?Math.abs(Math.abs(u)-.324):Math.abs(u);
      assert.ok(Math.max(a,Math.abs(v))<=.55*k+.0003);
      assert.ok(g.p[j+1]>=0&&g.p[j+1]<=1.8*k+.0001);
      const id=g.attrib[j+2];
      if(id>=108&&id<=111)foliage++;
    }
    assert.equal(foliage,4*36*(paired?2:1));
  }
});
