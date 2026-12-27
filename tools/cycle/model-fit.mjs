// Optional regression scan of all current car assets. From the repository
// root, node tools/cycle/model-fit.mjs [path/to/devcache.json].
// No image data leaves the device. The atlas is stubbed for geometry only.
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import draco from 'draco3dgltf';
import * as T from 'three';
import {CAR_TYPES} from '../../src/cars.js';
import {fitTrim} from '../../src/midtown/coachwork.js';

const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco.createDecoderModule()
});
const original=JSON.parse(fs.readFileSync('public/models/cars/manifest.json','utf8'));
const web=process.argv[2]?JSON.parse(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).__GAME_MODELS__):null;
const packs=new Map();
function model(type,packed){
  const key='cars/'+original[type].file;
  if(!packed)return io.read('public/models/'+key);
  const [i,start,size]=web.models[key];
  if(!packs.has(i))packs.set(i,fs.readFileSync('dist/'+web.packs[i][0]));
  return io.readBinary(packs.get(i).subarray(start,start+size));
}
function normalize(doc,type){
  const nodes=doc.getRoot().listNodes().filter(n=>n.getMesh());
  if(nodes.length!==1||nodes[0].getMesh().listPrimitives().length!==1)throw Error('New vehicle layout: '+type);
  const prim=nodes[0].getMesh().listPrimitives()[0],g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(prim.getAttribute('POSITION').getArray(),3));
  g.setAttribute('uv',new T.BufferAttribute(prim.getAttribute('TEXCOORD_0').getArray(),2));
  g.setIndex(new T.BufferAttribute(prim.getIndices().getArray(),1));
  g.applyMatrix4(new T.Matrix4().fromArray(nodes[0].getWorldMatrix()));
  g.computeBoundingBox();
  const size=g.boundingBox.getSize(new T.Vector3());
  if(size.x>size.z)g.rotateY(Math.PI/2);
  if(original[type].flip)g.rotateY(Math.PI);
  g.computeBoundingBox();
  const b=g.boundingBox,dims=CAR_TYPES[type];
  g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
  const L=b.max.z-b.min.z,W=b.max.x-b.min.x,s=Math.min(dims.len/L,(dims.w*1.06)/W);
  g.scale(s,s,s*Math.min(dims.len/(L*s),1.12));g.computeVertexNormals();
  return g;
}
function report(type,source,g){
  const m={hi:g,hiMaterial:new T.ShaderMaterial()};
  if(!fitTrim(type,m,8))throw Error('No mounts: '+type);
  const uniforms=m.hiMaterial.uniforms;
  const body=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide})), ray=new T.Raycaster();
  const out={type,source};
  for(const [end,sign] of [['front',-1],['rear',1]]){
    const distance=(x,y)=>{
      ray.ray.origin.set(x,y,10*sign);
      ray.ray.direction.set(0,0,-sign);
      return (ray.intersectObject(body,false)[0]?.point.z??0)*sign;
    };
    const {position:p,aPanel:panel}=m.hi.attributes;
    let face=0,back=Infinity;
    for(let i=0;i<p.count;i++){
      const depth=p.getZ(i)*sign;
      if(depth<0||panel.getX(i)===0)continue;
      if(panel.getX(i)===2)face=Math.max(face,depth);
      back=Math.min(back,depth);
    }
    const y=uniforms.uTrim.value[sign<0?'y':'x'];
    const hits=[];
    for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++)hits.push(distance(.174*i/6,y+.087*j/4));
    const {x:cx,y:cy,z:w,w:h}=uniforms[sign<0?'uHead':'uTail'].value;
    const bias=uniforms.uLensFit.value;
    const cutoff=sign<0?bias.x:bias.y,tilt=sign<0?bias.z:bias.w;
    let lit=0,total=0;
    for(const side of [-1,1])for(let i=-5;i<=5;i++)for(let j=-3;j<=3;j++){
      const dx=i/5*w*.915;
      const x=(cx+dx)*side, y=cy+j/3*h*.915+tilt*dx;
      const bed=type==='pickup'&&sign>0&&y>.628&&Math.abs(x)<.753;
      if(distance(x,y)>(bed?2.396:cutoff))lit++;
      total++;
    }
    const clamped=n=>+(n*1000).toFixed(2);
    const min=clamped(face-Math.max(...hits)),anchor=hits.filter(z=>z>back).length;
    out[end]={gapMM:min,plateIntersections:anchor+'/'+hits.length,lampHits:lit+'/'+total};
    if(min<3||!anchor||lit<total*.95)process.exitCode=1;
  }
  return out;
}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({}, {get:()=>()=>{}})})};
for(const type of Object.keys(original))for(const packed of web?[false,true]:[false]){
  const body=normalize(await model(type,packed),type);
  const data=report(type,packed?'pack':'glb',body);
  console.log(JSON.stringify(data));
}
