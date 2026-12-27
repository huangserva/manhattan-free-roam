import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,PerspectiveCamera,Vector3} from 'three';
import {Colliders} from '../../src/collide.js';
import {expose} from '../../src/neighbours/occlusion.js';
import {portraits} from '../../src/neighbours/album.js';

function camera(){
  const lens=new PerspectiveCamera(58,16/11,.065,7200);
  lens.position.set(0,1.46,0);
  lens.updateMatrixWorld(true);
  return lens;
}

test('a portrait can skip only a fully hidden model and always restores the rider view',()=>{
  const lens=camera(),scene=new Group();
  const marker=(x,z,height)=>{
    const n=new Group();
    n.userData.portraitBounds=new Box3(new Vector3(x-1,.15,z-1),new Vector3(x+1,height,z+1));
    scene.add(n);return n;
  };
  const hidden=marker(0,-34,7),tower=marker(0,-35,90),front=marker(0,-2,4),
    off=marker(0,25,12),disabled=marker(0,-4,3),rider=new Group();
  disabled.visible=false;
  scene.add(rider);
  const wall={s:13,h:9,p:[-10,-5,10,-5,10,-6,-10,-6]};
  function show(b,draw=()=>hidden.visible,door=false){
    const buildings=[b],colliders=new Colliders(buildings);
    if(door)colliders.doors.push({seed:b.s});
    return expose(lens,{scene,city:{buildings},player:{colliders}},draw);
  }
  assert.equal(show(wall),false);
  assert.equal(show({...wall,p:[-10,-6,10,-6,10,-5,-10,-5]}),false);
  assert.throws(()=>show(wall,()=>{
    assert.deepEqual(scene.children.map(n=>n.visible),[false,true,true,false,false,true]);
    throw new Error('failed shutter');
  }),/failed shutter/);
  assert.deepEqual(scene.children.map(n=>n.visible),[true,true,true,true,false,true]);
  assert.ok(show({...wall,m:2}));
  assert.ok(show({...wall,lm:0}));
  assert.ok(show(wall,undefined,true));
  assert.ok(show({...wall,gameShop:{matches:(x,z,u,v)=>z===-5&&v===-5}}));
  assert.ok(show({...wall,p:[.05,-5,10,-5,10,-6,.05,-6]}));
  assert.ok(!disabled.visible&&rider.visible&&tower.visible&&off.visible&&front.visible);
});

function setup(t){
  const site={id:'a',kind:'toss',normal:0,x:0,z:-6},other={...site,id:'b'};
  const callbacks=[],reports=[],readers=[];
  let print='data:image/webp;base64,MA==';
  const canvas={toDataURL:()=>print,toBlob:(done,type,quality)=>callbacks.push({done,type,quality})};
  const original={document:globalThis.document,FileReader:globalThis.FileReader};
  t.after(()=>{
    for(const [k,v] of Object.entries(original)){
      if(v===undefined)delete globalThis[k];else globalThis[k]=v;
    }
  });
  globalThis.document={createElement:()=>canvas};
  globalThis.FileReader=class{readAsDataURL(){readers.push(this);}};
  const lens=camera(),root={visible:true};
  const ctx={cycle:{rig:{root}},player:{colliders:{hitPoint:()=>false},pos:lens.position}};
  const album=portraits([site,other],null,(...args)=>reports.push(args));
  function snap(value,s=site){
    let done,reject;
    const ready=new Promise((resolve,fail)=>{done=resolve;reject=fail;});
    const now=()=>{print=value;};
    album.record(s,0);
    album.frame(.78,{},lens,true,()=>({now,ready}),ctx);
    assert.ok(root.visible);
    return {done:()=>done(now),reject};
  }
  return {album,site,other,snap,callbacks,reports,readers};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const first='data:image/webp;base64,QQ==',second='data:image/webp;base64,Qg==';

test('opening the map or moving during GPU readback saves once and cannot repaint the next shot',async t=>{
  const {album,site,other,snap,callbacks,reports}=setup(t);
  const a=snap(first);
  assert.equal(album.active,true);
  album.finish();
  assert.equal(album.saved(site.id),first);
  const b=snap(second,other);
  b.done();await flush();
  assert.equal(callbacks.length,1);
  a.done();await flush();
  album.finish();
  assert.equal(album.saved(other.id),second);
  callbacks[0].done(null);
  assert.equal(reports.length,2);
  assert.equal(album.active,false);
});

test('retakes ignore late file reads, failed readbacks fall back to a synchronous print',async t=>{
  const {album,site,snap,callbacks,reports,readers}=setup(t);
  snap(first).done();await flush();
  callbacks.shift().done({size:80,type:'image/webp'});
  assert.equal(readers.length,1);
  album.finish();
  snap(second).reject(Error('lost fence'));await flush();
  assert.equal(album.saved(site.id),second);
  readers[0].result=first;readers[0].onload();
  assert.equal(reports.length,2);
  assert.equal(album.saved(site.id),second);
  assert.equal(album.active,false);
});

test('unsupported WebP and oversized JPEG use the same album budget before saving',async t=>{
  const {album,site,snap,callbacks,readers,reports}=setup(t);
  snap(first).done();await flush();
  assert.equal(callbacks[0].type,'image/webp');
  callbacks.shift().done({size:120,type:'image/png'});
  assert.equal(callbacks[0].type,'image/jpeg');
  callbacks.shift().done({size:81000,type:'image/jpeg'});
  assert.equal(callbacks[0].quality,.68);
  callbacks.shift().done({size:73000,type:'image/jpeg'});
  readers[0].result=second;readers[0].onload();
  assert.equal(album.saved(site.id),second);
  assert.equal(reports.length,1);
  assert.equal(album.active,false);
  snap(first).done();await flush();
  callbacks.shift().done({size:100,type:'image/webp'});
  readers[1].onerror();
  assert.equal(album.saved(site.id),first);
  assert.equal(reports.length,2);
});
