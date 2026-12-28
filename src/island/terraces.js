// A base building keeps its shop, visible street walls and original
// collision footprint. High wings use the ordinary indexed city geometry
// and prism tests, so the view, shadow and landing surface agree.
import survey from './terrace-data.js';
import {wings} from './horizon/square.js';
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
    // One Manhattan Square has the peak height on the whole parent.
    // Preserve its ground plan and shop IDs. Only OSM building:part
    // 641104358 and 611246737 rise above the two-storey podium.
    if(b.osm===34493235&&b.h===258&&b.p[0]===-658.9&&b.p[1]===5048.7&&wings.length===2){
      Object.assign(b,{h:9,t:258,terraced:true,st:1,c:0x876856,g:0});
      const layers=wings.map(({h,p},i)=>({p:p.slice(),m:9,h,t:h,s:b.s,st:i?3:1,
        c:i?0x557589:0x8a634e,g:i,nr:1,terrace:b.osm}));
      blocks.push({b,layers});
      continue;
    }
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
