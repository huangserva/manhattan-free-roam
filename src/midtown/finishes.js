import {TextureLoader, RepeatWrapping, DataTexture} from 'three';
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
// A base map may be needed by West 50th even when starting miles away.
// Retain the other seven scans if one image fails. The measured mean RGB
// and tangent-space flat normal keep the pavement shader usable offline.
export async function streetScan(url,colour=[128,128,255]){
  try{return await tile(url);}
  catch(e){
    console.warn('Using surface colour in place of a missing image',url,e);
    const value=new DataTexture(new Uint8Array([...colour,255]),1,1);
    value.needsUpdate=true;
    return {value};
  }
}
export function wallMaps(){
  return walls ||= Promise.all([
    streetScan(brickA,[129,112,104]),streetScan(brickB),
    streetScan(stoneA,[125,131,135]),streetScan(stoneB)
  ])
    .then(([brick,brickN,stone,stoneN])=>({brick,brickN,stone,stoneN}))
    .catch(e=>{walls=null; throw e;});
}
