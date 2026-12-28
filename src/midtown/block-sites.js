import {frontSeat} from '../island/front-steps.js';

// The live renderer and the offline frontage census must walk the same
// 58 m cells and consult the same road directions and collision masks.
const span=58;
const cell=v=>Math.floor(v/span);
const code=(a,b)=>a*65536+b;
const gap=(v,j)=>Math.max(j*span-v,0,v-(j+1)*span);
const stats=()=>({shops:0,halls:0,signs:0,cabinets:0,balconies:0,porches:0,parlours:0,oriels:0,returns:0,hoods:0,archedParlours:0,archedSashes:0,buildings:0,escapes:0,rails:0,planters:0,bollards:0,stands:0,locked:0,canopies:0,cloth:0,baskets:0,covers:0,grates:0,guards:0,lofts:0,apartments:0,courts:0,units:0,tanks:0,copings:0});

function siteGrid(city){
  const cells=new Map();
  const get=(i,j)=>{
    const key=code(i,j);
    if(!cells.has(key))cells.set(key,{roads:[],trees:[]});
    return cells.get(key);
  };
  for(const r of city.roads){
    if(r.k!==0||r.c>2||r.w<4.25||r.y?.some(h=>h>.3))continue;
    const p=r.p;
    for(let n=0;n+3<p.length;n+=2){
      const x=p[n],z=p[n+1],X=p[n+2],Z=p[n+3],length=Math.hypot(X-x,Z-z);
      if(length<.12)continue;
      const s={x,z,length,ux:(X-x)/length,uz:(Z-z)/length,half:r.w*.5,name:r.n,named:!!r.n};
      for(let i=cell(Math.min(x,X)-30);i<=cell(Math.max(x,X)+30);i++)
        for(let j=cell(Math.min(z,Z)-30);j<=cell(Math.max(z,Z)+30);j++)get(i,j).roads.push(s);
    }
  }
  for(let n=0;n<city.trees.length;n+=3){
    if(!(city.trees[n+2]>0))continue;
    const x=city.trees[n],z=city.trees[n+1];
    cells.get(code(cell(x),cell(z)))?.trees.push([x,z]);
  }
  return cells;
}

function nearest(roads,x,z,nx,nz,oblique=false){
  let found,best=oblique?26:18,along,across;
  for(const s of roads){
    const t=Math.max(0,Math.min(s.length,(x-s.x)*s.ux+(z-s.z)*s.uz));
    const dx=s.x+t*s.ux-x,dz=s.z+t*s.uz-z,d=Math.sqrt(dx*dx+dz*dz);
    if(d-s.half>=best||(nx!==undefined&&nx*dx+nz*dz<d*(oblique?.39:.69)))continue;
    if(oblique){
      // siteGrid indexes a 30 m margin. Respect it on both sides of a seam.
      if(d>29.98||d<1e-4)continue;
      along=dx/d;across=dz/d;
    }
    found=s;best=d-s.half;
  }
  if(found&&oblique)return {dx:along,dz:across,gap:best};
  if(found)return {ux:found.ux,uz:found.uz,name:found.name,gap:best};
}

// Make trim and interactions from the same local dimensions. Delay insertion
// until each tile has been laid out, so its own storefronts never reject their
// sill planters. SolidField ignores the owner when the tile is hidden.
function context(g,colliders,slot,x0,z0,roads){
  const field=colliders.contacts,parts=[];
  return {
    g,stats:slot.stats,colliders,
    street:(x,z,nx,nz)=>nearest(roads,x,z,nx,nz),
    approach:(x,z,nx,nz)=>nearest(roads,x,z,nx,nz,true),
    terrace(site){
      (slot.balconies??=[]).push({...site,owner:slot.owner});
    },
    frontSteps(door,run,n,w,seed,street){
      const seat=frontSeat(g,door,run,n,w,seed,street);
      if(seat)(slot.seats??=[]).push({...seat,owner:slot.owner});
      // A newspaper rests lengthwise on the first 267 mm tread. Never
      // choose the front steps reserved for a resident or their belongings.
      else if(n>=3&&w>1.66){
        const d=run-.134;
        const step={x:g.x+g.a*door-g.b*d,z:g.z+g.b*door+g.a*d,
          y:.171,angle:-Math.atan2(g.b,g.a),owner:slot.owner};
        (slot.landings??=[]).push(step);
        return {slot,step};
      }
    },
    inside:(x,z)=>x>=x0&&x<x0+span&&z>=z0&&z<z0+span,
    clear(u,d,r,y,Y){
      const x=g.x+g.a*u-g.b*d,z=g.z+g.b*u+g.a*d;
      if(y<2&&nearest(roads,x,z)?.gap<r-.02)return false;
      if(y>2&&colliders.hitPoint(x,z,y,Y))return false;
      return !colliders.hitPoint(x,z,y+.02,Y)&&!field?.hit(x,z,y+.03,Y,r);
    },
    pending(x,z,r){
      for(const p of parts){
        if(p.y>2.12||p.y+p.h<.03)continue;
        const X=x-p.x,Z=z-p.z;
        if(p.depth===undefined){
          if(X*X+Z*Z<(r+p.w)**2)return true;
          continue;
        }
        if(X*X+Z*Z>(p.w+p.depth+r)**2)continue;
        const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
        if(Math.abs(X*c-Z*s)<p.w*.5+r&&Math.abs(X*s+Z*c)<p.depth*.5+r)return true;
      }
      return false;
    },
    solid(name,u,y,d,w,h,depth){
      const x=g.x+g.a*u-g.b*d,z=g.z+g.b*u+g.a*d;
      parts.push({name,x,y,z,w,h,depth,yaw:-Math.atan2(g.b,g.a)});
    },
    install(){
      if(!field)return;
      for(const p of parts){
        const {name,x,y,z,w,h,depth,yaw}=p;
        slot.solids.push(depth===undefined?field.post(name,x,y,z,w,h,slot.owner):
          field.box(name,x,y,z,w,h,depth,yaw,slot.owner));
      }
    }
  };
}

export {span,cell,code,gap,stats,siteGrid,nearest,context};
