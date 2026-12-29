import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { visitFiles } from '../../src/visit-files.js';

const base = '/play/', origin = 'https://example.invalid';
const hash = createHash('sha256').update('grid').digest('hex').slice(0,16);
const tile = 'assets/map-island-' + hash + '.bin';
const pack = 'assets/models-' + hash + '.bin';
const extra = 'assets/close-' + hash + '.glb';
const binary = value => new TextEncoder().encode(value).buffer;
const tick = () => new Promise(resolve => setImmediate(resolve));

// Exercise the inline function without relying on the game, network or a
// real browser profile. Test the bytes, not the existence of a storage API.
function fixture({deny, secure=true, records=new Map(), source='grid'}={}) {
  let closed=0, installed, handle, stale=false;
  const requests=[];
  const connection={
    createObjectStore(name){assert.equal(name,'assets');},
    close(){closed++;stale=true;},
    transaction(name, mode){
      if (stale || deny==='access') throw Error('closed');
      assert.equal(name,'assets');
      const tx={objectStore:()=>store};
      function request(op) {
        const req={};
        queueMicrotask(()=>{
          if(deny==='quota'&&mode==='readwrite')return tx.onabort();
          req.result=op();req.onsuccess?.();tx.oncomplete();
        });
        return req;
      }
      const store={
        put:(value,key)=>request(()=>records.set(key,value)),
        get:key=>request(()=>records.get(key)),
        delete:key=>records.delete(key),
        openKeyCursor:()=>{
          const iter=records.keys(), r={};
          const next=()=>{
            const {done,value}=iter.next();
            r.result=done?null:{key:value,continue:next};r.onsuccess();
          };
          queueMicrotask(()=>{next();tx.oncomplete();});
          return r;
        }
      };
      return tx;
    }
  };
  const context={URL,ArrayBuffer,Response,setTimeout,clearTimeout,crypto:webcrypto,
    document:{baseURI:origin+base+'?start=ride'},
    isSecureContext:secure,
    addEventListener:(name,fn)=>{if(name==='pagehide')handle=fn;},
    fetch:async(url,options)=>{requests.push({url,cache:options?.cache});return new Response(source);},
    indexedDB:{open(name){
      if(deny==='open')throw Error('denied');
      installed=name;
      const r={result:connection};
      queueMicrotask(()=>{
        if(deny==='blocked'){r.onblocked();r.onsuccess();return;}
        if (!records.size) r.onupgradeneeded();
        r.onsuccess();
      });
      return r;
    }}
  };
  if (deny==='getter')Object.defineProperty(context,'indexedDB',{get(){throw Error('unavailable');}});
  const init=runInNewContext('('+visitFiles.toString()+')',context);
  return {api:init(base,[[tile,4]]),records,requests,hide:()=>handle?.(),info:()=>({closed,installed})};
}

test('The same map can be opened twice; a same-length broken copy is replaced',async()=>{
  const records=new Map([[origin+base+tile,binary('grid')]]);
  const f=fixture({records});
  for(let i=0;i<2;i++)assert.equal(await (await f.api.grid(base+tile)).text(),'grid');
  assert.equal(f.requests.length,0);
  records.set(origin+base+tile,binary('GRID'));
  assert.equal(await (await f.api.grid(base+tile)).text(),'grid');
  assert.deepEqual(f.requests,[{url:base+tile,cache:'reload'}]);
  for (let i=0;i<100&&Buffer.from(records.get(origin+base+tile)).toString()!=='grid';i++) {
    await new Promise(resolve=>setTimeout(resolve,5));
  }
  assert.equal(Buffer.from(records.get(origin+base+tile)).toString(),'grid');
  assert.match(f.info().installed,/\/play\/$/);
  await f.api.grid('/second/'+tile);
  assert.equal(f.requests[1].url,'/second/'+tile);
});

test('An invalid network payload never enters persistent storage',async()=>{
  const f=fixture({source:'GRID'});
  assert.equal(await (await f.api.grid(base+tile)).text(),'GRID');
  for(let i=0;i<25;i++)await tick();
  assert.equal(f.records.size,0);
});

test('Read old models, put each new model once, keep closeups in the original store',async()=>{
  const f=fixture();
  const log=[], legacy={
    async match(path){log.push(['get',path]);return new Response('slow');},
    async put(path){log.push(['put',path]);}, async keys(){return [];},
    async delete(path){log.push(['remove',path]);}
  };
  const client=await f.api.models(Promise.resolve(legacy),[[pack,4]]);
  assert.equal(await (await client.match(base+pack)).text(),'slow');
  await client.put(base+pack,new Response('fast'));
  assert.equal(await (await client.match(base+pack)).text(),'fast');
  await client.put(base+extra,new Response('detail'));
  await client.delete(base+extra);
  assert.deepEqual(log,[['get',base+pack],['put',base+extra],['remove',base+extra]]);
  f.records.set(origin+base+tile,binary('grid'));
  f.records.set(origin+base+'old.bin',binary('old'));
  await client.keys();await tick();
  assert.deepEqual(Array.from(f.records.keys()).sort(),[origin+base+tile,origin+base+pack]);
  f.hide();
  assert.equal(f.info().closed,1);
  assert.equal(await (await client.match(base+pack)).text(),'slow');
});

test('No secure storage, blocked upgrade, quota errors and closed databases leave the network path intact',async()=>{
  assert.equal(fixture({secure:false}).api,undefined);
  assert.equal(fixture({deny:'getter'}).api,undefined);
  for (const deny of ['open','access','blocked','quota']) {
    const f=fixture({deny});
    const selected=await f.api.models(Promise.resolve(null),[[pack,4]]);
    if(selected)await selected.put(base+pack,new Response('seed'));
    assert.equal(await (await f.api.grid(base+tile)).text(),'grid');
    assert.equal(f.requests.length,1);
    if(deny==='blocked')assert.equal(f.info().closed,1);
    await tick();
    assert.equal(f.records.size,0);
  }
});
