// Preserve enough of the horizontal field to see the brake levers on an
// upright phone. Encounter close-ups keep their independent optical zoom.
export function visorScale(aspect){
  return Math.min(1.525,.71/Math.max(.22,Math.min(.71,aspect||1)));
}

export function handlebarLens(camera,changed){
  const unit=Math.PI/360;
  let applied;
  return riding=>{
    // A director or imported shot can replace the field of view. Relinquish
    // ownership rather than persisting a phone setting in that shot.
    if(camera.fov!==applied&&camera.fov!==70){
      applied=undefined;
      return;
    }
    const widen=riding?visorScale(camera.aspect):1;
    const next=widen===1?70:Math.atan(Math.tan(70*unit)*widen)/unit;
    if(camera.fov===next)return;
    camera.fov=next;
    applied=next===70?undefined:next;
    camera.updateProjectionMatrix();
    changed();
  };
}
