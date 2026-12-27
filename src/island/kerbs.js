// One shared, metre-based index for light sources, furniture and awnings.
// A tag on a footpath may follow the centre of a driveway. Pick the
// pavement by the rendered widths (and vertical separation) at the point.
const cell=48;
const bin=(x,z)=>x*4096+z;
const cache=new WeakMap();
export function roadEdge(roads){
  if(cache.has(roads))return cache.get(roads);
  const grid=new Map();
  for(const r of roads){
    const bike=r.k===1&&!!r.bk;
    if(r.k!==0&&!bike)continue;
    const radius=r.w*.5,border=radius+14;
    for(let i=2;i<r.p.length;i+=2){
      const x=r.p[i-2],z=r.p[i-1],X=r.p[i],Z=r.p[i+1];
      const dx=X-x,dz=Z-z,y=r.y?.[i/2-1]||0,dy=(r.y?.[i/2]||0)-y;
      const d=dx*dx+dz*dz;
      if(d<.0001)continue;
      const leg={x,z,dx,dz,y,dy,radius,bike,inv:1/d};
      const right=Math.floor((Math.max(x,X)+border)/cell);
      const last=Math.floor((Math.max(z,Z)+border)/cell);
      for(let a=Math.floor((Math.min(x,X)-border)/cell);a<=right;a++)
        for(let b=Math.floor((Math.min(z,Z)-border)/cell);b<=last;b++){
          const k=bin(a,b);
          if(!grid.has(k))grid.set(k,[]);
          grid.get(k).push(leg);
        }
    }
  }
  function toKerb(x,z,y=0,paths=false){
    const rows=grid.get(bin(Math.floor(x/cell),Math.floor(z/cell)));
    let best=99;
    if(rows)for(const l of rows){
      if(l.bike&&!paths)continue;
      const a=x-l.x,b=z-l.z;
      const t=Math.max(0,Math.min(1,(a*l.dx+b*l.dz)*l.inv));
      if(Math.abs(l.y+t*l.dy-y)>2.7)continue;
      const dx=a-l.dx*t,dz=b-l.dz*t;
      best=Math.min(best,Math.sqrt(dx*dx+dz*dz)-l.radius);
    }
    return best;
  }
  cache.set(roads,toKerb);
  return toKerb;
}

// This generator also drives the full-network regression test. Keep the
// spacing and alternation fixed when omitting a lantern near a crossing.
export function lampsAlong(r,toKerb,place){
  const path=r.k===1&&!r.y?.some(h=>h>.3);
  if(!path&&(r.k!==0||r.w<7))return;
  let carry=20,side=1;
  for(let i=0;i+3<r.p.length;i+=2){
    const x0=r.p[i],z0=r.p[i+1],dx=r.p[i+2]-x0,dz=r.p[i+3]-z0;
    const len=Math.hypot(dx,dz);
    if(len<.01)continue;
    const nx=-dz/len,nz=dx/len;
    while(carry<len){
      const t=carry/len,off=(r.w/2+.8)*side;
      const y=r.y?r.y[i/2]+(r.y[i/2+1]-r.y[i/2])*t:0;
      const x=x0+dx*t+nx*off,z=z0+dz*t+nz*off;
      if(toKerb(x,z,y,true)>.31)place(x,y+(path?4:8),z,-nx*side,-nz*side);
      if(!path)side=-side;
      carry+=path?32:40;
    }
    carry-=len;
  }
}
