import {reserved} from './blocks-fronts.js';

const metal=0x40434a, dark=0x212429, rim=0x969793;
function bollard(B,x,z){
  B.g.lathe(x,z,10,[
    [.0,.157,metal],[.096,.157,metal],[.146,.108,dark],
    [.742,.105,0xbb934d],[.785,.105,dark],[.852,.105,metal],
    [.882,.132,metal],[.91,.132,metal],[.969,.077,metal],[.986,0,0]
  ]);
  B.solid('iron bollard',x,0,z,.148,.99);
  B.stats.bollards++;
}

// Pavers and castings are flush with the walking surface. Kerbside posts
// stand outside all lanes including the parking strip and all side roads.
export function sidewalk(B,roads,trees,edge){
  const g=B.g;
  for(const s of roads){
    const {x,z,ux,uz,half,length}=s;
    if(length<16||half<3.1)continue;
    g.frame(x,z,ux,uz);
    const phase=Math.abs(x*1.53+z*.71)%1;
    for(let d=10+11*phase;d<length-5;d+=37){
      const side=(phase-.5)*1.56;
      const X=x+d*ux-side*uz,Z=z+d*uz+side*ux;
      if(!B.inside(X,Z)||reserved(X,Z))continue;
      g.top(d,.014,side,.925,.925,0x464849,5);
      B.stats.covers++;
    }
    if(!s.named||length<22)continue;
    for(const dir of [-1,1]){
      const t=dir*(half+.51);
      for(const d of [10.6,12.91,15.22,length-12.24,length-9.93]){
        if(d>length-8||d<8||(d<16&&d>length-14))continue;
        const X=x+d*ux-t*uz,Z=z+d*uz+t*ux;
        if(!B.inside(X,Z)||reserved(X,Z)||!B.clear(d,t,.38,0,1.45))continue;
        if(B.street(X,Z)?.gap<.33||B.colliders.venues?.reserved(X,Z,.34))continue;
        // A steel post at the kerb already protects this patch of
        // pavement. Leave a usable gap by its base and through to a stoop.
        const post=B.colliders.contacts?.query?.(X,Z,.15,1.25,1.31);
        if(post?.round&&!post.owner&&post.y1>2.8)continue;
        bollard(B,d,t);
      }
    }
  }
  for(const [x,z] of trees){
    if(reserved(x,z))continue;
    const near=B.street(x,z);
    if(!near||near.gap<.73||near.gap>4.6||B.colliders.hit(x,z,.05,.65,.87))continue;
    g.frame(x,z,near.ux,near.uz);
    const key=(Math.imul(Math.round(x*10),1381)^Math.imul(Math.round(z*10),3011))>>>0;
    const fenced=edge&&key%9>=3&&near.gap<=2.45&&edge(x,z,0,true)>=1.03&&
      !B.colliders.venues?.reserved(x,z,1.31);
    // An iron grate underfoot or a planted well behind a guard, never a
    // raised root or a lip in the open walking lane.
    const masonry=fenced&&(key%7<5);
    g.top(0,.014,0,1.38,1.38,masonry?(key&32?0x94553c:0x857368):0x3c4443,masonry?251:6);
    for(const k of [-1,1]){
      g.top(0,.019,k*.684,1.42,.038,rim);
      g.top(k*.684,.019,0,.038,1.42,rim);
    }
    B.stats.grates++;
    // Narrow wrought-iron beds protect some street trees. Keep the outer
    // ring off both ordinary roads and bikeways, away from open doors.
    if(fenced)treeGuard(B,key);
  }
}
// A forged corner cap, a narrow lower rail and open chevrons. Rotate
// the same profile around the tree so all four faces share end posts.
function treeGuard(B,key){
  const {g}=B,{x,z,a,b}=g,ink=key&8?0x243737:0x24272c,cap=key&1?0x605849:0x465356;
  const h=.46+((key>>>4)%3)*.045,arm=.672;
  B.solid('tree guard',0,0,0,1.392,h+.055,1.392);
  for(const [u,v] of [[a,b],[-b,a],[-a,-b],[b,-a]]){
    g.frame(x,z,u,v);
    g.box(arm,h*.5,arm+.026,.052,h,.052,ink,0,true);
    g.box(arm,h+.025,arm+.034,.068,.049,.068,cap,0,true);
    g.box(0,.12,arm+.015,1.32,.035,.03,ink,0,true);
    g.box(0,h-.065,arm+.015,1.32,.025,.03,ink,0,true);
    for(let i=-2;i<=2;i++){
      const t=i*.255;
      g.beam(t-.106,.134,arm+.012,t,h,.016,ink);
      g.beam(t,h,arm+.012,t+.106,.134,.016,ink);
    }
  }
  g.frame(x,z,a,b);
  B.stats.guards++;
}
function cabinet(g,x,y,z,a,b,w,h,d){
  const top=y+h;
  g.frame(x,z,a,b);
  g.box(0,top-.046,d/2+.037,w+.074,.132,d+.074,metal,0,true);
  // Snow drifts settle along the outer rim, leaving the vents clear.
  for(const side of [-1,1]){
    g.top(0,top+.032,side*(d/2-.07),w,.128,0x9aa5ac);
    g.top(side*(w/2-.07),top+.033,0,.13,d-.25,0x9aa5ac);
  }
  // A square fan per bay, in real dimensions so no stretched circles.
  const n=w>d*1.42?2:1,fan=Math.min(w/n,d)*.8;
  for(let i=0;i<n;i++)g.top((i+.5-n/2)*w/n,top+.027,0,fan,fan,rim,4);
  for(let k=0;k<4;k++){
    const u=k===0?a:k===1?-b:k===2?-a:b,v=k===0?b:k===1?a:k===2?-b:-a;
    g.frame(x,z,u,v);
    const span=k%2?d:w,f=(k%2?w:d)/2;
    g.face(0,y+.19,f+.021,span,.31,dark);
    const rows=Math.max(1,Math.round((span-.24)/1.74));
    for(let j=0;j<rows;j++){
      const width=(span-.19)/rows,m=(j+.5-rows*.5)*width;
      g.face(m,y+h*.51+.08,f+.012,width-.03,h-.57,0x858c91,9);
      g.face(m,y+h*.55+.11,f+.022,width-.27,.39*h,dark);
      g.face(m,y+h*.55+.11,f+.031,width-.41,.39*h-.08,0x676e76,3);
      g.face(m,y+h*.55+.11,f+.037,.039,.39*h-.05,metal);
      g.face(m,y+h-.202,f+.021,width-.12,.026,rim);
      if(k===0&&j===0){
        g.face(m,y+.46,f+.028,.26,.138,0xf1bd4b,1);
        g.face(m,y+.457,f+.032,.172,.04,dark);
      }
    }
  }
}
function tank(g,x,y,z,a,b,k){
  g.frame(x,z,a,b);
  for(let i=0;i<10;i++){
    const theta=2*Math.PI*i/10,phi=2*Math.PI*(i+1)/10;
    const l=1.759*k*Math.sin(theta),f=1.759*k*Math.cos(theta);
    const w=1.759*k*Math.sin(phi)-l,d=1.759*k*Math.cos(phi)-f;
    g.quad(l,y+2.405*k,f,w,0,d,0,3.09*k,0,0xab7851,8);
    for(const level of [2.45,2.96,3.89,4.86,5.41])
      g.quad(l*1.018,y+level*k,f*1.018,w*1.018,0,d*1.018,0,.055*k,0,metal,1);
  }
  for(const s of [-1,1]){
    for(const t of [-1,1])g.box(1.135*k*s,y+1.2*k,(1.135*t+.079)*k,.157*k,2.4*k,.158*k,metal,0,true);
    g.beam(-k*s,y+.1*k,1.191*k,k*s,y+2.31*k,.093*k,rim);
  }
}
// Capped edges follow the roof polygon, never its bounding rectangle.
// Copings reach just 18 mm above the original walkable roof.
function coping(B,x0,z0,y0,size){
  const {g,colliders}=B,ids=new Set();
  for(let x=Math.floor(x0/40)*40;x<x0+size;x+=40)for(let z=Math.floor(z0/40)*40;z<z0+size;z+=40){
    const found=colliders._cell(x,z);
    if(found)for(const i of found)ids.add(i);
  }
  for(const i of ids){
    const b=B.city.buildings[i],y=b.h,p=b.p;
    if(y<Math.max(y0,11)||y>=y0+size||b.r||b.nr||b.lm!=null||b.cr)continue;
    let area=0;
    for(let j=0,l=p.length-2;j<p.length;l=j,j+=2)area+=p[l]*p[j+1]-p[j]*p[l+1];
    for(let j=0;j<p.length;j+=2){
      const k=(j+(area<0?2:-2)+p.length)%p.length;
      const x=.5*(p[j]+p[k]),z=.5*(p[j+1]+p[k+1]);
      if(x<x0||x>=x0+size||z<z0||z>=z0+size)continue;
      if(Math.abs(y-190)<.6&&Math.hypot(x-659,z+294)<49)continue;
      const dx=p[k]-p[j],dz=p[k+1]-p[j+1],w=Math.hypot(dx,dz);
      if(w<2.5||w>65)continue;
      const a=dx/w,c=dz/w;
      if(colliders.hitPoint(x-c*.27,z+a*.27,y-.1,y+.1)||colliders.hitPoint(x+c*.24,z-a*.24,y+.1,y+.6))continue;
      g.frame(x,z,a,c);
      const tint=b.st>2?0x9198a2:0xb6aa99;
      g.face(0,y-.32,.023,w,.116,metal);
      g.box(0,y-.112,.041,w,.26,.36,tint);
      g.top(0,y+.011,-.362,w-.61,.082,metal,9);
      const n=Math.ceil(w/1.85);
      for(let l=1;l<n;l++){
        const u=w*(l/n-.5);
        g.face(u,y-.119,.047,.024,.257,metal);
        g.top(u,y+.021,-.14,.024,.348,metal,9);
      }
      B.stats.copings++;
    }
  }
}
export function rooftop(B,meshes,x0,z0,y0,size){
  coping(B,x0,z0,y0,size);
  const x1=x0+size,z1=z0+size;
  for(const mesh of meshes){
    const s=mesh.boundingSphere,v=s.center;
    if(v.x+s.radius<x0||v.z+s.radius<z0||v.x-s.radius>=x1||v.z-s.radius>=z1)continue;
    const arr=mesh.instanceMatrix.array;
    for(let i=0;i<arr.length;i+=16){
      const x=arr[i+12],z=arr[i+14],y=arr[i+13];
      if(x<x0||x>=x1||z<z0||z>=z1||y<y0||y>=y0+size)continue;
      if(Math.abs(y-190)<.5&&Math.hypot(x-659,z+294)<39)continue;
      const w=Math.hypot(arr[i],arr[i+2]),a=arr[i]/w,b=arr[i+2]/w;
      if(mesh.userData.plantType==='tank'){
        tank(B.g,x,y,z,a,b,w);B.stats.tanks++;
      }else{
        cabinet(B.g,x,y,z,a,b,w,arr[i+5],Math.hypot(arr[i+8],arr[i+10]));
        B.stats.units++;
      }
    }
  }
}
