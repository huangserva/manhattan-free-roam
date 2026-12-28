import {InstancedBufferAttribute,DynamicDrawUsage} from 'three';
import {press} from './panels.js';
import {pattern} from './profile.js';
import {steel,fittings} from './steel.js';
import {cabin} from './cabin.js';
import {fascias} from './lamps.js';
import {clearcoat} from './paint.js';
import {fitTrim} from '../midtown/coachwork.js';

export {coachTypes,pressedCar} from './range.js';
export function assemble(type,dimensions,coarse=false){
  const s=press(coarse),d=pattern(type,dimensions);
  steel(s,d);
  fittings(s,d);
  cabin(s,d);
  fascias(s,d);
  const g=s.finish('Hudson • '+type);
  g.userData.mirror=d.mirror;
  return g;
}

export function install(type,dims,capacity,coarse=false){
  const hi=assemble(type,dims,coarse);
  const motion=new InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(DynamicDrawUsage);
  hi.setAttribute('balance',motion);
  const model={hi,hiMaterial:clearcoat(),motion,ownColour:!!dims.tint};
  model.plates=fitTrim(type,model,capacity);
  if(!model.plates)throw new Error('fleet registration unavailable');
  return model;
}
