import {test} from 'node:test';
import assert from 'node:assert/strict';
import {castHydrant,letterBox,slattedBench,kerbTrim} from '../../src/island/kerb-craft.js';
import {Parts} from '../../src/island/street-part.js';
import {counterPages,newCounter,atlasHeight} from '../../src/island/news-counter.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {smallCover} from '../../src/neighbours/covers.js';

const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' expected '+b);
function extents(p){
  const r=[];
  for(let k=0;k<3;k++){
    const a=p.filter((_,j)=>j%3===k);
    r.push(Math.min(...a),Math.max(...a));
  }
  return r;
}
const fixtures=[
  ['bench',slattedBench,[-.85,.85,0,.92,-.265,.25],245],
  ['mailbox',letterBox,[-.28,.28,0,1.25,-.25,.275],247],
  ['hydrant',castHydrant,[-.2,.2,0,.8,-.17,.21]]
];
for(const [piece,build,bounds,finish] of fixtures){
  test('collision profile, normal lengths and close fittings of the '+piece,()=>{
    const flat=build(new Parts());
    assert.equal(flat.pos.length,flat.nor.length);
    assert.equal(flat.pos.length,flat.col.length);
    extents(flat.pos).forEach((v,i)=>close(v,bounds[i]));
    for(let j=0;j<flat.nor.length;j+=3)close(Math.hypot(...flat.nor.slice(j,j+3)),1);
    const g=new BlockBatch();
    // Recover pavement coordinates from both ends of a tilted street.
    for(const a of [.338,Math.PI,-2.635]){
      const x=3100,z=-6942,ux=Math.cos(a),uz=Math.sin(a);
      g.reset();g.frame(166,387,0,-1);
      kerbTrim(g,{piece,x,z,ux,uz});
      assert.deepEqual([g.x,g.z,g.a,g.b],[166,387,0,-1]);
      assert.ok(g.count>50&&g.count<1400);
      const marks=new Set();
      for(let i=0;i<g.count*3;i+=3){
        const X=g.p[i]-x,Z=g.p[i+2]-z;
        const uvw=[ux*X+uz*Z,g.p[i+1],ux*Z-uz*X];
        for(let j=0;j<3;j++)assert.ok(uvw[j]>=bounds[j*2]-.012&&uvw[j]<=bounds[j*2+1]+.012,
          [piece,i,'outside',uvw]);
        close(Math.hypot(...g.n.subarray(i,i+3)),127,1.1);
        marks.add(g.attrib[i+2]);
      }
      if(finish)assert.ok(marks.has(finish)&&marks.has(246));
    }
  });
}
test('newsstand keeps the canopy outline with three lamps rather than a luminous front',()=>{
  const flat=newCounter(new Parts());
  extents(flat.pos).forEach((v,i)=>close(v,[-1.75,1.75,0,2.6,-.95,1.45][i]));
  assert.equal(flat.lpos.length,3*36);
  assert.ok(flat.lpos.filter((_,i)=>i%3===1).every(y=>y>2.39));
  for(let i=0;i<flat.pos.length;i+=3){
    const [x,y,z]=flat.pos.slice(i,i+3);
    if(y>1.13&&y<2.17&&z>-.371)assert.ok(Math.abs(x)>.407);
  }
});
test('front, sides and rear have readable, non-mirrored pages with separate covers',()=>{
  const {positions:p,indices,uv}=counterPages();
  assert.equal(p.length/3,uv.length/2);
  assert.equal(indices.length,p.length/2);
  assert.ok(uv.every(a=>a>0&&a<1));
  const titles=[];
  for(let i=0;i<p.length;i+=12){
    const face=p[i+2]*(p[i+3]-p[i])-p[i]*(p[i+5]-p[i+2]);
    assert.ok(face>0);
    const j=i/3*2;
    assert.ok(uv[j]<uv[j+2]&&uv[j+1]<uv[j+5]);
    const x=Math.round(1024*uv[j]),y=Math.round((1-uv[j+5])*atlasHeight);
    if(y>=480)titles.push([x,y]);
  }
  assert.deepEqual(titles,Array.from({length:16},(_,i)=>smallCover(i).slice(0,2)));
});
