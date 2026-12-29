import {boroughs, districtAt, distance, shopKinds} from './boroughs.js';
import {commissions} from './letters.js';

const slot='manhattan/field-book/v1';
export const keyOf=s=>typeof s.id==='number'?'w'+s.id:s.id;
export const spotOf=s=>({
  x:s.spawn.x,z:s.spawn.z,zh:s.zh,n:s.n,placeType:'shop',key:keyOf(s),reach:3.7,
  alias:[s.street,s.district.zh,s.district.n,...(shopKinds[s.kind]||[])].join(' '),
});

// The ledger contains only local progress. No addresses, coordinates or
// player identifiers go to a server. Ignore stale or foreign saved IDs.
function restore(storage) {
  try { return JSON.parse(storage.getItem(slot))||{}; }
  catch { return {}; }
}
function kept(rows,valid) {
  return new Set(Array.isArray(rows)?rows.filter(id=>valid.has(id)):[]);
}
export function fieldBook(shops,avenue,storage,prints=[]) {
  const locations=[...shops];
  for(const s of avenue)if(s.enterable){
    const kinds=shopKinds[s.kind]||['西 50 街','West 50th'];
    s.street??='West 50th Street';
    s.district=districtAt(s.door.x,s.door.z);
    s.n=s.name+' · '+kinds[1];
    s.zh=s.name+' · '+kinds[0];
    s.seed=s.id+1;
    locations.push(s);
  }
  const sites=new Map(locations.map(s=>[keyOf(s),s]));
  const districts=boroughs.map(d=>({...d,shops:[]}));
  for(const s of locations)districts[s.district.index].shops.push(s);
  const jobs=commissions(districts);
  const data=restore(storage), areas=new Set(districts.map(d=>d.id));
  const ink=kept(data.ink,new Set(prints.map(p=>p.id)));
  const printed=new Set(prints.filter(p=>ink.has(p.id)).map(p=>p.district.id));
  const wins=kept(data.wins,sites),visits=kept(data.visits,sites);
  const done=kept(data.done,areas),stops=kept(data.stops,areas);
  const found=new Set(Array.isArray(data.found)?data.found.filter(x=>typeof x==='string'&&x.startsWith('passing-')):[]);
  const record=new Map(Array.isArray(data.records)?data.records.filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&a[1]>0&&Number.isFinite(a[1])):[]);
  const last=Number.isFinite(data.metres)&&data.metres>0?data.metres:0;
  let total=last,elapsed=0,previous=0;
  let task=jobs.find(j=>j.id===data.current)||null;
  let leg=task&&data.leg===1&&wins.has(keyOf(task.from))?1:0;
  let changed=false,saved=true;
  function save(){
    if(!changed)return;
    try{
      storage.setItem(slot,JSON.stringify({wins:[...wins],visits:[...visits],found:[...found],ink:[...ink],
        stops:[...stops],done:[...done],records:[...record],metres:Math.floor(total),current:task?.id,leg}));
      changed=false;saved=true;
    }catch{saved=false;changed=false;}
  }
  function put(set,id) {
    if(set.has(id))return false;
    set.add(id);changed=true;return true;
  }
  function logRun(id,time){
    if(record.has(id)&&record.get(id)<=time)return false;
    record.set(id,time);changed=true;save();return true;
  }
  function tick(dt,odometer){
    total=last+odometer;
    if(odometer>previous)elapsed+=dt;
    if(elapsed>12){changed=true;elapsed=0;previous=odometer;}
    save();
  }
  function start(job){task=job;leg=0;changed=true;save();}
  function win(s){
    put(visits,keyOf(s));put(wins,keyOf(s));save();
    if(!task||s!==target())return null;
    if(!leg){leg=1;changed=true;save();return {next:task.to};}
    const finish=task;
    put(done,finish.id);start(null);
    return {finish};
  }
  function target(){return task?(leg?task.to:task.from):null;}
  function near(p,k=4,predicate=null){
    const items=[];
    let max=Infinity;
    for(const s of locations){
      const d=(p.x-s.spawn.x)**2+(p.z-s.spawn.z)**2;
      if(d>max||predicate&&!predicate(s))continue;
      let i=items.length;
      while(i&&items[i-1].d>d)i--;
      items.splice(i,0,{s,d});
      if(items.length>=k){items.length=k;max=items[k-1].d;}
    }
    return items.map(t=>t.s);
  }
  return {locations,districts,sites,jobs,done,wins,visits,found,stops,record,start,tick,save,logRun,
    prints,ink,printed,stamp(s){printed.add(s.district.id);return put(ink,s.id);},
    visit:s=>put(visits,keyOf(s)),mark:d=>put(stops,d.id),find:s=>put(found,s.id),win,near,
    closestJob:p=>jobs.filter(j=>!done.has(j.id)).sort((a,b)=>distance(p,a.from)-distance(p,b.from))[0],
    flush(){changed=true;save();},
    get task(){return task;},get stage(){return leg;},get target(){return target();},
    get total(){return total;},get saved(){return saved;}};
}
