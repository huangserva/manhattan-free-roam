// Cast iron rails and stone coping on the sloped edges of Central Park.
// The abutment, top rail and collider share the same two end points.
import * as T from 'three';
import {flatMaterial} from '../shaders.js';

const cell=(x,z)=>x*16384+z;
const bin=x=>Math.floor(x/20);

// Avoid closing off a joining walk, even if its centreline does not
// coincide with a node on this particular side of the bridge.
function roadSpace(roads){
  const map=new Map();
  for(const road of roads){
    if(!road.parkDrive&&!road.parkWalk)continue;
    const {p,y,w}=road;
    const hw=w/2;
    for(let i=0;i<p.length-2;i+=2){
      const x=p[i],z=p[i+1],u=p[i+2]-x,v=p[i+3]-z,h=y?.[i>>1]||0;
      const inv=1/Math.max(.0001,u*u+v*v),dh=(y?.[(i>>1)+1]||0)-h;
      const s={x,z,u,v,inv,hw,h,dh};
      for(let a=bin(x+Math.min(0,u)-hw-1);a<=bin(x+Math.max(0,u)+hw+1);a++){
        for(let b=bin(z+Math.min(0,v)-hw-1);b<=bin(z+Math.max(0,v)+hw+1);b++){
          const k=cell(a,b);
          if(!map.has(k))map.set(k,[]);
          map.get(k).push(s);
        }
      }
    }
  }
  return (x,y,z)=>{
    for(const s of map.get(cell(bin(x),bin(z)))||[]){
      const t=Math.min(1,Math.max(0,((x-s.x)*s.u+(z-s.z)*s.v)*s.inv));
      if(Math.abs(s.h+t*s.dh-y)>1.15)continue;
      const dx=x-s.x-s.u*t,dz=z-s.z-s.v*t;
      if(dx*dx+dz*dz<(s.hw-.23)**2)return true;
    }
    return false;
  };
}

export function parkRails(scene,contacts,edges,roads){
  if(!edges?.length)return;
  const inside=roadSpace(roads);
  const byBlock=new Map(),geo=new T.BoxGeometry(1,1,1);
  const rgb=new Float32Array(geo.getAttribute('position').count*3).fill(1);
  geo.setAttribute('aColor',new T.BufferAttribute(rgb,3));
  const material=flatMaterial();
  // The two sides use the same calculated mitres as the riding surface.
  for(const {rim,drive} of edges)for(const side of [0,2]){
    for(let i=6;i<rim.length;i+=6){
      const x0=rim[i+side-6],z0=rim[i+side-5],y0=rim[i-2];
      const dx=rim[i+side]-x0,dz=rim[i+side+1]-z0,dy=rim[i+4]-y0;
      const len=Math.hypot(dx,dz);
      if(len<.05)continue;
      const active=t=>{
        const y=y0+t*dy;
        return y>.47&&!inside(x0+t*dx,y,z0+t*dz);
      };
      const n=Math.ceil(len/(drive?2.35:2.62));
      const u=dx/len,v=dz/len;
      const height=drive?.94:.87;
      for(let j=0;j<n;j++){
        if(!active((j+.06)/n)||!active((j+.5)/n)||!active((j+.94)/n))continue;
        const x=x0+(j+.5)*dx/n,z=z0+(j+.5)*dz/n,y=y0+(j+.5)*dy/n;
        const b=cell(Math.floor(x/160),Math.floor(z/160));
        let pieces=byBlock.get(b);
        if(!pieces)byBlock.set(b,pieces={long:[],pickets:[]});
        const width=len/n;
        function box(at,h,w,H,d,color,sloped=false){
          const m=new T.Matrix4().set(
            u*w,0,-v*d,x+u*at,
            sloped?w*dy/len:0,H,0,y+h+at*dy/len,
            v*w,0,u*d,z+v*at,
            0,0,0,1);
          (sloped?pieces.long:pieces.pickets).push([m,color]);
        }
        const stone=(i+j)%2?0x675d51:0x756c61,iron=0x162b29;
        box(0,.083,width+.018,.19,.245,stone,true);
        box(0,.187,width+.028,.047,.265,0x9f9588,true);
        box(0,height-.035,width+.04,.07,.093,iron,true);
        box(0,.32,width+.03,.046,.045,iron,true);
        if(drive)box(0,height-.17,width+.03,.031,.04,iron,true);
        const gap=Math.max(2,Math.ceil(width/(drive?.256:.34)));
        for(let k=1;k<gap;k++){
          box(width*(k/gap-.5),height*.5+.073,.029,height-.18,.035,iron);
        }
        for(const at of [-width/2,width/2]){
          box(at,(height+.21)*.5,.078,height-.122,.079,iron);
          box(at,height+.036,.108,.046,.108,drive?0x966d35:0x3b4944);
        }
        const rise=Math.abs(dy/n);
        contacts.box('park parapet',x,y-.02-rise*.5,z,width+.016,height+.11+rise,.204,Math.atan2(-v,u));
      }
    }
  }
  // Keep the long coping and rails first. At street level the 29 mm
  // balusters become subpixel well before the stone parapets do.
  const ranges=[];
  for(const {long,pickets} of byBlock.values()){
    const group=long.concat(pickets);
    const mesh=new T.InstancedMesh(geo,material,group.length);
    mesh.name='Park bridges · stone and iron';
    const color=new T.Color();
    for(let i=0;i<group.length;i++){
      mesh.setMatrixAt(i,group[i][0]);
      mesh.setColorAt(i,color.setHex(group[i][1]));
    }
    mesh.computeBoundingSphere();
    mesh.layers.enable(1);scene.add(mesh);
    ranges.push({mesh,solid:long.length,full:group.length});
  }
  return camera=>{
    // Padded distance to the nearest point in the block, not its centre.
    // No changes to the SolidField. Narrow lenses keep all visible detail.
    const factor=Math.max(1,.7/Math.tan(Math.PI*camera.fov/360));
    for(const {mesh,solid,full} of ranges){
      const d=mesh.boundingSphere.distanceToPoint(camera.position)/factor;
      mesh.visible=d<1150;
      mesh.count=d<305?full:solid;
    }
  };
}
