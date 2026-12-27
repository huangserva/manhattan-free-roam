import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { createVenue, VENUE_KINDS } from '../../src/venues/index.js';

const tolerance=1e-4;
const close=(x,y)=>assert.ok(Math.abs(x-y)<tolerance,`Expected ${x} to be within ${tolerance}m of ${y}`);
const delta=(x,z,b)=>Math.max(Math.abs(x-b.x)-b.w*.5,Math.abs(z-b.z)-b.d*.5);

test('each venue preserves the same walkable aperture, counter and lot boundaries',()=>{
  assert.equal(new Set(VENUE_KINDS).size,14);
  for(const kind of VENUE_KINDS)for(const seed of [0,2,17]){
    const group=createVenue({id:'East/21',kind,seed});
    const body=group.children[0].geometry,p=body.attributes.position;
    const boxes=group.userData.boxes;
    assert.equal(group.userData.kind,kind);
    assert.equal(group.children.length,2);
    assert.ok(body.index.count/3<=36000,kind);
    assert.ok(body.index.count/3>=7000,kind);
    assert.ok(body.boundingBox.min.x>=-3.6-tolerance&&body.boundingBox.max.x<=3.6+tolerance,kind);
    assert.ok(body.boundingBox.min.z>=-6-tolerance&&body.boundingBox.max.z<=.6+tolerance,kind);
    assert.ok(body.boundingBox.min.y>=-tolerance&&body.boundingBox.max.y<=4.2+tolerance,kind);
    const counter=boxes.find(b=>b.x===0);
    close(counter.z+counter.d*.5,-4.25);
    for(const b of boxes){
      assert.ok(b.w>0&&b.d>0&&Math.abs(b.x)+b.w*.5<=3.6&&b.z-b.d*.5>=-6&&b.z+b.d*.5<=0,kind);
      if(b.z+b.d*.5> -4.22)assert.ok(Math.abs(b.x)-b.w*.5>=1.65,kind);
    }
    let miss=0,blocked=0;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(!Number.isFinite(x+y+z))assert.fail(kind+' has non-finite coordinates');
      if(y<.105||y>2.35||z< -4.22)continue;
      if(z>.02+tolerance||Math.abs(x)<(z<-.271?1.65:1.15)-tolerance)blocked++;
      // Wall relief and front glazing are part of the building collider.
      if(z<-.275&&Math.abs(x)<3.296&&!boxes.some(b=>delta(x,z,b)<.002))miss++;
    }
    assert.equal(blocked,0,kind+' has geometry in the central aisle');
    assert.equal(miss,0,kind+' has props outside their collision bounds');
    group.userData.dispose();
  }
});

test('the two glass leaves physically slide apart, reverse and stop at the jambs',()=>{
  const group=createVenue({id:12,kind:'bikes'});
  group.position.set(37,.055,67);group.rotation.y=.946;group.updateMatrixWorld();
  const mesh=group.children[1],data=group.userData;
  const blocked=x=>{
    const p=new Vector3(x,1.421,.69).applyMatrix4(group.matrixWorld);
    const v=new Vector3(0,0,-1).transformDirection(group.matrixWorld);
    return new Raycaster(p,v,0,1.77).intersectObject(mesh,false).length>0;
  };
  for(const x of [-.98,-.53,.17,1.13])assert.ok(blocked(x));
  data.step(true,.18);
  close(data.openAmount,.5);
  assert.ok(!blocked(-.512)&&blocked(.68));
  data.step(false,.057);
  assert.ok(data.openAmount>0&&data.openAmount<.5);
  data.step(true,1);
  close(data.openAmount,1);
  for(const x of [-1.149,-.92,.12,.72,1.149])assert.ok(!blocked(x));
  assert.ok(blocked(1.24)&&blocked(-1.24));
  data.step(false,-2);data.step(false,NaN);close(data.openAmount,1);
  data.step(false,.361);close(data.openAmount,0);assert.ok(blocked(-.12));
  group.userData.dispose();
});

test('streaming releases both buffers once, preserving other addresses and shared materials',()=>{
  const a=createVenue({id:2,kind:'books'}),b=createVenue({id:3,kind:'photo'});
  const calls=[];
  for(let i=0;i<2;i++){
    assert.equal(a.children[i].material,b.children[i].material);
    assert.notEqual(a.children[i].geometry,b.children[i].geometry);
    a.children[i].geometry.addEventListener('dispose',()=>calls.push(i));
  }
  a.userData.step(true,.12);
  a.userData.dispose();a.userData.dispose();
  assert.deepEqual(calls,[0,1]);
  assert.equal(a.children.length,0);
  assert.equal(b.userData.openAmount,0);
  b.userData.step(true,.5);
  assert.equal(b.userData.openAmount,1);
  b.userData.dispose();
});

test('the same address is reproducible and another seed changes the actual fittings',()=>{
  const options={id:1,kind:'books',seed:87};
  const [a,b,c]=[87,87,92].map(seed=>createVenue({...options,seed}));
  const geometry=v=>v.children[0].geometry.attributes.position.array;
  assert.deepEqual(geometry(a),geometry(b));
  assert.notDeepEqual(geometry(a),geometry(c));
  for(const v of [a,b,c])v.userData.dispose();
});
