// The outer boroughs are a visible horizon, not part of the playable map.
// Each 8-byte record describes one rotated OSM footprint. Tile ordering is
// baked by tools/island/horizon.py so the browser needs no spatial sort.
export function unpack(buffer,retire){
  const data=new DataView(buffer);
  if(buffer.byteLength<8 || data.getUint32(0)!==0x4e594831)throw Error('Unknown skyline format');
  const source=data.getUint32(4,true);
  if(!source || buffer.byteLength!==8+source*8)throw Error('Incomplete skyline');
  const count=source-(retire?.size||0);
  const sets=[],rect=new Float32Array(count*4),roof=new Float32Array(count*4);
  let prior,slot=0;
  for(let i=0;i<source;i++){
    if(retire?.has(i))continue;
    const j=8+i*8;
    const x=data.getInt16(j,true)*.5,z=data.getInt16(j+2,true)*.5-3600;
    const a=data.getUint8(j+6)*(Math.PI/256),h=(data.getUint8(j+7)/11)**2;
    const w=data.getUint8(j+4),d=data.getUint8(j+5);
    if(!w||!d||!h)throw Error('Empty footprint');
    const key=Math.floor(x/1350)*1024+Math.floor(z/1350);
    if(!prior || key!==prior.key){
      prior={key,first:slot,x:Infinity,z:Infinity,X:-Infinity,Z:-Infinity,height:0};
      sets.push(prior);
    }
    const r=.5*Math.sqrt(w*w+d*d);
    prior.x=Math.min(prior.x,x-r);prior.z=Math.min(prior.z,z-r);
    prior.X=Math.max(prior.X,x+r);prior.Z=Math.max(prior.Z,z+r);
    prior.height=Math.max(prior.height,h);
    const n=slot;slot+=4;
    rect[n]=x;rect[n+1]=z;rect[n+2]=w;rect[n+3]=d;
    roof[n]=Math.cos(a);roof[n+1]=Math.sin(a);roof[n+2]=h;roof[n+3]=((i*13147)%4093)/4093;
  }
  for(let i=0;i<sets.length;i++){
    const end=sets[i+1]?.first??count*4;
    sets[i].rect=rect.subarray(sets[i].first,end);
    sets[i].roof=roof.subarray(sets[i].first,end);
  }
  if(slot!==count*4)throw Error('Mismatched skyline substitutions');
  return {count,source,sets,rect,roof};
}


// Share the renderer's oriented rectangles with the flight test. Keep
// these out of the main shop, street portrait and delivery address lists.
// Sparse 80 m buckets cover all rotated corners plus a team radius.
export function* outsideStages({rect,roof,count}){
  const grid=new Map();
  for(let j=0;j<count*4;j+=4){
    if(j && !(j&16383))yield;
    const x=rect[j],z=rect[j+1],c=Math.abs(roof[j]),s=Math.abs(roof[j+1]);
    const hw=.5*rect[j+2],hd=.5*rect[j+3];
    const dx=hw*c+hd*s+4,dz=hd*c+hw*s+4;
    for(let i=Math.floor((x-dx)/80);i<=(x+dx)/80;i++)
      for(let k=Math.floor((z-dz)/80);k<=(z+dz)/80;k++){
        const id=i*65536+k;
        let list=grid.get(id);
        if(!list)grid.set(id,list=[]);
        list.push(j);
      }
  }
  function top(x,z,r,limit){
    const list=grid.get(Math.floor(x/80)*65536+Math.floor(z/80));
    if(!list)return 0;
    let found=0;
    for(const j of list){
      const h=roof[j+2]-.09;
      if(h>limit||h<=found)continue;
      const dx=x-rect[j],dz=z-rect[j+1],c=roof[j],s=roof[j+1];
      const u=Math.max(0,Math.abs(dx*c+dz*s)-rect[j+2]*.5);
      const v=Math.max(0,Math.abs(dz*c-dx*s)-rect[j+3]*.5);
      if(u*u+v*v<=r*r)found=h;
    }
    return found;
  }
  return {top,hit:(x,z,y0,y1,r)=>y1>0&&y0<=540&&top(x,z,r,Infinity)>Math.max(0,y0)};
}

export function outsideBlocks(records){
  const stages=outsideStages(records);
  let result;
  do { result=stages.next(); } while(!result.done);
  return result.value;
}
