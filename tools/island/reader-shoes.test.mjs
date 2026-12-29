// Independent foot-contact check on the unmodified Tripo source files.
// READER_HZ=120 READER_SOLES=shoe-after.json node --test reader-shoes.test.mjs
import {writeFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,PlaneGeometry,Vector3,Box3} from 'three';
import {hallway} from '../../src/neighbours/hall.js';
import {poseSampler} from '../../src/pose.js';
import {stops} from '../../src/cycle/delivery-stops.js';
import {guest} from './bind-rig.mjs';
import {performer} from '../../src/neighbours/actor.js';
import {readerMotion} from '../../src/neighbours/paper-grip.js';
import {stepsFor} from '../../src/neighbours/paper-steps.js';
import {foldedEdition} from '../../src/cycle/edition.js';

const hz=Number(process.env.READER_HZ||30);
const sides=hz>=60?[-.39,-.36,0,.36,.39]:[0];
const fmt=v=>v.toArray().map(n=>Math.round(n*1000)).join(' ');
const result={hz,method:'Full door-to-wave local poses. Compare sole vertices over their actual step when planted. Use all skin vertices against solid treads, jambs and swinging door. Metres in scene, reported gaps in mm. Positive stance gap means above the actual horizontal support.',cases:[]}
const point=x=>+x.toFixed(6)
const mm=x=>+(x*1000).toFixed(5)
// Take the sill bounds from the actual grouped entrance mesh. Clip the
// shoe triangles against that rectangle, including edges which cross it
// without a vertex directly above it.
function threshold(n,w){
 const h=hallway(new Group(),{n,w,seed:0,paint:0x663311},true);
 const room=h.root.getObjectByName('Early light • front hall');
 const {position:p,normal:q}=room.geometry.attributes;
 const box=new Box3();
 for(let i=0;i<p.count;i++){
   const v=new Vector3().fromBufferAttribute(p,i);
   if(q.getY(i)>.99&&v.y>0&&v.y<.024&&v.z>-.02)box.expandByPoint(v);
 }
 assert.ok(Math.abs(box.max.y-.011)<1e-6&&box.min.z<0&&box.max.z<.08);
 return box;
}
function slice(points,key,sign,edge){
 const result=[];let a=points.at(-1);
 for(const b of points){
   if((a[key]*sign>edge*sign)!==(b[key]*sign>edge*sign))
     result.push(a.clone().lerp(b,(edge-a[key])/(b[key]-a[key])));
   if(b[key]*sign<=edge*sign)result.push(b);
   a=b;
 }
 return result;
}
function overSill(tris,{min,max},floor){
 let low=Infinity;
 for(const tri of tris){
   const [a,b,c]=tri;
   if(Math.max(a.z,b.z,c.z)<min.z||Math.min(a.z,b.z,c.z)>max.z||Math.min(a.y,b.y,c.y)>low)continue;
   const span=slice(slice(tri,'z',-1,min.z),'z',1,max.z);
   for(const p of slice(slice(span,'x',-1,min.x),'x',1,max.x))low=Math.min(low,p.y);
 }
 return 1000*(low-floor-max.y);
}
for(const stop of stops)test('Soles on actual treads • '+stop.number,async()=>{
 const original=await guest(stop.kit);
 const n=stop.number===53?6:7,w=1.36,Y=.171*n,run=.512+(n-1)*.267;
 for(const side of sides){
 const actor=performer(original.source,1.724,stop.kit,3,{reader:true});
 const walk=stepsFor({n,w,run},side,actor.hipHeight,stop.style);
 const page=new Mesh(new PlaneGeometry(.574,.393)),roll=new Mesh(foldedEdition());
 const motion=readerMotion(actor,page,roll,walk,side,stop.kit);
 const mesh=actor.rig.getObjectByProperty('isSkinnedMesh',true);
 const {position,skinWeight,skinIndex}=mesh.geometry.attributes,skin=mesh.skeleton;
 const sampler=poseSampler(mesh),V=Array.from({length:position.count},()=>new Vector3());
 const gaze=stop.number===38?.633:stop.number===53?-.65:-.621;
 const frames=(t,age)=>{
   const a=walk.sample(t,gaze,age);
   motion.update(t,a,gaze);
   actor.rig.updateMatrixWorld(true);sampler.prepare();
   for(let i=0;i<V.length;i++)sampler.sample(i,V[i]);
   return a;
 };
 const m={actor,mesh,run,V,group:V.map((p,i)=>{
   let primary=0;
   for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,primary))primary=j;
   return skin.bones[skinIndex.getComponent(i,primary)].name.replace(/^mixamorig:?/i,'');
 })};
 const shoe=m.group.map((name,i)=>/Foot|Toe/.test(name)?(name.startsWith('Left')?1:0):-1)
 const sill=threshold(n,w),shoeFaces=[],index=mesh.geometry.index.array;
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2];
   if(shoe[a]>=0||shoe[b]>=0||shoe[c]>=0)shoeFaces.push([V[a],V[b],V[c]]);
 }
 const watch={minSillGapMm:Infinity,number:stop.number,kit:stop.kit,side,timing:{walk:walk.end,pick:walk.pick,unfold:walk.unfold,steps:walk.steps.map(s=>[s.j,s.at,s.end])},
  frames:0,ankleErrorMm:0,stairMm:0,doorMm:0,shoeSinkMm:0,stance:[{count:0,lowMm:999,highMm:-999},{count:0,lowMm:999,highMm:-999}]}
 const sample=new Set([-.22,0,.406,1.104,1.156,walk.end,walk.pick,walk.unfold,...walk.steps.flatMap(s=>[s.at,s.end])])
 for(let i=Math.ceil(-.22*hz);i<=Math.floor((walk.unfold+3)*hz);i++)sample.add(i/hz)
 for(const t of [...sample].sort((a,b)=>a-b)){
  const a=frames(t,t<walk.unfold+.6?20:t-walk.unfold-.6)
  if(t<3.316)watch.minSillGapMm=Math.min(watch.minSillGapMm,overSill(shoeFaces,sill,Y));
  const c=Math.cos(a.open),b=Math.sin(a.open)
  const soles=[Infinity,Infinity],rise=a.walk.feet.map(f=>Math.round(f[1]/.171))
  for(let i=0;i<m.V.length;i++){
   const p=m.V[i],{x,y,z}=p
   const step=Math.min(n,Math.max(0,1+Math.floor((m.run-z)/.267)))
   const gap=y-.171*step,depth=Math.min(-gap,m.run-(step-1)*.267-z)
   if(depth*1000>watch.stairMm){
    watch.stairMm=mm(depth)
    watch.worst={t:point(t),id:i,name:m.group[i],point:fmt(p),step}
   }
   if(shoe[i]>=0){
    const j=shoe[i]
    if(step===rise[j]&&gap<soles[j])soles[j]=gap
    if(depth*1000>watch.shoeSinkMm)watch.shoeSinkMm=mm(depth)
   }
   if(t<3.316){
    const u=c*(x+w/2)-b*(z-.088),v=b*(x+w/2)+c*(z-.088)
    const door=Math.min(u,w-u,y-Y+.006,Y+2.215-y,v+.067,.011-v)
    const jamb=Math.min(Math.abs(x)-w*.5+.025,z+.19,.16-z,y-Y)
    if(door>0||jamb>0)watch.doorMm=Math.max(watch.doorMm,mm(door),mm(jamb))
   }
  }
  for(let j=0;j<2;j++){
   const [x,y,z]=a.walk.feet[j],ankle=m.actor.feet[j]
   const miss=Math.hypot(ankle.x-x,ankle.y-y-m.actor.ankles[j],ankle.z-z)
   watch.ankleErrorMm=Math.max(watch.ankleErrorMm,mm(miss))
   if(walk.steps.some(s=>s.j===j&&t>s.at&&t<s.end))continue
   if(!Number.isFinite(soles[j]))throw Error(stop.number+' '+side+' '+t+' '+j+' missing support')
   const stance=watch.stance[j]
   stance.count++
   if(mm(soles[j])<stance.lowMm){stance.lowMm=mm(soles[j]);stance.lowAt=point(t)}
   if(mm(soles[j])>stance.highMm){stance.highMm=mm(soles[j]);stance.highAt=point(t)}
  }
  if(stop.number===83&&t===1.156){
   const id=5306,weights=[]
   for(let k=0;k<4;k++)if(skinWeight.getComponent(id,k)>0){
    const bone=skin.bones[skinIndex.getComponent(id,k)]
    weights.push([bone.name,point(skinWeight.getComponent(id,k))])
   }
   watch.leftHeel={t,id,weights,soleMm:mm(soles[1]),vertexMm:mm(m.V[id].y-Y),stepHeight:Y,
    bindMm:mm(position.getY(id)*1.724),target:a.walk.feet[1].map(point),ankle:m.actor.feet[1].toArray().map(point)}
  }
  watch.frames++
 }
 motion.dispose();actor.release();page.geometry.dispose();roll.geometry.dispose();
 watch.minSillGapMm=point(watch.minSillGapMm);
 result.cases.push(watch);
 assert.ok(watch.minSillGapMm>0&&watch.minSillGapMm<200,JSON.stringify(watch));
 assert.ok(watch.doorMm<.01&&watch.stairMm<.01,JSON.stringify(watch));
 assert.ok(watch.ankleErrorMm<.01,JSON.stringify(watch));
 for(const s of watch.stance)assert.ok(s.lowMm>-.01&&s.highMm<.01&&s.count>hz*5,JSON.stringify(s));
 if(watch.leftHeel){
   assert.ok(Math.abs(watch.leftHeel.soleMm)<.01);
   assert.ok(watch.leftHeel.vertexMm>=0);
   assert.equal(watch.leftHeel.weights.length,1);
   assert.ok(watch.leftHeel.weights[0][0].endsWith('LeftFoot'));
 }
 }
 original.release();
});
test('all footfalls covered',()=>{
 assert.equal(result.cases.length,stops.length*sides.length);
 if(process.env.READER_SOLES)writeFileSync(process.env.READER_SOLES,JSON.stringify(result,null,2));
});
