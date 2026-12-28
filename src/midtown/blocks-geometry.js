import {BufferAttribute,BufferGeometry,Mesh} from 'three';

// A single indexed draw per populated tile. Reuse the scratch arrays when
// building the next tile and retain only the used portion for each mesh.
export class BlockBatch {
  constructor(){
    this.size=2048;this.reset();this.grow();
  }
  reset(){this.count=0;this.lights=[];this.frame(0,0,1,0);}
  grow(){
    this.size*=2;
    for(const [name,Type] of [['p',Float32Array],['n',Int8Array],['rgb',Uint8Array],['attrib',Uint8Array]]){
      const next=new Type(this.size*3);
      if(this[name])next.set(this[name]);
      this[name]=next;
    }
  }
  frame(x,z,ux,uz){this.x=x;this.z=z;this.a=ux;this.b=uz;}
  // In local metres, the x axis runs to the right as you face the shop,
  // y is up, and +z is the outward normal of the actual footprint edge.
  quad(x,y,z,dx,dy,dz,ex,ey,ez,col,id=0,u0=0){
    if(this.count+4>this.size)this.grow();
    const {a,b,p,n,rgb,attrib}=this;
    const X=this.x+a*x-b*z,Z=this.z+b*x+a*z;
    const U=a*dx-b*dz,V=b*dx+a*dz,S=a*ex-b*ez,T=b*ex+a*ez;
    const nx=dy*T-V*ey,ny=V*S-U*T,nz=U*ey-dy*S;
    const scale=127/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    let j=this.count*3;
    for(let i=0;i<4;i++,j+=3){
      const u=i===1||i===2?1:0,v=i>1?1:0;
      p[j]=X+u*U+v*S;p[j+1]=y+u*dy+v*ey;p[j+2]=Z+u*V+v*T;
      n[j]=Math.round(nx*scale);n[j+1]=Math.round(ny*scale);n[j+2]=Math.round(nz*scale);
      rgb[j]=col>>16;rgb[j+1]=col>>8;rgb[j+2]=col;
      attrib[j]=u+u0;attrib[j+1]=v;attrib[j+2]=id;
    }
    this.count+=4;
  }
  face(x,y,z,w,h,col,id,u0=0){this.quad(x-w/2,y-h/2,z,w,0,0,0,h,0,col,id,u0);}
  top(x,y,z,w,d,col,id){this.quad(x-w/2,y,z+d/2,w,0,0,0,0,-d,col,id);}
  // Horizontal capping stone on a three-sided projecting window.
  taperedTop(x,y,front,back,halfFront,halfBack,col){
    this.top(x,y,(front+back)*.5,halfFront*2,front-back,col);
    for(const j of [-1,1]){
      const i=(this.count-(j<0?1:2))*3;
      const dx=j*(halfBack-halfFront);
      this.p[i]+=this.a*dx;this.p[i+2]+=this.b*dx;
    }
  }
  // z is the front, trim shares a wall so it needs no back face.
  box(x,y,z,w,h,d,col,id,back=false){
    const l=x-w/2,b=y-h/2;
    this.face(x,y,z,w,h,col,id);
    this.top(x,y+h/2,z-d/2,w,d,col);
    this.quad(l,b,z-d,w,0,0,0,0,d,col);
    this.quad(l,b,z-d,0,0,d,0,h,0,col);
    this.quad(l+w,b,z,0,0,-d,0,h,0,col);
    if(back)this.quad(l+w,b,z-d,-w,0,0,0,h,0,col);
  }
  beam(x,y,z,X,Y,w,col){
    const k=w/Math.hypot(X-x,Y-y),dx=(Y-y)*k,dy=(x-X)*k;
    this.quad(x-dx/2,y-dy/2,z,dx,dy,0,X-x,Y-y,0,col);
    this.quad(x+dx/2,y+dy/2,z-w,-dx,-dy,0,X-x,Y-y,0,col);
    this.quad(x+dx/2,y+dy/2,z,0,0,-w,X-x,Y-y,0,col);
    this.quad(x-dx/2,y-dy/2,z-w,0,0,w,X-x,Y-y,0,col);
  }
  // A turned object, fed [height,radius,material facing the next ring].
  lathe(x,z,steps,rings){
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps,b=(i+1)*2*Math.PI/steps;
      const u=Math.sin(a),v=Math.cos(a),s=Math.sin(b)-u,t=Math.cos(b)-v;
      for(let j=0;j<rings.length-1;j++){
        const [y,r,col]=rings[j], [Y,R]=rings[j+1];
        this.quad(x+u*r,y,z+v*r,s*r,0,t*r,u*(R-r),Y-y,v*(R-r),col);
        if(r!==R){
          // A frustum has different top and bottom edge lengths.
          const j2=(this.count-2)*3;
          this.p[j2]+=(this.a*s-this.b*t)*(R-r);
          this.p[j2+2]+=(this.b*s+this.a*t)*(R-r);
        }
      }
    }
  }
  // Keep the lamp with its own doorway. Store its position only once
  // during construction, then bake a compact local vector per vertex.
  // No new scene lights, render passes, textures or draw calls.
  sconce(start,u,y,d){
    this.lights.push({start,end:this.count,x:this.x+this.a*u-this.b*d,y,z:this.z+this.b*u+this.a*d});
  }
  lamps(){
    const out=new Int8Array(this.count*3);
    for(const {start,end,x,y,z} of this.lights){
      const h=Math.round(y*32);
      for(let i=start*3;i<end*3;i+=3){
        out[i]=Math.max(-127,Math.min(127,Math.round((x-this.p[i])*8)));
        out[i+1]=h;
        out[i+2]=Math.max(-127,Math.min(127,Math.round((z-this.p[i+2])*8)));
      }
    }
    return out;
  }
  mesh(mat){
    if(!this.count)return null;
    const geo=new BufferGeometry(),n=this.count;
    for(const [key,source,norm] of [['position',this.p,false],['normal',this.n,true],['tint',this.rgb,true],['tile',this.attrib,false]])
      geo.setAttribute(key,new BufferAttribute(source.slice(0,n*3),3,norm));
    if(this.lights.length)geo.setAttribute('sconce',new BufferAttribute(this.lamps(),3));
    const idx=new (n>65535?Uint32Array:Uint16Array)(n*1.5);
    for(let i=0,j=0;i<n;i+=4){
      idx[j++]=i;idx[j++]=i+1;idx[j++]=i+2;
      idx[j++]=i;idx[j++]=i+2;idx[j++]=i+3;
    }
    geo.setIndex(new BufferAttribute(idx,1));geo.computeBoundingSphere();
    return new Mesh(geo,mat);
  }
}
