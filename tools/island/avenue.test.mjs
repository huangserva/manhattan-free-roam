import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {TREE_SPECIES,treeGeometry} from '../../src/tree-geometry.js';
import {wellGarden,hoop} from '../../src/island/tree-well.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';

test('every leaf fold meets its midrib, rotates out of plane and stays on the twig',()=>{
  for(const k of TREE_SPECIES.keys()){
    for(const geo of Object.values(treeGeometry(k))){
      const {position:p,aAnchor:tip,aSurface:surface,uv}=geo.attributes;
      const v=i=>new Vector3().fromBufferAttribute(p,i);
      let sprays=0;
      for(let i=0;i<p.count;i++){
        if(surface.getX(i)<0)continue;
        assert.equal(uv.getX(i+2),.5);
        assert.equal(uv.getX(i+3),.5);
        const a=new Vector3().fromBufferAttribute(tip,i);
        for(let j=1;j<6;j++)assert.deepEqual(new Vector3().fromBufferAttribute(tip,i+j),a);
        assert.ok(v(i+2).lerp(v(i+3),.155).distanceTo(a)<.00001);
        const up=v(i+3).sub(v(i+2));
        const left=v(i).sub(v(i+2)),right=v(i+4).sub(v(i+2));
        const bend=left.cross(up).angleTo(up.clone().cross(right));
        assert.ok(bend>.21&&bend<1.1);
        sprays++;i+=5;
      }
      assert.ok(sprays>0);
    }
  }
});

test('different plantings and rail profiles always stay inside the walking collider',()=>{
  const g=new BlockBatch(),types=new Set(),plants=new Set();
  for(let key=0;key<1536;key++){
    const height=.46+((key>>>4)%3)*.045;
    g.reset();
    plants.add(wellGarden(g,key,height));
    const first=g.count;
    hoop(g,key,height,.672,0x222222,0x4a4a49);
    types.add(g.count-first);
    for(let j=0;j<g.count*3;j+=3){
      const y=g.p[j+1],limit=j<first*3?.663:.696;
      assert.ok(y>.017&&y<height+.055);
      assert.ok(Math.abs(g.p[j])<limit&&Math.abs(g.p[j+2])<limit);
    }
  }
  assert.ok(plants.size>=5&&plants.has(0));
  assert.equal(types.size,3);
});
