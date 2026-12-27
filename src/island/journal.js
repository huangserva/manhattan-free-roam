import {PlaceGrid,districtAt} from './boroughs.js';

// Small public waypoints, distinct from the handcrafted moving sculptures.
// The stored point is on the street. The actual object need not be modelled.
export const themes={
  arch:['桥与建筑','City fabric','#30536d'],
  stage:['舞台与银幕','On stage','#923e52'],
  art:['街头艺术','Public art','#be5e33'],
  garden:['庭园与广场','Green spaces','#217452'],
  hall:['博物馆与书香','Collections','#5a5385'],
  time:['城市记忆','City memory','#8b5c31']
};
export function readPrints(rows){
  return rows.map(([uid,x,z,kind,n,zh,street,year,author,bearing,offset],i)=>({
    id:'ink-'+uid,x,z,kind,n,zh,street,year,author,bearing,offset,index:i,
    district:districtAt(x,z),alias:themes[kind].slice(0,2).join(' '),placeType:'print',reach:14,
  }));
}

// Measure continuous cycling rather than proximity alone. Arriving via a
// map jump, walking or driving straight through cannot stamp the book.
export function rideJournal(prints,owned,onPrint) {
  const grid=new PlaceGrid(prints);
  let last=0,x=Infinity,z=Infinity,travel=0;
  function reset(){travel=0;x=Infinity;z=Infinity;}
  function advance(p,odometer){
    const delta=odometer-last,step=Math.hypot(x-p.x,z-p.z);
    last=odometer;x=p.x;z=p.z;
    if(delta<0||delta>10||step>delta+1.25||p.y>3.2){travel=0;return;}
    if(delta<.001)return;
    travel+=Math.min(delta,step);
    if(travel<7)return;
    grid.around(x,z,17,s=>{
      if(owned.has(s.id))return false;
      onPrint(s);return true;
    });
  }
  return {advance,reset,grid};
}
