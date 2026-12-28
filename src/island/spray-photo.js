import {PerspectiveCamera,Vector3} from 'three';
import {expose} from '../neighbours/occlusion.js';
import {spot} from './spray-path.js';

// Frame the crossing from the front wheel side. If the next car would
// fill the print, try the other shoulder or the back of the bicycle.
// Don't move a vehicle or the rider's own camera out of the picture.
export function waterLens(ctx,site,sign){
  const {player,cycle}=ctx;
  const pos=player.pos,target=spot(site,0,3.64);
  // Seen from the handwheel side, the rising jet passes directly in
  // front of the volunteer's eyes. Move along the lane until there is
  // air on both sides of their face. Leave the water and the actor alone.
  const first=sign>0?[6.62,5.73,1.173]:[5.584,7.095,1.05];
  for(const [u,v,h] of [first,[6.336,4.84,.983],[5.61,1.243,1.368],
    [5.23,7.51,1.014],[4.25,7.344,1.3],[-5.445,6.939,1.23],[-6.1,3.5,1.11],[4.19,3.56,1.405]]){
    const {x,z}=spot(site,u*sign,v);
    const stop=player._cameraCars(x,h,z,pos.x,cycle.height+.957,pos.z,1);
    if(stop<.992)continue;
    let blocked=false;
    for(let j=0;j<12;j++){
      const t=j/12,Y=h+t*(cycle.height+.93-h);
      if(player.colliders.hitPoint(x+(pos.x-x)*t,z+(pos.z-z)*t,Y-.133,Y+.113)){
        blocked=true;break;
      }
    }
    if(blocked)continue;
    const d=Math.hypot(target.x-x,target.z-z);
    const lens=new PerspectiveCamera(2*Math.atan2(2.573,d-.237)*180/Math.PI,16/11,.073,player.camera.far);
    lens.position.set(x,h,z);
    lens.lookAt(new Vector3(target.x,1.741,target.z));
    lens.updateMatrixWorld(true);
    return lens;
  }
}

// Only the latest print is kept. A fast map open, new capture, or tab
// change can flush the GPU read before the ordinary asynchronous path.
export function waterPrint(ctx,site,sign,capture,keep){
  const rig=ctx.cycle.rig;
  if(!rig?.root.visible||!rig.rider?.outside)return;
  const lens=waterLens(ctx,site,sign);
  if(!lens)return;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=528;
  const read=rig.rider.outside(()=>expose(lens,ctx,()=>capture(lens,canvas)));
  let open=true;
  function finish(paint){
    if(!open)return;
    open=false;
    paint?.();
    keep(canvas);
  }
  if(!read?.ready){finish();return {};}
  const save=()=>finish(read.now);
  read.ready.then(finish,save);
  return {save};
}
