import assert from 'node:assert/strict';
import {test} from 'node:test';
import {preparePorches,isRowHome} from '../../src/island/porches.js';
import {muted,houseKey,housePaint,houseSurface,wallOffset,firstBay,frontsOn} from '../../src/island/stonework.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {surround} from '../../src/island/window-dress.js';
import {friezeClearance} from '../../src/island/row-levels.js';
import {wallFace} from '../../src/island/passage.js';

test('alternate households keep one palette from the plinth up and a different neighbouring sash',()=>{
  for(let osm=1;osm<400;osm++){
    const b={osm},paints=new Set();
    assert.equal(houseKey(b),houseKey(b,0));
    for(let unit=0;unit<24;unit++){
      const paint=housePaint(b,unit);
      assert.equal(paint,housePaint({osm},unit));
      assert.equal(paint.length,6);
      paints.add(paint[0]);
      const style=(houseKey(b,unit)>>>8)&3;
      assert.notEqual(style,(houseKey(b,unit+1)>>>8)&3);
    }
    assert.equal(paints.size,24);
  }
});

test('an uneven run of bays keeps its axes across both windings, and each entrance keeps its own wall',async t=>{
  const location=globalThis.location;
  globalThis.location={search:'?lang=zh'};
  t.after(()=>{if(location)globalThis.location=location;else delete globalThis.location;});
  const {buildingsMesh}=await import('../../src/city.js');
  for(const reverse of [false,true])for(const length of [8.5,14.5,20.2,26.36,31.8]){
    const p=reverse?[0,0,0,-10,length,-10,length,0]:[0,0,length,0,length,-10,0,-10];
    const b={osm:500978992,s:184,st:0,h:14.6,home:1,p};
    const roads=[{k:0,c:2,w:6,n:'Perry Street',p:[-2,7,length+1,7]}];
    preparePorches({roads,buildings:[b]});
    assert.ok(isRowHome(b));
    const mesh=buildingsMesh([b]);
    const {position,aColor,aUv,aInfo}=mesh.geometry.attributes;
    const count=frontsOn(length),n=Math.round(length/(3.2*(.9+.2*((.184*7.3)%1))));
    const walls=new Set();
    for(let k=0;k<count;k++){
      const start=firstBay(k,count,n),end=firstBay(k+1,count,n);
      const x=length*(start+end)/2/n;
      const wall=wallFace(mesh,{x,z:0,c:1,s:0,w:1.332});
      assert.ok(wall);walls.add(wall.id);
      const v=wall.id;
      assert.equal(aUv.getX(v),n-end);assert.equal(aUv.getX(v+1),n-start);
      assert.ok(Math.abs(position.getX(v)-end*length/n)<.00001);
      assert.ok(Math.abs(position.getX(v+1)-start*length/n)<.00001);
      const color=housePaint(b,k)[0];
      for(let j=0;j<4;j++){
        const code=aInfo.array[(v+j)*4+3];
        assert.equal(code&63,32);
        assert.equal(code>>6,houseSurface(color));
        const offset=(v+j)*3;
        assert.deepEqual([...aColor.array.slice(offset,offset+3)],[color>>16,(color>>8)&255,color&255]);
      }
    }
    assert.equal(walls.size,count);
    mesh.geometry.dispose();
  }
});

test('the four masonry surfaces keep both local coordinates through the porch batch',()=>{
  const g=new BlockBatch(),seen=new Set();
  for(let i=0;i<24;i++){
    const [wall]=housePaint({osm:313},i),kind=houseSurface(wall);
    seen.add(kind);
    const a=g.count;
    g.face(0,1,.039,7.14,2,wall,16,wallOffset(wall));
    for(const [j,u,v] of [[0,0,0],[1,1,0],[2,1,1],[3,0,1]]){
      const [x,y,z]=g.attrib.subarray((a+j)*3,(a+j)*3+3);
      assert.equal(z,16);
      assert.equal(Math.floor(.5*x+.1),kind);
      assert.equal(x-2*kind,u);
      assert.equal(y,v);
    }
  }
  assert.deepEqual([...seen].sort(),[0,1,2,3]);
  g.face(0,0,0,1,1,0,15);
  assert.deepEqual([...g.attrib.subarray((g.count-4)*3,g.count*3)],[0,0,15,1,0,15,1,1,15,0,1,15]);
});

test('a lit stone bevel cannot wrap a channel into a complementary colour',()=>{
  assert.equal(muted(0xf8efd9,1.084),0xffffeb);
  assert.equal(muted(0xffffff,1.5),0xffffff);
  assert.equal(muted(0x484440,.5),0x242220);
  for(let i=0;i<24;i++){
    const [,trim]=housePaint({osm:313},i);
    const lip=muted(trim,1.084);
    for(const k of [0,8,16])assert(((lip>>k)&255)>=((trim>>k)&255));
  }
});

test('carved window surrounds fit the head clearance, exposed edge and paired shutters',()=>{
  const g=new BlockBatch();
  let raised=0;
  for(const [bay,w] of [[2.372,1.04],[3.422,1.56],[1.76,1.22]]){
    for(let kind=0;kind<4;kind++)for(let f=0;f<10;f++)for(let k=0;k<5;k++){
      for(const spare of [.18,.417]){
        g.reset();
        const top=12+friezeClearance+spare;
        surround(g,0,w,bay,10,12,top,0xfdebc7,kind,f,k,0x21100);
        if(spare<.3||f===2||f===6||bay-w<.61)assert.equal(g.count,0);
        if(g.count)raised++;
        for(let j=0;j<g.count;j++){
          const [x,y,z]=g.p.subarray(j*3,j*3+3);
          assert.ok(y<top-friezeClearance&&z>0&&z<.28&&Math.abs(x)<bay*.5);
          assert.ok(y<10.01||y>11.99||Math.abs(x)>.5*w);
          assert(Math.hypot(...g.n.subarray(j*3,j*3+3))>125);
        }
      }
    }
  }
  assert(raised>100);
});

test('the Perry Street paper round keeps the colours of the original doors',()=>{
  const original=[0x29443c,0x342420,0x162f36,0x782f24,0x181d25,0x473127,0x214444,0x283a58,0x29444e,0x3f2421,0x2a4e48,0x752e2b];
  for(const osm of [500978792,500978972,500948472,500979030,500978800,500978992]){
    const key=houseKey({osm});
    for(let i=0;i<24;i++){
      const before=(key+i*((key>>>10)&1?7:5))%12;
      assert.equal(housePaint({osm},i)[3],original[before]);
    }
  }
  assert.equal(housePaint({osm:500978792})[3],0x752e2b);
});
