import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shareFronts,hidesFront} from '../../src/island/party-walls.js';

const box=(h,v={})=>({s:23,h,p:[0,0,10,0,10,5,0,5],...v});
const first=b=>hidesFront(b,0,0,10,0);

test('same exposed wall on a tower and its podium gets one shop, without losing either footprint',()=>{
  const low=box(10),tall=box(128,{p:[0,0,0,13,10,13,10,0]});
  const before=JSON.stringify([low,tall]);
  for(const order of [[low,tall],[tall,low]]){
    assert.equal(shareFronts(order),1);
    assert(first(low));assert(hidesFront(low,10,0,0,0));
    assert(!first(tall));assert(!hidesFront(low,10,0,10,5));
  }
  assert.equal(JSON.stringify([low,tall]),before);
  assert.equal(shareFronts([low]),0);assert(!first(low));
});

test('opposite walls, small offsets, partial matches and tiny sills stay separate',()=>{
  for(const p of [[0,0,10,0,10,-11,0,-11],[0,0,8,0,8,11,0,11],[0,.0002,10,.0002,10,11,0,11]]){
    assert.equal(shareFronts([box(10),box(20,{p})]),0);
  }
  const small=[0,0,4,0,4,4,0,4];
  assert.equal(shareFronts([box(10,{p:small}),box(12,{p:small})]),0);
  assert.equal(shareFronts([]),0);
});

test('three coextensive plates resolve by exposed wall top, not by height including the roof',()=>{
  const a=box(10),b=box(28,{r:7}),c=box(23);
  assert.equal(shareFronts([a,b,c]),8);
  assert(first(a)&&first(b)&&!first(c));
  b.o=[1,2];
  assert.equal(shareFronts([a,b,c]),8);
  assert(first(a)&&!first(b)&&first(c));
});

test('rooms, homes, landmarks and bespoke facades keep protected walls',()=>{
  for(const flags of [{gameShop:{}},{lm:0},{ts:true},{m:4},{nr:1},{cr:true},{h:5.99}]){
    assert.equal(shareFronts([box(8,flags),box(12)]),0);
  }
});
