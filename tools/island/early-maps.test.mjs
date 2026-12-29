import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {encodeGrid,packDistricts} from './bundle.mjs';
import {loadCity} from '../../src/island/world.js';

const base='/river/';
const sample={roads:[{p:[30,12,-20,14.5]}]};
const bytes=gzipSync(encodeGrid(Buffer.from(JSON.stringify(sample))));

test('the shipped map bootstrap and the loader share single-use responses',async t=>{
  const plugin=packDistricts();
  const paths=JSON.parse((await plugin.config()).define.__GAME_ISLAND__);
  const page=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const html=plugin.transformIndexHtml.handler(page).replaceAll('%BASE_URL%',base);
  const script=html.match(/<script>([\s\S]*?__manhattanGrids[\s\S]*?)<\/script>/)[1];
  const requests=[];
  const fetch=t.mock.method(globalThis,'fetch',async url=>{
    requests.push(url);
    return new Response(bytes);
  });
  globalThis.__GAME_ISLAND__=paths;
  t.after(()=>{
    delete globalThis.__GAME_ISLAND__;
    delete globalThis.__manhattanGrids;
  });
  const start=(search='',decoder=DecompressionStream)=>{
    requests.length=0;
    const context={URLSearchParams,DecompressionStream:decoder,location:{search},fetch};
    runInNewContext(script,context);
    return context.__manhattanGrids;
  };
  const city=base+paths.city;
  const island=base+paths['island/island'];
  assert.equal(start('',null),undefined);
  assert.deepEqual(requests,[]);
  const pair=start();
  assert.deepEqual(requests,[city,island]);
  assert.equal(pair.size,2);

  globalThis.__manhattanGrids=start('?island=0');
  assert.deepEqual(await loadCity(base,false),sample);
  assert.deepEqual(requests,[city]);
  assert.equal('__manhattanGrids' in globalThis,false);
  assert.deepEqual(await loadCity(base,false),sample);
  assert.deepEqual(requests,[city,city]);

  // An old page or different base must never supply the wrong map.
  globalThis.__manhattanGrids=start('?island=0');
  assert.deepEqual(await loadCity('/other/',false),sample);
  assert.deepEqual(requests,[city,'/other/'+paths.city]);

  // A request can fail before the main script runs. Retain the JSON fallback.
  fetch.mock.mockImplementationOnce(async()=>{throw Error('Disconnected')});
  globalThis.__manhattanGrids=start('?island=0');
  await new Promise(resolve=>setImmediate(resolve));
  fetch.mock.mockImplementationOnce(async path=>{
    assert.equal(path,base+'city.json');
    return Response.json(sample);
  });
  assert.deepEqual(await loadCity(base,false),sample);
  assert.equal('__manhattanGrids' in globalThis,false);
});
