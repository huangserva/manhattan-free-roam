import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldNotes,fastest,recordTime} from '../../src/midtown/progress.js';

const places=[{id:'page'},{id:'train'},{id:'roof'}];
test('simultaneous discoveries survive language changes, reloads and delayed events',()=>{
  const data=new Map([['manhattan.street-discoveries.v1','["roof","unknown"]']]);
  const local=()=>({getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v)});
  const a=new EventTarget(),b=new EventTarget();
  const first=fieldNotes(places,local,a), second=fieldNotes(places,local,b);
  assert.deepEqual([...first.seen],['roof']);
  assert.equal(first.add('page'),true);
  assert.equal(second.add('train'),true);
  assert.equal(second.add('page'),false);
  assert.equal(first.add('absent'),false);
  assert.equal(first.seen.size,2);
  a.dispatchEvent(Object.assign(new Event('storage'),{key:'manhattan.street-discoveries.v1.train',newValue:'1'}));
  assert.equal(first.seen.size,3);
  const restored=fieldNotes(places,local,new EventTarget());
  assert.deepEqual(restored.seen,second.seen);
  first.dispose();second.dispose();restored.dispose();
});
test('corrupt legacy list does not override valid stamps or best times',()=>{
  const d=new Map([['manhattan.street-discoveries.v1','[bad]'],['xmas-gift-best','-4']]);
  const local=()=>({getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)});
  const note=fieldNotes(places,local,new EventTarget());
  note.add('page');
  assert.deepEqual([...fieldNotes(places,local,new EventTarget()).seen],['page']);
  assert.equal(fastest(0,local),0);
  assert.deepEqual(recordTime(65,0,local),{record:true,value:65});
  assert.deepEqual(recordTime(91,0,local),{record:false,value:65});
  assert.equal(fastest(0,local),65);
  assert.equal(recordTime(62,65,local).value,62);
});
test('unavailable storage keeps discoveries in memory',()=>{
  const denied=()=>{throw Error('disabled');};
  const log=fieldNotes(places,denied,new EventTarget());
  assert.equal(log.add('page'),true);
  assert.equal(log.add('page'),false);
  assert.equal(log.seen.size,1);
  assert.equal(recordTime(100,91,denied).value,91);
});
