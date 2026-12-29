import {median} from '../valley/alignment.js';
import {plots} from '../midtown/addresses.js';
import {doorway,entrance,walkOut} from '../midtown/entrances.js';

// One shared, metre-based index for light sources, furniture and awnings.
// A tag on a footpath may follow the centre of a driveway. Pick the
// pavement by the rendered widths (and vertical separation) at the point.
// String lights end on a narrow strip just inside the opposite kerb.
// Use half-metre lengths throughout: the rendered wire and the sweep of
// the solid pole must stop in exactly the same place, including on bends.
export function festoonRun(kerb,x,z,ux,uz){
  let crossed=false;
  for(let d=1.5;d<=36;d+=.5){
    const gap=kerb(x+ux*d,z+uz*d);
    if(gap<-.5)crossed=true;
    if(crossed&&gap>=.52)return gap<=1.02?d:0;
  }
  return 0;
}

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
  function toKerb(x,z,y=0,paths=false,frame){
    const rows=grid.get(bin(Math.floor(x/cell),Math.floor(z/cell)));
    let best=99;
    if(rows)for(const l of rows){
      if(l.bike&&!paths)continue;
      const a=x-l.x,b=z-l.z;
      const t=Math.max(0,Math.min(1,(a*l.dx+b*l.dz)*l.inv));
      if(Math.abs(l.y+t*l.dy-y)>2.7)continue;
      const dx=a-l.dx*t,dz=b-l.dz*t;
      const d=Math.sqrt(dx*dx+dz*dz);
      if(d-l.radius>=best)continue;
      best=d-l.radius;
      if(frame){
        const run=1/Math.sqrt(l.inv);
        frame.run=run;frame.before=t*run;frame.radius=l.radius;frame.bike=l.bike;
        frame.y=l.y+t*l.dy;
        frame.tx=l.dx/run;frame.tz=l.dz/run;
        // Trees beyond either end of this segment have no straight kerb.
        frame.nx=dx/(d||1);frame.nz=dz/(d||1);
      }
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

// Temporary construction grids for street furniture and lamps. Exact
// doubles keep the original edge cases. The three coordinates and the
// previous point index share a 256 KiB block, so sparse maps don't need
// an over-allocated array for every single tree and pole.
export class SiteReservations {
  constructor(){
    this.head=new Map();
    this.blocks=[];
    this.count=0;
  }
  add(key,x,z,r){
    const i=this.count++, offset=(i&8191)*4;
    const block=this.blocks[i>>>13]??=new Float64Array(8192*4);
    block[offset]=x;
    block[offset+1]=z;
    block[offset+2]=r;
    block[offset+3]=this.head.get(key)||0;
    this.head.set(key,i+1);
  }
  busy(key,x,z,radius){
    let n=this.head.get(key);
    while(n){
      const i=n-1,offset=(i&8191)*4,block=this.blocks[i>>>13];
      const dx=block[offset]-x,dz=block[offset+1]-z,r=block[offset+2];
      // Preserve the two placement rules: squared lamp clearance and
      // furniture's sum of radii. Only the yes/no result is needed.
      if(radius===undefined ? dx*dx+dz*dz<r : Math.hypot(dx,dz)<r+radius)return true;
      n=block[offset+3];
    }
    return false;
  }
  clear(){
    this.head.clear();
    this.blocks.length=this.count=0;
  }
}

// Place the light source and its pole together. A lamp's wreath extends
// beyond its post. Offset the pair along the same kerb when a tree pit
// or performer occupies that point. Do not displace the tree or the lane.
export function lampSites(city,toKerb,residents=[],fronts=[],water=null){
  const cells=new SiteReservations(),size=4;
  const id=(i,j)=>i*16384+j;
  function reserve(x,z,r){
    const key=id(Math.floor(x/size),Math.floor(z/size));
    cells.add(key,x,z,r*r);
  }
  // West 50th's furnished rooms have separate doors from the island
  // shop grid. Keep the entire walk from map arrival to threshold clear
  // even when a lamp has to shift sideways to get past a tree.
  for(const face of fronts)for(const plot of plots(face)){
    const {doorX}=entrance(plot.id,plot.kind);
    for(let i=0;i<=3;i++){
      const {x,z}=doorway(plot,doorX,walkOut*i/3,1.7);
      reserve(x,z,1.16);
    }
  }
  const trees=city.trees;
  if(trees)for(let i=0;i<trees.length;i+=3)reserve(trees[i],trees[i+1],1.24);
  for(const p of residents)reserve(p.tx,p.tz,1.36);
  function busy(x,z){
    if(city.island?.court?.(x,z))return true;
    const i=Math.floor(x/size),j=Math.floor(z/size);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      if(cells.busy(id(a,b),x,z))return true;
    }
    return false;
  }
  const along=[0,1.426,-1.426,2.852,-2.852,4.278,-4.278];
  const place=(x,y,z,nx,nz)=>{
    if(city.island?.grid.reserved(x,z,.46))return;
    if(y>8.3)return {x,z};
    for(const d of along){
      const X=x-nz*d,Z=z+nx*d;
      if((city.island&&median(X,Z,.68))||busy(X,Z)||water?.(X,Z))continue;
      if(d&&(toKerb(X,Z,y<6?y-4:y-8,true)<.463||city.island?.grid.reserved(X,Z,.51)))continue;
      reserve(X,Z,1.26);
      return {x:X,z:Z};
    }
  };
  // The far pole of a festoon must respect the same door approaches
  // as the lamp. This query is read-only: a rejected turn reserves nothing.
  place.poleFree=(x,z)=>!city.island?.sconce?.(x,z)&&!busy(x,z)&&!city.island?.grid.reserved(x,z,.53)&&!water?.(x,z);
  return place;
}
