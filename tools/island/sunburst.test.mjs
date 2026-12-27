import test from 'node:test';
import assert from 'node:assert/strict';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {sunburst,houseKey} from '../../src/island/stonework.js';
import {dressWindow} from '../../src/island/window-dress.js';

test('fanlights stay above the sash and within the existing window envelope at both heights',()=>{
  for(const upper of [false,true])for(const w of [1.028,1.2,1.41,1.525,1.87]){
    for(const yaw of [0,-.187,1.4,Math.PI*1.22]){
      const g=new BlockBatch(),stats={},a=Math.cos(yaw),b=Math.sin(yaw);
      g.frame(1704,-3166,a,b);
      sunburst({g,stats},.5,3.656,w,0xc2b8ae,0x131315,38,upper);
      assert.equal(stats[upper?'archedSashes':'archedParlours'],1);
      let cap=0,panes=0,reach=0,stone=0;
      for(let j=0;j<g.count*3;j+=3){
        const X=g.p[j]-1704,Z=g.p[j+2]+3166;
        const x=X*a+Z*b-.5,y=g.p[j+1]-3.656,z=-X*b+Z*a;
        const n=g.n;
        assert.ok(Math.hypot(n[j],n[j+1],n[j+2])>125);
        assert.ok(Math.abs(x)<w/2+.20);
        assert.ok(y>-.054&&y<.47);
        assert.ok(z>.002&&z<=(upper?.206:.282));
        const kind=g.attrib[j+2];
        if(kind===2){
          panes++;
          assert.ok(y>-.001&&z<(upper?.033:.082));
        }
        if(kind===15)stone++;
        cap=Math.max(cap,y);
        reach=Math.max(reach,z);
      }
      assert.equal(panes,36);
      assert.ok(stone>=36&&cap>.365&&reach>(upper?.204:.28));
    }
  }
});

test('an occupied fire stair and a low cornice suppress the transom',()=>{
  let b={st:0,osm:1};
  const unit=1;
  while((houseKey(b,unit)>>>12)%10!==9)b.osm++;
  function fit(k,top,stairs,residence=true){
    const g=new BlockBatch(),B={g,stats:{units:0}};
    return !!dressWindow(B,b,unit,1,k,0,1.32,3.2,5.1+3*k,7.1+3*k,top,residence,stairs);
  }
  assert.equal(fit(0,12,false),true);
  assert.equal(fit(0,12,true),false);
  assert.equal(fit(0,7.95,false),false);
  assert.equal(fit(2,18,false),false);
  assert.equal(fit(0,12,false,false),false);
});
