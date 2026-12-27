// Stamp a soft, worn root plate into the park shader. This is sampled
// exclusively on grass, so a nearby tree never stains a road or building.
// The window moves in whole metres. Every overlap texel stays in exactly
// the same world position even when crossing zero or switching streets.
import {DataTexture,RedFormat,LinearFilter} from 'three';

const radius=48, step=8, density=4, width=radius*2*density;
export function soilMap(trees,env){
  if(!trees)return ()=>{};
  const centre=env.uRootSite.value;
  const data=new Uint8Array(width*width);
  const map=env.uSoil.value=new DataTexture(data,width,width,RedFormat);
  map.magFilter=map.minFilter=LinearFilter;
  let lastX=Infinity,lastZ=Infinity;
  return (eye,active)=>{
    if(!active||eye.y>38){centre.z=0;return;}
    const x=Math.round(eye.x/step)*step,z=Math.round(eye.z/step)*step;
    // Keep the previous square until the viewer leaves its middle,
    // including when a stationary rider looks left or right.
    if(Math.max(Math.abs(lastX-eye.x),Math.abs(lastZ-eye.z))<step){
      centre.z=1/(radius*2);
      return;
    }
    centre.set(x,z,1/(radius*2));
    lastX=x;lastZ=z;
    data.fill(0);
    for(const i of trees.nearby(x,z,radius+3)){
      const h=trees.heights[i];
      if(!(h>0))continue;
      const u=(trees.data[i*3]-x+radius)*density-.5;
      const v=(trees.data[i*3+1]-z+radius)*density-.5;
      const s=density*Math.min(2.8,.71+h*.115);
      const lo=Math.max(0,Math.ceil(u-s)),hi=Math.min(width-1,Math.floor(u+s));
      const top=Math.min(width-1,Math.floor(v+s));
      const divide=1/(s*s);
      for(let row=Math.max(0,Math.ceil(v-s));row<=top;row++){
        const dy=(v-row)**2;
        for(let col=lo;col<=hi;col++){
          const t=Math.max(0,1-((u-col)**2+dy)*divide);
          const k=row*width+col;
          data[k]=Math.max(data[k],Math.round(255*t*t*(.45+.55*t*t*t*t)));
        }
      }
    }
    map.needsUpdate=true;
  };
}
