// Signed distance to the actual mapped curb, at all parts of the viaduct
// that might obstruct road traffic. Uses the same OBBs as the riding solver.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SolidField} from '../../src/contacts.js';
import {expandCity,omitBridgeTowers} from '../../src/island/world.js';
import {sections} from '../../src/valley/index.js';
import {along,median,valley,trainView} from '../../src/valley/alignment.js';

const load=name=>JSON.parse(readFileSync('public/'+name+'.json','utf8'));
const city=expandCity(load('city'),load('island/island'),load('island/shops'),load('island/banks'));
omitBridgeTowers(city);
const field=new SolidField();
const all=sections(null,field).flatMap(b=>b.shapes);
const lower=all.filter(s=>s.y0<4.65);

const segs=[];
for(const r of city.roads){
  const p=r.p;
  for(let i=2;i<p.length;i+=2){
    const a=p[i-2],b=p[i-1],c=p[i],d=p[i+1];
    if(Math.max(a,c)<valley.x-244||Math.min(a,c)>valley.x+244||
       Math.max(b,d)<valley.z-376||Math.min(b,d)>valley.z+376)continue;
    segs.push({a,b,c,d,n:r.n,k:r.k,r:r.w/2,bike:r.k===1&&!!r.bk});
  }
}

function gap(o,{a,b,c,d,r}){
  const u=(a-o.x)*o.c-(b-o.z)*o.s,v=(a-o.x)*o.s+(b-o.z)*o.c;
  const x=(c-a)*o.c-(d-b)*o.s,z=(c-a)*o.s+(d-b)*o.c;
  const dx=(U,V)=>Math.hypot(Math.max(0,Math.abs(U)-o.hw),Math.max(0,Math.abs(V)-o.hd));
  let closest=Math.min(dx(u,v),dx(u+x,v+z));
  // Test both endpoints against the rectangle and all four corners
  // against the segment. The remaining case is a segment crossing a face.
  for(const j of [-1,1]){
    const A=o.hw*j-u,B=o.hd*j-v;
    if(x&&A/x>=0&&A/x<=1&&Math.abs(v+z*A/x)<=o.hd)closest=0;
    if(z&&B/z>=0&&B/z<=1&&Math.abs(u+x*B/z)<=o.hw)closest=0;
    for(const k of [-1,1]){
      const C=k*o.hd-v;
      const t=Math.max(0,Math.min(1,(x*A+z*C)/(x*x+z*z||1)));
      closest=Math.min(closest,Math.hypot(x*t-A,z*t-C));
    }
  }
  return closest-r-(o.round?o.radius:0);
}
function evaluate(segments){
  let min=Infinity,worst,blocked=0;
  for(const o of lower){
    let hit=false;
    for(const s of segments){
      const d=gap(o,s);
      if(d<min){min=d;worst={...along(o),base:o.y0,road:s.n};}
      if(d<0)hit=true;
    }
    if(hit)blocked++;
  }
  return {segments:segments.length,min,worst,blocked};
}
const roads=evaluate(segs.filter(r=>r.k===0));
const bike=evaluate(segs.filter(r=>r.bike));
const foot=evaluate(segs.filter(r=>r.k===1&&!r.bike));
let trees=0;
for(let i=0;i<city.trees.length;i+=3)
  if(city.trees[i+2]&&median(city.trees[i],city.trees[i+1]))trees++;
// Keep the bridge launch aimed into the same lane on the other side.
const view=trainView(),west=segs.filter(r=>r.k===0&&r.n==='West 125th Street');
let edge=Infinity,centre=Infinity;
for(let i=0;i<=425;i++){
  const x=view.x+Math.sin(view.yaw)*i*.25,z=view.z-Math.cos(view.yaw)*i*.25;
  assert.ok(!field.hit(x,z,.02,2.18,.64));
  let nearest=Infinity,offset,w;
  for(const {a,b,c,d,r} of west){
    const u=c-a,v=d-b,s=Math.hypot(u,v);
    if(!s)continue;
    const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(s*s)));
    const dist=Math.hypot(x-a-t*u,z-b-t*v);
    if(dist<nearest){
      nearest=dist;w=r;
      const dir=Math.sin(view.yaw)*u-Math.cos(view.yaw)*v;
      offset=Math.sign(dir)*(u*(z-b)-v*(x-a))/s;
    }
  }
  centre=Math.min(centre,offset);
  edge=Math.min(edge,w-nearest);
}
console.log(JSON.stringify({all:all.length,lower:lower.length,roads,bike,foot,trees,edge,centre},null,2));
assert.ok(lower.length>300&&roads.min>.31&&roads.segments>25);
assert.equal(roads.blocked,0);
assert.equal(bike.blocked,0);
assert.equal(foot.blocked,0);
assert.ok(foot.min>.7);
assert.equal(trees,0);
assert.ok(edge>1.5&&centre>2.5);
