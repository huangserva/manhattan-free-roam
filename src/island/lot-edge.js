// The imported Chrysler podium has a rectangular base. The adjoining
// 42nd Street bicycle shop occupies its southeast notch. Follow the
// shared lot edge in metres, not a screen-space mask or a gap in the
// player's collision shape. Apply to both LODs before tracing any piers.
export function fitPodium(geometry,shop){
  if(!shop||shop.x!==740.3||shop.z!==580.6||
     Math.abs(shop.nx+.4808326)>.00001||Math.abs(shop.nz-.8768124)>.00001)return 0;
  const {position:p,normal:n}=geometry.attributes;
  const {nx,nz}=shop,band=5.3;
  let changed=0;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    if(y>=22)continue;
    const x=p.getX(i),z=p.getZ(i);
    const d=shop.d(x,z);
    if(d<=-23)continue;
    // Host wall runs from (-7.1,0) to (-6,-6.6) in the shop's
    // frame. Leave a short overlap inside that party wall. Ease the
    // last strip to the seam without flipping the order of vertices.
    const u=shop.u(x,z),distance=u+6.6+.16*d+band;
    if(distance<=0)continue;
    const depth=Math.min(1,(d+23)/9),height=Math.min(1,(22-y)/6);
    const scale=Math.exp(-distance/band);
    const inset=distance-band*(1-scale),offset=inset*height*depth;
    p.setXYZ(i,x-nz*offset,y,z+nx*offset);
    if(n){
      // Inverse transpose of the local taper. Preserve UVs, hard
      // edges and the original smooth shading on both copies.
      const a=n.getX(i),b=n.getY(i),c=n.getZ(i);
      const slope=(1-scale)*height*depth;
      const du=(a*nz-c*nx)/(1-slope);
      const dd=a*nx+c*nz+du*(slope*.16+(depth<1?inset*height/9:0));
      const dy=b-(height<1?du*inset*depth/6:0);
      const len=Math.hypot(du,dd,dy)||1;
      n.setXYZ(i,(du*nz+dd*nx)/len,dy/len,(dd*nz-du*nx)/len);
    }
    changed++;
  }
  if(changed){
    p.needsUpdate=true;
    if(n)n.needsUpdate=true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return changed;
}
