import {Sphere,Vector3} from 'three';

// A conservative cylinder for the streaming decision only. Three still
// culls the finished geometry using its original vertex-derived sphere.
// Do not infer the extent from the first vertex's grid cell. Long waterfront
// warehouses and multi-part stations can cross more than one grid line.
export function districtRange(list) {
  let x0=Infinity,z0=Infinity,y0=Infinity,x1=-Infinity,z1=-Infinity,y1=-Infinity;
  for(const b of list){
    y0=Math.min(y0,b.m||0);y1=Math.max(y1,b.h,b.gameShop?4.16:0);
    for(let i=0;i<b.p.length;i+=2){
      const x=b.p[i],z=b.p[i+1];
      if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;
    }
  }
  const center=new Vector3((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
  return new Sphere(center,.5*Math.hypot(x1-x0,z1-z0,y1-y0)+.025);
}

export function blockReach({center:c,radius:r}){
  return r+Math.min(7200,2100+Math.max(0,c.y)*23);
}

// Midtown's street and plaza cut into persistent wall faces. Pin them
// before computing streetlamp sites even when the rider is kilometres away.
export function stageBlock(list,start,mesh,build){
  if(!start){build();return;}
  const bounds=districtRange(list);
  const {x,z}=bounds.center;
  if(Math.hypot(x-465,z+239.5)<bounds.radius+370||
     Math.hypot(x-start.x,z-start.z)<bounds.radius+1430){
    build();return;
  }
  mesh.visible=false;
  mesh.geometry.boundingSphere=bounds;
  function load(){
    if(!mesh.userData.loadTile)return;
    build();
    delete mesh.userData.loadTile;
    for(const b of list)if(b.gameShop)b.gameShop.loadHost=null;
  }
  mesh.userData.loadTile=load;
  // A map jump can ask for an entrance before the next camera update.
  for(const b of list)if(b.gameShop)b.gameShop.loadHost=load;
}
