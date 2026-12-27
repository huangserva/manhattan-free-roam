import test from 'node:test';
import assert from 'node:assert/strict';
import {createRound, trades} from '../../src/trades/game.js';
import {route,play} from './trades-route.mjs';
import {food} from '../../src/trades/food.js';
import {craft} from '../../src/trades/craft.js';
import {goods} from '../../src/trades/goods.js';
import {stage} from '../../src/trades/stage.js';
const art={...food,...craft,...goods,...stage};
const sample=kind=>createRound({kind,seed:1227,id:'test.'+kind});

for (const kind of Object.keys(trades)) {
  test('Complete '+kind+' under varying seeds and refresh rates',()=>{
    const orders=new Set();
    for(let n=0;n<96;n++) {
      const site={kind,seed:n,id:'corner-'+kind};
      const hz=[20,24,30,60,90,120][n%6];
      const g=createRound(site);
      const moves=route(g);
      assert.deepEqual(moves,route(createRound(site)));
      assert.ok(moves.length>1);
      orders.add(JSON.stringify(moves));
      assert.equal(g.press(trades[kind]),false);
      assert.equal(g.press(-1),false);
      assert.equal(g.press(NaN),false);
      assert.equal(g.press(.5),false);
      assert.equal(g.tick(Infinity),false);
      for (const command of moves) {
        assert.equal(g.won,false);
        if (n===0) assert.doesNotMatch(art[kind](g),/undefined|NaN|Infinity/);
        assert.equal(play(g,command,hz),true);
      }
      assert.equal(g.won,true,kind+' '+n);
      assert.equal(g.press(0),false);
      assert.equal(g.tick(.1),false);
      if(n===0) assert.doesNotMatch(art[kind](g),/undefined|NaN|Infinity/);
    }
    if(!['cafe','patisserie'].includes(kind)) assert.ok(orders.size>1);
  });
}

test('reject invalid order keys and keep the seed out of the SVG',()=>{
  assert.equal(createRound(null),null);
  assert.equal(createRound({kind:'constructor'}),null);
  assert.equal(createRound({kind:['cafe']}),null);
  const game=createRound({kind:'clock',seed:'<script>bad</script>'});
  assert.doesNotMatch(art.clock(game),/script|NaN/);
});

function wait(g,secs) {
  for(let i=0;i<40*secs;i++)g.tick(.025);
}

test('timed orders can be completed with assisted stops, without automatic wins',()=>{
  const a=sample('cafe');
  for (let layer=0;layer<2;layer++) {
    a.press(0);a.press(0);
    assert.equal(a.notice,'early');
    a.press(0);wait(a,6);
    assert.equal(a.s.misses,2);
    a.press(0);wait(a,8);
    assert.equal(a.s.inBand(),true);
    assert.equal(a.won,false);
    a.press(0);
  }
  assert.ok(a.won);
  const b=sample('bakery');
  b.press(2);
  assert.equal(b.notice,'raw');
  wait(b,15);
  assert.ok(b.s.buns.every(bun=>bun.misses===1&&bun.ready));
  assert.equal(b.won,false);
  [1,0,2].forEach(i=>b.press(i));
  assert.ok(b.won);
  const c=sample('patisserie');
  for(let i=0;i<3;i++){
    c.press(0);c.press(0);
    assert.equal(c.notice,'stack');
    wait(c,5);
    assert.ok(c.s.inBand());
    assert.equal(c.won,false);
    c.press(0);
  }
  assert.ok(c.won);
});

test('the train can reach the same station with reduced motion',()=>{
  const g=sample('toys');
  for(const step of route(g)) play(g,step);
  assert.match(art.toys(g),/animateMotion/);
  assert.doesNotMatch(art.toys(g,true),/animateMotion/);
  assert.match(art.toys(g,true),/translate\(431 \d+\)/);
});

test('theatre requires watching, supports replay and helps with the next cue',()=>{
  const g=sample('theatre');
  g.press(g.s.script[0]);
  assert.equal(g.notice,'watch');
  assert.equal(g.s.cursor,0);
  wait(g,6);
  g.press(3);
  assert.equal(g.s.watching,true);
  for(let tryNo=0;tryNo<2;tryNo++){
    wait(g,6);
    g.press((g.s.script[0]+1)%3);
    assert.equal(g.notice,'cue');
  }
  assert.equal(g.s.rehearsals,2);
  assert.equal(g.s.watching,false);
  g.s.script.forEach(n=>g.press(n));
  assert.ok(g.won);
});

test('open sleeves cannot pair with themselves, errors do not consume cards',()=>{
  const g=sample('records'), x=g.s.covers.findIndex(v=>v!==g.s.covers[0]);
  g.press(0);g.press(0);
  assert.deepEqual(g.s.up,[0]);
  g.press(x);g.press(g.s.covers.lastIndexOf(g.s.covers[0]));
  assert.deepEqual(g.s.up,[0,x]);
  assert.deepEqual(g.s.done,[]);
  wait(g,1.2);
  assert.deepEqual(g.s.up,[]);
  route(g).forEach(i=>g.press(i));
  assert.ok(g.won);
});

test('undo restores a shop after an arbitrary packing attempt',()=>{
  for(const kind of ['hotel','pharmacy']){
    const g=sample(kind);
    for(let i=0;i<7;i++)g.press(kind==='hotel'?0:2);
    if (g.won) continue;
    for(let i=0;i<8;i++)g.press(3);
    if(kind==='hotel') assert.deepEqual(g.s.carts,[[],[],[]]);
    else assert.equal(g.s.grams,0);
    route(g).forEach(i=>g.press(i));
    assert.ok(g.won);
  }
});

test('a new request at the same shop can be replayed without changing the first order',()=>{
  for(const kind of Object.keys(trades)){
    const order={kind,seed:'r-12',id:'42nd'};
    const a=createRound(order);
    const first=JSON.stringify(a.s);
    for(const step of route(a)) play(a,step);
    assert.equal(a.won,true);
    assert.equal(JSON.stringify(createRound(order).s),first);
    const b=createRound(order,1);
    assert.equal(b.won,false);
    assert.equal(b.moves,0);
    for(const step of route(b)) play(b,step);
    assert.equal(b.won,true);
  }
});

test('a garage hint points to an actual switch and is usable after mistakes',()=>{
  for(let seed=0;seed<32;seed++){
    const g=createRound({kind:'garage',id:'M',seed});
    for(let i=0;i<4;i++)g.press(0);
    assert.equal(g.won,false);
    for(let i=0;i<4&&!g.won;i++){
      const hint=g.s.flips.findIndex(Boolean);
      assert.notEqual(hint,-1);
      const drawing=art.garage(g);
      const atMarker=drawing.indexOf('translate(0 69) scale(1)',drawing.indexOf('translate('+(108+88*hint)+' 137)'));
      assert.notEqual(atMarker,-1);
      assert.ok(drawing.slice(atMarker,atMarker+108).includes('#ffc265'));
      g.press(hint);
    }
    assert.equal(g.won,true);
  }
});

test('a delayed frame cannot skip a whole order or a theatre rehearsal',()=>{
  for(const kind of ['cafe','bakery','patisserie','theatre']){
    const g=sample(kind);
    if(kind==='cafe') g.press(0);
    const cmp=sample(kind);
    if(kind==='cafe') cmp.press(0);
    g.tick(86400);
    cmp.tick(.1);
    assert.equal(JSON.stringify(g.s),JSON.stringify(cmp.s));
  }
});

test('the wrong button can be corrected without reopening a shop',()=>{
  const camera=sample('photo');
  camera.press(3);
  assert.equal(camera.notice,'centre');
  const house=sample('stoop');
  house.press((house.s.envelopes[0]+1)%6);
  assert.equal(house.notice,'mail');
  const gallery=sample('gallery');
  gallery.press(gallery.s.original[0]);
  assert.equal(gallery.notice,'twice');
  gallery.press([0,1,2,3,4].find(i=>!gallery.s.original.includes(i)));
  assert.equal(gallery.notice,'wrong');
  const mixer=sample('music');
  mixer.press((mixer.s.sockets.indexOf(mixer.s.sources[0])+1)%4);
  assert.equal(mixer.notice,'socket');
  const rider=sample('bikes');
  rider.press(1-rider.s.stroke);
  assert.equal(rider.notice,'pedal');
  const diner=sample('diner');
  diner.press(diner.s.facing===1?0:1);
  assert.equal(diner.notice,'edge');
  for(const g of [camera,house,gallery,mixer,rider,diner]){
    assert.equal(g.won,false);
    for(const step of route(g))play(g,step);
    assert.ok(g.won);
  }
});
