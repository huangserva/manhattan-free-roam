// On a narrow sidewalk the game can treat the *front strip* of a short,
// inferred row-house lot as a garden and steps. The street boundary stays
// where it was mapped. Recess the house, not the sidewalk. Return a fresh
// shell before roof generation and collision indexing use its perimeter.
import {houseKey,frontsOn} from './stonework.js';

const courts=new WeakSet();
export const hasCourt=b=>courts.has(b);

export function frontCourt(house,j,i,area,kerb,grid){
  if(house.home!==2||hasCourt(house)||house.o?.length||house.r||house.m||house.gameShop||
    house.g||house.civic||house.lm!=null)return;
  const p=house.p,n=p.length;
  const dx=p[i]-p[j],dz=p[i+1]-p[j+1],w=Math.hypot(dx,dz);
  if(w<5.55||w>26.5)return;
  // A terrace drawn as a single wide building still has separate doors.
  // For these shallow, wide lots we can cut back the *whole* straight
  // street side without adding a seam through either party wall.
  const shared=frontsOn(w)>1;
  const seed=houseKey(house);
  if(!shared&&(seed>>>9)%5===0)return;
  const sign=area>0?1:-1,a=-dz*sign/w,b=dx*sign/w;
  const x=p[j]+dx*.5,z=p[j+1]+dz*.5;
  const frame={},gap=kerb(x,z,0,true,frame);
  if(gap<1.9||gap>3.73||frame.bike||frame.nx*a+frame.nz*b<.996)return;
  // Require a full-width open strip behind this edge. No notches,
  // stacked parts or side entries off a crossing. Both returns must
  // run behind the new edge; a shared terrace may taper slightly.
  let depth=0;
  for(let k=0;k<n;k+=2)if(k!==j&&k!==i){
    const d=a*(p[k]-x)+b*(p[k+1]-z);
    if(d<4.3)return;
    depth=Math.max(depth,d);
  }
  if(depth<(shared?8.32:10.8))return;
  const deep=shared||gap>3.05;
  const goal=deep?4.254+.098*((seed>>>17)%6):3.64+.086*((seed>>>17)%6);
  const maxArea=(shared?.093:.073)*Math.abs(area);
  // A flared return removes a trapezoid, not a rectangle. Solve
  // w*d + taper*d*d/2 = maxArea for its permitted depth.
  const slope=(k,other)=>{
    const u=p[other]-p[k],v=p[other+1]-p[k+1];
    return (dx*u+dz*v)/(w*Math.max(.01,a*u+b*v));
  };
  const taper=shared?Math.max(0,slope(i,(i+2)%n)-slope(j,(j+n-2)%n)):0;
  const limit=2*maxArea/(w+Math.sqrt(w*w+2*taper*maxArea));
  const inset=Math.min(goal-gap,deep?Math.min(2.137,limit):1.77);
  if(inset<.424||inset*w>maxArea+.000001)return;
  const q=p.slice();
  for(const [k,other] of [[j,(j+n-2)%n],[i,(i+2)%n]]){
    const u=p[other]-p[k],v=p[other+1]-p[k+1],length=a*u+b*v;
    if(length<(shared?.943:.998)*Math.hypot(u,v)||length<inset+3.09)return;
    const distance=kerb(p[k],p[k+1],0,true);
    if(Math.abs(distance-gap)>.27||grid.reserved(p[k],p[k+1],1.05))return;
    // Slide along the original party lines. This removes a trapezoid
    // without extending either side beyond the original footprint.
    q[k]+=inset*u/length;
    q[k+1]+=inset*v/length;
    // A return can front a wider avenue that the small-street pass
    // never visits. Do not turn a pair of doors there into just one.
    if(deep){
      const before=Math.hypot(u,v),after=Math.hypot(p[other]-q[k],p[other+1]-q[k+1]);
      if(frontsOn(before)!==frontsOn(after)||before>=4.25&&after<4.25){
        const side={};
        const offset=kerb(p[k]+u/2,p[k+1]+v/2,0,true,side);
        if(offset<14.1&&Math.abs(side.nx*v-side.nz*u)>.921*before)return;
      }
    }
    if(kerb(q[k],q[k+1],0,true)<distance+inset-.12)return;
  }
  // Preserve the house count, the order of the brass numbers and at
  // least 81.4% of the footprint including any non-parallel returns.
  const adjusted=Math.hypot(q[i]-q[j],q[i+1]-q[j+1]);
  if(frontsOn(adjusted)!==frontsOn(w)||.5*(adjusted+w)*inset>maxArea+.002)return;
  if(grid.reserved(x,z,1.05))return;
  if(deep){
    for(let u=0;u<w;u+=.76){
      const X=p[j]+u*dx/w,Z=p[j+1]+u*dz/w;
      if(grid.reserved(X,Z,1.05)||grid.reserved(X+inset*a,Z+inset*b,1.05))return;
    }
  }
  const court={...house,p:q};
  courts.add(court);
  return court;
}
