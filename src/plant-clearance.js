// Reserve a washer around each tank (including the eaves), and the full
// cabinet with its overhanging rim. Work in metres in the footprint's axes.
// A roof can contain courtyards, narrow notches and higher OSM parts.
function cutsRing(p,f){
  const {x,z,c,s,u,v,r}=f;
  let X=p[p.length-2]-x,Z=p[p.length-1]-z;
  let a=c*X-s*Z,b=s*X+c*Z;
  for(let i=0;i<p.length;i+=2){
    X=p[i]-x;Z=p[i+1]-z;
    const h=c*X-s*Z,k=s*X+c*Z;
    if(!((a>u&&h>u)||(a< -u&&h< -u)||(b>v&&k>v)||(b< -v&&k< -v))){
      const dx=h-a,dz=k-b;
      if(r){
        const t=Math.min(1,Math.max(0,-(a*dx+b*dz)/(dx*dx+dz*dz||1)));
        if((a+t*dx)**2+(b+t*dz)**2<=r*r)return true;
      }else if(Math.abs(a*dz-b*dx)<=u*Math.abs(dz)+v*Math.abs(dx))return true;
    }
    a=h;b=k;
  }
  return false;
}
function cuts(f,b){
  if(cutsRing(b.p,f))return true;
  if(b.o)for(const p of b.o)if(cutsRing(p,f))return true;
  return false;
}
function onRoof(f,index,world){
  const {x,z,reach:d}=f,host=world.items[index];
  if(!world._inside(host,x,z)||cuts(f,host))return false;
  // A grid edge can pass through the cabinet, so test every touched
  // cell, even if the centre sits in an otherwise empty one.
  for(const i of world.nearbyBuildings(x,z,d)){
    if(i===index)continue;
    const b=world.items[i];
    if(b.y1<=f.lo||b.y0>=f.hi||x+d<b.x0||x-d>b.x1||z+d<b.z0||z-d>b.z1)continue;
    if(world._inside(b,x,z)||cuts(f,b))return false;
  }
  return true;
}
function touch(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  if(a.lo>=b.hi||b.lo>=a.hi||x*x+z*z>(a.reach+b.reach)**2)return false;
  if(a.r&&b.r)return true;
  if(a.r)return touch(b,a);
  const h=Math.abs(a.c*x-a.s*z),k=Math.abs(a.s*x+a.c*z);
  if(b.r)return Math.max(h-a.u,0)**2+Math.max(k-a.v,0)**2<=b.r*b.r;
  const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s);
  return h<=a.u+c*b.u+s*b.v&&k<=a.v+c*b.v+s*b.u&&
    Math.abs(b.c*x-b.s*z)<=b.u+c*a.u+s*a.v&&Math.abs(b.s*x+b.c*z)<=b.v+c*a.v+s*a.u;
}

// Reuse the old placement where possible. Retry with a separate sequence
// so relocating a vent never rerolls another building or its water tank.
export function plantGrid(world){
  const index=new Map();
  function claim(f,i){
    // Even the two widest units together span less than a 12 m grid cell.
    const key=Math.floor(f.x/12)*8192+Math.floor(f.z/12);
    for(let a=key-8192;a<=key+8192;a+=8192)for(let j=a-1;j<=a+1;j++)
      for(let o=index.get(j);o;o=o.prev)if(touch(f,o))return false;
    if(!onRoof(f,i,world))return false;
    f.prev=index.get(key);
    index.set(key,f);
    return true;
  }
  return it=>{
    const {i,x,z,y,angle}=it,b=world.items[i];
    const r=it.s?it.s*1.995+.115:0;
    const f={x,z,c:Math.cos(angle),s:Math.sin(angle),lo:y,hi:y+(it.s?6.68*it.s:it.h+.1),
      u:r||it.w*.5+.19,v:r||it.d*.5+.19,r,reach:0,prev:null};
    f.reach=r||Math.hypot(f.u,f.v);
    if(claim(f,i))return true;
    let seed=Math.imul(i+1,7411477)^Math.round(x*527)^Math.imul(Math.round(z*101),2137);
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    for(let t=0;t<34;t++){
      if(!r&&t===19){
        // Compact air handler for a roof too tight for another penthouse.
        it.w=Math.max(2.22,Math.min(4,it.w*.67));it.d=Math.max(1.89,Math.min(3,it.d*.72));
        it.h=Math.min(2.2,it.h);
        f.u=it.w*.5+.19;f.v=it.d*.5+.19;f.hi=y+it.h+.1;f.reach=Math.hypot(f.u,f.v);
      }
      f.x=b.x0+(.105+.79*random())*(b.x1-b.x0);
      f.z=b.z0+(.105+.79*random())*(b.z1-b.z0);
      if(claim(f,i)){
        it.x=f.x;it.z=f.z;
        return true;
      }
    }
    return false;
  };
}
