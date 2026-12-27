import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,MeshBasicMaterial,Vector3,Vector4} from 'three';
import {SolidField} from '../../src/contacts.js';
import {iconSites} from '../../src/island/icons-sites.js';
import {Kit,worldPoint} from '../../src/island/icons-kit.js';
import {federal} from '../../src/island/federal-hall.js';
import {glances} from '../../src/neighbours/glance.js';
import {booth,boothContacts,inSquare,reel} from '../../src/neighbours/lantern.js';
import {aperture,lightTable,stand} from '../../src/neighbours/lantern-beam.js';
import {operator,projector,winding} from '../../src/neighbours/lantern-cart.js';
import {runningTime,act,curtain} from '../../src/neighbours/lantern-art.js';
import {lightsAt,rockets} from '../../src/neighbours/lantern-stars.js';
import {guest} from './bind-rig.mjs';
import {freeProps} from '../../src/neighbours/props.js';

const hall=iconSites.find(s=>s.id==='federal');
const spot=booth(hall);

test('the bell starts one reel and can cue new flares without resetting the clock',()=>{
  for(const hz of [20,24,30,60]){
    const r=reel(),sounds=[],steps=[],shots=Array.from({length:8},()=>new Vector4());
    assert.equal(r.t,-1);
    assert.ok(r.ring());
    assert.equal(r.ring(),false);
    for(let i=0;i<runningTime*hz+2;i++){
      if(r.t<0)break;
      const phase=r.phase,at=r.t;
      r.advance(0);
      assert.equal(r.t,at);
      assert.equal(r.phase,phase);
      r.ring();
      assert.equal(r.t,at);
      r.advance(1/hz,n=>sounds.push(n));
      assert.ok(r.bells.length<=5);
      assert.ok(r.phase>=phase);
      const frame=act(r.t);
      if(frame!==steps.at(-1))steps.push(frame);
      assert.ok(curtain(r.t)>=0&&curtain(r.t)<=1);
      const n=lightsAt(shots,r.t,r.bells);
      assert.ok(n<=8);
      for(const v of shots.slice(0,n))assert.ok(v.z>=0&&v.z<=2.73);
    }
    assert.deepEqual(steps,[0,1,2,-1]);
    assert.equal(sounds.filter(n=>n==='changeover').length,2);
    assert.ok(r.showed&&r.burst>99);
    assert.equal(r.bells.length,0);
    r.advance(8);assert.equal(r.t,-1);
    assert.equal(curtain(r.t),0);
    assert.ok(r.ring()&&r.t===0&&!r.burst);
  }
});

test('only the south portico changes material. The original inscription returns after the performance',()=>{
  const standard=new MeshBasicMaterial();
  const kit=new Kit(hall,null,standard,{material:standard,stamp:()=>[0,0,1,1]});
  federal(kit);
  const e=kit.build(),get=n=>e.root.getObjectByName(n);
  const signs=get('Lettering').geometry,vertex=signs.getAttribute('position');
  assert.equal(signs.index.count,12);
  for(let i=0;i<8;i++)assert.ok(vertex.getZ(i)*(i<4?1:-1)>22.94);
  const gradient={addColorStop(){}},canvas={};
  const g=new Proxy({canvas,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},
    {get:(o,k)=>o[k]??(()=>{})});
  canvas.getContext=()=>g;
  const saved=globalThis.document;
  try{
    globalThis.document={createElement:()=>canvas};
    for(const reduce of [false,true]){
      const light=lightTable(e,reduce);
      const structure=get('Structure'),trim=get('Trim');
      for(const t of [2.4,11.1,20.6]){
        light.update(t,1,[{t:t-.6,x:4,y:9,colour:1}]);
        assert.equal(structure.material,trim.material);
        assert.notEqual(structure.material,standard);
        assert.deepEqual(signs.drawRange,{start:6,count:6});
      }
      light.update(-1,0,[]);
      assert.equal(structure.material,standard);
      assert.equal(trim.material,standard);
      assert.equal(signs.drawRange.start,0);
      light.update(3,1,[]);
      light.dispose();
      assert.equal(trim.material,standard);
      assert.equal(signs.drawRange.count,Infinity);
    }
  }finally{
    if(saved===undefined)delete globalThis.document;
    else globalThis.document=saved;
  }
});

test('a rider can watch from the other side of Wall Street and cannot pass through the cart or the projectionist',()=>{
  const f=new SolidField(),[box,man]=boothContacts(f,spot,1.791);
  const at=(u,d)=>f.query(...worldPoint(hall,stand.x+u,stand.z+d),.12,1.69,.025);
  assert.equal(at(0,aperture.z-stand.z),box);
  assert.equal(at(.49,.10),box);
  assert.equal(at(operator,0),man);
  for(const z of [-.87,.87])for(let i=-5;i<=10;i++)assert.equal(at(i*.1,z),null);
  assert.ok(inSquare({...spot.spawn,y:1.65},spot));
  assert.equal(f.hit(spot.spawn.x,spot.spawn.z,.06,1.8,.47),false);
  assert.ok(!inSquare({...spot.spawn,y:8},spot));
  assert.ok(!inSquare({x:spot.tx,z:spot.tz,y:1.65},spot));
  f.remove(box);f.remove(man);
  assert.equal(at(0,0),null);assert.equal(at(operator,0),null);
});

test('the hand follows the crank pin through each revolution, and the flares recycle their geometry',()=>{
  const props=new Group(),spin=projector(props),bloom=rockets(props,{value:1});
  const crank=props.getObjectByName('Hand crank');
  const fire=props.children.find(p=>p.isPoints);
  let freed=0;
  fire.material.addEventListener('dispose',()=>freed++);
  fire.geometry.addEventListener('dispose',()=>freed++);
  for(let i=0;i<=320;i++){
    const t=i*.08,phase=i*.31;
    spin(phase);props.updateMatrixWorld();
    const handle=new Vector3(.093,.137,0).applyMatrix4(crank.matrixWorld);
    const [x,y,z]=winding(t,phase,.17,true,0).left;
    assert.ok(handle.distanceTo(new Vector3(operator-z,y,x))<1e-6);
    bloom(t,[]);
    assert.equal(fire.visible,fire.geometry.drawRange.count>0);
    if(t<16.8)assert.ok(!fire.visible);
    if(t>17&&t<25)assert.ok(fire.visible);
  }
  bloom(4,[{x:0,y:10,t:3.2,colour:1}]);assert.ok(fire.visible);
  bloom(-1,[]);assert.ok(!fire.visible);
  freeProps(props);assert.equal(freed,2);
});

test('the suit rig can reach the grip even at the bottom of a turn during a wave',async()=>{
  const {actor,release}=await guest('suit',1.791);
  try{
    const r=reel();
    r.ring();
    for(let i=0;i<2*runningTime*60;i++){
      if(r.t<0||i%187===0)r.ring();
      r.advance(1/60);
      const time=i/60;
      const pose=winding(time,r.phase,r.age,r.t>=0,Math.sin(.76*time));
      actor.pose(time,pose);
      assert.ok(actor.hands[1].distanceTo(new Vector3(...pose.left))<.0001);
    }
  }finally{release();}
});

test('walkers can glance at the wall without changing their route or crossing behaviour',()=>{
  const [x,z]=worldPoint(hall,-4,36);
  const h=Math.atan2(spot.tx-x,z-spot.tz);
  const a={x,z,h,y:0,scale:1,kind:1};
  const people=[a,{...a,crossing:true},{...a,h:h+Math.PI},{...a,state:'down'}];
  const before=structuredClone(people),c=glances({people},{});
  c.update(.016,true,{point:spot,cart:{show:{t:2,age:2}}});
  assert.equal(c.audience,1);
  assert.ok(a.headNod<0);
  for(const [j,p] of people.entries())assert.deepEqual([p.x,p.z,p.h],[before[j].x,before[j].z,before[j].h]);
  c.update(.016,false);
  assert.equal(c.audience,0);assert.equal(a.headNod,0);
});
