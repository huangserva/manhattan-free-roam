import {DynamicDrawUsage,Group,InstancedMesh,Matrix4} from 'three';
import {Kit} from '../island/icons-kit.js';
import {valley,head,street} from './alignment.js';
import {saloon,truck,leaves,wheelset,cab} from './coach.js';
import {axle,wheel,half,pose,timetable,consists,services} from './timetable.js';

// One draw per family, even when two trains meet. No translated geometry
// or buffers are rebuilt when the wheels roll or a door slides open.
function part(parent,material,n,make,...args){
  const k=new Kit(valley,null,material);
  make(k,...args);
  const mesh=new InstancedMesh(k.main.geometry(),material,n);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.name=make.name;
  mesh.frustumCulled=false;parent.add(mesh);
  return mesh;
}
const matrix=new Matrix4();
function place(mesh,frame,x,y,z,p=frame.pitch){
  // R_y(0 or pi) * R_z(p)
  const c=Math.cos(p),s=Math.sin(p),d=frame.dir;
  matrix.set(d*c,-d*s,0,x,s,c,0,y,0,0,d,z,0,0,0,1);
  mesh.setMatrixAt(mesh.count++,matrix);
}

export function service(scene,material,field){
  const root=new Group(),n=services*consists;
  root.name='Broadway · rolling stock';
  root.position.set(valley.x,0,valley.z);root.rotation.y=-valley.angle;
  scene.add(root);
  const body=part(root,material,2*consists,saloon),running=part(root,material,n*2,truck);
  const limited=part(root,material,consists,saloon,true);
  const wheels=part(root,material,n*4,wheelset);
  const fixed=part(root,material,n,k=>{leaves(k,-1,1);leaves(k,-1,-1);});
  const front=part(root,material,services,cab,1),rear=part(root,material,services,cab,-1);
  const left=part(root,material,n,leaves,1,-1),right=part(root,material,n,leaves,1,1);
  // Only the upper contact volume can intersect a rider at track level.
  // Do not disturb the pavement index below while the rider is on the road.
  const active=[];
  function release(){
    while(active.length)field.remove(active.pop());
  }
  function barrier(f){
    const n=Math.abs(f.pitch)>.006?4:1;
    const w=2*half/n;
    for(let i=0;i<n;i++){
      const x=f.x+w*(i+.5)-half;
      const a=street(x,f.z),u=head(x-.5*w),v=head(x+.5*w);
      active.push(field.box('valley coach',a.x,Math.min(u,v),a.z,
        w+.22,3.65+Math.abs(u-v),2.8,-valley.angle));
    }
  }
  function placeCar(f,i,{door,express}){
    const {x,y,z,dir,pitch}=f;
    place(express?limited:body,f,x,y,z);
    if(i===0)place(front,f,x,y,z);
    if(i===consists-1)place(rear,f,x,y,z);
    place(fixed,f,x,y,z);
    const dx=.696*door*Math.cos(pitch)*dir,dy=.696*door*Math.sin(pitch);
    const inset=z-dir*Math.min(1,door*4.3)*.095;
    place(left,f,x-dx,y-dy,inset);place(right,f,x+dx,y+dy,inset);
    for(let j=0;j<2;j++){
      const v=j?f.b:f.a;
      place(running,f,v.x,v.y,z,v.pitch);
      const theta=-dir*x/wheel;
      for(let u=-1;u<=1;u+=2){
        const a=v.x+u*axle;
        place(wheels,f,a,head(a)+wheel,z,theta);
      }
    }
  }
  function update(t,eye,altitude=0){
    release();
    for(const mesh of root.children)mesh.count=0;
    for(let j=0;j<services;j++){
      const trip=timetable(t,j);
      if(Math.abs(eye.x-trip.x)>326||Math.abs(eye.z)>279)continue;
      for(let i=0;i<consists;i++){
        const f=pose(trip,i);
        if(!f)continue;
        if(field&&altitude>4&&Math.abs(f.x-eye.x)<53&&Math.abs(f.z-eye.z)<38)barrier(f);
        placeCar(f,i,trip);
      }
    }
    for(const mesh of root.children){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {root,update,release};
}
