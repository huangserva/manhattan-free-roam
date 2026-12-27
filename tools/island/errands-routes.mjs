// Position and guidance audit. Runs against the installed map, without
// loading the browser or touching player data. It checks the road network,
// not the physical conditions at the time of riding.
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'.');
const lib=file=>import(pathToFileURL(join(root,'src/island',file+'.js')));
const {expandCity,waterfront}=await lib('world');
const {fieldBook,spotOf}=await lib('passport');
const {Colliders}=await lib('../collide');
const {Streets}=await lib('streets');
const {nextTurn,sample,toDoor}=await lib('turns');
const data=name=>JSON.parse(readFileSync(join(root,'public',name+'.json'),'utf8'));
const city=expandCity(...['city','island/island','island/shops','island/banks'].map(data));
const {jobs}=fieldBook(city.island.shops,[],null);
assert.equal(jobs.length,36);
const streets=new Streets(city.roads);
const result=[];
function lastMetres(job){
  const goal=spotOf(job.to);
  const buildings=new Colliders(city.buildings);
  const water=waterfront(city);
  const wall=(x,z)=>buildings.hit(x,z,.4,1.85,.17)||water(x,z);
  // Two actual handlebar positions on the same side of Madison Avenue.
  // Snapping someone here back to the centreline used to say "turn around".
  return [
    {x:2063.915,z:-2606.494,yaw:-2.637,y:1.7},
    {x:2061.221,z:-2601.433,yaw:-2.651,y:1.7}
  ].map(p=>{
    const through=nextTurn(p,p.yaw,streets.route(p,goal,true));
    const direct=toDoor(p,goal,wall);
    assert.ok(direct?.door,'No direct approach from the pavement');
    const step=nextTurn(p,p.yaw,direct);
    const metres=Math.hypot(goal.x-p.x,goal.z-p.z);
    assert.ok(step.turn==='end' && Math.abs(step.remaining-metres)<.01);
    assert.equal(toDoor(p,goal,()=>true),null,'Never guide through solid walls');
    return {p,through,step};
  });
}
for(const job of jobs)for(const bike of [false,true]){
  const a=job.from.spawn,b=job.to.spawn;
  const path=streets.route(a,b,bike);
  const label=job.id+(bike?' bike':' walk');
  assert.ok(path,label);
  const {pts,legs,length}=path;
  assert.ok(pts.length===2*(legs.length+1)&&legs.length&&pts.every(Number.isFinite),label);
  const next=nextTurn(a,a.yaw,path);
  const endpointGap=Math.hypot(pts.at(-2)-b.x,pts.at(-1)-b.z);
  const direct=Math.hypot(b.x-a.x,b.z-a.z);
  // Streets skips an extra vertex if the remaining link is below 2.5 cm.
  assert.ok(endpointGap<.02501&&length+endpointGap+.0001>=direct,label);
  assert.ok(next&&Number.isFinite(next.in)&&Number.isFinite(next.remaining),label);
  // Recompute directions partway along the street just like the HUD. Check
  // that a path still leads to the same door after a change in heading.
  const partial=[];
  for(const fraction of [.37,.72]){
    const p=sample(path,length*fraction);
    const tail=streets.route(p,b,bike);
    assert.ok(tail?.legs.length,label+' missing route at '+fraction);
    const step=nextTurn(p,p.yaw,tail);
    assert.ok(step&&Number.isFinite(step.in)&&Number.isFinite(step.remaining),label);
    const tip=Math.hypot(tail.pts.at(-2)-b.x,tail.pts.at(-1)-b.z);
    assert.ok(tip<.02501,label+' endpoint offset '+tip);
    partial.push({fraction,endpointGap:tip,remaining:step.remaining});
  }
  const unnamedTurn=!next.road&&next.in<next.remaining-2;
  const approach=job.id==='mile'&&bike?lastMetres(job):undefined;
  result.push({id:job.id,type:bike?'bike':'walk',from:job.from.name,to:job.to.name,approach,
    direct,endpointGap,length,legs:legs.length,next,unnamedTurn,partial});
}
console.log(JSON.stringify(result,null,1));
