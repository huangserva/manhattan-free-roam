// No network, WebGL or local storage required. Each test gets a fresh
// loader module and restores the environment before the next scenario.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setImmediate as flush} from 'node:timers/promises';
import {BoxGeometry, Mesh, PerspectiveCamera, OrthographicCamera, Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

let serial = 0;
function replace(t,key,value) {
  const old = Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
  t.after(() => {
    if (old) Object.defineProperty(globalThis,key,old);
    else delete globalThis[key];
  });
}

async function sandbox(t, {packs=[],models={},cache,fetch,parse}={}) {
  replace(t,'location',{href:'https://example.invalid/play/',search:''});
  replace(t,'__GAME_MODELS__',{packs,models,manifests:{}});
  replace(t,'caches',cache);
  const get=t.mock.method(globalThis,'fetch',fetch ?? (()=>assert.fail('Unexpected model download')));
  const fallback=t.mock.method(GLTFLoader.prototype,'loadAsync',async url=>({scene:{url}}));
  const unpack=t.mock.method(GLTFLoader.prototype,'parseAsync',parse ??
    (async bytes=>({scene:{text:Buffer.from(bytes).toString(),traverse(){}}})));
  t.mock.method(console,'warn',()=>{});
  const api=await import('../../src/web-models.js?stream='+serial++);
  const progress=[];
  api.startModels((done,total)=>progress.push([done,total]));
  return {api,get,fallback,unpack,progress};
}

const tower='landmarks/north.glb', garden='landmarks/garden.glb', arcade='landmarks/south.glb';
const load=(api,name)=>api.loadModel('/models/'+name);
const modeFixture={
  packs:[['normal.bin',2],['classic.bin',4,true]],
  models:{[tower]:[0,0,2,{}],[garden]:[1,0,2,{}],[arcade]:[1,2,2,{}]}
};

test('Island never queues classic geometry; Midtown shares one late request and decode per model',async t=>{
  const {api,get,unpack,progress}=await sandbox(t,{
    ...modeFixture,fetch:async url=>new Response(url.endsWith('classic.bin')?'ABCD':'XY')
  });
  assert.equal((await load(api,tower)).scene.text,'XY');
  await flush();
  assert.deepEqual(progress,[[1,1]]);
  assert.equal(unpack.mock.callCount(),1);
  assert.equal(get.mock.callCount(),1);
  const results=await Promise.all([load(api,garden),load(api,arcade),load(api,garden)]);
  assert.deepEqual(results.map(x=>x.scene.text),['AB','CD','AB']);
  assert.equal(unpack.mock.callCount(),3);
  assert.deepEqual(get.mock.calls.map(call=>call.arguments[0]),['/normal.bin','/classic.bin']);
  assert.deepEqual(progress,[[1,1]]);
  api.finishModels();
});

test('Missing lazy pack falls back to original files, without inflating first-view progress',async t=>{
  const {api,get,fallback,progress}=await sandbox(t,{
    ...modeFixture,fetch:async url=>url.endsWith('classic.bin')?new Response('',{status:404}):new Response('XY')
  });
  const a=await Promise.all([load(api,garden),load(api,arcade)]);
  assert.deepEqual(a.map(x=>x.scene.url),['/models/'+garden,'/models/'+arcade]);
  assert.equal(get.mock.callCount(),2);
  assert.equal(fallback.mock.callCount(),2);
  assert.deepEqual(progress,[[1,1]]);
  api.finishModels();
});

const hash=createHash('sha256').update('GOOD').digest('hex').slice(0,16);
const asset='assets/models-'+hash+'.bin';
const packaged={packs:[[asset,4]],models:{[tower]:[0,0,4,{}]}};
test('Reject a corrupted cache entry of the correct size and keep the repaired pack on the next visit',async t=>{
  let entry='BADD',reads=0,writes=0;
  const cache={
    keys:async()=>[],
    match:async()=>{reads++;return new Response(entry);},
    put:async(_,res)=>{entry=await res.text();writes++;}
  };
  const {api,get,fallback}=await sandbox(t,{
    ...packaged,cache:{open:async()=>cache},fetch:async()=>new Response('GOOD')
  });
  assert.equal((await load(api,tower)).scene.text,'GOOD');
  await flush();
  assert.equal(get.mock.calls[0].arguments[1].cache,'reload');
  assert.equal(entry,'GOOD');
  assert.equal(writes,1);
  api.finishModels();
  const cold=await import('../../src/web-models.js?second='+serial++);
  cold.startModels(()=>{});
  assert.equal((await load(cold,tower)).scene.text,'GOOD');
  assert.equal(get.mock.callCount(),1);
  assert.equal(reads,2);
  assert.equal(fallback.mock.callCount(),0);
  cold.finishModels();
});

test('Cache eviction and unavailable storage cannot delay first use',async t=>{
  const removed=[];
  const cache={
    keys:async()=>[asset,'assets/old.bin','assets/close-kept.glb'].map(name=>({url:'https://example.invalid/'+name})),
    delete:async key=>{removed.push(key.url);return new Promise(()=>{});},
    match:async()=>null,put:async()=>{throw Error('full');}
  };
  const {api}=await sandbox(t,{
    ...packaged,packs:[...packaged.packs,['classic.bin',1,true]],
    cache:{open:async()=>cache},fetch:async()=>new Response('GOOD'),
    models:{...packaged.models,'cars/other.glb':[1,0,1,{}, {high:'assets/close-kept.glb'}]}
  });
  assert.equal((await load(api,tower)).scene.text,'GOOD');
  assert.deepEqual(removed,[]);
  api.finishModels();
  await flush();
  assert.deepEqual(removed,['https://example.invalid/assets/old.bin']);
});

test('Hung Cache Storage open and match both fall through to HTTP', {timeout:6000},async t=>{
  for(const mode of ['open','match']){
    await t.test(mode,async t=>{
      const stuck=()=>new Promise(()=>{});
      const cache={keys:async()=>[],match:stuck,put:async()=>{}};
      const {api,get}=await sandbox(t,{
        ...packaged,cache:{open:mode==='open'?stuck:async()=>cache},fetch:async()=>new Response('GOOD')
      });
      assert.equal((await load(api,tower)).scene.text,'GOOD');
      assert.equal(get.mock.callCount(),1);
      api.finishModels();
    });
  }
});

function view() {
  const camera=new PerspectiveCamera(65,1,.1,800);
  camera.position.z=2;
  camera.updateMatrixWorld();
  const renderer={domElement:{height:720}};
  return (obj,cam=camera)=>obj.onBeforeRender(renderer,null,cam);
}
const actor=()=>new Mesh(new BoxGeometry());
test('A shared outage recovers when visible, restores hooks and keeps neither a resolved scene nor its promise',async t=>{
  let count=0,now=100,applied=0;
  const {api,get}=await sandbox(t,{fetch:async()=>{
    ++count;
    return count<=2?new Response('',{status:503}):new Response('mesh');
  }});
  api.finishModels();
  t.mock.method(performance,'now',()=>now);
  const draw=view(),a=actor(),b=actor(),before=a.onBeforeRender;
  const preview={high:'detail.glb',size:4,detail:{}};
  api.watchDetail(a,preview,()=>applied++);
  api.watchDetail(b,preview,()=>applied++);
  draw(a,new OrthographicCamera());
  b.position.z=9;b.updateMatrixWorld();draw(b);
  assert.equal(api.streaming.requested,0);
  const timer=globalThis.setTimeout;
  t.mock.method(globalThis,'setTimeout',(func,ms,...rest)=>timer(func,ms===300?0:ms,...rest));
  for(let i=0;i<100;i++)draw(a);
  await flush();
  await new Promise(resolve=>timer(resolve,5));
  assert.equal(api.streaming.failed,1);
  assert.equal(applied,0);
  assert.notEqual(a.onBeforeRender,before);
  now+=1900;
  for(let i=0;i<100;i++)draw(a);
  assert.equal(api.streaming.requested,1);
  now+=200;
  draw(a);
  await flush();
  assert.equal(applied,2);
  assert.equal(get.mock.callCount(),3);
  assert.equal(api.streaming.full,1);
  assert.equal(api.streaming.inFlight,0);
  assert.equal(a.onBeforeRender,before);
  assert.equal(b.onBeforeRender,before);
  assert.equal(preview.promise,undefined);
  draw(a);draw(b);
  assert.equal(api.streaming.requested,2);
});

test('A broken Draco initialization is discarded before retrying the full mesh',async t=>{
  let decoder,now=100,applied=0;
  const {api}=await sandbox(t,{fetch:async()=>new Response('mesh'),parse:async function(){
    if(!decoder)decoder=this;
    if(this===decoder)throw Error('first decoder failed');
    return {scene:{}};
  }});
  api.finishModels();
  t.mock.method(performance,'now',()=>now);
  const node=actor(),draw=view();
  api.watchDetail(node,{high:'detail.glb',size:4},()=>applied++);
  draw(node);
  await flush();
  assert.equal(api.streaming.failed,1);
  now+=2010;draw(node);
  await flush();
  assert.equal(applied,1);
});

test('Only one shared bitmap may be replaced, even if two scales are fitted on successive frames',async t=>{
  const {api}=await sandbox(t);
  api.finishModels();
  let closed=0,images=0;
  const initial=new Texture({close(){closed++;}}),next=new Texture({close(){closed++;}});
  const preview={detail:{map:'big.jpg'}};
  replace(t,'Image',class {async decode(){images++;}});
  api.promoteMap(initial,next,preview);
  api.promoteMap(initial,next,preview);
  assert.equal(initial.image,next.image);
  assert.equal(closed,1);
  initial.onUpdate();
  await flush();
  const large=initial.image;
  assert.notEqual(large,next.image);
  api.promoteMap(initial,next,preview);
  assert.equal(initial.image,large);
  assert.equal(closed,2);
  assert.equal(images,1);
});

test('Queued high geometry uses one upload frame at a time',async t=>{
  const {api}=await sandbox(t,{fetch:async()=>new Response('mesh')});
  const frames=[];
  replace(t,'requestAnimationFrame',callback=>frames.push(callback));
  api.finishModels();
  const draw=view(),a=actor(),b=actor();
  let complete=0;
  for (const obj of [a,b]) {
    api.watchDetail(obj,{high:'detail-'+obj.id+'.glb',size:4},()=>complete++);
    draw(obj);
  }
  await flush();
  assert.equal(frames.length,1);
  assert.equal(complete,0);
  frames.shift()(1);
  await flush();
  assert.equal(frames.length,1);
  assert.equal(complete,1);
  frames.shift()(2);
  await flush();
  assert.equal(complete,2);
  assert.equal(api.streaming.inFlight,0);
});

test('A texture which fails twice waits for the next visible upload after backoff',async t=>{
  const {api}=await sandbox(t);
  api.finishModels();
  let attempts=0;
  replace(t,'Image',class {async decode(){if(++attempts<=2)throw Error('offline');}});
  const timer=globalThis.setTimeout,queue=[];
  t.mock.method(globalThis,'setTimeout',(callback,ms,...rest)=>{
    if([300,2000].includes(ms)){queue.push([ms,callback]);return;}
    return timer(callback,ms,...rest);
  });
  const current=new Texture({}),next=new Texture({});
  api.promoteMap(current,next,{detail:{map:'back.jpg'}});
  current.onUpdate();
  await flush();
  assert.equal(queue[0][0],300);
  queue.shift()[1]();
  await flush();
  assert.equal(queue[0][0],2000);
  assert.equal(current.image,next.image);
  queue.shift()[1]();
  await flush();
  assert.equal(attempts,2);
  current.onUpdate();
  await flush();
  assert.equal(attempts,3);
  assert.notEqual(current.image,next.image);
});

test('A stalled decode frees its queue slot and falls back to the original GLB',async t=>{
  const timer=globalThis.setTimeout;
  t.mock.method(globalThis,'setTimeout',(f,ms,...rest)=>timer(f,ms===30000?0:ms,...rest));
  const {api,fallback}=await sandbox(t,{
    packs:[['eager.bin',4]], models:{[tower]:[0,0,4,{}]},
    fetch:async()=>new Response('mesh'), parse:()=>new Promise(()=>{})
  });
  const result=await load(api,tower);
  assert.equal(result.scene.url,'/models/'+tower);
  assert.equal(fallback.mock.callCount(),1);
  api.finishModels();
});

test('An optional pack requested after initial cleanup uses a live decoder and still shares the download',async t=>{
  const {api,get,unpack,progress}=await sandbox(t,{
    ...modeFixture,fetch:async url=>new Response(url.endsWith('classic.bin')?'ABCD':'XY')
  });
  await load(api,tower);
  api.finishModels();
  await Promise.all([load(api,garden),load(api,arcade)]);
  const [early,a,b]=unpack.mock.calls;
  assert.notEqual(a.this,early.this);
  assert.equal(a.this,b.this);
  assert.equal(get.mock.callCount(),2);
  assert.deepEqual(progress,[[1,1]]);
});
