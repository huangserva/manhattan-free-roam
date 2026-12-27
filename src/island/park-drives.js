// Normalise the two OSM extracts before constructing ANY traffic or
// pedestrian graphs. The four crosstown transverses keep their car lanes.
// www.centralparknyc.org/rules-regulations-permits
const drives=new Set(['Center Drive','East Drive','West Drive']);
const id=(x,z)=>Math.round(x*10)*400009+Math.round(z*10);
export function prepareParkDrives(roads){
  const loop=[],ends=new Set(),bridges=[];
  function mark(r){
    const p=r.p;
    // Some southern pieces were classified as ordinary streets. Join
    // them to the marked loop, not to the traffic and parking networks.
    r.k=1;r.bk=r.bk||'right';r.parkDrive=true;
    ends.add(id(p[0],p[1]));ends.add(id(p.at(-2),p.at(-1)));
    loop.push(r);
    if(r.y?.some(y=>y>.3))bridges.push(r);
  }
  for(const r of roads){
    if(r.k===2||r.w<4||!drives.has(r.n))continue;
    const [x,z]=r.p;
    if(x>250&&x<2780&&z< -900&&z> -5050)mark(r);
  }
  if(!loop.length)return;
  // A crossing over the arch is labelled as a short anonymous link.
  for(const r of roads){
    if(r.k!==1||r.n||!r.bk||r.w<4)continue;
    const p=r.p;
    if(ends.has(id(p[0],p[1]))&&ends.has(id(p.at(-2),p.at(-1))))mark(r);
  }

  const drivesAt=slope(loop,bridges,50);
  // Parallel footbridges over the same arches have separate OSM ways.
  // Keep their approach heights continuous too. A pedestrian connection
  // below the span must not lift the cycle route or a transverse.
  const walks=[],over=[];
  for(const r of roads){
    if(r.k!==1||r.parkDrive)continue;
    const [x,z]=r.p;
    const east=(x-758)*.875+(z+1000)*.484;
    const north=(x-758)*.484-(z+1000)*.875;
    if(Math.abs(east+186)>432||north< -75||north>4110)continue;
    walks.push(r);r.parkWalk=true;
    if(r.y?.some(h=>h>.3))over.push(r);
  }
  // A path that actually meets a drive must arrive at its height.
  // Crossing in plan alone does not imply a connection.
  slope(walks,over,50,drivesAt);
}

function slope(loop,bridges,run,drivesAt){
  // The original extract assigns an entire bridge 9 m of elevation
  // and leaves its two approaches at grade. Use one height per XY at
  // joins. Ramp distances follow the drive, never the walk beneath it.
  const nodes=new Map();
  const node=(x,z)=>{
    const key=id(x,z);
    if(!nodes.has(key))nodes.set(key,{x,z,links:[],dist:Infinity});
    return nodes.get(key);
  };
  const chain=new Map();
  for(const r of loop){
    const path=[];
    for(let i=0;i<r.p.length;i+=2){
      const v=node(r.p[i],r.p[i+1]),u=path.at(-1);
      if(u){
        const d=Math.hypot(u.x-v.x,u.z-v.z);
        v.links.push([u,d]);u.links.push([v,d]);
      }
      path.push(v);
    }
    chain.set(r,path);
  }
  const queue=[];
  for(const r of bridges)for(const v of chain.get(r)){
    v.dist=0;queue.push(v);
  }
  if(drivesAt)for(const [key,v] of nodes){
    const shared=drivesAt.get(key);
    if(!shared)continue;
    v.fixed=true;
    v.dist=shared.dist;
    if(v.dist<run)queue.push(v);
  }
  for(let i=0;i<queue.length;i++){
    const u=queue[i];
    for(const [v,d] of u.links){
      const s=u.dist+d;
      if(!v.fixed&&s<run&&s<v.dist){
        v.dist=s;queue.push(v);
      }
    }
  }
  for(const [r,path] of chain){
    if(!r.y&&!path.some(v=>v.dist<run))continue;
    r.y=path.map(v=>{
      const t=Math.max(0,1-v.dist/run);
      return 3.45*t*t*(3-2*t);
    });
  }
  return nodes;
}
