// The gift game chooses a different set of roofs every round. Some of
// those locations already contain a generated tank or fan. During that
// round only, reserve the physical footprint of each Meshy chimney base.
import {roofParts} from '../roofs.js';

function overlaps(o,t){
  const body=t.body,geo=body.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  if(o.y0>=t.top+max.y+.03 || o.y1<=t.top+min.y-.03)return false;
  const angle=t.group.rotation.y,c=Math.cos(angle),s=Math.sin(angle);
  const x=(min.x+max.x)*.5+body.position.x,z=(min.z+max.z)*.5+body.position.z;
  const dx=o.x-t.x-(x*c+z*s),dz=o.z-t.z-(z*c-x*s);
  const hw=(max.x-min.x)*.5+.14,hd=(max.z-min.z)*.5+.14;
  const u=Math.abs(dx*c-dz*s),v=Math.abs(dx*s+dz*c);
  if(o.round)return Math.hypot(Math.max(0,u-hw),Math.max(0,v-hd))<o.radius;
  // The four separating axes of the two oriented boxes in plan.
  const co=Math.abs(c*o.c+s*o.s),si=Math.abs(s*o.c-c*o.s);
  return u<hw+o.hw*co+o.hd*si && v<hd+o.hw*si+o.hd*co &&
    Math.abs(dx*o.c-dz*o.s)<o.hw+hw*co+hd*si &&
    Math.abs(dx*o.s+dz*o.c)<o.hd+hd*co+hw*si;
}

export function stackClearance(meshes,targets){
  const displaced=[],slots=[],hidden={visible:false};
  function shift(mesh,i,y){
    const m=mesh.instanceMatrix;
    m.array[16*i+13]=y;
    m.addUpdateRange(i*16+13,1);
    m.needsUpdate=true;
  }
  function sync(on){
    let dirty=false;
    for(let i=0;i<targets.length;i++){
      const t=targets[i],a=slots[i],active=on&&t.group.visible;
      if(a&&a.active===active&&(!active||a.x===t.x&&a.z===t.z&&a.y===t.top&&a.angle===t.group.rotation.y))continue;
      slots[i]={active,x:t.x,y:t.top,z:t.z,angle:t.group.rotation.y};
      dirty=true;
    }
    if(!dirty)return false;
    for(const {o,mesh,i,y,owner} of displaced){
      shift(mesh,i,y);
      o.owner=owner;
    }
    displaced.length=0;
    if(!on)return true;
    for(const t of targets){
      if(!t.group.visible)continue;
      for(const mesh of meshes){
        const {radius,center}=mesh.boundingSphere;
        if((center.x-t.x)**2+(center.z-t.z)**2>(radius+17)**2)continue;
        const parts=roofParts(mesh);
        for(let i=0;i<parts.length;i++){
          const o=parts[i];
          if(!o||o.owner===hidden||Math.abs(o.x-t.x)>17||Math.abs(o.z-t.z)>17||!overlaps(o,t))continue;
          displaced.push({mesh,i,o,owner:o.owner,y:mesh.instanceMatrix.array[16*i+13]});
          // The group bounds are fixed at construction. This translation
          // leaves the instance ordering, normals and other buildings intact.
          shift(mesh,i,-8192);
          o.owner=hidden;
        }
      }
    }
    return true;
  }
  return {sync,displaced};
}
