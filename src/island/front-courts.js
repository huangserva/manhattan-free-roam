// On a narrow sidewalk the game can treat the *front strip* of a short,
// inferred row-house lot as a garden and steps. The street boundary stays
// where it was mapped. Recess the house, not the sidewalk. Return a fresh
// shell before roof generation and collision indexing use its perimeter.
import {houseKey} from './stonework.js';

const courts=new WeakSet();
export const hasCourt=b=>courts.has(b);

export function frontCourt(house,j,i,area,kerb,grid){
  if(house.home!==2||hasCourt(house)||house.o?.length||house.r||house.m||house.gameShop||
    house.g||house.civic||house.lm!=null)return;
  const p=house.p,n=p.length;
  const dx=p[i]-p[j],dz=p[i+1]-p[j+1],w=Math.hypot(dx,dz);
  if(w<5.55||w>13.8)return;
  const seed=houseKey(house);
  if((seed>>>9)%5===0)return;
  const sign=area>0?1:-1,a=-dz*sign/w,b=dx*sign/w;
  const x=p[j]+dx*.5,z=p[j+1]+dz*.5;
  const frame={},gap=kerb(x,z,0,true,frame);
  if(gap<1.9||gap>3.05||frame.bike||frame.nx*a+frame.nz*b<.996)return;
  // Require a full-width open strip behind this edge. No notches,
  // stacked parts, angled returns or side entries off a crossing.
  let depth=0;
  for(let k=0;k<n;k+=2)if(k!==j&&k!==i){
    const d=a*(p[k]-x)+b*(p[k+1]-z);
    if(d<4.3)return;
    depth=Math.max(depth,d);
  }
  if(depth<10.8)return;
  const inset=Math.min(1.77,3.64-gap+.086*((seed>>>17)%6));
  if(inset*w>.073*Math.abs(area))return;
  const q=p.slice();
  for(const [k,other] of [[j,(j+n-2)%n],[i,(i+2)%n]]){
    const u=p[other]-p[k],v=p[other+1]-p[k+1],length=a*u+b*v;
    if(length<.998*Math.hypot(u,v))return;
    const distance=kerb(p[k],p[k+1],0,true);
    if(Math.abs(distance-gap)>.27||grid.reserved(p[k],p[k+1],1.05))return;
    // Slide along the original party lines. This removes a trapezoid
    // without extending either side beyond the original footprint.
    q[k]+=inset*u/length;
    q[k+1]+=inset*v/length;
    if(kerb(q[k],q[k+1],0,true)<distance+inset-.12)return;
  }
  if(grid.reserved(x,z,1.05))return;
  const court={...house,p:q};
  courts.add(court);
  return court;
}
