import {distance} from './boroughs.js';
import {sample,wrap} from './turns.js';

// Pick a stretch of the actual street from which a discovery is visible.
// A free space at the first metre alone is not enough. The kerb may
// then lead behind a fence, over water or into a dead end.
export function runIn(entry,point,blocked,streets){
  const root=point(entry);
  if(!root)return null;
  const bends=[0,.32,-.32,.82,-.82,1.57,-1.57,2.16,-2.16];
  const seen=new Set(),turns=[];
  for(const turn of bends){
    const s=Math.sin(root.yaw+turn),c=Math.cos(root.yaw+turn);
    for(const d of [53,-53,38,-38,29,-29,71,-71]){
      const p=point({x:root.x-s*d,z:root.z+c*d});
      if(!p||p.gap>16)continue;
      const length=distance(entry,p);
      if(length<24||length>90)continue;
      const key=Math.round(p.x)+','+Math.round(p.z);
      if(seen.has(key))continue;
      seen.add(key);
      const yaw=Math.atan2(entry.x-p.x,p.z-entry.z),dx=Math.sin(yaw),dz=-Math.cos(yaw);
      if(blocked(p.x,p.z,yaw))continue;
      let clear=0;
      for(;clear<=length-4;clear+=1){
        if(blocked(p.x+dx*clear,p.z+dz*clear,yaw))break;
      }
      if(clear>length-4)return {...p,yaw};
      turns.push({p,clear});
    }
  }
  // Some dockside cycle lanes begin at a short shared access way.
  // Try a last approach on a connected plaza or service lane whose
  // whole line to the stamp is unobstructed.
  if(!turns.length){
    for(const r of [31,44,24.6])for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      const q={x:root.x-r*Math.sin(a),z:root.z+r*Math.cos(a)};
      const p=streets.snap(q,{r:8,ground:true,filter:(x,z,w)=>w.w>2&&(w.k===1||w.k===0&&w.c>0)});
      if(!p||distance(p,entry)<23)continue;
      const yaw=Math.atan2(entry.x-p.x,p.z-entry.z),dx=Math.sin(yaw),dz=-Math.cos(yaw);
      let ok=true;const end=distance(p,entry)-6;
      for(let i=0;i<end;i++)if(blocked(p.x+i*dx,p.z+i*dz,yaw)){ok=false;break;}
      if(ok)return {...p,yaw};
    }
  }
  // Some roads have no straight run (especially near river walks).
  // Point along the first bend, not through the inside of a building.
  let best=null,cost=Infinity;
  for(const {p,clear} of turns.sort((a,b)=>b.clear-a.clear).slice(0,12)){
    const path=streets.route(p,entry,true);
    if(!path?.legs.length||path.length>=cost)continue;
    const first=sample(path,3),yaw=Math.atan2(first.x-p.x,p.z-first.z);
    if(blocked(p.x,p.z,yaw))continue;
    cost=path.length;best={...p,yaw};
  }
  return best;
}

// A short, untimed treasure hunt. Favour the next street ahead of the
// rider. Measure walking/bike links rather than inviting a U-turn or
// sending the player across the water to a point that only looks close.
export function nextPrint(book,streets,position,yaw,district){
  const choices=[];
  for(const e of book.prints){
    if(book.ink.has(e.id)||district&&district.id!==e.district.id)continue;
    const gap=distance(position,e);
    const angle=Math.abs(wrap(Math.atan2(e.x-position.x,position.z-e.z)-yaw));
    const bound=gap+angle*23;
    choices.push({e,bound});
  }
  choices.sort((a,b)=>a.bound-b.bound||a.e.index-b.e.index);
  let target=null,score=Infinity;
  for(const {e,bound} of choices.slice(0,7)){
    if(bound>=score)break;
    const path=streets.route(position,e,true);
    if(!path?.legs.length)continue;
    const p=sample(path,Math.min(19,path.length));
    const turn=Math.abs(wrap(Math.atan2(p.x-position.x,position.z-p.z)-yaw));
    const rank=path.length+turn*52+bound*.15;
    if(rank<score){target=e;score=rank;}
  }
  return target||choices[0]?.e||null;
}
