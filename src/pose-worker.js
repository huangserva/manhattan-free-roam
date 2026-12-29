// Sample the original seven skinned rigs on another core while the main
// thread builds the street network. The main thread still needs each
// skeleton for riders, encounters and close-ups; don't decode images twice.
import { Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sampleMotion } from './actor-motion.js';

const loader=new GLTFLoader().register(()=>({
  name:'pose-only',
  loadTexture:async()=>new Texture()
}));

self.onmessage=async ({data:{name,bytes,names}})=>{
  try{
    const src=await loader.parseAsync(bytes,'');
    const clips=names.map(key=>({
      name:key,clip:src.animations.find(a=>a.name.toLowerCase().includes(key))||src.animations[0]
    }));
    const motion=sampleMotion(src.scene,clips,name!=='player');
    const buffers=Object.values(motion).filter(ArrayBuffer.isView).map(a=>a.buffer);
    self.postMessage({name,motion},buffers);
  }catch{
    // Unsupported extensions use the existing main-thread path.
    self.postMessage({name,motion:null});
  }
};
