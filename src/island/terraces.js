// A base building keeps its shop, visible street walls and original
// collision footprint. High wings use the ordinary indexed city geometry
// and prism tests, so the view, shadow and landing surface agree.
import survey from './terrace-data.js';
import {isRowHome} from './porches.js';

function stamp(b){
  let value=17;
  for(const ring of [b.p,...(b.o||[])]){
    value=(31*value+100*ring.length)>>>0;
    for(const n of ring)value=(31*value+Math.round(100*n))>>>0;
  }
  return value;
}

const sections=new Map();
for(const [id,plan,h,rows] of survey){
  let list=sections.get(id);
  if(!list)sections.set(id,list=[]);
  list.push({plan,h,rows});
}

export function prepareTerraces(buildings){
  const blocks=[];
  for(const b of buildings){
    const list=sections.get(b.osm);
    if(!list||b.m||b.wtc||b.terraced||b.nr||b.lm!=null||isRowHome(b))continue;
    const signature=stamp(b);
    const entry=list.find(s=>b.h===s.h&&s.plan===signature);
    if(!entry)continue;
    const upper=entry.rows.at(-1)[1]/10;
    const ox=Math.round(b.p[0]*10),oz=Math.round(b.p[1]*10);
    const ring=r=>r.map((n,i)=>(n+(i&1?oz:ox))/10);
    const layers=[];
    for(const [lo,hi,st,c,p,...holes] of entry.rows){
      const part={p:ring(p),m:lo/10,h:hi/10,s:b.s,st,c,t:upper,
        nr:1,terrace:b.osm};
      if(holes.length)part.o=holes.map(ring);
      if(st===3||st===5)part.g=1;
      layers.push(part);
    }
    b.terraced=true;
    b.t=upper;
    blocks.push({b,layers});
  }
  // Never insert in the middle of the array. The shop registry, block
  // indices for raised railways and any Midtown landmarks still line up.
  for(const block of blocks)buildings.push(...block.layers);
  return blocks;
}
