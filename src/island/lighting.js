import {bakeStreetLight} from '../shaders.js';

// Keep the original ~2.4 m texel density throughout a 20 km long city
// without needing a GPU texture larger than the compact edition's map.
export function localLightMap(renderer,lamps){
  let lastX=Infinity,lastZ=Infinity,half=2400;
  return p=>{
    if(Math.abs(p.x-lastX)<1000&&Math.abs(p.z-lastZ)<1000)return;
    lastX=Math.round(p.x/512)*512;lastZ=Math.round(p.z/512)*512;
    const lit=[];
    for(let i=0;i<lamps.length;i+=6){
      const x=lamps[i],z=lamps[i+1];
      if(Math.abs(x-lastX)<half-64&&Math.abs(z-lastZ)<half-64)
        lit.push(x,z,lamps[i+2],lamps[i+3],lamps[i+4],lamps[i+5]);
    }
    bakeStreetLight(renderer,{x0:lastX-half,x1:lastX+half,z0:lastZ-half,z1:lastZ+half},lit);
  };
}
