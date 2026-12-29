import * as T from 'three';
import {openFrontage} from './frontage-plan.js';
import {frame} from './batch.js';
import {visitors} from './street-life.js';
import {lighting} from './winter-light.js';
import {directory,plots} from './addresses.js';
import {boutique} from './shop.js';
import {glazing} from './glasshouse.js';
import {typeAtlas} from './signage.js';
import {elevation} from './elevation.js';
import {northPlaza,fifthReturn} from './plaza.js';
import {paving} from './pavement.js';

export async function avenue({city,faces,xmas,player,cars,traffic,loose,renderer,peds,scene,people,reservations}){
  const kit=await lighting(renderer,scene,cars);
  kit.city=city;
  kit.shop=glazing(kit,true);kit.rooms=glazing(kit);kit.signs=typeAtlas(kit);kit.models=new Map();
  const group=new T.Group(),sites=[],doors=[];
  group.name='Winter Quarter • West 50th Street';
  const feet=paving(group,kit);
  const field=player.colliders.contacts;
  let before=performance.now();
  for(const face of faces){
    if(face.site==='partition')continue;
    const {x0,x1,z0,z1,site,top,s:seed}=face,heading=Math.atan2(z1-z0,x0-x1);
    const c=Math.cos(heading),s=Math.sin(heading);
    if(site==='return'){
      const length=Math.hypot(x1-x0,z1-z0);
      const x=(x0+x1)/2,z=(z0+z1)/2;
      fifthReturn(frame(group,x,0,z,heading),kit,{x,z,heading,c,s,width:length,parent:group,field},seed);
      continue;
    }
    for(const {id,street,x,z,width} of plots(face)){
      const root=frame(group,x,0,z,heading);root.name=directory[id][0];
      const entry=openFrontage(reservations,{id,street,x,z,root,width,heading,name:directory[id][0],kind:directory[id][2]});
      const context={site:entry,x,z,heading,c,s,doors,parent:group,field,width,props:xmas.props,player,seed};
      const bottom=boutique(root,kit,id,width,4.45,context);
      const upper=elevation(root,kit,id,width,top,directory[id][4],4.45,context);
      sites.push(Object.assign(entry,{bottom,upper}));
      if(performance.now()-before>15){
        await new Promise(resolve=>setTimeout(resolve,0));before=performance.now();
      }
    }
  }
  const plaza=northPlaza(group,kit,field,xmas.props);
  const passers=visitors({player,people,peds,sites});
  group.userData.visitors=passers.peopleHere;
  group.userData.crossing=passers.intersection;
  group.userData.sidewalk=passers.walkers;
  group.userData.sites=sites;group.userData.doors=doors;
  group.userData.inside=(pos,counter=false)=>{
    for(const site of sites)if(counter?site.atCounter(pos):site.contains(pos))return site;
    return null;
  };
  group.userData.step=eye=>{
    plaza(eye);
    passers.step(eye);
    feet(eye,cars,traffic,loose,player,peds);
    for(const door of doors)door.update();
    for(const site of sites){
      const d=Math.hypot(eye.x-site.x,eye.z-site.z,Math.max(0,eye.y-14));
      site.bottom(d);site.upper(d);
    }
  };
  group.userData.reflect=kit.reflect;
  return group;
}
