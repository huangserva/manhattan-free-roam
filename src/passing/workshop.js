import {kit} from './kit.js';
import {market,mobile,clock,petal} from './mechanisms.js';
import {harbor,cargo,book} from './stages.js';
import {liftOff,paper,wind} from './wind.js';
import {steam,kite} from './clouds.js';
import {casual,colors} from './everyday.js';

const main={market,mobile,clock,petal,harbor,cargo,book,lift:liftOff,paper,wind,steam,kite};
export function workshop(shell,site){
  const k=kit(shell);
  if(site.entry)main[site.kind](k,site.v);
  else casual[site.v%casual.length](k,colors[(site.v>>>10)%colors.length]);
  const geo=k.bake();
  if(site.key==='village'||site.key==='perry')geo.boundingSphere.radius=28;
  k.animate(0,-1,0);
  // Retain only packed data, not the temporary builder arrays.
  shell.p=shell.i=shell.c=shell.n=shell.fx=null;
  return {geo,solids:k.solids,matrices:k.matrices,animate:k.animate};
}

export function barriers(contacts,site,solids,mesh){
  if(!contacts)return ()=>{};
  const {x,z,yaw}=site,c=Math.cos(yaw),s=Math.sin(yaw);
  const bodies=solids.map(b=>contacts.box('street art',x+c*b.x+s*b.z,b.y,z+c*b.z-s*b.x,b.w,b.h,b.d,yaw,mesh));
  return ()=>{for(const body of bodies)contacts.remove(body);};
}
