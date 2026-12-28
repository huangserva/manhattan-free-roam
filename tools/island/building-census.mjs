// node tools/island/building-census.mjs [--lots]
// Per-footprint census of the authored street layers. Counts are game
// records, not real estate units or a walk-through test. Map geometry
// derives from © OpenStreetMap contributors, ODbL. See ASSETS.md.
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {placeLandmarks,streetBodies} from '../../src/landmarks.js';
import {expandCity,omitBridgeTowers} from '../../src/island/world.js';
import {shareFronts,hidesFront} from '../../src/island/party-walls.js';
import {address} from '../../src/midtown/sites.js';
import {plots,directory} from '../../src/midtown/addresses.js';
import {Colliders} from '../../src/collide.js';
import {orderOf} from '../../src/island/lofts.js';
import {isRowHome} from '../../src/island/porches.js';
import {districtAt} from '../../src/island/boroughs.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {frontages} from '../../src/midtown/blocks-fronts.js';
import {siteGrid,span,stats,context,code} from '../../src/midtown/block-sites.js';

const load=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url)));
const map=load('city'),extension=load('island/island');
const count=map.buildings.length,source=map.buildings.concat(extension.buildings);
// frontCourt replaces some row-house objects when it sets their doors
// back. An enumerable symbol follows that spread, never the generated roof.
const original=Symbol('source row');
source.forEach((b,i)=>{b[original]=i;});
const city=expandCity(map,extension,load('island/shops'),load('island/banks'),load('island/prints'));
omitBridgeTowers(city);
shareFronts(city.buildings);

function rooms(b){
  if(b.gameShop)return [b.gameShop.id];
  if(b.m||b.lm!=null)return [];
  const p=b.p,ids=[];
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length,x0=p[i],z0=p[i+1],x1=p[j],z1=p[j+1];
    if(Math.hypot(x0-x1,z0-z1)<3.38||hidesFront(b,x0,z0,x1,z1))continue;
    const site=address(b.s,x0,z0,x1,z1);
    if(site)for(const s of plots({x0,z0,x1,z1,site}))ids.push(s.id);
  }
  return ids;
}

// Keep original identity across skipped bridge towers and the additional
// upper floors. Do not count a roof extension as another ground address.
const records=source.map((b,id)=>({
  id,part:id<count?'midtown':'outside',area:districtAt(b.p[0],b.p[1]).id,
  upper:!!b.m,buildingPart:!!b.pt,tagged:b.lm!=null,osm:b.osm,h:b.h,inUse:false,doors:[]
}));
// Capture source landmark tags first. Columbus Circle also marks five
// local parts as landmarks at runtime when it replaces the island.
// Apply the hand-fitted collision profiles before evaluating visibility.
// New contact surfaces must never count as additional map records.
const {prow,circle,shed,parkArch,concourse}=placeLandmarks(new Scene(),city,new Map());
const bodies=streetBodies(city.buildings,prow,circle,shed,parkArch,concourse);
for(const b of city.buildings){
  const r=records[b[original]];
  if(!r)continue;
  const row=isRowHome(b);
  Object.assign(r,{row,loft:orderOf(b,row),inUse:true,terrace:!!b.terraced,doors:rooms(b)});
}

const grid=siteGrid(city),colliders=new Colliders(bodies),g=new BlockBatch();
for(const [key,cell] of grid){
  if(!cell.roads.length)continue;
  const i=Math.round(key/65536),j=key-code(i,0),x=i*span,z=j*span;
  const slot={stats:stats(),solids:[],owner:{visible:true}};
  const B=context(g,colliders,slot,x,z,cell.roads);
  B.streetTrees=[];
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    const trees=grid.get(code(a,b))?.trees;
    if(trees)B.streetTrees.push(...trees);
  }
  g.reset();
  let vertices=0,bays=0,courts=0;
  B.record=b=>{
    const r=records[b[original]],n=g.count-vertices;
    const a=slot.stats.apartments-bays,c=slot.stats.courts-courts;
    if(r&&n){
      r.quads=(r.quads||0)+n/4;
      if(a)r.apts=(r.apts||0)+a;
      if(c)r.skirts=(r.skirts||0)+c;
    }
    vertices=g.count;bays=slot.stats.apartments;courts=slot.stats.courts;
  };
  // Standard static pass, before optional awnings and active actors.
  // The coverage metric requires emitted geometry, not just proximity.
  frontages(B,city,colliders,x,z,span,[]);
}
const ground=records.filter(r=>r.inUse&&!r.upper);
const ids=ground.flatMap(r=>r.doors);
const expected=[...city.island.shops.map(s=>s.id),...directory.keys()];
const unique=new Set(ids);
if(unique.size!==ids.length||ids.length!==expected.length||expected.some(id=>!unique.has(id))){
  throw new Error('Entrance count or identity differs from the shop directory');
}
const specific=r=>r.quads||r.doors.length||r.loft||r.row||r.terrace;
const summary=rows=>Object.fromEntries(Object.entries({
  ground:r=>true,streetGeometry:r=>r.quads,shopBuildings:r=>r.doors.length,
  loft:r=>r.loft,row:r=>r.row,terrace:r=>r.terrace,apartmentTrim:r=>r.apts,
  courtWindows:r=>r.skirts,trimOrCourt:r=>r.apts||r.skirts,
  withDetail:specific,other:r=>!specific(r),landmarkOnly:r=>r.tagged&&!specific(r),
  // A building:part can also belong to a landmark. Count landmarks
  // first to keep this breakdown disjoint.
  partOnly:r=>!r.tagged&&r.buildingPart&&!specific(r),
  otherOutline:r=>!r.tagged&&!r.buildingPart&&!specific(r),
}).map(([k,f])=>[k,rows.filter(f).length]));
const counts={};
for(const [k,rows] of [['midtown',ground.filter(r=>r.part==='midtown')],['whole',ground]]){
  counts[k]={...summary(rows),entrances:rows.reduce((sum,r)=>sum+r.doors.length,0)};
}
const result={sourceRows:source.length,originalRows:count,cells:grid.size,counts};
if(process.argv.includes('--lots'))result.records=records;
console.log(JSON.stringify(result,null,result.records?0:2));
