// The three pools and the entrance face the same survey centre. Angles
// increase from positive Z towards positive X in the game's XZ plane.
export const ORIGIN=[177.4,-1279.3];
export const radians=Math.PI/180;
export const radial=(a,r,origin=ORIGIN)=>[origin[0]+r*Math.sin(a),origin[1]+r*Math.cos(a)];
export const points=p=>Array.from({length:p.length/2},(_,j)=>[p[2*j],p[2*j+1]]);
export const polarAngle=(x,z)=>Math.atan2(x-ORIGIN[0],z-ORIGIN[1]);
export const polarRadius=(x,z)=>Math.hypot(x-ORIGIN[0],z-ORIGIN[1]);
export function facade(A,B){
  const [x,z]=A,dx=B[0]-x,dz=B[1]-z,w=Math.hypot(dx,dz);
  const angle=Math.atan2(-dz,dx),s=Math.sin(angle),c=Math.cos(angle);
  const toLocal=(px,pz)=>[(px-x)*c-(pz-z)*s,(px-x)*s+(pz-z)*c];
  // u increases to the right when seen from the outside.
  function at(u,v=0){return [x+c*u+s*v,z-s*u+c*v];}
  return {w,angle,at,toLocal};
}
function ranges(outline){
  let a=Infinity,b=-Infinity;
  const ref=polarAngle(...outline[0]);
  for(const [x,z] of outline){
    const t=polarAngle(x,z);
    const f=t+2*Math.PI*Math.round((ref-t)/(2*Math.PI));
    a=Math.min(a,f);b=Math.max(b,f);
  }
  return {a,b,theta:(a+b)/2,outline};
}
export function circlePlan(city){
  if(!city?.island)return;
  const index=city.landmarks?.findIndex(b=>b.id==='deutschebank');
  if(!(index>=0))return;
  const atCentre=b=>polarRadius(b.p[0],b.p[1])<7&&points(b.p).every(p=>polarRadius(...p)<7);
  const group=city.buildings.filter(b=>b.lm===index&&!atCentre(b));
  const body=group.find(b=>b.p.length===84&&b.h===228);
  if(!body||body.p[0]!==124.2||body.p[1]!==-1324.9||group.some(b=>b.gameShop))return;
  const walk=points(body.p);
  const span=facade(walk[40],walk[0]);
  const pools=(city.areas||[]).filter(a=>a.k==='water'&&a.p.length>=12&&
    polarRadius(a.p[0],a.p[1])<24&&points(a.p).every(v=>Math.abs(polarRadius(...v)-18)<6))
    .map(b=>ranges(points(b.p))).sort((a,b)=>a.theta-b.theta);
  const centre=city.buildings.filter(b=>!b.gameShop&&(b.lm==null||b.lm===index)&&atCentre(b)).sort((a,b)=>a.h-b.h);
  if(pools.length!==3||centre.map(b=>b.h).join()!=='1,1.5,3.5,5,25')return;
  const base=centre.pop();
  centre.unshift(base);
  // The largest footprint represents only a few steps at the foot of
  // the monument. Equally, the two towers do not fill the mall's footprint.
  const changes=new Map([[body,{h:35}]]);
  for(const [j,b] of centre.entries())changes.set(b,{h:[.52,1.1,2.52,5.07,6.28][j]});
  const tower=group.filter(b=>b!==body&&b.h>=45);
  if(tower.filter(b=>b.h===228).length!==2)return;
  const column=Array.from({length:20},(_,i)=>radial(i*Math.PI/10,1.044)).flat();
  const extras=[{p:column,h:23.4},...pools.map(s=>({p:s.outline.flat(),h:.47}))];
  // Cut a single continuous lobby through every overlapping building
  // part. Keep its upper slab solid. The two glass flanks stay closed.
  const room=([x,z])=>span.at(span.w/2+x,z);
  const rect=(x,z,w,d)=>[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]].map(room).flat();
  const concourse=[[-2.5,.64],[2.5,.64],[2.5,-.34],[11.8,-.34],[11.8,-16.8],
    [-11.8,-16.8],[-11.8,-.34],[-2.5,-.34]].map(room).flat();
  for(const b of group)changes.set(b,{...changes.get(b),o:[...(b.o||[]),concourse]});
  extras.push({p:rect(0,-8.57,23.62,16.48),m:5.4,h:35});
  extras.push({p:rect(0,-16.13,12.78,1.39),h:3.9});
  // Escalator wells and the guard rails stay in register with their
  // footprints. The window seats bound the hall on the other two sides.
  for(const sign of [-1,1]){
    extras.push({p:rect(sign*7.6,-9.85,2.62,12.02),h:6.2});
    extras.push({p:rect(sign*11.45,-8.94,.748,11),h:1.2});
  }
  // Sheltered pavement, the inner track, and the clear straight approach
  // are kept free while the street lights and garlands choose their sites.
  function reserved(x,z){
    if(x<88||x>193||z< -1341||z> -1263)return false;
    if(polarRadius(x,z)<14.72)return true;
    const [u,v]=span.toLocal(x,z);
    return Math.abs(u-span.w/2)<3.12&&v> -19&&v<15;
  }
  return {index,group,body,span,walk,tower,centre,pools,changes,extras,reserved};
}
