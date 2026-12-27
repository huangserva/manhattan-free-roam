// Run with node tools/island/matinee-check.mjs. Only the offline checks
// use these exact counts. The game fits canopies to the supplied street map.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {expandCity,omitBridgeTowers} from '../../src/island/world.js';
import {shareFronts} from '../../src/island/party-walls.js';
import {playbills,mount,ELM,RIVER} from '../../src/matinee/plans.js';
import {frontPieces} from '../../src/matinee/facade.js';

const load=name=>JSON.parse(readFileSync(new URL('../../public/'+name+'.json',import.meta.url),'utf8'));
const city=expandCity(load('city'),load('island/island'),load('island/shops'),load('island/banks'));
omitBridgeTowers(city);
shareFronts(city.buildings);
const world=new Colliders(city.buildings),contacts=new SolidField();
const slots=playbills(city,world);
const venues=city.island.shops;
assert.equal(venues.length,new Set(venues.map(s=>s.name)).size);
assert.equal(venues.find(s=>s.id===RIVER).kind,'cafe');
assert.equal(slots.find(q=>q.s.id===ELM).style,0);
const geo=new Map(),plans=[];
let v=0;
for(const q of slots){
  const {s,tall,style,deep,w}=q;
  const key=2*style+Number(tall);
  if(!geo.has(key))geo.set(key,frontPieces(q));
  const g=geo.get(key);
  v=Math.max(g.attributes.position.count,v);
  const outer=[[-w,.04],[w,.04],[w,deep],[-w,deep]].map(p=>s.along(...p));
  for(const a of plans){
    if((s.x-a.s.x)**2+(s.z-a.s.z)**2>14**2)continue;
    function separate(site,points){
      const us=points.map(p=>site.s.u(p.x,p.z)),ds=points.map(p=>site.s.d(p.x,p.z));
      return Math.min(...us)>site.w||Math.max(...us)<-site.w||
        Math.min(...ds)>site.deep||Math.max(...ds)<.04;
    }
    assert.ok(separate(a,outer)||separate(q,a.outer),s.id+' crosses '+a.s.id);
  }
  plans.push({...q,outer});
  const parts=mount(q,contacts);
  assert.equal(parts.length,tall?2:1);
  // Check real world orientation independently of local clearance checks.
  for(let i=-1;i<=1;i++){
    const p=s.along(i*(w-.17),deep*.93);
    assert(!contacts.query(p.x,p.z,0,4,.16));
    assert(contacts.query(p.x,p.z,4.4,4.8,.16));
    assert.equal(Boolean(contacts.query(p.x,p.z,7.2,7.6,.08)),!i&&tall);
  }
}
const data={theatres:venues.filter(s=>s.kind==='theatre').length,
  districts:new Set(slots.map(q=>q.s.district.id)).size,
  marquees:slots.length,blades:slots.filter(q=>q.tall).length,
  graphics:new Set(slots.map(q=>q.style)).size,geometries:geo.size,
  maxVertices:v,contacts:contacts.counts};
assert.equal(data.marquees,188);
assert.equal(data.blades,177);
assert.equal(data.districts,36);
console.log(JSON.stringify(data));
