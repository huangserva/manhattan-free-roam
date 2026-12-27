import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {portraits} from '../../src/neighbours/album.js';
import {callSheet} from '../../src/neighbours/places.js';
import {cutBlock} from '../../src/neighbours/linocut.js';
import {hangingOrder} from '../../src/neighbours/lab.js';

const cast=callSheet();
const artist=cast.find(o=>o.key==='perry-ink'),camera=cast.find(o=>o.key==='perry-snap');
const lens2=cast.find(o=>o.kind==='lens'&&o!==camera);
const photo='data:image/webp;base64,QQ==',proof='data:image/webp;base64,Qg==';
const extra='data:image/webp;base64,Qw==';
const roll='manhattan/street-portraits/v1/',reverse='manhattan/photographers/v1/';
const print='manhattan/linocuts/v1/',last='manhattan/last-ride/v1';

function store(items=[]){
  const memory=new Map(items);
  memory.getItem=k=>memory.get(k);
  memory.setItem=(k,v)=>memory.set(k,v);
  return memory;
}

test('the five street artists print the same negative in distinguishable inks',()=>{
  const people=cast.filter(o=>o.kind==='wash');
  assert.equal(people.length,5);
  const grain=new Uint8ClampedArray(4*256*32);
  for(let i=0;i<grain.length;i+=4){
    const v=i/4%256;
    grain.set([v,v*.93,v*.81,255],i);
  }
  const impressions=people.map(o=>cutBlock(grain.slice(),256,32,o.key,51));
  assert.equal(new Set(impressions.map(data=>Buffer.from(data).toString('base64'))).size,5);
  for(let i=0;i<5;i++){
    assert.deepEqual(impressions[i],cutBlock(grain.slice(),256,32,people[i].key,51));
    assert.ok(impressions[i].every((n,j)=>j%4!==3||n===255));
    assert.notDeepEqual(impressions[i].slice(0,4),impressions[i].slice(-4));
  }
});

test('ink keeps the tyre dark with both streetlights and sunlight',()=>{
  for(const range of [[4,41],[38,241],[178,213]]){
    const data=new Uint8ClampedArray(36*4);
    for(let i=0;i<36;i++)data.fill(range[+(i%6!==2)],4*i,4*i+4);
    cutBlock(data,6,6,artist.key,471);
    assert.ok(data[4*12+1]-data[4*14+1]>94);
  }
});

test('albums from earlier games can supply a negative but never reprint an illustration or fetch URLs',()=>{
  const cards=store([[roll+camera.id,photo],[roll+lens2.id,photo],
    [roll+artist.id,photo],[print+artist.id,extra],[reverse+camera.id,proof],
    [reverse+lens2.id,'https://invalid.test/'],[last,artist.id]]);
  assert.equal(portraits(cast,cards).negative,proof);
  cards.set(reverse+lens2.id,extra);cards.set(last,lens2.id);
  assert.equal(portraits(cast,cards).negative,extra);
  cards.delete(reverse+lens2.id);cards.delete(roll+camera.id);
  assert.equal(portraits(cast,cards).negative,null);
});

function view(t,cards){
  const original=globalThis.document;
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original;});
  globalThis.document={createElement:()=>({toDataURL:()=>photo})};
  const props={cycle:{},player:{pos:new Vector3(),colliders:{hitPoint:()=>false}},peds:{people:[]}};
  const shown=[];
  const album=portraits(cast,cards,(...a)=>shown.push(a));
  const visit=(at,pose)=>album.frame(at,{},new PerspectiveCamera(),true,()=>{},props,pose);
  album.record(artist,0);
  return {visit,shown,album};
}
test('a late print arrives on the easel and is restored to the photo lab without replacing the photograph',t=>{
  const cards=store([[roll+camera.id,photo],[reverse+camera.id,proof]]);
  const {album,visit,shown}=view(t,cards);
  visit(.63,{preparing:true});
  assert.ok(album.active);
  visit(.84,{sketch:extra});
  assert.ok(!album.active);
  assert.equal(shown[0][4],extra);
  const kept=portraits(cast,cards);
  assert.equal(kept.taken.size,2);
  assert.equal(kept.negative,proof);
  assert.equal(kept.saved(artist.id),photo);
  assert.equal(kept.saved(artist.id,true),extra);
  assert.equal(hangingOrder(artist,kept,true)[0].photo,extra);
  assert.equal(hangingOrder(artist,kept,false)[0].photo,photo);
  assert.equal(hangingOrder(artist,kept,true).find(slot=>slot.id===camera.id).photo,photo);
});
test('a lost worker keeps the portrait. Only the current tab can see a print when storage fills',t=>{
  const cards=store();
  const {visit,album,shown}=view(t,cards);
  visit(.67,{preparing:true});visit(1.32,{preparing:true});
  assert.equal(album.saved(artist.id),photo);
  assert.equal(album.saved(artist.id,true),undefined);
  cards.setItem=()=>{throw Error('full');};
  album.record(artist,2);visit(2.64,{sketch:proof});
  assert.equal(album.saved(artist.id,true),proof);
  assert.equal(shown[1][2],false);
  assert.equal(portraits(cast,cards).saved(artist.id,true),undefined);
});
