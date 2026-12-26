import test from 'node:test';
import assert from 'node:assert/strict';
import {districtPlaces,placeMatches} from '../../src/midtown/guide.js';

const doors=['HART  &  HILL','MILO','PINE  &  CO.'].map((name,i)=>({
  root:{name},heading:Math.PI/2,id:[1,4,10][i],x:i*100,z:100
}));
const sites = districtPlaces(doors);
const places=[{n:'Empire State Building',zh:'帝国大厦',h:381},...sites];

test('District searches work from either language, with the door in front of the wall',()=>{
  assert.equal(sites.length,21);
  for(const q of ['书店','Hart & Hill','books','  BOOKSTORE ']){
    const p=placeMatches(places,q)[0];
    assert.equal(p.n,'HART & HILL');
    assert.equal(p.x,2.56);
    assert.equal(p.z,100);
  }
  assert.equal(placeMatches(places,'玩具')[0].n,'MILO');
  assert.equal(placeMatches(places,'印刷店')[0].n,'PINE & CO.');
  assert.equal(placeMatches(places,'Milo')[0].reach,3.8);
});
test('Visible destinations remain distinct from street discoveries and map data',()=>{
  const only=districtPlaces();
  assert.equal(only.length,18);
  assert.equal(placeMatches(only,'bookstore').length,0);
  assert.equal(placeMatches(places,'Empire')[0].n,'Empire State Building');
  assert.equal(placeMatches(places,'帝国大厦')[0].n,'Empire State Building');
  assert.equal(placeMatches(only,'书签')[0].n,'A loose bookmark');
  assert.ok(placeMatches(only,'Chimney stars')[0].altitude>188);
  assert.equal(placeMatches(places,'   ').length,0);
  assert.ok(placeMatches(places,'e').length<=8);
  assert.equal(places.length,22);
});

import {hasArrived} from '../../src/midtown/guide.js';
import {grid} from '../../src/xmas-circuit.js';

const goal = id => sites.find(place => place.spot?.id === id);
const fromGrid = (e,n,y=1.7) => {
  const [x,,z]=grid(e,n,y);
  return {x,y,z};
};

test('navigation waits for the correct lane even within a wide activity radius',()=>{
  assert.equal(hasArrived(goal('run'),fromGrid(54,17),'walk'),false);
  assert.equal(hasArrived(goal('run'),fromGrid(54,0),'walk'),true);
  assert.equal(hasArrived(goal('mile'),fromGrid(-60,-93),'walk'),false);
  assert.equal(hasArrived(goal('mile'),fromGrid(-60,-118.5),'drive'),true);
  assert.equal(hasArrived(goal('mile'),fromGrid(-60,-118.5),'sleigh'),false);
});
test('rooftop, high tower and stamp navigation end at a playable position',()=>{
  const roof=goal('roof'),tower=goal('spire'),door=sites.at(-1);
  assert.equal(hasArrived(roof,{...roof,y:218},'fly'),false);
  assert.equal(hasArrived(roof,{...roof,y:191.8},'walk'),true);
  assert.equal(hasArrived(tower,{x:tower.x+65,z:tower.z,y:399},'fly'),true);
  assert.equal(hasArrived(tower,{x:tower.x+20,z:tower.z,y:399},'fly'),false);
  assert.equal(hasArrived(tower,{x:tower.x+60,z:tower.z,y:355},'fly'),false);
  assert.equal(hasArrived(door,{...door,y:1.7},'drive'),false);
  assert.equal(hasArrived(door,{...door,y:1.7},'walk'),true);
  assert.equal(hasArrived(places[0],{x:0,z:0,y:100},'fly',23),true);
});
