import {Frustum,Matrix4} from 'three';
import {address} from '../midtown/sites.js';
import {behindWall} from '../midtown/view.js';

// Walls from the very same footprints and vertical extents as addBuilding.
export function closedWalls(eye,city,colliders,open){
  const out=[];
  for(const i of colliders.nearbyBuildings(eye.x,eye.z,42)){
    const b=city.buildings[i];
    // Reject cutaways, landmarks with substitute meshes, plazas and arcades.
    if(!b||b===open||colliders.items[i]?.p!==b.p||b.lm!=null||b.m>0||b.h===20||
       b.o?.length||colliders.doors.some(door=>door.seed===b.s))continue;
    const height=b.h-(b.r||0)-.06;
    if(height<=eye.y)continue;
    // City meshes render the outer ring counterclockwise. Only an
    // outside face can be used as proof of complete occlusion.
    const p=b.p;
    let area=0;
    for(let j=0,k=p.length-2;j<p.length;k=j,j+=2)area+=p[k]*p[j+1]-p[j]*p[k+1];
    const sign=Math.sign(area);
    for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
      const dx=p[j]-p[k],dz=p[j+1]-p[k+1],len=Math.hypot(dx,dz);
      if(len<.4)continue;
      if(address(b.s,p[k],p[k+1],p[j],p[j+1]))continue;
      if(b.gameShop&&b.gameShop.matches(p[k],p[k+1],p[j],p[j+1]))continue;
      const x=(p[k]+p[j])/2,z=(p[k+1]+p[j+1])/2;
      const side=(eye.x-x)*dz-(eye.z-z)*dx;
      if(side*sign<=.24*len)continue;
      out.push({x,z,c:-sign*dx/len,s:sign*dz/len,half:len*.5-.04,height});
    }
  }
  return out;
}

// Only the static, world-space city batches. Unlike a distance threshold,
// this never removes a skyline or a sliver of road visible past a corner.
// No changes to renderOrder, depth, shadow casters or the physical world.
export function streetWindow(scene,city,colliders){
  const items=[],frame=new Frustum(),vp=new Matrix4(),hidden=[];
  for(const node of scene.children){
    const tag=node.userData.cluster;
    if(tag!=='buildings'&&tag!=='street')continue;
    const slot={node,box:null,cover:null,geometryId:-1};
    refresh(slot);
    items.push(slot);
  }
  // A streamed block may still have a shared empty geometry at boot.
  // Its real geometry can later be evicted, rebuilt and uploaded before
  // the next street-level pass. Never treat empty bounds as an occluder
  // or remember the old buffer after a swap.
  function refresh(slot){
    const {node}=slot,g=node.geometry;
    slot.geometryId=g.id;slot.cover=slot.box=null;
    if(!g.boundingBox&&g.attributes.position?.array)g.computeBoundingBox();
    const box=g.boundingBox;
    if(!box||box.isEmpty())return;
    node.updateWorldMatrix(true,false);
    slot.box=box.clone().applyMatrix4(node.matrixWorld).expandByScalar(.12);
  }
  let x=Infinity,y=Infinity,z=Infinity,count=-1,walls=[],opened;
  function near(eye){
    const dx=x-eye.x,dz=z-eye.z;
    if(opened===scene.userData.hallOpen&&count===colliders.doors.length&&dx*dx+dz*dz<16&&Math.abs(y-eye.y)<2)return;
    x=eye.x;y=eye.y;z=eye.z;count=colliders.doors.length;
    opened=scene.userData.hallOpen;
    walls=closedWalls(eye,city,colliders,opened);
    for(const w of walls){
      const X=x-w.x,Z=z-w.z;
      // Give the broadest nearby walls first refusal. A wall is only a
      // candidate. Every subsequent camera will retest all eight corners.
      w.weight=w.half*Math.min(23,w.height)/(X*X+Z*Z+1);
    }
    walls.sort((a,b)=>b.weight-a.weight);
    if(walls.length>36)walls.length=36;
    for(const slot of items)slot.cover=null;
  }
  return {
    enabled:true,
    apply(camera){
      const eye=camera.position;
      if(!this.enabled||!camera.isPerspectiveCamera||eye.y>13||eye.y<.15||camera.parent)return;
      camera.updateMatrixWorld();
      const projection=camera.projectionMatrix,m=projection.elements;
      frame.setFromProjectionMatrix(vp.multiplyMatrices(projection,camera.matrixWorldInverse));
      const clearance=.09+camera.near*Math.hypot(1,(1+Math.abs(m[8]))/m[0],(1+Math.abs(m[9]))/m[5]);
      near(eye);
      for(const slot of items){
        const {node}=slot;
        if(!node.visible||!node.layers.isEnabled(0))continue;
        if(slot.geometryId!==node.geometry.id)refresh(slot);
        const {box,cover}=slot;
        // A missing CPU buffer is not proof that the GPU mesh is invisible.
        if(!box)continue;
        let skip=!frame.intersectsBox(box);
        if(!skip&&cover)skip=behindWall(box,eye,cover,clearance);
        if(!skip){
          slot.cover=null;
          for(const wall of walls){
            if(wall!==cover&&behindWall(box,eye,wall,clearance)){
              slot.cover=wall;skip=true;break;
            }
          }
        }
        if(skip){
          node.layers.disable(0);
          hidden.push(node);
        }
      }
    },
    restore(){
      for(const node of hidden)node.layers.enable(0);
      hidden.length=0;
    }
  };
}
