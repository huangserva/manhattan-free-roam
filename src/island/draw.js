// Update renderer visibility only. Collision shapes and roof landings
// stay registered, including on the other side of the island.
export function cityFocus(scene){
  const list=[];
  for(const m of scene.children){
    const detail=m.userData.plantType,kind=m.userData.cluster;
    if(!detail&&!kind)continue;
    const sphere=m.isInstancedMesh?m.boundingSphere:m.geometry.boundingSphere;
    const {x,y,z}=sphere.center;
    const size=detail?(detail==='tank'?940:630):
        kind==='buildings'?Math.min(7200,2100+Math.max(0,y)*23):1850;
    list.push({x,z,pad:sphere.radius+size,m,skyline:kind==='buildings'});
    m.updateMatrixWorld(true);
    m.matrixAutoUpdate=false;
  }
  let x0=Infinity,z0=Infinity,y0=Infinity;
  return ({x,y,z})=>{
    if(Math.abs(x-x0)+Math.abs(z-z0)+Math.abs(y-y0)<22)return;
    x0=x;y0=y;z0=z;
    const altitude=Math.max(0,Math.min(4400,(y-22)*3.4));
    for(const row of list){
      const reach=row.pad+altitude*(row.skyline?1:.65);
      row.m.visible=(row.x-x)**2+(row.z-z)**2 < reach**2;
    }
  };
}
