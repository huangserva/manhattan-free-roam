import { Cycle } from './motion.js';
import { buildCycle } from './bicycle.js';

// Keep the walkable collision world, district streaming and map marker.
// No model download and no new draw calls until the first successful mount.
export function installCycle({player,scene,people,props,peds,audio,env}) {
  return player.cycle ??= new Cycle(player,{peds,audio,env,
    rig:()=>buildCycle(scene,people,props)});
}
