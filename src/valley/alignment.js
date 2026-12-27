// Game survey. +X along Broadway going uptown, +Z to the east.
// Keep the two diagonals between the divided roadways open to traffic.
export const valley={x:2167.25,z:-6547.3,angle:.509-Math.PI/2,
  n:'125 St · Manhattan Valley',zh:'西 125 街高架站',id:'valley'};
const c=Math.cos(valley.angle),s=Math.sin(valley.angle);
export function street(x,z){
  return {x:valley.x+c*x-s*z,z:valley.z+s*x+c*z};
}
export function along(p){
  const x=p.x-valley.x,z=p.z-valley.z;
  return {x:x*c+z*s,z:z*c-x*s};
}
export function toward(x,z,X,Z){
  const a=street(x,z),b=street(X,Z);
  return {...a,yaw:Math.atan2(b.x-a.x,a.z-b.z)};
}

export const halfSpan=25.7, gauge=1.435, track=3.28, rail=16.45;
export const panels=14,stop=63;
export const bores=[-262,253];
// Broad, level platform. A vertical curve eases into the two grades.
// Manhattan is flat in this game, so the approaches run into covered cuts.
export function head(x){
  const q=Math.max(0,Math.abs(x)-105);
  return rail-.058*(q<=36?q*q/72:q-18);
}
// Three landing shoes each end. Ease across the skew of the road so the
// haunches stay out of both of the slip lanes all the way to truck height.
export function chord(i,t,top=0){
  const x=halfSpan*t,h=1-t*t;
  const z=-3.27*Math.sin(t*Math.PI*.5)+i*(1.91+1.53*h*h);
  return [x,1.02+10.76*h+top*(.13+2.10*Math.sqrt(h)),z];
}
// Centre and half separation of the two columns at each street refuge.
export const bents=[
  // Both southern bents sit on the far side of the crosswalk stripe.
  [-259.35,1.39,3.35],[-237.66,1.39,3.35],[-208,1.28,3.48],[-185,1.04,3.4],
  [-156,1.02,3.49],[-131,.86,3.55],[-108,.74,3.65],[-88,.76,3.66],
  [-65,.4,3.76],[-48,-3.36,1.22],[36,-3.37,1.38],[62,1.83,1.80],
  [92,.82,2.97],[118,.92,2.89],[143,1.06,2.75],[168,1.53,2.5],
  [193,1.32,2.5],[219,.88,2.72],[245,.96,2.74]
];
export function clearValley(trees){
  for(let i=0;i<trees.length;i+=3){
    if(!trees[i+2]||Math.abs(trees[i+1]-valley.z)>335||Math.abs(trees[i]-valley.x)>214)continue;
    const {x,z}=along({x:trees[i],z:trees[i+1]});
    if(x>-320&&x<302&&Math.abs(z)<(Math.abs(x)<58?9.5:7.15))trees[i+2]=0;
    // Keep the same sidewalk trees, pruning just the three crowns which
    // obscure the up track from the designated bike lane.
    if((x+3.08)**2+(z-29.37)**2<.25||(x+8.94)**2+(z-40.43)**2<.25||(x-24.56)**2+(z+27.61)**2<.25)
      trees[i+2]=Math.min(.647,trees[i+2]);
  }
  return trees;
}

export function median(x,z,margin=0){
  if(Math.abs(z-valley.z)>335||Math.abs(x-valley.x)>214)return false;
  const q=along({x,z});
  return q.x>-320-margin&&q.x<302+margin&&Math.abs(q.z)<(Math.abs(q.x)<58?8.5:5.58)+margin;
}
export function trainView(){
  // Aim through the westbound half of the narrowed crossing. Pointing
  // at the centre of the arch directs a straight ride into oncoming cars.
  return {...toward(-18,45.5,4.092,-1.66),pitch:.154,opening:165};
}
