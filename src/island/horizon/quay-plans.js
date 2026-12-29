// Optional waterfront layer. The same polygons feed drawing, flight
// collision, landing and the reflected shoreline. Never renumber the
// shop catalogue or the underlying OSM building list.
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {towerFootprint} from './spans.js';
import {isVent} from './piers.js';

function points(input){
  if(input.length<6 || input.length%2)throw Error('Bad quay polygon');
  let x=0,z=0;
  for(let j=0;j<input.length;j+=2){
    x+=input[j];z+=input[j+1];
    input[j]=x*.1;input[j+1]=z*.1;
  }
  return input;
}

export function shorePlans(bytes,banks,source){
  const map=JSON.parse(new TextDecoder().decode(gunzipSync(new Uint8Array(bytes))));
  const {rows,walls,lights,trees,tracks,streets,parks,stats}=map;
  if(map.version!==1||stats.shells!==source||stats.plots!==banks.length||
      rows.length!==stats.groups||lights.length!==2*stats.lights||trees.length!==2*stats.trees)
    throw Error('Unpaired waterfront data');
  const retire=new Set(map.retire);
  for(const i of retire)if(!Number.isInteger(i)||i<0||i>=source)throw Error('Invalid skyline index');
  const bodies=[],piers=[],seen=new Set();
  for(const [i,s,levels] of rows){
    if(i>=0){
      const base=banks[i];
      if(!base||base.s!==s||seen.has(i))throw Error('Quay footprint mismatch');
      seen.add(i);
      if(towerFootprint(base))continue;
      if(isVent(base)){piers.push(base);continue;}
    }
    let top=0;
    for(const part of levels)top=Math.max(top,part[2]*.1);
    for(const [kind,lo,hi,ring,...holes] of levels){
      if(!(hi>lo&&lo>=0&&hi<=5400))throw Error('Invalid waterfront section');
      const b={s,kind,site:i,p:points(ring),m:lo*.1,h:hi*.1,top};
      if(holes.length)b.o=holes.map(points);
      bodies.push(b);
    }
  }
  if(seen.size!==banks.length)throw Error('Missing waterfront plots');
  return {bodies,piers,retire,walls,lights,trees,tracks,streets,parks:parks.map(rings=>rings.map(points)),
    stats:{...stats,rendered:bodies.length,replaced:retire.size}};
}
