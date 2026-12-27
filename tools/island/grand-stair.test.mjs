import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {raisedFlight,townhouseRails,tread,riser,capWidth,porch,podium} from '../../src/island/grand-stair.js';

test('width and landing are conditional on free ground for the entire assembly',()=>{
  const yes=()=>true;
  assert.equal(raisedFlight(3,5,3,0,yes),undefined);
  assert.equal(raisedFlight(4,5,2.4,0,yes),undefined);
  assert.equal(raisedFlight(5,2,3,0,()=>false),undefined);
  assert.equal(raisedFlight(6,1,3,0,yes),undefined);
  const fits=raisedFlight(5,2.99,3,1<<13,yes);
  assert.equal(fits.n,6);
  assert.equal(fits.run,podium+5*tread);
  const limited=raisedFlight(5,2.99,3,1<<13,(w,d,h)=>d<2&&h<2.2);
  assert.equal(limited.n,6);
  assert.equal(limited.run,porch+5*tread);
  const denied=raisedFlight(5,2.99,3,1<<13,w=>w<2.33);
  assert.equal(denied,undefined);
});

test('every carved newel, baluster and cap stays inside its collision strip',()=>{
  const g=new BlockBatch();
  let designs=0;
  for(let order=0;order<8;order++){
    for(const count of [4,5,6,7,8]){
      const f=raisedFlight(count,2.996,2.864,order<<13,()=>true);
      assert.ok(f&&f.n>=count&&f.n<=8);
      assert.ok(f.width-2*capWidth>1.46);
      const barriers=[];
      const B={g,solid:(...args)=>barriers.push(args),stats:{rails:0}};
      g.reset();
      const x=-1.243;
      townhouseRails(B,x,f.width,f.n,f.run,0x947365,0xc9ac94,0x223133,order);
      assert.equal(barriers.length,2);assert.equal(B.stats.rails,2);
      assert.ok(g.count>240);
      for(const [name,u,y,d,w,h,l] of barriers){
        assert.equal(name,'stoop handrail');assert.equal(y,0);
        assert.equal(w,capWidth);assert.equal(l,f.run);assert.equal(d,f.run/2);
        assert.ok(Math.abs(Math.abs(u-x)+w/2-f.width/2)<1e-5);
        assert.ok(h>f.n*riser+.832);
      }
      for(let i=0;i<3*g.count;i+=3){
        const [X,Y,Z]=g.p.subarray(i,i+3);
        const [,u,y,d,w,h,l]=barriers[Number(X>x)];
        assert.ok(Math.abs(X-u)<=w/2+.0001&&Math.abs(Z-d)<=l/2+.0001&&Y>=y-.0001&&Y<=y+h+.0001,
          'rail '+order+' tower '+[X,Y,Z]);
        assert.ok(Math.abs(Math.hypot(...g.n.subarray(i,i+3))-127)<1.5);
      }
      // The first quad is the sloping coping; the two rake faces point
      // away from one another and reach the same floor.
      assert.ok(g.n[1]>0);
      assert.equal(g.n[12],-127);
      assert.equal(g.n[24],127);
      for(const j of [6,7,10,11])assert.ok(Math.abs(g.p[3*j+1])<.0001);
      designs++;
    }
  }
  assert.equal(designs,40);
});
