import {clone} from 'three/addons/utils/SkeletonUtils.js';
import { Cycle } from './motion.js';
import { buildCycle } from './bicycle.js';

// Keep the walkable collision world, district streaming and map marker.
// No model download and no new draw calls until the first successful mount.
export function installCycle({player,scene,people,props,peds,audio,env}) {
  return player.cycle ??= new Cycle(player,{peds,audio,env,
    rig:()=>{
      // The main rider is re-parented and re-posed in fitRider. Keep an
      // independent skeleton for the Park rider before that first change.
      if(people?.rider&&!people.buddy)people.buddy=clone(people.rider);
      return buildCycle(scene,people,props);
    }});
}
