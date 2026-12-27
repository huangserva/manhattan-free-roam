// Compare light/fixture positions with both the original placement and
// the live lane and trunk centres. Uses exactly the public offline extract.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expandCity} from '../../src/island/world.js';
import {callSheet} from '../../src/neighbours/places.js';
import {roadEdge,lampsAlong,lampSites} from '../../src/island/kerbs.js';

const load=n=>JSON.parse(readFileSync('public/'+n+'.json','utf8'));
const c=expandCity(load('city'),load('island/island'),load('island/shops'),[]);
const toKerb=roadEdge(c.roads);
const cast=callSheet();
const fit=lampSites(c,toKerb,cast);
const map=new Map(),bin=(i,j)=>i*100000+j;
for(let i=0;i<c.trees.length;i+=3){
  const x=c.trees[i],z=c.trees[i+1],id=bin(Math.floor(x/6),Math.floor(z/6));
  if(!map.has(id))map.set(id,[]);
  map.get(id).push({x,z});
}
const nearest=(x,z)=>{
  let d=Infinity;
  const u=Math.floor(x/6),v=Math.floor(z/6);
  for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
    const rows=map.get(bin(i,j));if(!rows)continue;
    for(const p of rows)d=Math.min(d,(x-p.x)**2+(z-p.z)**2);
  }
  return Math.sqrt(d);
};
let tested=0,before=0,after=0,retained=0,moved=0,omitted=0,closest=Infinity;
for(const r of c.roads){
  lampsAlong(r,toKerb,(x,y,z,nx,nz)=>{
    const p=fit(x,y,z,nx,nz);
    if(y>8.3||c.island.grid.reserved(x,z,.46))return;
    tested++;
    if(nearest(x,z)<1.24)before++;
    if(!p){omitted++;return;}
    if(p.x!==x||p.z!==z)moved++;else retained++;
    const gap=nearest(p.x,p.z);
    if(gap<1.24)after++;
    closest=Math.min(closest,gap);
    assert.ok(toKerb(p.x,p.z,y<6?y-4:y-8,true)>.309);
    for(const s of cast)assert.ok((s.tx-p.x)**2+(s.tz-p.z)**2>=1.36**2);
  });
}
console.log(JSON.stringify({tested,before,after,retained,moved,omitted,closest},null,2));
assert.equal(after,0);assert.ok(before>0&&tested>2000);
assert.ok(omitted<.1*tested);
