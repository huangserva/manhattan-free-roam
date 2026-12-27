// The shop-window mechanism runs in world time while it is streamed in.
// Ringing makes an exposure from the same side of the real cabinet, on
// the frame where the hands meet. No animation or photo is pre-rendered.
import { move } from './iron-plan.js';

export const hourKeys=['flatiron-noon','flatiron-midnight'];
export function hourFront(night){
  const id=hourKeys[Number(!!night)];
  const [zh,n,line]=night?
    ['午夜的发条单车','The midnight bicycle',['街灯一亮，月牙也跟着车轮转了半圈。','The lamps came on and a silver moon took a turn above the wheel.']]:
    ['橱窗里的正午','Noon in the window',['我按了一声车铃，橱窗里升起一座小城。','One ring and a little city rose behind the glass.']];
  return {kind:'clock',id,key:id,zh,n,line,street:'Flatiron · 23rd Street',night:!!night};
}

export function faceOf({prow,booth}){
  const [x,z]=move(booth.centre,prow.normal,-booth.span*.47);
  const [a,b]=prow.normal;
  // The curved drum is not a valid camera position. A rider anywhere
  // on the open pavement along either long side can wind the movement.
  function side(player){
    if(!player.cycling||player.pos.y>3.23||player.mode!=='walk')return 0;
    const u=player.pos.x-x,v=player.pos.z-z;
    const across=-u*b+v*a,along=u*a+v*b;
    if(along< -4.32||along>13.86||Math.abs(across)<1.57||Math.abs(across)>17.74)return 0;
    return Math.sign(across);
  }
  return {x,z,a,b,side};
}

export function hourLens(lens,site,camera){
  // Keep both clocks within the print, above hats and taxi roofs.
  const {x,z,a,b,side}=site.view;
  lens.position.set(x-side*b*6.68+a*.43,2.469,z+side*a*6.68+b*.43);
  lens.near=.163;
  lens.far=camera.far;
  lens.lookAt(x,2.794,z);
  lens.fov=360/Math.PI*Math.atan(2.985/6.68);
  lens.updateProjectionMatrix();
  lens.updateMatrixWorld();
}
