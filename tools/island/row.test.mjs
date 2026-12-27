import assert from 'node:assert/strict';
import {test} from 'node:test';
import {preparePorches,isRowHome} from '../../src/island/porches.js';
import {houseKey,housePaint,firstBay,frontsOn} from '../../src/island/stonework.js';
import {wallFace} from '../../src/island/passage.js';

test('alternate households keep one palette from the plinth up and a different neighbouring sash',()=>{
  for(let osm=1;osm<400;osm++){
    const b={osm},paints=new Set();
    assert.equal(houseKey(b),houseKey(b,0));
    for(let unit=0;unit<12;unit++){
      const paint=housePaint(b,unit);
      assert.equal(paint,housePaint({osm},unit));
      assert.equal(paint.length,6);
      paints.add(paint[0]);
      const style=(houseKey(b,unit)>>>8)&3;
      assert.notEqual(style,(houseKey(b,unit+1)>>>8)&3);
    }
    assert.equal(paints.size,12);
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
    const {position,aColor,aUv}=mesh.geometry.attributes;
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
        const offset=(v+j)*3;
        assert.deepEqual([...aColor.array.slice(offset,offset+3)],[color>>16,(color>>8)&255,color&255]);
      }
    }
    assert.equal(walls.size,count);
    mesh.geometry.dispose();
  }
});
