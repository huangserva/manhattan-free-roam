import {PerspectiveCamera,Vector3} from 'three';
import {expose} from './occlusion.js';

// Do not move the live camera or hide cars. If the photographer cannot
// see the rider, give them a moment to get a clear line along the kerb.
export function frameBike(origin,ctx,source){
  const {player,peds,cycle}=ctx;
  const target=new Vector3(player.pos.x,cycle.height+.92,player.pos.z);
  const dx=target.x-origin.x,dz=target.z-origin.z,d=Math.hypot(dx,dz);
  if(!(d>=1.53&&d<27))return null;
  const crowd=peds?.people||[];
  for(const p of crowd){
    if(p.state==='down'||p.y>2)continue;
    const X=p.x-origin.x,Z=p.z-origin.z,t=(X*dx+Z*dz)/(d*d);
    if(t>.01&&t<.985&&Math.abs(X*dz-Z*dx)<d*(.275+.118*t))return null;
  }
  const cars=player.nearVehicles?.(origin.x,origin.z,0,d+3)||[];
  for(let i=.35;i<d-.33;i+=.29){
    const t=i/d,x=origin.x+t*dx,z=origin.z+t*dz,y=origin.y+(target.y-origin.y)*t;
    if(player.colliders?.hitPoint(x,z,y-.14,y+.15))return null;
    for(const car of cars){
      if(Math.abs((car.y||0)-cycle.height)>2.1)continue;
      const u=x-car.x,v=z-car.z,c=Math.cos(car.h),s=Math.sin(car.h);
      if(Math.abs(u*c+v*s)<.98&&Math.abs(u*s-v*c)<2.31)return null;
    }
  }
  // Keep both wheels, the helmet and a little street in the print. For
  // close riders allow for the front tyre being nearer than the saddle.
  const span=2.74+.041*d;
  const lens=new PerspectiveCamera(2*Math.atan2(span*.5,Math.max(1.17,d-.68))*180/Math.PI,16/11,.065,source.far);
  lens.position.copy(origin);lens.lookAt(target);lens.updateMatrixWorld(true);
  return lens;
}

export function riderPrint(ctx,pose,source,capture,encode,current){
  const rig=ctx.cycle?.rig;
  if(!rig?.root.visible||!rig.rider?.outside||!pose?.shutter)return;
  const lens=frameBike(pose.shutter(),ctx,source);
  if(!lens)return;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=528;
  let data,painted=false;
  let read=rig.rider.outside(()=>expose(lens,ctx,()=>capture(lens,canvas)));
  function develop(){
    if(!current()||painted)return;
    painted=true;
    pose.receive?.(canvas);
    if(canvas.toBlob&&typeof FileReader!=='undefined'){
      encode(canvas,current,result=>{data=result;},()=>{});
    }
  }
  // The photo buffer is shared by both directions. Drain it before the
  // other shutter, even when the map opens before the fence completes.
  function drain(){
    const frame=read;
    if(!frame)return;
    read=null;
    try{frame.now();develop();}catch{/* Keep the ordinary portrait. */}
  }
  if(read?.ready){
    read.ready.then(paint=>{
      if(!current()||!read)return;
      paint();read=null;develop();
    }).catch(()=>{if(current())drain();});
  }else{read=null;develop();}
  return {drain,print(sync){
    drain();
    if(!data&&painted)data=sync(canvas);
    return data;
  }};
}
