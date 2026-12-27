// Build stable roadside anchors from this checkout's OSM streets. No downloads.
// Run "node tools/midtown/passing-survey.mjs [game-root] [--write]".
// Printed distances measure centreline spacing, not real-time travel.
import {resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {works} from '../../src/passing/catalog.js';

const root=resolve(process.argv.slice(2).find(s=>!s.startsWith('--'))||'.');
const here=fileURLToPath(new URL('../../src/passing/',import.meta.url));
const moduleAt=file=>import(pathToFileURL(join(root,'src',file)));
const {boroughs,districtAt}=await moduleAt('island/boroughs.js');
const {expandCity,waterfront}=await moduleAt('island/world.js');
const {Colliders}=await moduleAt('collide.js');
const {Streets}=await moduleAt('island/streets.js');
const {routes,quality,along,intervals}=await import('./passing-routes.mjs');
const city=expandCity(...['city','island/island','island/shops','island/banks']
  .map(name=>JSON.parse(readFileSync(join(root,'public',name+'.json'),'utf8'))));
const w=new Colliders(city.buildings);
const water=waterfront(city);
function grid(step) {
  const data=new Map(),bin=x=>Math.floor(x/step);
  function around(x,z,r,fn){
    for(let i=bin(x-r);i<=bin(x+r);i++)for(let j=bin(z-r);j<=bin(z+r);j++){
      const hits=data.get(i*65536+j);
      if(hits) for(const other of hits)if(fn(other))return true;
    }
    return false;
  }
  function insert(item,X=item.x,Z=item.z,r=0){
    for(let i=bin(Math.min(item.x,X)-r);i<=bin(Math.max(item.x,X)+r);i++)
      for(let j=bin(Math.min(item.z,Z)-r);j<=bin(Math.max(item.z,Z)+r);j++){
        const key=i*65536+j;
        if(!data.has(key))data.set(key,[]);
        data.get(key).push(item);
      }
  }
  return {around,insert};
}
const trees=grid(24);
for(let j=0;j<city.trees.length;j+=3)if(city.trees[j+2]>0)
  trees.insert({x:city.trees[j],z:city.trees[j+1],r:Math.min(3.5,1.75+city.trees[j+2]*.093)});
const ways=grid(40),segments=[];
const avenues=/Broadway|Avenue|Parkway|West Side Greenway|River Greenway|Greenway|East Drive|West Drive|Central Park West|Riverside Drive|Canal Street|125th Street|14th Street|34th Street|50th Street|Perry Street|42nd Street/;
for(const road of city.roads){
  if(road.k!==0&&!road.bk)continue;
  const {p,w,n,bk,c}=road;
  const eligible=(road.k===0&&c!==0&&c<3&&n)||bk;
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z;
    const l=Math.hypot(dx,dz);
    if(l<.06)continue;
    const item={x,z,l,dx:dx/l,dz:dz/l,w,name:n||'path',bk,c,main:avenues.test(n)};
    ways.insert(item,x+dx,z+dz,w*.5+3);
    if(eligible && l>10 && (!road.y || !(road.y[i/2]>.18 || road.y[i/2-1]>.18)))
      segments.push(item);
  }
}
function clearance(x,z,road){
  const a=x-road.x,b=z-road.z;
  const u=Math.min(road.l,Math.max(0,a*road.dx+b*road.dz));
  return Math.hypot(a-road.dx*u,b-road.dz*u)-road.w*.5;
}
function safe(x,z,r){
  return !water(x,z) && !w.hit(x,z,.08,6,r) && !city.island.grid.reserved(x,z,r) &&
    !trees.around(x,z,4,t=>(x-t.x)**2+(z-t.z)**2<(t.r+r*.15)**2) &&
    !ways.around(x,z,0,e=>clearance(x,z,e)<r-.055);
}
const fix=n=>Math.round(n*10)/10;
function point(X,Z,dx,dz,side,width,big=true){
  const nx=side*dz,nz=-side*dx;
  const r=big?1.4:.84;
  for(const extra of big?[1.78,2.36,1.54,3.04]:[1.38,.96,2.1]){
    const margin=width*.5+extra;
    const x=fix(X-nx*margin),z=fix(Z-nz*margin);
    if(!safe(x,z,r)) continue;
    if (big && (w.hit(x-nx*.67,z-nz*.67,.05,4,1.44)||w.hit(X,Z,.1,2,.33)))continue;
    return [x,z,Math.round(Math.atan2(nx,nz)*180/Math.PI),fix(margin)];
  }
  return null;
}
function generate(){
  const picks={},events=[],used=grid(125),log=[];
  function record(name,row,street){
    if(!row)throw new Error('No safe point for '+name);
    const [x,z]=row;
    picks[name]=row;
    log.push([name,...row,street]);
    used.insert({x,z,name});
  }
  for(const [name,d,side] of [['village',64,-1],['perry',151,1]]){
    const dx=Math.sin(1.3811),dz=-Math.cos(1.3811);
    record(name,point(-1842.85+d*dx,2359.45+d*dz,dx,dz,side,8.5),'Perry Street');
  }
  const overlaps=(x,z,r)=>used.around(x,z,r,m=>(x-m.x)**2+(z-m.z)**2<r*r);
  for(const area of boroughs){
    if(picks[area.id])continue;
    const options=[];
    for(const road of segments){
      const {x,z,dx,dz,l,w,bk,main}=road;
      const a=area.x-x,b=area.z-z;
      if(Math.abs(a)>l+650||Math.abs(b)>l+650)continue;
      const middle=Math.min(l-5,Math.max(5,a*dx+b*dz));
      for(const offset of [0,-7,7,14,-14,-24,24]){
        const u=middle+offset;
        if(u<5||u>l-5)continue;
        const X=x+dx*u,Z=z+dz*u;
        const dist=Math.hypot(X-area.x,Z-area.z);
        if(dist>625||overlaps(X,Z,82))continue;
        const rank=dist+(w<3?195:0)+(bk?-42:0)+(main?-15:0)+(l<25?16:0)+(w>21?23:0);
        options.push({road,X,Z,rank});
      }
    }
    options.sort((a,b)=>a.rank-b.rank);
    attempt:for(const {road:e,X,Z} of options){
      if(districtAt(X,Z).id!==area.id)continue;
      for(const side of [1,-1]){
        const row=point(X,Z,e.dx,e.dz,side,e.w);
        if(row && districtAt(row[0],row[1]).id===area.id){
          record(area.id,row,e.name);break attempt;
        }
      }
    }
    if(!picks[area.id])throw new Error('No safe site for '+area.id);
  }
  // A second, lighter layer of everyday events. Prioritise actual cycleways.
  const priority=e=>(e.bk?8:0)+(e.main?5:0)+(e.c===1?3:0);
  segments.sort((a,b)=>priority(b)-priority(a) || b.l-a.l);
  for(const e of segments){
    const {x,z,dx,dz,l,w}=e;
    const gap=e.bk?174:e.main||e.c===1?210:276;
    let n=Math.max(1,Math.ceil(l/56));
    for(let j=0;j<n;j++) {
      const u=(j+.5)*l/n, X=x+u*dx,Z=z+u*dz;
      if(overlaps(X,Z,gap+2))continue;
      const side=((X*421+Z*313)|0)%2?1:-1;
      for(const v of [side,-side]){
        const row=point(X,Z,dx,dz,v,w,false);
        if(!row||overlaps(row[0],row[1],gap-6))continue;
        events.push(row.slice(0,3));
        used.insert({x:row[0],z:row[1]});
        break;
      }
    }
  }
  const lines=routes(Streets,city.roads,boroughs);
  const before=quality(lines,used.around);
  for (const maxGap of [470,388]) for(const line of lines){
    for(const [begin,,gap] of intervals(line,used.around)){
      if(gap<maxGap)continue;
      const n=Math.ceil(gap/(maxGap-55));
      for(let j=1;j<n;j++){
        const d=begin+gap*j/n;
        retry:for(const t of [0,15,-15,33,-33,54,-54,76,-76]){
          const {x,z,dx,dz,road}=along(line,d+t);
          if(!road||road.y || overlaps(x,z,85))continue;
          for(const side of [1,-1]){
            const row=point(x,z,dx,dz,side,road.w,false);
            if(!row)continue;
            events.push(row.slice(0,3));
            used.insert({x:row[0],z:row[1]});
            break retry;
          }
        }
      }
    }
  }
  const after=quality(lines,used.around);
  for(const [key] of works)if(!picks[key])throw new Error(key);
  const arr=JSON.stringify;
  const data='// Generated by tools/midtown/passing-survey.mjs from the game map.\n'+
    '// Map data © OpenStreetMap contributors, ODbL. Coordinates in game metres.\n'+
    '// Named objects include a fourth value, the distance to the street centre.\n'+
    'export const spots={\n'+Object.entries(picks).map(([k,v])=>'  '+k+':'+arr(v)+',').join('\n')+'\n};\n'+
    'export const corners=[\n'+events.map((r,i)=>(i%5?'':'  ')+arr(r)+','+(i%5===4?'\n':'')).join('')+'\n];\n';
  if(process.argv.includes('--write'))writeFileSync(join(here,'sites.js'),data);
  return {landmarks:log,recurring:events.length,byteSize:Buffer.byteLength(data),before,after};
}
console.log(JSON.stringify(generate()));
