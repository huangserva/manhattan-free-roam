// Small, local, indexed buffers. The island uses thousands of stone trims.
// Emit packed vertex colours and normals directly to avoid constructing a
// Three.js transform, normal matrix and temporary arrays for every stone.
import * as T from 'three';

const rings=new Map();
function circle(n){
  if(!rings.has(n)){
    const pairs=[];
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n;
      pairs.push([Math.cos(a),Math.sin(a)]);
    }
    rings.set(n,pairs);
  }
  return rings.get(n);
}
function grow(view,n){
  const v=new view.constructor(n);
  v.set(view);
  return v;
}

export class Shell {
  constructor(){
    this.count=0;this.indices=0;
    this.p=new Float32Array(3072);
    this.n=new Int8Array(3072);
    this.c=new Uint8Array(3072);
    this.fx=new Float32Array(2048);
    this.i=new Uint16Array(4096);
  }
  start(v,t,color,glow,metal){
    const need=this.count+v;
    if(need*3>this.p.length){
      const size=2**Math.ceil(Math.log2(need));
      this.p=grow(this.p,size*3);this.n=grow(this.n,size*3);
      this.c=grow(this.c,size*3);this.fx=grow(this.fx,size*2);
    }
    if(need>65535&&this.i instanceof Uint16Array)this.i=new Uint32Array(this.i);
    const ni=this.indices+3*t;
    if(ni>this.i.length)this.i=grow(this.i,2**Math.ceil(Math.log2(ni)));
    this.red=(color>>16)&255;this.green=(color>>8)&255;this.blue=color&255;
    this.glow=glow;this.metal=metal;
    return this.count;
  }
  vertex(x,y,z,nx,ny,nz){
    const j=this.count++,a=j*3,b=j*2;
    this.p[a]=x;this.p[a+1]=y;this.p[a+2]=z;
    this.n[a]=Math.round(nx*127);this.n[a+1]=Math.round(ny*127);this.n[a+2]=Math.round(nz*127);
    this.c[a]=this.red;this.c[a+1]=this.green;this.c[a+2]=this.blue;
    this.fx[b]=this.glow;this.fx[b+1]=this.metal;
  }
  tri(a,b,c){
    const i=this.indices;
    this.i[i]=a;this.i[i+1]=b;this.i[i+2]=c;
    this.indices+=3;
  }
  quad(a,b,c,d){
    this.tri(a,b,c);this.tri(a,c,d);
  }
  box(x,y,z,w,h,d,color,glow,metal,rot){
    this.start(24,12,color,glow,metal);
    const c=Math.cos(rot),s=Math.sin(rot);
    const u=c*w*.5,v=s*w*.5,r=s*d*.5,t=c*d*.5;
    const X=[x-u-r,x-u+r,x+u+r,x+u-r],Z=[z+v-t,z+v+t,z-v+t,z-v-t];
    const a=y-h*.5,b=y+h*.5;
    for(let j=0;j<4;j++){
      const k=(j+1)%4,i=this.count;
      const nx=(Z[j]-Z[k])/(j%2?w:d),nz=(X[k]-X[j])/(j%2?w:d);
      this.vertex(X[j],a,Z[j],nx,0,nz);this.vertex(X[k],a,Z[k],nx,0,nz);
      this.vertex(X[k],b,Z[k],nx,0,nz);this.vertex(X[j],b,Z[j],nx,0,nz);
      this.quad(i,i+1,i+2,i+3);
    }
    const i=this.count;
    for(let j=0;j<4;j++)this.vertex(X[j],b,Z[j],0,1,0);
    for(let j=0;j<4;j++)this.vertex(X[j],a,Z[j],0,-1,0);
    this.quad(i,i+1,i+2,i+3);this.quad(i+7,i+6,i+5,i+4);
  }
  tube(x,y,z,X,Y,Z,r,color,glow,metal,n,scale){
    const dx=X-x,dy=Y-y,dz=Z-z, len=Math.hypot(dx,dy,dz);
    if(len<.0001)return;
    const hx=dx/len,hy=dy/len,hz=dz/len;
    // An orthogonal frame around the longitudinal axis. Normals include
    // the taper of each fin or shaft, while the two cut ends stay flat.
    const flat=Math.hypot(dx,dz),ux=flat?dz/flat:1,uz=flat?-dx/flat:0;
    const vx=hy*uz,vy=hz*ux-hx*uz,vz=-hy*ux;
    const slope=(1-scale)*r/len,k=1/Math.sqrt(1+slope*slope),R=r*scale;
    const start=this.start(4*n+2,n*4,color,glow,metal);
    this.vertex(x,y,z,-hx,-hy,-hz);this.vertex(X,Y,Z,hx,hy,hz);
    const points=circle(n);
    for(let j=0;j<n;j++){
      const a=points[j][0],b=points[j][1];
      const u=ux*a+vx*b,v=vy*b,w=uz*a+vz*b;
      const nx=k*(u+slope*hx),ny=k*(v+slope*hy),nz=k*(w+slope*hz);
      this.vertex(x+u*r,y+v*r,z+w*r,nx,ny,nz);
      this.vertex(X+u*R,Y+v*R,Z+w*R,nx,ny,nz);
      this.vertex(x+u*r,y+v*r,z+w*r,-hx,-hy,-hz);
      this.vertex(X+u*R,Y+v*R,Z+w*R,hx,hy,hz);
      const i=start+2+j*4,t=start+2+((j+1)%n)*4;
      this.quad(i,t,t+1,i+1);
      this.tri(start,t+2,i+2);this.tri(start+1,i+3,t+3);
    }
  }
  orb(x,y,z,w,h,d,color,glow,metal,n){
    const rows=Math.max(4,n>>1),points=circle(n);
    const first=this.start(n*(rows+1),2*rows*n,color,glow,metal);
    for(let j=0;j<=rows;j++){
      const a=Math.PI*(j/rows-.5),b=Math.cos(a),v=Math.sin(a);
      for(let i=0;i<n;i++){
        const u=points[i][0]*b,t=-points[i][1]*b;
        const k=1/Math.hypot(u/w,v/h,t/d);
        this.vertex(x+w*u,y+h*v,z+d*t,k*u/w,k*v/h,k*t/d);
        if(!j)continue;
        const lo=first+(j-1)*n,at=lo+i,next=lo+(i+1)%n;
        if(j>1)this.tri(at,next,next+n);
        if(j<rows)this.tri(at,next+n,at+n);
      }
    }
  }
  geometry(){
    const g=new T.BufferGeometry(),n=this.count;
    g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,n*3),3));
    g.setAttribute('normal',new T.BufferAttribute(this.n.slice(0,n*3),3,true));
    g.setAttribute('shade',new T.BufferAttribute(this.c.slice(0,n*3),3,true));
    g.setAttribute('fx',new T.BufferAttribute(this.fx.slice(0,n*2),2));
    g.setIndex(new T.BufferAttribute(this.i.slice(0,this.indices),1));
    g.computeBoundingSphere();
    return g;
  }
}
