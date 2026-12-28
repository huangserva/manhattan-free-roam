// Local metres, with X along the 30th Street rails and Z towards the
// street. The level under the High Line and the top of the moving shell
// are separate records on the source map. Do not join them into one box.
export const datum={x:-1577.8,z:363.6,angle:.5};
const c=Math.cos(datum.angle),s=Math.sin(datum.angle);
export function placed(x,z){
  return [datum.x+c*x-s*z,datum.z+s*x+c*z];
}
export function station(x,z){
  x-=datum.x;z-=datum.z;
  return [c*x+s*z,c*z-s*x];
}
export const trucks=[-3.69,16.74,37.17];
export const tracks=[12.53,-29.56];
export const rollers=[[-1,1],[-1,1],[-3,-1,1,3]];
export const radius=.9144;
export const rail=5.60;
export function shedPlan(city){
  if(!city?.island)return;
  const index=city.landmarks?.findIndex(b=>b.id==='shed');
  if(!(index>=0))return;
  const lm=city.landmarks[index];
  if(lm.x!==datum.x||lm.z!==datum.z||lm.h!==40)return;
  const group=city.buildings.filter(b=>b.lm===index);
  const base=group.find(b=>!b.m&&b.h===5.5),cap=group.find(b=>b.m===40&&b.h===48);
  if(!base||!cap||group.length!==2||base.p.length!==18||cap.p.length!==16||
      base.p[0]!==-1620.7||cap.p[0]!==-1568.7||group.some(b=>b.gameShop))return;
  if(city.island.shops?.some(room=>{
    const [x,z]=station(room.x,room.z);
    return Math.abs(x)<45&&z<16&&z>-34;
  }))return;
  const solids=[];
  function block(x0,x1,z0,z1,m,h){
    solids.push({m,h,p:[...placed(x0,z0),...placed(x0,z1),...placed(x1,z1),...placed(x1,z0)]});
  }
  // The glazed hall is set inside the moving shell. Allow walking
  // along both sides, right up to the machines. The low western plinth
  // retains its original footprint. The High Line deck stays at 5.5 m.
  block(-40.73,-5.7,-29.81,13.36,0,39.95);
  block(-5.7,39.25,-28.44,11.41,0,39.95);
  for(const z of tracks)block(-5.7,41.16,z-.71,z+.71,0,rail);
  block(-5.7,41.16,-30.27,13.24,rail,40);
  return {index,cap,base,solids};
}
