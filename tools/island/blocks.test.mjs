import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3} from 'three';
import {balcony,planter,gardenDoor} from '../../src/island/loggia.js';
import {tend} from '../../src/neighbours/garden.js';
import {lampSites,roadEdge,festoonRun} from '../../src/island/kerbs.js';
import {lightCentre} from '../../src/island/afternoon.js';
import {parlour,bayDepth,frontGarden} from '../../src/island/parlour.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';

test('festoon uprights line the kerb rather than the foot of a stoop',()=>{
  const kerb=roadEdge([{k:0,p:[-44,0,44,0],w:9}]);
  for(const sign of [1,-1])for(const a of [-.34,-.11,0,.11,.34]){
    const ux=Math.sin(a),uz=Math.cos(a)*sign;
    const z=-5.91*sign,run=festoonRun(kerb,0,z,ux,uz);
    assert.ok(run>9&&Number.isInteger(run*2));
    const gap=kerb(run*ux,z+run*uz);
    assert.ok(gap>=.52&&gap<=1.02);
  }
  assert.equal(festoonRun(kerb,0,-5.91,1,0),0);
  assert.equal(festoonRun(kerb,0,-5.91,0,-1),0);
});

test('neither end of a string of lights can land in water below a riverside road',()=>{
  const keep=lampSites({trees:[]},()=>1,[],[],(x,z)=>z>2||x<0);
  assert.equal(keep.poleFree(-5,1),false);
  assert.equal(keep.poleFree(10,5),false);
  assert.ok(keep(-1,8,1,0,1).x>0);
  assert.equal(keep(-10,8,0,0,1),undefined);
  assert.deepEqual(keep(-10,12,0,0,1),{x:-10,z:0}); // raised deck
});

test('an overhead light can swing to a free kerb without taking rejected sites',()=>{
  const city={trees:[-.25,0,7],island:{grid:{reserved:(x,z,r)=>z-r<-.4}}};
  const fit=lampSites(city,()=>1,[{tx:4,tz:0}]);
  assert.equal(fit.poleFree(-.3,0),false);
  assert.equal(fit.poleFree(4,.18),false);
  assert.equal(fit.poleFree(10,.12),false);
  for(let n=0;n<4;n++)assert.equal(fit.poleFree(10,.16),true);
  assert.deepEqual(fit(10,8,.16,1,0),{x:10,z:.16});
  assert.equal(fit.poleFree(10,1.4),false);
  assert.equal(fit.poleFree(10,1.43),true);
});

test('poles and lights stay together clear of trees, shop doors, performers and other lamps',()=>{
  const city={trees:[-.3,0,12],island:{grid:{reserved:(x,z)=>z<-.3}}};
  const place=lampSites(city,(x,z)=>x>4?.2:.76,[{tx:3,tz:0}]);
  const occupied=[];
  for(const x of [0,1,3,4.3]){
    const p=place(x,8,0,0,1);
    if(!p)continue;
    assert.equal(p.z,0);
    assert.ok(Math.abs(p.x-x)<.001||p.x<=4);
    assert.ok(Math.abs(p.x+.3)>=1.24&&Math.abs(p.x-3)>=1.36);
    assert.ok(occupied.every(u=>Math.abs(p.x-u)>=1.26));
    occupied.push(p.x);
  }
  assert.ok(occupied.length>=2);
  assert.equal(place(0,8,-1,0,1),undefined);
  assert.deepEqual(place(3,9,0,0,1),{x:3,z:0});
});

test('angled glass, moulding and plinth share an envelope with their sidewalk collider',()=>{
  for(let k=0;k<8;k++){
    const g=new BlockBatch(),shapes=[];
    g.frame(0,0,1,0);
    const w=1.83+k*.013,base=.88+k*.096;
    parlour({g,stats:{},solid:(...a)=>shapes.push(a)},0,base,w,k,0xa17861,0x211f1b,0x3a3b21);
    assert.equal(shapes.length,1);
    const [tag,,,z,width,height,depth]=shapes[0];
    assert.equal(tag,'parlour bay');assert.equal(depth,bayDepth);
    assert.equal(g.attrib.subarray(0,g.count*3).filter(v=>v===11).length,12);
    for(let j=0;j<g.count*3;j+=3){
      assert.ok(Math.abs(g.p[j])<=width/2+.001);
      assert.ok(g.p[j+1]>=0&&g.p[j+1]<=height+.001);
      assert.ok(g.p[j+2]<=z+depth/2+.001);
    }
  }
});

test('planter foliage remains behind the iron fence for all front gardens',()=>{
  for(let i=0;i<40;i++){
    const g=new BlockBatch(),w=1.8+i*.185,d=.927+i*.006;
    g.frame(0,0,1,0);
    frontGarden(g,0,w,d,i);
    for(let j=0;j<g.count*3;j+=3){
      assert.ok(Math.abs(g.p[j])<=w/2);
      assert.ok(g.p[j+1]>0&&g.p[j+1]<1.061);
      assert.ok(g.p[j+2]>.18&&g.p[j+2]<d+.05);
    }
  }
});

test('porch shadow samples stay on a fixed texel grid through a moving light-camera origin',()=>{
  const camera=new OrthographicCamera(-24,24,24,-24,1,150);
  const sun=new Vector3(.41,.53,.68).normalize();
  const anchor=new Vector3(-1830,1.2,2352);
  let base;
  for(let k=-42;k<42;k++){
    lightCentre(camera,{x:-1843+.857*k,z:2359-.17*k},sun);
    const v=anchor.clone().project(camera);
    if(!base)base=v;
    for(const a of ['x','y']){
      const d=(v[a]-base[a])*512;
      assert.ok(Math.abs(Math.round(d)-d)<1e-5);
    }
  }
});

test('balcony doors share one unbroken room between header and kick rail',()=>{
  for(const [width,rise] of [[1.068,2.192],[1.46,2.492]]){
    const g=new BlockBatch();
    gardenDoor(g,0,0,width,rise,0xe2d3b6,0x354334,771500364);
    let rooms=0,handle=0;
    for(let i=0;i<g.count*3;i+=12){
      const id=g.attrib[i+2];
      if(id===11){
        assert.ok(Math.abs(g.p[i+3]-g.p[i]-width)<.0001);
        assert.ok(Math.abs(g.p[i+7]-rise)<.0001&&g.p[i+1]<.38);
        rooms++;
      }
      if(id===1)handle++;
      assert.ok(g.p[i+2]>=0&&g.p[i+2]<.22);
    }
    assert.equal(rooms,1);
    assert.ok(handle>0);
  }
});

test('balconies stay on the upper storey and clear the kerb and doorways',()=>{
  const g=new BlockBatch(),boxes=[],gardens=[];
  const B={g,solid:(...v)=>boxes.push(v),terrace:s=>gardens.push(s),
    stats:{},street:()=>({gap:4}),clear:()=>true};
  g.frame(-33,19,0,-1);
  const create=()=>balcony(B,2,4.448,2.67,771500364,{st:1,s:312});
  assert.ok(create());
  assert.equal(boxes.length,1);assert.equal(gardens.length,1);
  assert.ok(boxes[0][2]>3.89);
  const site=gardens[0];
  assert.ok(Math.abs(site.x+33-.863)<1e-5&&site.z===17);
  assert.ok(Math.abs(site.angle-Math.PI*.5)<1e-5);
  assert.ok(Math.abs(site.y-4.453)<1e-5);
  for(let i=0;i<3*g.count;i++)assert.ok(Number.isFinite(g.p[i])&&Number.isFinite(g.n[i]));
  B.street=()=>({gap:1.36});
  assert.ok(!create());
  B.street=()=>({gap:3.1});
  B.colliders={venues:{reserved:()=>true}};
  assert.ok(!create());
  assert.equal(boxes.length,1);
});

test('the hand-mounted nozzle waters the garden, then lowers to wave',()=>{
  const t=2;
  const m=tend(t,19,0),angle=.053+.609*m.tip;
  const [x,y,z]=m.right;
  const head=y-.081*Math.cos(angle)-.333*Math.sin(angle);
  const landing=.863+z-.081*Math.sin(angle)+.333*Math.cos(angle)+.053;
  assert.ok(m.tip>.99&&Math.abs(x-planter.x)<planter.w/2-.08);
  assert.ok(head>planter.y+.14);
  assert.ok(Math.abs(landing-planter.z)<planter.d/2);
  const wave=tend(t,1,-.86);
  assert.ok(wave.tip===0&&wave.response===1&&wave.gaze<-.5);
  assert.ok(wave.left[1]>1.65);
});
