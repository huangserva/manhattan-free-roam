import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preparePorches,isRowHome} from '../../src/island/porches.js';
import {frontCourt,hasCourt} from '../../src/island/front-courts.js';
import {numberRow,doorNumber} from '../../src/island/door-plates.js';
import {roadEdge} from '../../src/island/kerbs.js';
import {Colliders} from '../../src/collide.js';

const road={k:0,c:2,n:'Perry Street',p:[-32,0,60,0],w:6};
const clear={reserved:()=>false};
const house=(x=0)=>({osm:500978792,s:392,st:0,home:2,h:19.4,p:[x,5.4,x+7,5.4,x+7,22,x,22]});
function build(buildings,roads=[road],grid=clear){
  const city={buildings:buildings.slice(),roads,island:{grid}};
  preparePorches(city,roadEdge(roads));
  return city.buildings;
}

test('an inferred terrace can use the front strip for steps without moving the public path or leaving a collision wall behind',()=>{
  const input=house(),before=structuredClone(input);
  const [b]=build([input]);
  assert.ok(hasCourt(b)&&isRowHome(b));
  assert.deepEqual(input,before);
  assert.equal(b.p[0],0);
  assert.equal(b.p[2],7);
  assert.ok(b.p[1]>6.4&&b.p[1]<7.2);
  assert.equal(b.p[1],b.p[3]);
  assert.deepEqual(b.p.slice(4),input.p.slice(4));
  const solids=new Colliders([b]);
  assert.equal(solids.hitPoint(2,5.5,.35,1.9),false);
  assert.equal(solids.hitPoint(2,b.p[1]+.01,.35,1.9),true);
  assert.equal(solids.floor(2,5.5,b.h),0);
  assert.equal(solids.floor(2,9,b.h),b.h);
  assert.equal(build([b])[0],b);
  const reverse=house();
  reverse.p=[0,22,7,22,7,5.4,0,5.4];
  const [r]=build([reverse]);
  assert.deepEqual(r.p,[0,22,7,22,7,b.p[1],0,b.p[1]]);
});

test('do not take a strip out of a tagged house, shop, courtyard, corner, short return or walk-up approach',()=>{
  const b=house();
  for(const part of [{home:1},{gameShop:{}},{civic:1},{lm:0},{r:1},{m:1},{o:[[1,10,2,10,2,11]]},
    {p:[0,5.4,7,5.4,7,15,0,15]},{p:[0,5.4,7,5.4,7,21,6,8,0,22]},
    {p:[0,5.4,7,5.4,9,23,0,22]}]){
    const input={...b,...part};
    assert.equal(build([input])[0],input);
  }
  assert.equal(build([b],[road],{reserved:(x,z)=>x<.1&&z<6})[0],b);
  const turn={...road,n:'Bleecker Street',p:[-6,0,-6,30]};
  assert.equal(build([b],[road,turn])[0],b);
  assert.equal(frontCourt(b,0,2,232,()=>99,clear),undefined);
});

test('adjacent houses share a sequence. A divided lot counts both doors and the opposite pavement uses the other parity',()=>{
  const a=house(),b=house(7),c=house(22),d=house(29);
  b.p=[7,5.4,22,5.4,22,22,7,22];
  d.p=[29,-22,36,-22,36,-5.4,29,-5.4];
  const [C,A,D,B]=build([c,a,d,b]);
  const plate=(h,u=0)=>doorNumber(h,u,road.n,229);
  const values=[plate(A),plate(B,1),plate(B),plate(C)];
  assert.deepEqual(values,[10,12,14,16]);
  assert.equal(plate(D),11);
  // Crossing a streamed tile must not change a number. The same corner
  // can also face another street with its own set of plates.
  numberRow([{b:B,name:'Bank Street',x:7,z:1,dx:0,dz:-6}]);
  assert.equal(plate(B,1),12);
  assert.equal(doorNumber(B,0,'Bank Street',33),11);
});


test('two-door terraces can taper, preserving side lines, the clear pavement and the number of fronts',()=>{
  const lot={...house(),p:[0,5.48,17.1,5.48,17.1,15.88,-3,15.88]};
  const [b]=build([lot]);
  assert.ok(hasCourt(b));
  assert.ok(b.p[1]>6.8&&b.p[1]<7.58);
  assert.ok(Math.abs((b.p[1]-5.48)*3/10.4+b.p[0])<1e-8);
  assert.equal(b.p[2],17.1);
  assert.deepEqual(b.p.slice(4),lot.p.slice(4));
  const barriers=new Colliders([b]);
  for(let x=.04;x<17.1;x+=.16){
    assert.ok(!barriers.hitPoint(x,b.p[1]-.04,.05,2));
    assert.ok(barriers.hitPoint(x,b.p[1]+.04,.05,2));
  }
  const reserving={reserved:(x,z)=>x>2&&x<3&&z>6.3};
  assert.equal(build([lot],[road],reserving)[0],lot);
  for(const p of [
    [0,5.48,17,5.48,17,13,-2,13], // shallow
    [0,5.48,17,5.48,17,18,-8,18], // acute corner
    [0,5.48,14.47,5.48,13,19,1,19], // would lose a door
    [0,5.48,23.93,5.48,25,19,-2,19] // would add a door
  ]){
    const a={...lot,p};
    assert.equal(build([a])[0],a);
  }
});

test('an exposed return cannot lose the second door facing the avenue',()=>{
  const lot={...house(),p:[0,6.6,8,6.6,8,21.7,0,21.7]};
  const roadFront=roadEdge([road]);
  const withAvenue=(x,z,width,strict,aside)=>{
    if(z>11&&x<.1){
      if(aside)Object.assign(aside,{nx:1,nz:0});
      return 6;
    }
    return roadFront(x,z,width,strict,aside);
  };
  assert.ok(frontCourt(lot,0,2,241.6,roadFront,clear));
  assert.equal(frontCourt(lot,0,2,241.6,withAvenue,clear),undefined);
});
