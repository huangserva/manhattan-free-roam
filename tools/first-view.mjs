// Production only. The small first-view mesh and the full model have the
// same transform. Compute the expensive collisions once from the *decoded*
// high detail GLB, with the same functions that run in development.
import { BufferAttribute, BufferGeometry, Vector3, Matrix4, Scene } from 'three';
import { weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { gzipSync } from 'node:zlib';
import { Tops, Colliders } from '../src/collide.js';
import { expandCity, omitBridgeTowers } from '../src/island/world.js';
import { plazaHeight, treeLights } from '../src/tree-lights.js';
import { pierSamples } from '../src/island/landmark-piers.js';
import { profile } from '../src/contacts.js';
import { writeSamples } from '../src/model-slices.js';
import { fitPosition } from '../src/pose.js';
import { PIECES, GARDEN_SNOWMAN } from '../src/xmas-pieces.js';
import { fitMatrix,placeLandmarks,streetBodies } from '../src/landmarks.js';

// Keep only points which can actually project outside a wall. This
// reproduces the island load path, including its door and podium cuts.
// Without the island the pier test itself is disabled.
export function streetPlan(original, layers) {
  const city=expandCity(original,...layers);
  omitBridgeTowers(city);
  const placed=placeLandmarks(new Scene(),city,new Map());
  const {prow,circle,shed,parkArch,concourse}=placed;
  return {
    walls:new Colliders(streetBodies(city.buildings,prow,circle,shed,parkArch,concourse)),
    alternate:new Set([...placed].map(i=>city.landmarks[i].id))
  };
}

const props = new Map(PIECES.map(p=>[p.name+'.glb',p]));
const tree='xmas_christmas_tree_hd.glb';
props.set(tree,{height:plazaHeight});
// Also used as cargo or animated rig pieces. Only scenery needs a profile.
const parts = new Set(['xmas_santa_hd.glb','xmas_reindeer_hd.glb','xmas_sleigh_hd.glb']);

function source(doc) {
  const root = doc.getRoot(), nodes = root.listNodes();
  if (nodes.length!==1 || nodes[0].getMesh()?.listPrimitives().length!==1 ||
      root.listSkins().length || root.listAnimations().length) return;
  return nodes[0].getMesh().listPrimitives()[0];
}

function geometry(doc) {
  const prim = source(doc);
  if(!prim)throw Error('No unique surface');
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(prim.getAttribute('POSITION').getArray().slice(),3));
  const normal=prim.getAttribute('NORMAL');
  if(normal)geo.setAttribute('normal',new BufferAttribute(normal.getArray().slice(),3));
  if(prim.getIndices())geo.setIndex(new BufferAttribute(prim.getIndices().getArray(),1));
  geo.applyMatrix4(new Matrix4().fromArray(doc.getRoot().listNodes()[0].getWorldMatrix()));
  geo.computeBoundingBox();
  return geo;
}

export function contacts(full, file, lm, walls) {
  const geo = geometry(full);
  const bounds = {min:geo.boundingBox.min.toArray(),max:geo.boundingBox.max.toArray()};
  let samples;
  if(lm){
    geo.applyMatrix4(fitMatrix(lm, bounds));
    const tops = new Tops();
    tops.add(geo);
    const { top, ...grid } = tops.fields[0];
    const site = [lm.id,lm.x,lm.z,lm.L,lm.W,lm.a,lm.h];
    samples = writeSamples({bounds,site,grid},{piers:pierSamples(geo,walls),top});
  }else{
    const spec=props.get(file);
    if(!spec) return gzipSync(writeSamples({bounds},{}));
    const b=geo.boundingBox,size=b.getSize(new Vector3());
    const span=spec.height ? spec.height/size.y : spec.length/Math.max(size.x,size.z);
    fitPosition(geo,new Vector3(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2),span);
    const {lo,hi,...section}=profile(geo);
    const state={bounds,span,section}, grids={lo,hi};
    // The same mesh has a 20 m park staging and a 3.4 m garden staging.
    // Their sample grids have different cell counts, not just a scale.
    if(file==='xmas_snowman_hd.glb'){
      const small=geometry(full);
      const s=state.smallSpan=GARDEN_SNOWMAN / size.y;
      const {min,max}=small.boundingBox;
      fitPosition(small,new Vector3(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2),s);
      const {lo:a,hi:b,...garden}=profile(small);
      state.garden=garden;
      grids.smallLo=a;grids.smallHi=b;
    }
    if(file===tree)grids.lights=treeLights(geo);
    samples=writeSamples(state,grids);
  }
  return gzipSync(samples,{level:7});
}

// Only reduce the distant render mesh of single-surface, opaque scenery.
// Protect UV seams with attribute-aware error and keep the authored normals.
async function reduce(prim,target,tolerance) {
  await MeshoptSimplifier.ready;
  weldPrimitive(prim);
  const p = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0');
  const idx = prim.getIndices(), triangles = idx.getCount()/3;
  if(triangles < target*1.3 || !uv || !p)return false;
  const [indices] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(idx.getArray()),p.getArray(),3,uv.getArray(),2,[.05,.05],
    null,target*3,tolerance,['Permissive']);
  if(!indices.length || indices.length>triangles*1.65) return false;
  const [map,length] = MeshoptSimplifier.compactMesh(indices);
  for(const attr of prim.listAttributes()){
    const input = attr.getArray(), cols = attr.getElementSize(), out = new input.constructor(length*cols);
    for(let i=0;i<map.length;++i)if(map[i]<length){
      for(let j=0;j<cols;++j)out[map[i]*cols+j]=input[i*cols+j];
    }
    attr.setArray(out);
  }
  idx.setArray(length>65535?indices:new Uint16Array(indices));
  return true;
}

export async function firstView({io,file,original,full,far,lm,walls,sharp,encodeDoc}) {
  // The Chrysler Building has an additional shop-dependent taper. Keep
  // the ordinary path there. All other landings use the fixed map fit.
  if(!lm && !props.has(file) && !parts.has(file)) return;
  if(lm && (lm.id==='chrysler' || !far))return;
  const doc=await io.readBinary(original);
  const prim=source(doc), mat=prim?.getMaterial(), tex=mat?.getBaseColorTexture();
  if(!tex || mat.getAlphaMode()!=='OPAQUE' || mat.getNormalTexture())return;
  let starter=doc;
  if(lm){
    starter=await io.readBinary(far);
    const small=source(starter);
    if(!small?.getAttribute('TEXCOORD_0'))return;
    // Screen-space limit for this LOD is 240 px. Limit position
    // error to 0.15% of the mesh extent, even at a seam.
    await reduce(small,2500,.0015);
    const map=starter.createTexture().setImage(tex.getImage()).setMimeType(tex.getMimeType());
    small.setMaterial(starter.createMaterial().setBaseColorTexture(map));
  }else if(!await reduce(prim,file===tree?16000:4400,.0058))return;

  const color=source(starter).getMaterial().getBaseColorTexture();
  const side=file===tree?384:192;
  const image=await sharp(tex.getImage()).resize({width:side,height:side,fit:'inside',withoutEnlargement:true})
    .jpeg({quality:86,chromaSubsampling:'4:4:4'}).toBuffer();
  if(image.length<color.getImage().length)color.setImage(image).setMimeType('image/jpeg');
  const primary=await encodeDoc(starter);
  const sample=contacts(await io.readBinary(full),file,lm,walls);
  return {primary,sample};
}
