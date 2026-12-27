// Measure map-space spacing along bike routes to nearby districts. A
// geometric estimate only. It cannot stand in for a real-time playthrough.
export function routes(Streets,roads,boroughs){
  const network=new Streets(roads),pairs=new Map();
  function add(a,b){
    if(!a||!b||a===b)return;
    const name=a.id+'-'+b.id,key=[a.id,b.id].sort().join('|');
    if(pairs.has(key))return;
    const line=network.route({...a,y:1.7},b,true);
    if(line)pairs.set(key,{name,...line});
  }
  const byId=id=>boroughs.find(s=>s.id===id);
  for(const [a,b] of [
    ['battery','inwood'],['battery','village'],['village','fifty'],['fifty','harlem'],
    ['fifty','park'],['harlem','fort'],['village','times'],['chelsea','uws'],
    ['battery','seaport'],['york','wall'],['inwood','columbia'],['sugar','kitchen']
  ])add(byId(a),byId(b));
  for(const [i,a]of boroughs.entries()){
    add(a,boroughs[i+1]);
    const d=b=>(a.x-b.x)**2+(a.z-b.z)**2;
    for(const b of [...boroughs].sort((u,v)=>d(u)-d(v)).slice(1,4))add(a,b);
  }
  return [...pairs.values()];
}
export function along({pts,legs,length},distance){
  let i=0;
  while(i+1<legs.length&&legs[i+1].at<distance)i++;
  const {at,road}=legs[i],r=2*i;
  const span=((legs[i+1]?.at??length)-at)||1;
  const dx=(pts[r+2]-pts[r])/span,dz=(pts[r+3]-pts[r+1])/span;
  return {x:pts[r]+dx*(distance-at),z:pts[r+1]+dz*(distance-at),road,dx,dz};
}
export function intervals(line,near){
  const distances=[],passed=new Set();
  for(let d=0;d<line.length;d+=6){
    const {x,z}=along(line,d);
    near(x,z,24,e=>{
      if ((x-e.x)**2+(z-e.z)**2<22**2 && !passed.has(e)){
        passed.add(e);
        distances.push(d);
      }
    });
  }
  const spans=[];
  let prev=0;
  for(const d of [...distances,line.length]){
    spans.push([prev,d,d-prev]);
    prev=d;
  }
  return spans;
}
export function quality(lines,near){
  let distances=[],km=0,encounters=0;
  const details=lines.map(line=>{
    const spans=intervals(line,near),gaps=spans.map(r=>r[2]);
    distances.push(...gaps);
    km+=line.length/1000;
    encounters+=spans.length-1;
    return [line.name,Math.round(line.length),spans.length-1,Math.round(Math.max(...gaps))];
  });
  distances.sort((a,b)=>a-b);
  const p=n=>Math.round(distances[Math.floor(n*distances.length)]);
  return {routes:lines.length,km:Math.round(km),encounters,avgGap:Math.round(km*1000/encounters),
    median:p(.5),p90:p(.9),p99:p(.99),longest:p(.999999),details};
}
