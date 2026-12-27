// Each number refers to a name on the existing display atlas. Keep
// animated interiors and OPEN doors independent of the display windows.
import {mixSeed} from './stonework.js';

export const families=[
  'battery seaport yards','wall wtc tribeca','chinatown','soho flatiron chelsea union',
  'village greenwich','east les murray','korea','times kitchen lincoln fifty',
  'ues mile turtle york','uws park valley columbia','harlem sugar hamilton',
  'spanish washington fort inwood'
].reduce((lookup,group,i)=>{
  for(const id of group.split(' '))lookup[id]=i;
  return lookup;
},{});

export function firstChoice(district,room,seed,canopy){
  const local=families[district];
  return local!==undefined&&(canopy||seed%5<3)?32+local*8+room:room*4+((seed>>>3)%4);
}

export const typeOfPlate=ink=>ink<32?ink>>2:ink%8;

// A local name, and several independent businesses in the same trade.
// The two bilingual groups each have five nameplates before falling back
// to the English set. Rotating the order keeps adjacent blocks distinct.
function alternatives(a){
  const {room,seed,district,first}=a;
  const family=families[district],k=32+family*8+room;
  const names=[first];
  if(family!==undefined&&k!==first)names.push(k);
  const offset=(seed>>>13)%4;
  if(family===2||family===6){
    for(let i=0;i<4;i++)names.push(160+(family===6?32:0)+((offset+i)%4)*8+room);
  }
  for(let i=0;i<4;i++){
    names.push(128+((offset+i)%4)*8+room);
    const key=room*4+((i+1+offset)%4);
    if(key!==first)names.push(key);
  }
  return names;
}

// Resolve only windows within reading distance. A fixed priority between
// neighbours makes a name independent of the route taken and of tile eviction.
// The survey reads building outlines, never the changing live mesh list.
const before=(a,b)=>a.rank<b.rank||(a.rank===b.rank&&
  (a.x<b.x||a.x===b.x&&(a.z<b.z||a.z===b.z&&a.seed<b.seed)));
const key=(u,v)=>u*65536+v;
export const readRange=33;
export function shopDirectory(survey,span){
  const tiles=new Map();
  function tile(i,j){
    const address=key(i,j);
    if(!tiles.has(address)){
      const records=[];
      survey(i,j,(x,z,seed,room,district,first)=>{
        const rank=mixSeed(seed^Math.imul(Math.round(x*16),131)^Math.imul(Math.round(z*16),4093));
        records.push({x,z,seed,room,district,first,rank});
      });
      // The census has no meshes. Keep only a travelling strip of tiny
      // address records, even on a route from Battery Park to Inwood.
      if(tiles.size>=768)tiles.delete(tiles.keys().next().value);
      tiles.set(address,records);
    }
    return tiles.get(address);
  }
  const home=x=>Math.floor(x/span),r=readRange;
  function colour(a){
    if(a.ink!==undefined)return a.ink;
    const taken=new Map();
    for(let i=home(a.x-r);i<=home(a.x+r);i++){
      for(let j=home(a.z-r);j<=home(a.z+r);j++){
        for(const b of tile(i,j)){
          if(b.room!==a.room||!before(b,a))continue;
          const d=(a.x-b.x)**2+(a.z-b.z)**2;
          if(d>r*r)continue;
          const id=colour(b);
          taken.set(id,Math.min(taken.get(id)??Infinity,d));
        }
      }
    }
    if(!taken.has(a.first))return a.ink=a.first;
    let far=-1,best=a.first;
    for(const value of alternatives(a)){
      if(!taken.has(value))return a.ink=value;
      if(taken.get(value)>far){best=value;far=taken.get(value);}
    }
    return a.ink=best;
  }
  return (x,z,seed,room,first)=>{
    const entry=tile(home(x),home(z)).find(t=>t.seed===seed&&t.room===room&&t.x===x&&t.z===z);
    return entry?colour(entry):first;
  };
}
