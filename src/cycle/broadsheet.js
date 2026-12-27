// A rolled-up copy of the paper. Metres, seconds. The release point comes
// from the animated finger joint, the target from the actual stair builder.
const gravity=9.81,radius=.049;
export function flight(start,step,yaw,loft=0){
  const dx=step.x-start.x,dz=step.z-start.z;
  const range=Math.hypot(dx,dz);
  const duration=Math.min(1.43,.928+range*.043)+loft;
  const from=Math.PI*.5-yaw;
  const delta=step.angle-from;
  // Either end of the roll can lead. Land parallel to the stair nosing.
  const turn=Math.atan2(Math.sin(2*delta),Math.cos(2*delta))*.5;
  const end=from+turn;
  const y=step.y+radius;
  const speed=(y-start.y)/duration+gravity*duration*.5;
  const bounce=(gravity*duration-speed)*.087;
  const settle=duration+2*bounce/gravity;
  function sample(t){
    const u=Math.min(1,t/duration);
    const x=start.x+dx*u,z=start.z+dz*u;
    const lag=Math.min(settle-duration,Math.max(0,t-duration));
    const height=t<duration?start.y+t*(speed-gravity*t*.5):y+lag*(bounce-lag*gravity*.5);
    return {x,y:height,z,angle:from+(end-from+Math.PI*2)*u,
      spin:Math.PI*4*u+.52*lag/(settle-duration)};
  }
  return {sample,duration,settle,range,step};
}

// Sweep the complete paper width, checking the street and the pavement,
// the two wheels of the player and the trajectories of moving road users.
// Do this before the release. A bad throw simply becomes a wave.
export function openArc(arc,ctx,fromRider=false){
  const {player,cycle,peds}=ctx,w=player.colliders;
  const f=arc.step,ex=Math.sin(f.angle),ez=Math.cos(f.angle);
  const playerSpeed=player.cycling?cycle.speed:0;
  const n=Math.ceil(arc.range/.132);
  const cars=Array.from(player.nearVehicles?.(f.x,f.z,1.8,arc.range+arc.duration*22+6)||[]);
  const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
  let leaving=fromRider;
  for(let i=0;i<n;i++){
    const t=i*arc.duration/n,q=arc.sample(t);
    const px=player.pos.x+s*playerSpeed*t-q.x,pz=player.pos.z-c*playerSpeed*t-q.z;
    // A copy in the player's own hand starts inside the handlebar
    // envelope. Allow the outward segment only, never a return through it.
    const beside=Math.abs(px*c+pz*s);
    const near=q.y<2.09&&beside<.76&&Math.abs(px*s-pz*c)<1.51;
    if(near&&(!leaving||beside<.274))return false;
    if(!near)leaving=false;
    for(const p of peds?.people||[]){
      if(q.y>(p.y||0)+2.18||q.y<(p.y||0)-.17)continue;
      const x=q.x-p.x,z=q.z-p.z;
      const span=Math.max(0,p.speed??1.54)*t;
      if(Math.abs(x)>span+1.21||Math.abs(z)>span+1.21)continue;
      // Check every point between the pedestrian's current position and
      // their predicted one. That includes a sudden stop at the curb.
      if(!Number.isFinite(p.h)||p.crossing||p.state&&p.state!=='walk'){
        if(Math.hypot(x,z)<.72+span)return false;
      }else{
        const a=Math.sin(p.h),b=-Math.cos(p.h);
        const d=Math.min(span,Math.max(0,a*x+b*z));
        if(Math.hypot(x-a*d,z-b*d)<.73+t*.28)return false;
      }
    }
    for(const car of cars){
      const type=player.carTypes?.[car.type];
      if(!type||q.y>(car.y||0)+type.h+.189||(car.y||0)>q.y+.189)continue;
      const X=q.x-car.x,Z=q.z-car.z;
      const C=Math.cos(car.h),S=Math.sin(car.h);
      if(Math.abs(C*X+S*Z)<type.w*.5+.23&&Math.abs(S*X-C*Z-(car.v||0)*t)<type.len*.5+.32)return false;
    }
    const a=Math.cos(q.angle),b=-Math.sin(q.angle);
    for(const k of [-.127,0,.127]){
      const x=q.x+a*k,z=q.z+b*k;
      if(w.hit(x,z,q.y-.054,q.y+.054,.067)||
        w.contacts?.hit(x,z,q.y-.054,q.y+.054,.067))return false;
    }
  }
  const {x,z,y}=f;
  // Validate that the tread still exists (streamed details may have gone).
  for(const d of [-.16,0,.16]){
    if(!w.contacts?.hit(x+d*ez,z-d*ex,y-.018,y+.006,.016))return false;
    if(w.contacts.hit(x+d*ez,z-d*ex,y+.013,y+.119,.053))return false;
  }
  return true;
}

// Always aim at the chosen address. The fallback arcs change the landing
// within the same tread. The original subscriber reference is retained.
export function sendTo(ctx,start,yaw,step){
  const c=Math.cos(step.angle),s=Math.sin(step.angle);
  for(const loft of [0,.19,.34])for(const side of [0,-.36,.36]){
    const aim=side?{...step,x:step.x+side*c,z:step.z-side*s}:step;
    const arc=flight(start,aim,yaw,loft);
    if(openArc(arc,ctx,true))return {...arc,landing:step};
  }
}

export function doorstep(ctx,start,yaw){
  const {blocks}=ctx;
  if(!blocks?.enabled)return;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const choices=[];
  for(const tile of blocks.tiles.values()){
    if(!tile.mesh?.visible)continue;
    for(const step of tile.landings||[]){
      const x=step.x-start.x,z=step.z-start.z;
      const side=x*c+z*s,along=x*s-z*c;
      if(side> -2.6||side< -8.95||along<-.7||along>7.75||x*x+z*z>98)continue;
      if(Math.sin(step.angle)*c+Math.cos(step.angle)*s<.87)continue;
      choices.push(step);
    }
  }
  const distance=({x,z})=>(x-start.x)**2+(z-start.z)**2;
  choices.sort((a,b)=>distance(a)-distance(b));
  for(const step of choices){
    // Stairs are at least 1.66 m wide. A second line around a street
    // tree still leaves 26 cm at either end for the ironwork. Test a
    // higher throw last. Never move the tree, person or intended stair.
    if(step.delivered)continue;
    const c=Math.cos(step.angle),s=Math.sin(step.angle);
    for(const loft of [0,.25])for(const side of [0,-.39,.39]){
      const aim=side?{...step,x:step.x+side*c,z:step.z-side*s}:step;
      const arc=flight(start,aim,yaw,loft);
      if(openArc(arc,ctx))return {...arc,landing:step};
    }
  }
}
