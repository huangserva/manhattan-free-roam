import {Box3,Frustum,Matrix4} from 'three';
import {behindWall} from '../midtown/view.js';

// The portrait lens can face a completely different block from the rider.
// Avoid uploading a landmark's textures just to draw it behind a house.
function facades(eye,ctx){
  const colliders=ctx.player.colliders;
  const out=[];
  for(const i of colliders.nearbyBuildings(eye.x,eye.z,42)){
    const b=ctx.city.buildings[i];
    // Reject cutaways, landmarks with substitute meshes, plazas and arcades.
    if(!b||colliders.items[i]?.p!==b.p||b.lm!=null||b.m>0||b.h===20||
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
      if(b.gameShop&&b.gameShop.matches(p[k],p[k+1],p[j],p[j+1]))continue;
      const x=(p[k]+p[j])/2,z=(p[k+1]+p[j+1])/2;
      const side=(eye.x-x)*dz-(eye.z-z)*dx;
      if(side*sign<=.24*len)continue;
      out.push({x,z,c:-sign*dx/len,s:sign*dz/len,half:len*.5-.04,height});
    }
  }
  return out;
}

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
  const walls=facades(lens.position,ctx),hidden=[];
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
