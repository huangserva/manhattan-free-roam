import * as T from 'three';

// Display-space materials follow shaders.js. All solid parts, including the
// typography and illustration panels, are baked into one indexed buffer.
export const M = Object.freeze({
  paint:0, wood:1, brass:2, steel:3, bulb:4, neon:5, tile:6, brick:7,
  stone:8, paper:9, floor:10, terrazzo:11, check:12, cloth:13, rubber:14,
  porcelain:15, letters:16, print:17, lightbox:18, grill:19, chase:20, photo:21
});
export const brass=0xba8943, gold=0xe2b35f, black=0x1a1c22, steel=0x94999b,
  milk=0xf5e5c1, walnut=0x6e4128, cream=0xffdeb0, charcoal=0x382923, glass=0x47676a;
const base = new Map();
function primitive(key,make){
  if(!base.has(key))base.set(key,make());
  return base.get(key);
}
const cube=new T.BoxGeometry(),card=new T.PlaneGeometry();
const mat=new T.Matrix4(),q=new T.Quaternion(),eu=new T.Euler(),
      up=new T.Vector3(0,1,0),axis=new T.Vector3();

// Shape templates are reused. Typical tenants use 20–40k vertices. Packed
// signed normals and unsigned byte colours save space on both CPU and GPU.
export class Parts {
  constructor(theme){
    this.t=theme;
    this.xyz=new Float32Array(3*16384);
    this.n=new Int8Array(3*16384);
    this.rgb=new Uint8Array(4*16384);
    this.uv=new Uint16Array(2*16384);
    this.idx=new Uint16Array(65536);
    this.at=this.end=0;
    this.boxes=[];
    this.shadows=[];
  }
  grow(attr,needed,Type=this[attr].constructor){
    const src=this[attr];
    if(src.length>=needed && src.constructor===Type)return;
    const dst=new Type(Math.max(needed,src.length*2));
    dst.set(src);
    this[attr]=dst;
  }
  // Bake local display arrangements directly into the store buffer.
  frame(x,y,z,yaw,build,scale=1){
    const previous=this.local;
    if(previous){
      const {c,s,u,v,w,k,a}=previous;
      const nx=u+k*(x*c+z*s);
      z=w+k*(-x*s+z*c);x=nx;y=v+y*k;scale*=k;yaw+=a;
    }
    this.local={u:x,v:y,w:z,a:yaw,k:scale,c:Math.cos(yaw),s:Math.sin(yaw),
      q:new T.Quaternion().setFromAxisAngle(up,yaw)};
    build();
    this.local=previous;
  }
  // The only shared model matrix is temporary and never escapes this call.
  put(g,x,y,z,w,h,d,c,m,rect){
    if(this.local){
      const {c,s,u,v,w:originZ,k,q:turn}=this.local;
      const nx=u+k*(x*c+z*s);
      z=originZ+k*(-x*s+z*c);x=nx;y=v+y*k;w*=k;h*=k;d*=k;
      q.premultiply(turn);
    }
    const offset=this.at, a=g.attributes, p=a.position.array, norm=a.normal.array;
    const idx=g.index.array, next=offset+a.position.count;
    if(next*3>this.xyz.length){
      this.grow('xyz',next*3); this.grow('n',next*3);
      this.grow('rgb',next*4); this.grow('uv',next*2);
    }
    this.grow('idx',this.end+idx.length,next>=65535?Uint32Array:Uint16Array);
    const e=mat.makeRotationFromQuaternion(q).elements;
    const px=this.xyz, n=this.n, rgb=this.rgb, uv=this.uv;
    for(let i=0,j=offset;i<p.length;i+=3,j++){
      const a=p[i]*w,b=p[i+1]*h,k=p[i+2]*d;
      px[3*j]=x+e[0]*a+e[4]*b+e[8]*k;
      px[3*j+1]=y+e[1]*a+e[5]*b+e[9]*k;
      px[3*j+2]=z+e[2]*a+e[6]*b+e[10]*k;
      const nx=norm[i]/w, ny=norm[i+1]/h, nz=norm[i+2]/d;
      const s=127/Math.sqrt(nx*nx+ny*ny+nz*nz);
      n[3*j]=Math.round(s*(e[0]*nx+e[4]*ny+e[8]*nz));
      n[3*j+1]=Math.round(s*(e[1]*nx+e[5]*ny+e[9]*nz));
      n[3*j+2]=Math.round(s*(e[2]*nx+e[6]*ny+e[10]*nz));
      rgb[j*4]=c>>16;rgb[j*4+1]=c>>8;rgb[j*4+2]=c;rgb[j*4+3]=m;
      if(rect){
        // The shop's one atlas uses top-left canvas coordinates.
        const src=g.attributes.uv;
        uv[j*2]=(rect[0]+2+(rect[2]-4)*src.getX(j-offset))*65535/1024;
        uv[j*2+1]=(512-rect[1]-2-(rect[3]-4)*(1-src.getY(j-offset)))*65535/512;
      }
    }
    for(let j=0;j<idx.length;j++)this.idx[this.end++]=offset+idx[j];
    this.at=next;
  }
  orient(rot){
    if(typeof rot==='number')q.setFromAxisAngle(up,rot);
    else q.setFromEuler(eu.set(rot[0],rot[1],rot[2],'YXZ'));
  }
  box(x,y,z,w,h,d,c,m=M.paint,rot=0){
    this.orient(rot);
    this.put(cube,x,y,z,w,h,d,c,m);
  }
  plate(x,y,z,w,h,rect,m=M.print,rot=0,c=milk){
    this.orient(rot);
    this.put(card,x,y,z,w,h,1,c,m,rect);
  }
  leaf(x,y,z,w,h,d,c,rot){
    const g=primitive('petal',()=>new T.SphereGeometry(1,4,3));
    this.orient(rot);
    this.put(g,x,y,z,w,h,d,c,M.paper);
  }
  ball(x,y,z,rx,ry,rz,c,m=0,N=8,rot=0){
    const g=primitive('sphere'+N,()=>new T.SphereGeometry(1,N,Math.max(3,N>>1)));
    this.orient(rot);
    this.put(g,x,y,z,rx,ry,rz,c,m);
  }
  tube(x,y,z,X,Y,Z,r,c,m=0,N=8,top=1){
    const g=primitive('c'+N+':'+top,()=>new T.CylinderGeometry(top,1,1,N));
    axis.set(X-x,Y-y,Z-z);
    const h=axis.length();
    if(h<.00001)return;
    q.setFromUnitVectors(up,axis.multiplyScalar(1/h));
    this.put(g,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,r,h,r,c,m);
  }
  // A circular section in local XY, radius to the centre of its tube.
  hoop(x,y,z,r,t,c,m=0,N=16,rot=0,arc=Math.PI*2){
    const frac=Math.max(.001,Math.round(t/r*1000)/1000);
    const key='h'+N+':'+frac+':'+arc;
    const g=primitive(key,()=>new T.TorusGeometry(1,frac,5,N,arc));
    this.orient(rot);
    this.put(g,x,y,z,r,r,r,c,m);
  }
  // Soft feet under the counter props share the glass draw. Axes are
  // transformed just like the object, even on a rotated display stand.
  shadow(x,y,z,w,d,amount=.52){
    const {u=0,v=0,w:base=0,c=1,s=0,k=1}=this.local||{};
    const m=u+k*(c*x+s*z),n=base+k*(c*z-s*x);
    this.shadows.push([m,v+k*y+.003,n,c*w*k,s*w*k,c*d*k,s*d*k,amount]);
  }
  block(x,z,w,d){
    this.boxes.push({x,z,w,d});
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(this.xyz.slice(0,this.at*3),3));
    geo.setAttribute('normal',new T.BufferAttribute(this.n.slice(0,this.at*3),3,true));
    geo.setAttribute('finish',new T.BufferAttribute(this.rgb.slice(0,this.at*4),4,false));
    geo.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,this.at*2),2,true));
    geo.setIndex(new T.BufferAttribute(this.idx.slice(0,this.end),1));
    geo.computeBoundingBox();geo.computeBoundingSphere();
    return geo;
  }
}
