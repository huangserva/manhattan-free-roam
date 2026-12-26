import {TextureLoader, RepeatWrapping} from 'three';
import brickA from './maps/brick.webp';
import brickB from './maps/brick-n.webp';
import stoneA from './maps/stone.webp';
import stoneB from './maps/stone-n.webp';

// The street and the roof may stream in either order. Reuse the same four
// texture objects and backing storage, even if both arrive on the same tick.
let walls;
export async function tile(url) {
  const t=await new TextureLoader().loadAsync(url);
  t.wrapS=t.wrapT=RepeatWrapping;
  t.anisotropy=4;
  return {value:t};
}
export function wallMaps(){
  return walls ||= Promise.all([brickA,brickB,stoneA,stoneB].map(tile))
    .then(([brick,brickN,stone,stoneN])=>({brick,brickN,stone,stoneN}))
    .catch(e=>{walls=null; throw e;});
}
