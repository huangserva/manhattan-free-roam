import {blockReach} from './block-range.js';

// Update visible cells before drawing. Collision shapes and roof landings
// stay registered, including on the other side of the island.
export function cityFocus(scene){
  const list=[];
  for(const m of scene.children){
    const detail=m.userData.plantType,kind=m.userData.cluster;
    if(!detail&&!kind)continue;
    const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;
    const {x,z}=sphere.center,skyline=kind==='buildings';
    const pad=skyline?blockReach(sphere):sphere.radius+(detail?(detail==='tank'?940:630):1850);
    list.push({x,z,pad,m,skyline,exact:!m.userData.loadTile});
    m.updateMatrixWorld(true);
    m.matrixAutoUpdate=false;
  }
  let x0=Infinity,z0=Infinity,y0=Infinity;
  return ({x,y,z})=>{
    if(Math.abs(x-x0)+Math.abs(z-z0)+Math.abs(y-y0)<22)return;
    x0=x;y0=y;z0=z;
    const altitude=Math.max(0,Math.min(4400,(y-22)*3.4));
    for(const row of list){
      const extra=altitude*(row.skyline?1:.65);
      if(!row.exact){
        if(row.m.userData.loadTile&&(row.x-x)**2+(row.z-z)**2>=(row.pad+extra)**2)continue;
        row.m.userData.loadTile?.();
        const s=row.m.geometry.boundingSphere;
        row.x=s.center.x;row.z=s.center.z;row.pad=blockReach(s);row.exact=true;
      }
      row.m.visible=(row.x-x)**2+(row.z-z)**2 < (row.pad+extra)**2;
    }
  };
}
