// Compare light/fixture positions with both the original placement and
// the live lane and trunk centres. Uses exactly the public offline extract.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expandCity} from '../../src/island/world.js';
import {address} from '../../src/midtown/sites.js';
import {plots} from '../../src/midtown/addresses.js';
import {entrance,doorway,walkOut} from '../../src/midtown/entrances.js';
import {callSheet} from '../../src/neighbours/places.js';
import {roadEdge,lampsAlong,lampSites} from '../../src/island/kerbs.js';

const load=n=>JSON.parse(readFileSync('public/'+n+'.json','utf8'));
const c=expandCity(load('city'),load('island/island'),load('island/shops'),[]);
const toKerb=roadEdge(c.roads);
const cast=callSheet();
// Independently locate the furnished venues in the source footprints.
const fronts=[];
// Include landmark proxy shells too. An unavailable landmark must not
// produce a second set of seven tenants on the south side of the road.
for(const {p,s,m} of c.buildings){
  if(m||Math.abs(p[0]-465)>350||Math.abs(p[1]+239.5)>300)continue;
  let area=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];
  for(let i=0;i<p.length;i+=2){
    const j=(i+(area<0?-2:2)+p.length)%p.length;
    const x0=p[i],z0=p[i+1],x1=p[j],z1=p[j+1];
    if(Math.hypot(x1-x0,z1-z0)<=3.38)continue;
    const site=address(s,x0,z0,x1,z1);
    if(site)fronts.push({site,x0,z0,x1,z1});
  }
}
const paths=fronts.flatMap(plots).map(p=>{
  const {doorX}=entrance(p.id,p.kind);
  return {...p,door:doorway(p,doorX,0,0),spawn:doorway(p,doorX,walkOut,0)};
});
assert.equal(paths.length,32);
assert.equal(new Set(paths.map(p=>p.id)).size,32);
const fit=lampSites(c,toKerb,cast,fronts);
let doorGap=Infinity;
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
    if(Math.abs(p.x-465)<300&&Math.abs(p.z+239.5)<300){
      for(const {door,c,s} of paths){
        const dx=p.x-door.x,dz=p.z-door.z;
        const t=Math.max(0,Math.min(walkOut,dx*s+dz*c));
        doorGap=Math.min(doorGap,Math.hypot(dx-t*s,dz-t*c));
      }
    }
    const gap=nearest(p.x,p.z);
    if(gap<1.24)after++;
    closest=Math.min(closest,gap);
    assert.ok(toKerb(p.x,p.z,y<6?y-4:y-8,true)>.309);
    for(const s of cast)assert.ok((s.tx-p.x)**2+(s.tz-p.z)**2>=1.36**2);
  });
}
console.log(JSON.stringify({tested,before,after,retained,moved,omitted,closest,doorGap},null,2));
assert.ok(doorGap>=1.08 && Number.isFinite(doorGap));
assert.equal(after,0);assert.ok(before>0&&tested>2000);
assert.ok(omitted<.1*tested);
