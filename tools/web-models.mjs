import {pressedCar} from "../src/coach/range.js";
// Vite production builds only. Keep the source GLBs intact for editing, export and fallback.
// Each pack is a sequence of self-contained GLBs. Its offsets travel with the hashed JS.
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const LIMIT = 2 * 1024 * 1024;
const decoder = 'node_modules/three/examples/jsm/libs/draco/';
const fullAtSpawn = new Set(['xmas_christmas_tree_hd.glb', 'xmas_herald_angel_hd.glb']);

export function webModels() {
  const assets = new Map();
  function asset(name, data, ext) {
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 16);
    const file = 'assets/' + name + '-' + hash + '.' + ext;
    assets.set(file, data);
    return file;
  }
  return {
    name: 'web-models',
    apply: 'build',
    async config() {
      const { NodeIO } = await import('@gltf-transform/core');
      const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
      const { draco } = await import('@gltf-transform/functions');
      const { default: draco3d } = await import('draco3dgltf');
      const { default: sharp } = await import('sharp');
      const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({ 'draco3d.encoder': await draco3d.createEncoderModule() });
      const packs = [], models = {}, manifests = {};
      let size = 0, chunks = [];
      function flush() {
        if (!size) return;
        packs.push([asset('models', Buffer.concat(chunks), 'bin'), size]);
        size = 0;
        chunks = [];
      }

      // The runtime keeps one colour map and, for three Christmas props, a normal map.
      // Save exact images separately and put a small starter image in the pack.
      async function encode(data, file, kind, detail) {
        if (kind === 'people') return data; // keep skeletons and their animation clips byte for byte
        const doc = await io.readBinary(data);
        if (doc.getRoot().listSkins().length || doc.getRoot().listAnimations().length) return data;
        const materials = doc.getRoot().listMaterials();
        if (materials.length === 1) {
          const m = materials[0];
          m.setMetallicRoughnessTexture(null); // not read by our shaders
          for (const [slot, tex] of [['map', m.getBaseColorTexture()], ['normalMap', m.getNormalTexture()]]) {
            if (!tex || fullAtSpawn.has(file) || m.getAlphaMode() !== 'OPAQUE') continue;
            const image = tex.getImage();
            const side = kind === 'xmas' ? 512 : 320;
            const small = await sharp(image).resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
              .jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer();
            if (small.length >= image.length) continue;
            detail[slot] = asset('detail', image, tex.getMimeType().split('/')[1]);
            tex.setImage(small).setMimeType('image/jpeg');
          }
          for (const t of doc.getRoot().listTextures()) {
            if (!t.listParents().includes(m)) t.dispose();
          }
        }
        // No simplification. High precision matters for roof collisions and the landmark fits.
        await doc.transform(draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14, encodeSpeed: 3 }));
        return io.writeBinary(doc);
      }

      // The original five GLBs stay at their public URLs as a fallback.
      // Don't queue and decompress them before drawing a code-built fleet.
      for (const kind of ['landmarks', 'cars', 'people', 'xmas']) {
        const dir = join('public/models', kind);
        let files;
        try {
          if (kind === 'xmas') {
            files = (await readdir(dir)).filter(f => f.endsWith('.glb')).sort();
          } else {
            const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
            manifests[kind] = manifest;
            files = Object.entries(manifest).flatMap(([id,c]) => {
              const local=kind==='cars' && pressedCar(id,c.file);
              return [local?null:c.file,c.far,c.base,...Object.values(c.clips||{})];
            }).filter(Boolean);
          }
        } catch (e) {
          if (e.code === 'ENOENT') continue; // optional model sets
          throw e;
        }
        for (const file of new Set(files)) {
          if (!/^[\w.-]+\.glb$/i.test(file)) continue;
          const key = kind + '/' + file, detail = {};
          const data = await readFile(join(dir, file)).catch(e => {
            if (e.code !== 'ENOENT') throw e;
          });
          if (!data) continue;
          let glb;
          try {
            glb = await encode(data, file, kind, detail);
          } catch (err) {
            // Custom GLBs may use extensions unsupported by the build-time encoder.
            console.warn('Serving the original file for', key, err.message);
            continue;
          }
          if (size + glb.length > LIMIT) flush();
          models[key] = [packs.length, size, glb.length, detail];
          chunks.push(glb);
          size += glb.length;
        }
        flush();
      }
      const codecs = ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js'];
      for (const file of codecs) assets.set('assets/draco/' + file, await readFile(decoder + 'gltf/' + file));
      assets.set('assets/draco/README.md', await readFile(decoder + 'README.md'));
      // The decoder ships with a link to Apache-2.0. Include the full standard license text too.
      assets.set('assets/draco/LICENSE.txt', await readFile('node_modules/sharp/LICENSE'));
      const mb = packs.reduce((s, p) => s + p[1], 0) / 1e6;
      console.log('Game models:', Object.keys(models).length, 'in', packs.length, 'packs,', mb.toFixed(2), 'MB before HTTP compression');
      return { define: { __GAME_MODELS__: JSON.stringify({ packs, models, manifests }) } };
    },
    buildStart() {
      for (const [fileName, source] of assets) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
