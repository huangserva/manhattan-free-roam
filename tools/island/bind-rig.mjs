import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {performer} from '../../src/neighbours/actor.js';

// Keep the actual local skeleton, bind transforms, skin and mesh. The
// tests do not draw anything, so Node needs neither image decoding nor DOM.
export async function guest(kit='hoodie',height=1.724){
  const bytes=readFileSync(new URL('../../public/models/people/'+kit+'.glb',import.meta.url));
  const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length));
  delete json.textures;delete json.images;delete json.samplers;
  json.materials=[{}];
  const header=JSON.stringify(json);
  assert.ok(Buffer.byteLength(header)<=length);
  bytes.write(header.padEnd(header.length+length-Buffer.byteLength(header),' '),20);
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const map=new Texture();
  scene.traverse(o=>{if(o.isSkinnedMesh)o.material.map=map;});
  const actor=performer({rig:scene},height,kit,3);
  return {actor,source:{rig:scene},release(){actor.release();map.dispose();}};
}
