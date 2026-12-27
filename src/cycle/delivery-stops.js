import {perry} from '../island/courses.js';

// Measured at the bottom tread, not the building centroid. Use station
// distance only to slow down. Resolve the real, streamed step for a throw.
// The plates belong to the game; they do not identify real subscribers.
export const stops=[
  {osm:500978792,number:38,u:20.223,lead:4.42,side:1,kit:'hoodie',shade:3,style:'short'},
  {osm:500978972,number:53,u:115.772,lead:4.46,side:-1,kit:'coat',shade:1,style:'left'},
  {osm:500948472,number:83,u:258.83,lead:4.38,side:-1,kit:'suit',shade:2,style:'salute'}
];
const a=Math.sin(perry.yaw),b=-Math.cos(perry.yaw);
const wrap=t=>Math.atan2(Math.sin(t),Math.cos(t));
const clamp=(v,max)=>Math.max(-max,Math.min(max,v));

export function startFor(index){
  const u=index?stops[index].u-16:0;
  return {...perry,x:perry.x+u*a,z:perry.z+u*b};
}
export function toStop(stop,pos,yaw){
  const x=pos.x-perry.x,z=pos.z-perry.z;
  const remaining=stop.u-(x*a+z*b)-stop.lead;
  const cross=z*a-x*b;
  const angle=wrap(perry.yaw-yaw);
  return {remaining,cross,angle,
    off:remaining<-.876||Math.abs(cross)>2.44||Math.abs(angle)>1.03||remaining>196,
    close:remaining<=.49&&remaining>=-.876&&Math.abs(cross)<.86&&Math.abs(angle)<.27};
}

// Brake at a stoop, including a rider who releases forward and coasts.
// Swept wheel contacts and the traffic queue still decide every substep.
export function paceTo(stop,pos,yaw,waiting){
  const {remaining,cross,angle,off}=toStop(stop,pos,yaw);
  const hold=waiting||remaining<=.157;
  if(!waiting&&off)return null;
  const pace=hold?0:Math.min(9.8,Math.sqrt(7.6*(remaining-.047)));
  return {hold,pace,steer:hold?0:clamp(angle*.584-cross*.111,.36)};
}
export function frontStep(blocks,stop){
  for(const tile of blocks.tiles.values()){
    if(!tile.mesh?.visible)continue;
    for(const step of tile.landings||[]){
      const e=step.entry;
      if(!step.owner.visible||e?.building?.osm!==stop.osm||e.number!==stop.number||
         e.street!=='Perry Street')continue;
      const x=step.x-perry.x,z=step.z-perry.z;
      if(Math.abs(x*a+z*b-stop.u)<.6&&Math.sign(z*a-x*b)===stop.side)return step;
    }
  }
}
