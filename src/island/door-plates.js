import {frontsOn} from './stonework.js';

// The plate is a prop, not a surveyed address. Number adjacent entrances
// together, even across tile boundaries. The atlas has room for two digits
// per plate, so a long row starts a new sequence after 45 numbers per side.
const plates=new WeakMap();
export function numberRow(street){
  // Pick the dominant axis once, rather than swapping at every bend. Order
  // the doors along the street, allowing one footprint to carry several homes.
  let x=0,z=0;
  for(const e of street){x+=Math.abs(e.dx);z+=Math.abs(e.dz);}
  const east=x>z;
  street.sort((a,b)=>(east?a.x-b.x:b.z-a.z)||a.b.osm-b.b.osm);
  const next=[0,0];
  for(const e of street){
    const dir=Math.sign(east?e.dx:-e.dz)||1,count=frontsOn(Math.hypot(e.dx,e.dz));
    const side=dir===1?1:0;
    plates.set(e.b,{name:e.name,side,dir,first:next[side]+(dir===1?0:count-1),other:plates.get(e.b)});
    next[side]+=count;
  }
}

export function doorNumber(b,unit,street,seed){
  let row=plates.get(b);
  while(row&&row.name!==street)row=row.other;
  if(!row)return 21+seed%77;
  return 10+row.side+2*((row.first+unit*row.dir+45)%45);
}
