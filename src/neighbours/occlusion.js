import {Box3,Frustum,Matrix4} from 'three';
import {closedWalls} from '../island/sightlines.js';
import {behindWall} from '../midtown/view.js';

// The portrait lens can face a completely different block from the rider.
// Avoid uploading a landmark's textures just to draw it behind a house.
const shops=new WeakMap();
function bounds(node){
  if(!node.userData.portraitShop)return node.userData.portraitBounds;
  let box=shops.get(node);
  if(!box){
    // Sliding panes travel inside the shop frontage.
    box=new Box3().setFromObject(node).expandByScalar(.12);
    shops.set(node,box);
  }
  return box;
}

export function expose(lens,ctx,draw){
  if(!ctx.scene||!ctx.player.colliders?.nearbyBuildings)return draw();
  const frame=new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
  const walls=closedWalls(lens.position,ctx.city,ctx.player.colliders,ctx.scene.userData?.hallOpen),hidden=[];
  try{
    for(const node of ctx.scene.children){
      if(!node.visible)continue;
      const box=bounds(node);
      if(!box)continue;
      if(!frame.intersectsBox(box)||walls.some(w=>behindWall(box,lens.position,w,.24))){
        node.visible=false;
        hidden.push(node);
      }
    }
    return draw();
  }finally{
    for(const node of hidden)node.visible=true;
  }
}
