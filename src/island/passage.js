import {BufferAttribute,BufferGeometry,Mesh} from 'three';

// Find the uninterrupted street-level wall behind one delivered paper.
// The city batch writes four vertices and the six indices 021,032 per
// wall. Never borrow a polygon from a roof, a shop or the next address.
export function wallFace(node,door){
  const g=node.geometry,p=g.attributes.position,I=g.index?.array;
  const {x,z,c,s,w}=door;
  if(!I)return;
  const box=g.boundingBox;
  if(box&&(x<box.min.x-.02||x>box.max.x+.02||z<box.min.z-.02||z>box.max.z+.02))return;
  const a=p.array;
  for(let k=0;k<I.length-5;k+=3){
    const id=I[k],j=id*3;
    if(a[j+1]!==0||a[j+4]!==0||a[j+7]<4.22||I[k+1]!==id+2||I[k+2]!==id+1||
       I[k+3]!==id||I[k+4]!==id+3||I[k+5]!==id+2)continue;
    const u=a[j]-x,v=a[j+2]-z,U=a[j+3]-x,V=a[j+5]-z;
    if(Math.abs(u*s+v*c)>.004||Math.abs(U*s+V*c)>.004||u*c-v*s<w*.5+.04||U*c-V*s> -w*.5-.04)continue;
    return {node,id,k};
  }
}

// Make strips around the aperture from the four original corners. Copy
// their original winding, grime, window pitch, UVs and packed normals.
export function opening(frame,door){
  const {node,id,k}=frame,g=node.geometry,p=g.attributes.position;
  const {x,z,c,s,n,w}=door;
  const below=p.getY(id),h=p.getY(id+2)-below;
  const edge=(p.getX(id)-x)*c-(p.getZ(id)-z)*s;
  const length=(p.getX(id+1)-x)*c-(p.getZ(id+1)-z)*s-edge;
  const lo=(-edge-w*.5+.025)/length,hi=(-edge+w*.5-.025)/length;
  const l=Math.min(lo,hi),r=Math.max(lo,hi),a=(.171*n+.009-below)/h,b=a+2.151/h;
  if(!(l>0&&l<r&&r<1&&a>0&&a<b&&b<1))return;
  const strips=[[0,0,l,1],[r,0,1,1],[l,0,r,a],[l,b,r,1]];
  const patch=new BufferGeometry(),indices=[];
  for(const [key,attr] of Object.entries(g.attributes)){
    const src=attr.array,size=attr.itemSize;
    // The block shader's UVs use unnormalised 0 and 1 bytes. Fractional
    // coordinates on a newly cut edge need floats.
    const A=key==='tile'||key==='sconce'?Float32Array:src.constructor;
    const dst=new A(16*size);
    let h=0;
    for(const [x0,y0,x1,y1] of strips){
      for(const [u,v] of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]){
        for(let m=0;m<size;m++){
          const j=id*size+m;
          const bottom=src[j]+u*(src[j+size]-src[j]);
          const top=src[j+size*3]+u*(src[j+size*2]-src[j+size*3]);
          dst[h++]=bottom+v*(top-bottom);
        }
      }
    }
    patch.setAttribute(key,new BufferAttribute(dst,size,attr.normalized));
  }
  for(let i=0;i<16;i+=4)for(let j=k;j<k+6;j++)indices.push(i+g.index.array[j]-id);
  patch.setIndex(indices);
  patch.computeBoundingSphere();
  const mesh=new Mesh(patch,node.material);
  mesh.name='Walk-up • jamb returns';mesh.renderOrder=node.renderOrder;
  mesh.layers.mask=node.layers.mask;
  return mesh;
}

// Temporarily hinge the ORIGINAL door panel, knocker, latch and mail slot.
// Spare a copy of only the affected vertices. The batch, house footprint,
// static shadow layer and all neighbouring frontages stay in place.
export function hinge(node,door){
  const {position:p,normal:q}=node.geometry.attributes;
  const {x,z,c,s,w,reveal,first,end}=door;
  const X=x-w*.5*c+.088*s,Z=z+w*.5*s+.088*c;
  const saved=[[reveal+4,reveal+8],[first,end]].map(([a,b])=>({
    at:3*a,P:p.array.slice(3*a,3*b),N:q.array.slice(3*a,3*b)
  }));
  let angle=0;
  return a=>{
    if(a===angle)return;
    angle=a;
    const ca=Math.cos(a),sa=Math.sin(a);
    for(const {at,P,N} of saved){
      if(a===0){p.array.set(P,at);q.array.set(N,at);}
      else for(let i=0;i<P.length;i+=3){
        const u=P[i]-X,v=P[i+2]-Z;
        p.array[at+i]=X+u*ca+v*sa;
        p.array[at+i+2]=Z-u*sa+v*ca;
        q.array[at+i]=Math.round(N[i]*ca+N[i+2]*sa);
        q.array[at+i+2]=Math.round(-N[i]*sa+N[i+2]*ca);
      }
      p.addUpdateRange(at,P.length);q.addUpdateRange(at,N.length);
    }
    p.needsUpdate=q.needsUpdate=true;
  };
}

// A real opening in the city masonry, its veneer and the timber reveal.
// A single small edit in an index buffer is undone verbatim on close.
// Perform all eligibility tests before changing any active geometry.
export function unseal(scene,door){
  if(!door||scene.userData.hallOpen||!door.slot?.mesh?.visible)return;
  const base=door.slot.mesh;
  let broad;
  for(const mesh of scene.children){
    if(mesh.userData.cluster!=='buildings'||!mesh.visible)continue;
    const wall=wallFace(mesh,door);
    if(!wall)continue;
    if(broad)return;
    broad=wall;
  }
  if(!broad)return;
  const parts=[broad,...[door.start,door.reveal].map(id=>({node:base,id,k:id*1.5}))];
  for(const part of parts){
    part.patch=opening(part,door);
    if(!part.patch){
      for(const other of parts)other.patch?.geometry.dispose();
      return;
    }
    part.index=part.node.geometry.index;
    part.before=part.index.array.slice(part.k,part.k+6);
  }
  const turn=hinge(base,door);
  const state=scene.userData;
  state.hallOpen=door.building;
  for(const {index,id,k,patch} of parts){
    scene.add(patch);
    index.array.fill(id,k,k+6);index.addUpdateRange(k,6);index.needsUpdate=true;
  }
  state.trimEpoch=(state.trimEpoch||0)+1;
  let open=true;
  return {turn,close(){
    if(!open)return;
    open=false;
    turn(0);
    for(const {index,k,before,patch} of parts){
      index.array.set(before,k);index.addUpdateRange(k,6);index.needsUpdate=true;
      scene.remove(patch);patch.geometry.dispose();
    }
    state.trimEpoch++;delete state.hallOpen;
  }};
}
