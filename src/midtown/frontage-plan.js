// Compute addresses without building the West 50th Street shop interiors.
// The ledger keeps references to the objects below. Upgrade those exact
// records when the street arrives so an active errand is still the same job.
import {directory,plots} from './addresses.js';
import {entrance,doorway,walkOut} from './entrances.js';

function closed(){return false;}

export function frontagePlan(faces){
  const rows=[],byId=new Map();
  for(const face of faces){
    for(const plot of plots(face)){
      const {id,x,z,width,heading,kind}=plot;
      const {doorX,doorW,depth,desk,floor,mission}=entrance(id,kind);
      const site={
        id,x,z,width,heading,kind,street:plot.street,name:directory[id][0],enterable:true,mission,
        doorX,doorW,depth,floor,contains:closed,atCounter:closed,
        spawn:doorway(plot,doorX,walkOut,1.7),
        door:doorway(plot,doorX,0,1.7+floor),
        counter:doorway(plot,doorX,desk+.954,1.7+floor),
      };
      if(byId.has(id))throw new Error('Duplicate West 50th address '+id);
      byId.set(id,site);rows.push(site);
    }
  }
  return {rows,byId};
}

export function openFrontage(reservations,entry){
  const site=reservations?.byId.get(entry.id);
  if(!site)return entry;
  if(site.x!==entry.x||site.z!==entry.z||site.width!==entry.width||site.heading!==entry.heading)
    throw new Error('West 50th address changed during streaming');
  return Object.assign(site,entry);
}
