import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shopText,shopIndex} from '../../src/island/shop-search.js';
import {frontagePlan,openFrontage} from '../../src/midtown/frontage-plan.js';
import {plots} from '../../src/midtown/addresses.js';
import {fieldBook,keyOf} from '../../src/island/passport.js';

const coffee={kind:'cafe',name:'Hudson & Brick',street:'West Thames Street',district:{n:'The Battery',zh:'炮台公园'}};
const west={kind:'books',name:'Fountain Dock',street:'Hudson Street',district:{n:'West Village',zh:'西村'}};
const title=s=>s.mission?'雪夜明信片':s.kind==='books'?'整理旧书架':'倒一杯拿铁';
const query=shopIndex(title);

test('a title on the glass can be typed with a phone keyboard',()=>{
  for(const [typed,glass] of [['POLAR POST','POLAR  POST'],['Fete','FÊTE'],['HART and HILL','HART & HILL'],
    ['Étoile','etoile'],['Ｐｉｎｅ ＆ Ｃｏ．','PINE  &  CO.'],['The Roxy','THE   ROXY']]){
    assert.equal(shopText(typed),shopText(glass));
    const shop={...coffee,name:glass};
    assert.ok(query(typed).matches(shop));
    assert.ok(query(typed).exact(shop));
    assert.equal(shop.name,glass);
  }
  assert.equal(query('  '),null);
  assert.equal(query('…'),null);
});

test('activity, district and street can be combined in either script',()=>{
  for(const words of ['咖啡馆 炮台公园','cafe battery','拿铁 thames','Brick Hudson','west 咖啡馆']){
    assert.ok(query(words).matches(coffee),words);
    assert.ok(!query(words).matches(west),words);
  }
  assert.ok(query('west village books').matches(west));
  assert.ok(query('书架 西村').matches(west));
  assert.ok(!query('西村 拿铁').matches(west));
  assert.equal(query('books').exact(west),false);
  assert.ok(query('Fountain Dock').exact(west));
  const cafe={...coffee,street:'East 125th Street'};
  assert.ok(query('东125街').matches(cafe));
  assert.ok(query('E125').matches(cafe));
  assert.ok(!query('西125街').matches(cafe));
});

test('Fifth Avenue has two playable frontages both before and after the block streams in',()=>{
  const faces=['post','gate','sixth'].map((site,i)=>({
    site,x0:540-i*10,x1:545-i*10,z0:-260,z1:-238,
  }));
  const plan=frontagePlan(faces),ledger=fieldBook([],plan.rows,null);
  const filter=q=>ledger.locations.filter(query(q).matches).map(keyOf);
  function check(){
    assert.deepEqual(filter('第五大道'),['w28','w29']);
    assert.deepEqual(filter('5th Avenue'),['w28','w29']);
    assert.deepEqual(filter('Fifth AVE'),['w28','w29']);
    assert.deepEqual(filter('５th 书店'),['w28']);
    assert.deepEqual(filter('西50街 钟表铺'),['w31']);
    assert.deepEqual(filter('West 50th Street'),['w30','w31']);
    assert.equal(ledger.sites.get('w29').street,'5th Avenue');
    assert.ok(query('fifth avenue').exact(ledger.sites.get('w29')));
    assert.ok(!query('fifth avenue').exact(ledger.sites.get('w28')));
  }
  check();
  for(const f of faces)for(const p of plots(f)){
    const site=openFrontage(plan,{...p,root:{}});
    assert.equal(site,ledger.sites.get('w'+p.id));
    assert.equal(site.street,p.street);
  }
  check();
});

test('a mission uses the postcard activity even at a counter that also sells books',()=>{
  const mission={...west,mission:true};
  assert.ok(query('明信片 书店').matches(mission));
  assert.ok(!query('整理旧书架').matches(mission));
  assert.ok(query('整理旧书架').matches(west));
});

test('activity names share the counter title and never turn East into West',async()=>{
  const {titles}=await import('../../src/trades/titles.js');
  const {trades}=await import('../../src/trades/game.js');
  assert.deepEqual(Object.keys(titles).sort(),Object.keys(trades).sort());
  const lookup=shopIndex(s=>titles[s.kind].join(' '));
  const east={...west,district:{n:'East Village',zh:'东村'}};
  assert.ok(lookup('west village books').matches(west));
  assert.ok(!lookup('west village books').matches(east));
  assert.ok(lookup('latte').matches(coffee));
  assert.ok(lookup('拿铁').matches(coffee));
  assert.ok(lookup('旧书架').matches(east));
  assert.ok(!lookup('5th Avenue').matches({...west,street:'15th Avenue'}));
});

test('shop signs containing an ampersand retain an exact result of their own',()=>{
  const plain={...west,name:'Varick Finch'},pair={...west,name:'Varick & Finch'};
  for(const text of ['Varick and Finch','Varick&Finch','Varick & Finch']){
    assert.ok(query(text).exact(pair));
    assert.ok(!query(text).exact(plain));
  }
  assert.ok(query('Varick Finch').exact(plain));
  assert.ok(!query('Varick Finch').exact(pair));
  assert.ok(query('Varick Finch').matches(pair));
});

test('a full neighborhood name cannot be formed by a street and a different district',()=>{
  const wrong={...west,street:'West 12th Street',district:{n:'Greenwich Village',zh:'格林尼治村'}};
  assert.ok(!query('west village books').matches(wrong));
  assert.ok(query('books Greenwich village').matches(wrong));
});
