import test from 'node:test';
import assert from 'node:assert/strict';
import {getEventListeners} from 'node:events';
import {assetBytes} from '../../src/asset-bytes.js';

test('fetch deadlines are removed when the last byte arrives or a request fails',async t=>{
  const parent=new AbortController();
  const clear=t.mock.method(globalThis,'clearTimeout');
  let signal;
  const fetch=t.mock.method(globalThis,'fetch',async(path,opts)=>{
    signal=opts.signal;
    assert.equal(opts.priority,'low');
    if (path==='failed')throw Error('Disconnected');
    if (path==='missing')return {ok:false,status:404};
    return {ok:true,arrayBuffer:async()=>new Uint8Array([33,74]).buffer};
  });
  const get=path=>assetBytes(path,120000,{priority:'low',signal:parent.signal});
  assert.deepEqual(new Uint8Array(await get('one')),new Uint8Array([33,74]));
  assert.equal(signal.aborted,false);
  await assert.rejects(get('missing'),{status:404});
  await assert.rejects(get('failed'),/Disconnected/);
  assert.equal(clear.mock.callCount(),3);
  assert.deepEqual(getEventListeners(parent.signal,'abort'),[]);
  parent.abort();
  await assert.rejects(get('late'),{name:'AbortError'});
  assert.equal(fetch.mock.callCount(),3);
});

test('the timeout covers a stalled response body and an exit cancels it immediately',async t=>{
  let headers;
  const sent=new Promise(resolve=>headers=resolve);
  t.mock.method(globalThis,'fetch',async(_url,{signal})=>({
    ok:true,arrayBuffer:()=>new Promise((_resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
      headers();
    })
  }));
  const parent=new AbortController();
  const result=assetBytes('pending',120000,{signal:parent.signal});
  await sent;
  parent.abort();
  await assert.rejects(result,{name:'AbortError'});
  assert.deepEqual(getEventListeners(parent.signal,'abort'),[]);
  await assert.rejects(assetBytes('slow',10),{name:'AbortError'});
});
