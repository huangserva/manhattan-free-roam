import {Group,Vector3} from 'three';
import {performer} from './actor.js';

// Keep skin meshes out of freeProps: two passers can wear the same jacket,
// but the shared source geometry must survive either one leaving a tile.
export function players(group,people,roles){
  const cast=[];
  for(const [kit,h,x,z,yaw,swatch,,options] of roles){
    const body=performer(people.locals.get(kit),h,kit,swatch,options);
    if(!body){
      for(const p of cast)p.body.release();
      return;
    }
    const base=new Group();
    base.position.set(x,0,z);base.rotation.y=yaw;
    base.add(body.rig);group.add(base);
    const hands=[new Vector3(),new Vector3()];
    const feet=[new Vector3(),new Vector3()];
    cast.push({body,base,h,x,z,yaw,hands,feet,
      pose(t,motion){
        body.pose(t,motion);
        base.updateMatrix();
        for(let i=0;i<2;i++){
          hands[i].copy(body.hands[i]).applyMatrix4(base.matrix);
          feet[i].copy(body.feet[i]).applyMatrix4(base.matrix);
        }
      }
    });
  }
  return cast;
}

// Positive local Z points across the kerb. These same circles describe
// contact to the bike, pedestrians, and the on-foot controller.
export function groupLayout(show,site,angle){
  const bounds=[],scenery=show.space||[];
  const s=Math.sin(angle),c=Math.cos(angle);
  const add=(x,z,r,h)=>bounds.push([site.tx+c*x+s*z,site.tz-s*x+c*z,r,h]);
  for(const [,h,x,z,,,radius=.347] of show.roles)add(x,z,radius,h);
  for(const item of scenery)add(...item);
  return {angle,bounds};
}

// Selecting the first cue starts an exposure. An optional return cue is
// part of the same gesture and must not discard a pending photograph.
export function answer(state,pose,show){
  if(state.age<0||state.age>=show.duration){
    state.age=0;
    state.encore=false;
    return true;
  }
  if(pose?.stage==='cue')state.encore=true;
  return false;
}
