// A walker can oscillate in the gap between a parked car and a van
// waiting at a crossing. Local probes only see the near side of the
// bumper. On a genuine stall, look a few metres both ways for a way
// back onto the SAME pavement. Never change the mapped walk or traffic.
const cell=.32, extent=21, span=extent*2+1;
const steps=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

function around(p,goal,clear){
  const start=extent+extent*span;
  const discovered=new Uint8Array(span*span);
  const root={x:p.x,z:p.z,key:start,prev:null};
  const todo=[root];
  discovered[start]=1;
  const d0=Math.hypot(goal.x-p.x,goal.z-p.z);
  const reach=Math.min(6,d0+3.8);
  let best=null,score=d0;
  const edge=(a,b)=>{
    const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.15);
    for(let i=1;i<=n;i++){
      if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
    }
    return true;
  };
  for(let k=0;k<todo.length&&k<560&&score>.27;k++){
    const a=todo[k];
    for(const [i,j] of steps){
      const key=a.key+i+j*span;
      if(discovered[key])continue;
      const x=a.x+i*cell,z=a.z+j*cell;
      if((x-p.x)**2+(z-p.z)**2>reach*reach||!clear(x,z)){
        discovered[key]=1;
        continue;
      }
      const node={x,z,key,prev:a};
      if(!edge(a,node))continue;
      discovered[key]=1;
      todo.push(node);
      const d=Math.hypot(x-goal.x,z-goal.z);
      if(d<score){best=node;score=d;}
    }
  }
  if(!best||score>d0-.47)return null;
  // Pull straight segments across open areas so the walker does not
  // follow the directions of the sampling grid.
  const path=[];
  while(best.prev){
    path.push({x:best.x,z:best.z});
    let here=best.prev;
    while(here.prev&&edge(best,here.prev))here=here.prev;
    best=here;
  }
  return path;
}

export function leaveTraffic(p,m,pose,dt,clear,swept){
  if(!m.escape){
    if(!p.crossing||!m.detour&&!m.sample){
      m.sample=null;
      return false;
    }
    const track=m.sample||={x:p.x,z:p.z,time:0};
    track.time+=dt;
    if(track.time<.72)return false;
    const moved=(track.x-p.x)**2+(track.z-p.z)**2;
    m.sample=null;
    if(moved>.25**2||(pose.x-p.x)**2+(pose.z-p.z)**2<.66**2)return false;
    m.escape=around(p,pose,clear);
    if(!m.escape)return false;
  }
  const end=m.escape[m.escape.length-1];
  const d=Math.hypot(end.x-p.x,end.z-p.z);
  const w=Math.min(1,dt*m.pace/Math.max(.001,d));
  const x=p.x+(end.x-p.x)*w,z=p.z+(end.z-p.z)*w;
  // The driver or the rider may have moved since the last probe.
  if(!swept(x,z)){
    m.escape=null;
    return false;
  }
  if(w===1){
    m.escape.pop();
    if(!m.escape.length)m.escape=null;
  }
  pose.x=x;pose.z=z;
  m.nextProbe=0;m.side=0;m.target=0;
  m.s=Math.max(0,m.s-dt*m.pace);
  return true;
}
