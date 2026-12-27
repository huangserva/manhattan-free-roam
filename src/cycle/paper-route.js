// Work in the road's native walking-map coordinates. Restrict spontaneous
// deliveries to long, relatively quiet, one-way, ground-level streets.
// A delivery never creates a second cycle in a time trial or on a bridge.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const bearing=(dx,dz)=>Math.atan2(dx,-dz);
export function fitsCarrier(r){
  return !!(r.n&&r.o&&r.k===0&&r.c===2&&r.w>=8.2&&r.w<=12.5&&
    (r.l||1)===1&&!r.y?.some(y=>Math.abs(y)>.08));
}

export function paperLine(road,pos,heading){
  if(!fitsCarrier(road))return;
  const p=road.p,parts=[];
  const offset=clamp(road.w*.5-3.054,1.03,1.466);
  let length=0,at=0,gap=Infinity,angle;
  for(let i=0;i<p.length-3;i+=2){
    const x=p[i],z=p[i+1],X=p[i+2]-x,Z=p[i+3]-z,d=Math.hypot(X,Z);
    if(d<.08)continue;
    const u=X/d,v=Z/d;
    const t=clamp((pos.x-x)*u+(pos.z-z)*v,0,d);
    const r=Math.hypot(pos.x-x-t*u,pos.z-z-t*v);
    if(r<gap){at=length+t;gap=r;angle=bearing(u,v);}
    parts.push({x,z,u,v,at:length,d});
    length+=d;
  }
  if(gap>road.w*.5-.31||length-at<84||Math.cos(angle-heading)<.86)return;
  // Stop on the approach to a tight corner or end of a mapped run.
  // Do not shortcut from one street onto another street with the same name.
  for(let i=1;i<parts.length;i++){
    const a=parts[i-1],b=parts[i];
    if(b.at>at&&a.u*b.u+a.v*b.v<.908){length=b.at;break;}
  }
  length-=8.2;
  if(length-at<72)return;
  function base(s){
    let i=0,j=parts.length;
    while(i+1<j){
      const m=(i+j)>>1;
      if(parts[m].at>s)j=m;else i=m;
    }
    const a=parts[i],t=clamp(s-a.at,0,a.d);
    return {x:a.x+t*a.u,z:a.z+t*a.v};
  }
  function sample(s){
    const a=base(s-1.57),b=base(s+1.57),p=base(s);
    const yaw=bearing(b.x-a.x,b.z-a.z);
    return {x:p.x*.6+(a.x+b.x)*.2+offset*Math.cos(yaw),
      z:p.z*.6+(a.z+b.z)*.2+offset*Math.sin(yaw),yaw};
  }
  return {name:road.n,at,length,sample};
}

// A projected separation test in each bicycle frame. Include stopped
// riders. A moving cyclist must not clip a stationary player's back wheel.
export function roomToPass(q,player){
  const x=player.pos.x-q.x,z=player.pos.z-q.z;
  if(!player.cycling){
    const u=x*Math.cos(q.yaw)+z*Math.sin(q.yaw);
    const d=x*Math.sin(q.yaw)-z*Math.cos(q.yaw);
    return Math.abs(u)>.79||Math.abs(d)>1.39;
  }
  const yaw=player.yaw;
  const a=Math.abs(Math.cos(yaw-q.yaw)),b=Math.abs(Math.sin(yaw-q.yaw));
  const side=.385*(1+a)+.96*b+Math.abs(player.cycle?.lean||0)*.86;
  const along=.96*(1+a)+.385*b;
  for(const angle of [yaw,q.yaw]){
    const s=Math.sin(angle),c=Math.cos(angle);
    if(Math.abs(x*c+z*s)>side||Math.abs(x*s-z*c)>along)return true;
  }
  return false;
}
