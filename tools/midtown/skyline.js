// Exercise flight, landing and third-person chase using the loaded meshes.
// This does not move the active player or edit the static collision fields.
() => {
  const g = window.__game, {THREE:T, tops, scene, city} = g;
  const tested=[], faults=[];
  for (const lm of city.landmarks) {
    if(lm.h < 60)continue;
    const mesh=scene.getObjectByName(lm.id);
    if(!mesh?.geometry)continue;
    const pos=mesh.geometry.attributes.position;
    let j=0;
    for(let i=1;i<pos.count;i++) if(pos.getY(i)>pos.getY(j)) j=i;
    const peak=new T.Vector3().fromBufferAttribute(pos,j);
    if(peak.y<50) continue;
    const at=peak.clone();
    at.y+=13;
    const p = new g.player.constructor(new T.PerspectiveCamera(),g.player.colliders,at,city.meta.bounds);
    p.tops=tops;
    p.active=true;
    p.keys.add('KeyQ');
    for(let i=0;i<60;i++) p.update(1/60);
    p.keys.clear();
    const lowest=p.pos.y;
    p.toggleMode();
    for(let i=0;i<180;i++)p.update(1/60);
    const row={
      name:lm.id, top:peak.y,
      clearance:lowest-peak.y,
      landed:p.onGround,
      feet:p.pos.y-1.7,
      separated:p.pos.y-1.7-tops.support(p.pos.x,p.pos.z,.35),
      camera:!tops.hit(p.camera.position.x,p.camera.position.z,p.camera.position.y-.12,.15),
    };
    tested.push(row);
    if(row.clearance<.88 || row.separated<-.02 || !row.camera || !row.landed)faults.push(row);
  }
  return {tested,faults};
}
