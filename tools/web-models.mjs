import {pressedCar} from "../src/coach/range.js";
// Vite production builds only. Keep the source GLBs intact for editing, export and fallback.
// Each pack is a sequence of self-contained GLBs. Its offsets travel with the hashed JS.
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const LIMIT = 2 * 1024 * 1024;
const decoder = 'node_modules/three/examples/jsm/libs/draco/';
const fullAtSpawn = new Set(['xmas_christmas_tree_hd.glb', 'xmas_herald_angel_hd.glb']);

export function webModels() {
  const assets = new Map(), treeMaps={};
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
      const { firstView,streetPlan } = await import(pathToFileURL(resolve('tools/first-view.mjs')).href);
      const city = JSON.parse(await readFile('public/city.json','utf8'));
      const byId = new Map(city.landmarks.map(lm=>[lm.id,lm]));
      const islands=await Promise.all(['island','shops','banks','prints'].map(async k=>
        JSON.parse(await readFile(join('public/island',k+'.json'),'utf8'))));
      const {walls,alternate}=streetPlan(city,islands);
      const { NodeIO } = await import('@gltf-transform/core');
      const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
      const { draco } = await import('@gltf-transform/functions');
      const { default: draco3d } = await import('draco3dgltf');
      const { default: sharp } = await import('sharp');
      const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
        .registerDependencies({ 'draco3d.encoder': await draco3d.createEncoderModule(), 'draco3d.decoder': await draco3d.createDecoderModule() });
      const packs = [], models = {}, manifests = {};
      let size = 0, chunks = [], optional=false;
      function flush() {
        if (!size) return;
        packs.push([asset('models', Buffer.concat(chunks), 'bin'), size,optional]);
        size = 0;
        chunks = [];
      }

      const skip = new Set();
      async function encodeDoc(doc) {
        await doc.transform(draco({ quantizePosition:16, quantizeNormal:12, quantizeTexcoord:14, encodeSpeed:3 }));
        return io.writeBinary(doc);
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
        return encodeDoc(doc);
      }

      // The original five GLBs stay at their public URLs as a fallback.
      // Don't queue and decompress them before drawing a code-built fleet.
      for (const kind of ['landmarks', 'people', 'cars', 'xmas']) {
        optional=false;
        const held=new Set();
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
              if(kind==='landmarks'&&alternate.has(id)){
                held.add(c.file);
                if(c.far)held.add(c.far);
              }
              return [local?null:c.file,c.far,c.base,...Object.values(c.clips||{})];
            }).filter(Boolean);
          }
        } catch (e) {
          if (e.code === 'ENOENT') continue; // optional model sets
          throw e;
        }
        // Only the classic map needs these five GLBs. Keep their
        // starter data in a separate, demand-loaded fallback pack.
        files.sort((a,b)=>Number(held.has(a))-Number(held.has(b)));
        for (const file of new Set(files)) {
          if(held.has(file)&&!optional){flush();optional=true;}
          if (!/^[\w.-]+\.glb$/i.test(file) || skip.has(kind+'/'+file)) continue;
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
          let extra=null, sample=null;
          if(kind==='people'){
            const packed = gzipSync(glb);
            if(packed.length<glb.length){ glb=packed; extra={gzip:true}; }
          }else if(kind==='landmarks'||kind==='xmas'){
            const match=kind==='landmarks' && Object.entries(manifests.landmarks).find(([,cfg])=>cfg.file===file);
            const lm=match && byId.get(match[0]);
            const distant=match?.[1]?.far;
            try{
              const far=lm && distant && /^[\w.-]+\.glb$/i.test(distant) && await readFile(join(dir,distant));
              const starter=await firstView({io,file,original:data,full:glb,far,lm,walls,sharp,encodeDoc});
              if(starter){
                sample=starter.sample;
                extra={high:asset('close',glb,'glb'),size:glb.length,samples:sample.length};
                if(distant)skip.add(kind+'/'+distant);
                glb=starter.primary;
              }
            }catch(err){
              console.warn('Keeping full geometry for',key,err.message);
            }
          }
          const total=glb.length+(sample?.length||0);
          if (size + total > LIMIT) flush();
          models[key] = [packs.length, size, glb.length, detail, extra];
          chunks.push(glb);
          if(sample)chunks.push(sample);
          size += total;
        }
        flush();
      }
      for(const file of ['tree-sprays.png','tree-impostors.png']){
        const png=await readFile(join('public/models/trees', file));
        const image=await sharp(png).webp({lossless:true,effort:4}).toBuffer();
        treeMaps[file]=asset('trees',image,'webp');
      }
      const codecs = ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js'];
      for (const file of codecs) assets.set('assets/draco/' + file, await readFile(decoder + 'gltf/' + file));
      assets.set('assets/draco/README.md', await readFile(decoder + 'README.md'));
      // The decoder ships with a link to Apache-2.0. Include the full standard license text too.
      assets.set('assets/draco/LICENSE.txt', await readFile('node_modules/sharp/LICENSE'));
      const mb = packs.reduce((s, p) => s + (p[2]?0:p[1]), 0) / 1e6;
      console.log('Progressive meshes:',Object.values(models).filter(row=>row[4]?.high).length);
      console.log('Game models:', Object.keys(models).length, 'in', packs.length, 'packs,', mb.toFixed(2), 'MB for the island before HTTP compression');
      return { define: { __GAME_MODELS__: JSON.stringify({ packs, models, manifests }), __TREE_MAPS__:JSON.stringify(treeMaps) } };
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        for(const [from,to] of Object.entries(treeMaps))html=html.replace('models/trees/'+from,to);
        return html;
      }
    },
    buildStart() {
      for (const [fileName, source] of assets) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
