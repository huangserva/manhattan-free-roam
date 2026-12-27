// A podium and tower sometimes include the *same* street edge at grade.
// Choose the owner before the camera loads any tiles. Opposite-facing
// party walls, slight offsets and partial overlaps are deliberately left
// alone. Keep both roof plates, landings and original collision footprints.
import {address} from '../midtown/sites.js';

const buried=new WeakMap();
export function hidesFront(b,x,z,X,Z){
  const spans=buried.get(b);
  if(!spans)return false;
  for(let i=0;i<spans.length;i+=4){
    if(spans[i]===x&&spans[i+1]===z&&spans[i+2]===X&&spans[i+3]===Z)return true;
    if(spans[i]===X&&spans[i+1]===Z&&spans[i+2]===x&&spans[i+3]===z)return true;
  }
  return false;
}

function eligible(b){
  return !b.m&&!b.nr&&b.h>=6.4&&b.lm==null&&!b.ts&&!b.cr&&!b.gameShop;
}
const wallTop=b=>b.h-(!b.o?.length&&b.r||0);

export function shareFronts(buildings){
  let edges=0,removed=0;
  for(const b of buildings){
    buried.delete(b);
    if(eligible(b))edges+=b.p.length/2;
  }
  // Integer bins avoid creating hundreds of thousands of strings at
  // startup. The index only narrows candidates; all four source coordinates
  // and the direction still have to match exactly.
  const bins=new Int32Array(1<<Math.ceil(Math.log2(edges+1)));
  const next=new Int32Array(edges),owners=new Int32Array(edges),starts=new Int32Array(edges),ends=new Int32Array(edges);
  let count=0;
  for(let id=0;id<buildings.length;id++){
    const b=buildings[id];
    if(!eligible(b))continue;
    const p=b.p;
    let area=0;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];
    if(!area)continue;
    const step=area>0?2:-2;
    face:for(let i=0;i<p.length;i+=2){
      const j=(i+step+p.length)%p.length;
      const x=p[i],z=p[i+1],X=p[j],Z=p[j+1];
      if((X-x)**2+(Z-z)**2<4.25**2)continue;
      let key=Math.imul(x*64,83492791)^Math.imul(z*64,19349663)^Math.imul(X*64,73856093)^Math.imul(Z*64,214013);
      key=(key^(key>>>16))&(bins.length-1);
      for(let k=bins[key]-1;k>=0;k=next[k]){
        const prior=buildings[owners[k]],q=prior.p;
        if(x!==q[starts[k]]||z!==q[starts[k]+1]||X!==q[ends[k]]||Z!==q[ends[k]+1])continue;
        if(prior===b||address(prior.s,x,z,X,Z)||address(b.s,x,z,X,Z))continue face;
        const higher=wallTop(b)>wallTop(prior);
        const low=higher?prior:b;
        if(!buried.has(low))buried.set(low,[]);
        buried.get(low).push(x,z,X,Z);
        removed++;
        if(higher){owners[k]=id;starts[k]=i;ends[k]=j;}
        continue face;
      }
      next[count]=bins[key]-1;
      starts[count]=i;ends[count]=j;owners[count]=id;
      bins[key]=++count;
    }
  }
  return removed;
}
