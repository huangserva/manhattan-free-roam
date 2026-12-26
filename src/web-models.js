// The production index and pack offsets come from tools/web-models.mjs. Development,
// custom bases and ?original=1 work with the ordinary self-contained files.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const root = import.meta.env?.BASE_URL ?? '/';
const index = typeof __GAME_MODELS__ === 'undefined' || new URLSearchParams(location.search).get('original') === '1'
  ? null : __GAME_MODELS__;
const loader = new GLTFLoader();
const decoder = new DRACOLoader().setDecoderPath(root + 'assets/draco/').setWorkerLimit(2);

// Bound simultaneous downloads, worker submissions and texture upgrades independently.
function limited(n) {
  let busy = 0;
  const queue = [];
  function next() {
    if (busy >= n || !queue.length) return;
    busy++;
    queue.shift()().finally(() => { busy--; next(); });
  }
  return task => new Promise((resolve, reject) => {
    queue.push(() => Promise.resolve().then(task).then(resolve, reject));
    next();
  });
}

const fetchPack = limited(6), decode = limited(6), upgrade = limited(2);
const pending = new Map();
let packs = [];

async function retry(load) {
  try { return await load(); }
  catch (err) {
    if (err?.status === 404) throw err;
    await new Promise(resolve => setTimeout(resolve, 300));
    return load();
  }
}

export async function modelManifest(base) {
  const kind = base.slice((root + 'models/').length, -1);
  if (base === root + 'models/' + kind + '/' && Object.hasOwn(index?.manifests ?? {}, kind)) return index.manifests[kind];
  return retry(async () => {
    const res = await fetch(base + 'manifest.json');
    if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
    return res.json();
  });
}

// Private windows and low disk space may disable Cache Storage. Only content-addressed
// packs are stored here, never a stale city, HTML, or a user's own data.
async function openCache() {
  try {
    const cache = await caches.open('manhattan-models:' + root);
    const live = new Set(index.packs.map(([path]) => new URL(root + path, location.href).href));
    const keys = await cache.keys();
    for (const key of keys) if (!live.has(key.url)) await cache.delete(key);
    return cache;
  } catch {
    return null;
  }
}

async function getPack(cache, path, size) {
  const url = root + path;
  if (cache) {
    const cached = await cache.match(url).then(r => r?.arrayBuffer()).catch(() => null);
    if (cached?.byteLength === size) return cached;
  }
  const data = await retry(async () => {
    const res = await fetch(url, { signal: AbortSignal.timeout?.(120000) });
    if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status });
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength !== size) throw new Error('Incomplete model pack');
    return bytes;
  });
  // Never delay play on a disk write. The HTTP cache still works if the quota is full.
  if (cache) cache.put(url, new Response(data)).catch(() => {});
  return data;
}

// Download in the same order as boot consumes the models. The rest of the city can
// be built while the cars, people and Christmas decorations are still on their way.
export function startModels(progress) {
  if (!index) return;
  loader.setDRACOLoader(decoder);
  const cache = openCache();
  let completed = 0;
  packs = index.packs.map(([path, size]) => fetchPack(async () => {
    try {
      return await getPack(await cache, path, size);
    } catch (err) {
      console.warn('Using original models for', path, err);
      return null;
    } finally {
      progress(++completed, index.packs.length);
    }
  }));

  // Queue both distances of each landmark when its pack arrives. Waiting
  // for a tower's close mesh before requesting the distant one could put the
  // latter behind every actor and prop. The city builder needs both first.
  // The pending map shares each result with the normal consumer.
  for (const key of Object.keys(index.models)) {
    loadModel(root + 'models/' + key).catch(() => {});
  }
}

// A map becomes eligible for a full-resolution upgrade only after WebGL has actually
// used it. This skips unseen props, and no detail request blocks the first frame.
function onVisible(texture, path) {
  texture.onUpdate = () => {
    texture.onUpdate = null;
    upgrade(async () => {
      const image = await retry(async () => {
        const img = new Image();
        img.fetchPriority = 'low';
        img.src = root + path;
        await img.decode();
        return img;
      });
      // Three allocates immutable storage. Release the previous GPU image before resizing.
      const old = texture.image;
      texture.dispose();
      texture.image = image;
      texture.needsUpdate = true;
      old?.close?.();
    }).catch(err => console.warn('Keeping the starter texture for', path, err));
  };
}

async function resolveModel(url) {
  const base = root + 'models/';
  const info = url.startsWith(base) && index?.models[url.slice(base.length)];
  if (info) {
    const [part, start, length, detail] = info;
    const bytes = await packs[part];
    if (bytes) {
      try {
        const gltf = await decode(() => loader.parseAsync(bytes.slice(start, start + length), ''));
        gltf.scene.traverse(o => {
          if (!o.isMesh) return;
          for (const [slot, path] of Object.entries(detail)) {
            if (o.material[slot]) onVisible(o.material[slot], path);
          }
        });
        return gltf;
      } catch (err) {
        console.warn('Using original model for', url, err);
      }
    }
  }
  return decode(() => retry(() => loader.loadAsync(url)));
}

export function loadModel(url) {
  // bake() clones its geometry, so placements like the two gift boxes can share a source.
  if (!pending.has(url)) pending.set(url, resolveModel(url));
  return pending.get(url);
}

export function finishModels() {
  pending.clear();
  packs = [];
  decoder.dispose();
}
