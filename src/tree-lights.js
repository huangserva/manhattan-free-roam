import {Mesh,Vector3} from 'three';
import {MeshSurfaceSampler} from 'three/addons/math/MeshSurfaceSampler.js';

export const plazaHeight=30;

// Seat all bulbs on the final high-resolution boughs. Positions are
// independent of which of the two render meshes is currently resident.
export function treeLights(geometry,height=plazaHeight){
  let seed=734383;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sampler=new MeshSurfaceSampler(new Mesh(geometry)).setRandomGenerator(random).build();
  const count=5200,points=new Float32Array(count*3);
  const p=new Vector3(),n=new Vector3();
  let tries=0;
  for(let i=0;i<count;){
    if(++tries>count*100)throw Error('No usable branches on the Christmas tree');
    sampler.sample(p,n);
    if(p.y<height*.1||n.y<-.5)continue;
    p.addScaledVector(n,.12);
    p.toArray(points,i*3);
    i++;
  }
  return points;
}
