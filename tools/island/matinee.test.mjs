import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {frontPieces} from '../../src/matinee/facade.js';
import {canProject,ELM,mount,playbills} from '../../src/matinee/plans.js';
import {bills} from '../../src/matinee/billboard.js';

const s={x:0,z:0,yaw:0,u:x=>x,d:(x,z)=>z,along:(x,z)=>({x,z}),id:ELM,kind:'theatre'};
const house={p:[-9,0,9,0,9,-14,-9,-14],h:15,gameShop:s};

test('Signs stay above shop doors and below their own rooflines',()=>{
  for(const [style] of bills.entries()){
    for(const tall of [false,true]){
      const deep=style===0?2.94:style===1||style===3?2.34:1.89,w=style===0?4.92:3.59;
      const q={style,tall,w,deep,s},g=frontPieces(q);
      const {min,max}=g.boundingBox;
      assert.ok(min.y>4.12&&max.y<(tall?9.91:5.948));
      assert.ok(min.z>=-.011&&max.z<=deep+.07&&Math.max(-min.x,max.x)<w+.06);
      const {position,finish,uv}=g.attributes;
      assert.ok(position.count<19500);
      assert.ok(g.index.array.every(k=>k<position.count));
      let plates=0;
      for(let i=0;i<position.count;i++)if(finish.getW(i)===2){
        assert.ok(uv.getY(i)>1-85*(style+1)/512&&uv.getY(i)<1-85*style/512);
        plates++;
      }
      assert.equal(plates,12);
      const field=new SolidField();
      assert.equal(mount(q,field).length,tall?2:1);
      assert.ok(!field.query(0,deep*.5,0,3.9,.32));
      assert.ok(field.query(0,deep*.5,4.35,4.6,.32));
      assert.equal(!!field.query(0,deep*.5,7.1,8,.32),tall);
      assert.ok(!field.query(1.2,deep*.5,7.1,8,.32));
    }
  }
});

test('A blank wall can carry a marquee. A return wall, overhang or tree can rule it out',()=>{
  const fit=(p,h=18,m=0)=>canProject(s,new Colliders([house,{p,h,m}]),4,2,10);
  assert.ok(!fit([3,1,8,1,8,-6,3,-6]));
  assert.ok(!fit([3,-9,3,8,8,8,8,-9]));
  assert.ok(!fit([-15,-8,11,-8,11,18,-15,18]));
  assert.ok(fit([-15,-8,11,-8,11,18,-15,18],18,11));
  assert.ok(fit([-15,-8,11,-8,11,18,-15,18],3.4));
  const signs=(h,trees=[])=>{
    const buildings=[{...house,h}];
    return playbills({buildings,trees},new Colliders(buildings));
  };
  assert.equal(signs(19)[0].style,0);
  assert.equal(signs(19)[0].tall,true);
  assert.equal(signs(8)[0].tall,false);
  assert.equal(signs(5).length,0);
  assert.equal(signs(12,[3,2,9]).length,0);
  assert.equal(signs(12,[3,2,0]).length,1);
});
