import test from 'node:test';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// A synthetic pack of seven landmarks, with two meshes each. The pack
// containing the car is missing. This test never uses the network.
const key = i => 'landmarks/tower' + (i >> 1) + (i % 2 ? '.far' : '') + '.glb';
const ids = Array.from({ length: 14 }, (_, i) => i);
const models = Object.fromEntries(ids.map(i => [key(i), [0, i, 1, {}]]));
models['cars/saloon.glb'] = [1, 0, 1, {}];

function environment(t, search) {
  const index = { models, packs: [['lm.bin', 14], ['cars.bin', 1]], manifests: {} };
  for (const [name, value] of Object.entries({ location: { search }, __GAME_MODELS__: index })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const fallback = t.mock.method(GLTFLoader.prototype, 'loadAsync', async url => ({ scene: { url } }));
  const fetch = t.mock.method(globalThis, 'fetch', async url =>
    url === '/lm.bin' ? new Response(new Uint8Array(ids)) : new Response('', { status: 404 }));
  return { fallback, fetch };
}

test('near and far models start early, share the queue and decode only once', async t => {
  const { fallback, fetch } = environment(t, '');
  const calls = [], progress = [];
  let active = 0, peak = 0;
  t.mock.method(GLTFLoader.prototype, 'parseAsync', async bytes => {
    const index = new Uint8Array(bytes)[0];
    calls.push(index);
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return { scene: { index, traverse() {} } };
  });
  const { startModels, loadModel, finishModels } = await import('../../src/web-models.js?test=packed');
  t.after(finishModels);
  startModels((i, n) => progress.push([i, n]));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(active, 6);
  assert.deepEqual(calls, [0, 1, 2, 3, 4, 5]);
  const results = await Promise.all(ids.map(i => loadModel('/models/' + key(i))));
  const car = await loadModel('/models/cars/saloon.glb');
  assert.equal(car.scene.url, '/models/cars/saloon.glb');
  assert.deepEqual(results.map(r => r.scene.index), ids);
  assert.deepEqual(calls, ids);
  assert.equal(peak, 6);
  assert.equal(fallback.mock.callCount(), 1);
  assert.deepEqual(fetch.mock.calls.map(c => c.arguments[0]), ['/lm.bin', '/cars.bin']);
  assert.deepEqual(progress, [[1, 2], [2, 2]]);
});

test('original=1 still skips the pack queue', async t => {
  const { fetch } = environment(t, '?original=1');
  const { startModels, loadModel, finishModels } = await import('../../src/web-models.js?test=raw');
  t.after(finishModels);
  startModels(() => assert.fail('preload in original mode'));
  const url = '/models/' + key(0);
  const file = await loadModel(url);
  assert.equal(file.scene.url, url);
  assert.equal(fetch.mock.callCount(), 0);
});
