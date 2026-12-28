// Landing links set an initial player pose, never a playback camera.
// +Z is south. Leave the direction and speed up to the player.
export const overlooks=[
  {key:'Digit7',id:'harbor',zh:'哈德逊河',en:'Hudson River',
   eye:[-3510,376,5760],target:[-1840,18,3032],fov:46},
  {key:'Digit8',id:'bridges',zh:'东河双桥',en:'East River',
   eye:[-1610,185,6063],target:[-967,45,5524],fov:51},
  {key:'Digit9',id:'village',zh:'西村屋顶',en:'West Village',
   eye:[-1972,132,2470],target:[-1823,23,2331],fov:59},
  {key:'Digit0',id:'midtown',zh:'中城天际线',en:'Midtown skyline',
   eye:[-585,477,1503],target:[270,66,179],fov:48}
];

export function placeOverlook(player,spot){
  if(!spot||player.mode!=='fly')return false;
  const [x,y,z]=spot.eye,[X,Y,Z]=spot.target;
  player.pos.set(x,y,z);
  player.yaw=player.figure.h=Math.atan2(X-x,z-Z);
  player.pitch=Math.atan2(Y-y,Math.hypot(X-x,Z-z));
  player.vel.set(0,0,0);
  player.speed=0;
  player.onGround=false;
  player.update(0);
  return true;
}


// Over open water the point under the player can be a kilometre from
// the streets in view. Bias the existing simulation toward that part of
// town. Return to the feet well before landing, even when looking up.
export function flightStreet(eye,direction,out){
  const t=Math.max(0,Math.min(1,(eye.y-60)/100));
  const reach=Math.min(eye.y/Math.max(.1,-direction.y),540+eye.y*1.81,2300);
  const d=t*t*(3-2*t)*reach;
  out.x=eye.x+direction.x*d;
  out.z=eye.z+direction.z*d;
  out.y=eye.y;
  return out;
}

// Keep the street, bicycle visor, photo and directed-shot lenses separate.
export function flightLens(lens,changed){
  let applied;
  return spot=>{
    if(lens.fov!==applied&&lens.fov!==70){applied=undefined;return;}
    if(!spot&&applied==null)return;
    const t=Math.max(0,Math.min(1,(lens.position.y-24)/80));
    const width=Math.max(0,Math.min(1,(lens.aspect-.49)/.91));
    const fov=spot?70+(spot.fov-70)*t*t*(3-2*t)*(.45+.55*width):70;
    if(lens.fov===fov)return;
    lens.fov=fov;
    applied=fov===70?undefined:fov;
    lens.updateProjectionMatrix();
    changed();
  };
}
