import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {openColumn,oriel} from '../../src/island/oriel.js';

function edge(tree=[],gap=4){
  const g=new BlockBatch(),volumes=[];
  return {g,stats:{},streetTrees:tree,volumes,clear:()=>true,street:()=>({gap}),solid:(...a)=>volumes.push(a)};
}
function draw(b,seed=23,top=14){
  return oriel(b,{s:seed},0,1.37,3.13,4.3,3.3,.2,.8,top,2,seed);
}

test('one or two tiers of glazing, framing and cills are contained by one overhead solid',()=>{
  const counts=new Set();
  for(let seed=0;seed<=130;seed++){
    const b=edge(),{g,volumes}=b;
    const stories=draw(b,seed);
    counts.add(stories);
    assert.equal(volumes.length,1);
    const [name,x,y,z,w,h,d]=volumes[0];
    assert.equal(name,'oriel window');
    assert.ok(y>4.3);
    const panes=[];
    let underside=false;
    for(let i=0;i<g.count;i++){
      const j=3*i,X=g.p[j],Y=g.p[j+1],Z=g.p[j+2];
      assert.ok(Math.abs(X-x)<=w*.5+.00001&&Y>=y-.00001&&Y<=y+h+.00001&&Math.abs(Z-z)<=d*.5+.00001);
      if(i%4)continue;
      if(g.attrib[j+2]===11)panes.push([Y,...g.rgb.slice(j,j+3)]);
      if(g.n[j+1]<-125&&g.p[j+11]-Z>.4)underside=true;
    }
    assert.ok(underside);
    assert.equal(panes.length,stories*3);
    for(const row of panes)assert.equal(panes.filter(q=>q.every((v,i)=>v===row[i])).length,3);
  }
  assert.deepEqual([...counts].sort(),[1,2]);
});
test('blocked setbacks and low parapets leave the original windows intact',()=>{
  for(const b of [edge([],0),edge()]){
    if(b.street().gap>0)b.clear=(u,d)=>!(u<-.33&&d>.211);
    assert.equal(draw(b),0);
    assert.equal(b.g.count,0);
    assert.equal(b.volumes.length,0);
  }
  const empty=edge();assert.equal(draw(empty,23,7.72),0);
  assert.equal(empty.g.count,0);
  const one=edge();assert.equal(draw(one,0,8.5),1);
});
test('a rotating street frame moves or omits the projection in the canopy of a very close tree',()=>{
  const b=edge();
  b.g.frame(9,-2,0,1);
  const choice=()=>openColumn(b,0,5,8,3,19.5);
  assert.equal(choice(),5);
  b.streetTrees=[[6.65,-5]];
  assert.equal(choice(),7);
  b.streetTrees=[[7.7,-5]];
  assert.equal(choice(),-1);
  b.streetTrees=[[15,-5]];
  assert.equal(choice(),5);
});
