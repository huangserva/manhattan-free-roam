// Offline compilation. Run after extract.py, compile.py and prints.py.
// Source: © OpenStreetMap contributors, ODbL. Store a ride-by point on
// a connected public road, never a path to an indoor or private address.
import {readFileSync,writeFileSync} from 'node:fs';
import {Streets} from '../../src/island/streets.js';
import {prepareParkDrives} from '../../src/island/park-drives.js';
import {onRoad} from '../../src/island/courses.js';
import {boroughs,districtAt,distance} from '../../src/island/boroughs.js';
const dir=process.argv[2];
if(!dir)throw new Error('node tools/island/prints.mjs <extract directory>');
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const city=read('public/city.json'), extra=read('public/island/island.json');
for(const [n,tag] of extra.lanes)if(city.roads[n])city.roads[n].bk=tag;
const roads=city.roads.concat(extra.roads);
const streets=new Streets(roads);
const family={
  arch:['bridge','station','history','tower','quay'],
  stage:['stage','cinema','music'],
  art:['art','gallery','fountain','arts'],
  garden:['park','garden','square','view','yard'],
  hall:['museum','campus','library'],
  time:['monument','memory','sight','market','sport']
};
const byKind=Object.fromEntries(Object.entries(family).flatMap(([type,v])=>v.map(k=>[k,type])));
const nameKey=n=>n.normalize('NFD').toLowerCase().replace(/^(the|a) /,'').replace(/[^a-z0-9]/g,'');
const reject=/residence|building at |houses?$|apartments?|townhouse|private|birthplace|police|sheriff|plaque|precinct|playground \d| \d+st floor|warrior|gun |[-. ]FM\b|^NYC |fitness|dog run|cemetery|ferry slip|^\d{1,4} |construction|carriage house|parking|corporation|^the (block|pit)$|^p\.?s\.? |[<>{}]|https?:/i;
const fav=new Set(['museum','monument','fountain','quay','library','bridge','music','square','stage','art']);
const candidates=[];
const raw=read(dir+'/prints.json');
for(const [uid,a] of Object.entries(raw)){
  const [kind,name,zh,x,z,area,date,artist,,architect,wid]=a;
  if(!byKind[kind]||reject.test(name)||name.length>58||nameKey(name).length<4)continue;
  if(kind==='sport'&&!/garden|stadium|field|rink|arena/i.test(name)||kind==='tower'&&/radio|transmi|antenna/i.test(name))continue;
  if(['sight','history'].includes(kind)&&!wid&&!date)continue;
  const stop=streets.snap({x,z},{r:72,prefer:'street',filter:onRoad,ground:true});
  if(!stop)continue;
  const side=stop.x===x&&stop.z===z?0:Math.round(Math.atan2(x-stop.x,stop.z-z)*100)/100;
  const author=String(artist||architect||'');
  const credit=author&&author.length<=40&&!/[:;{}<>?0-9]|unknown/i.test(author)?author:'';
  const year=/^(1[5-9]|20)\d\d(-\d\d(-\d\d)?)?$/.test(date)&&Number(date.slice(0,4))<=2026?+date.slice(0,4):0;
  const score=(wid?16:0)+(year?5:0)+(zh?8:0)+(credit?6:0)+(fav.has(kind)?6:0)+
    (stop.road.n?6:0)+(stop.road.bk?3:0)-stop.gap*.17+Math.min(6,Math.sqrt(area)/8)-name.length*.08;
  candidates.push({id:uid,score,district:districtAt(stop.x,stop.z),kind,group:byKind[kind],name,zh,year,credit,
    x:+stop.x.toFixed(1),z:+stop.z.toFixed(1),street:stop.road.n||'',side,gap:Math.round(stop.gap),wid});
}
const sorted=candidates.sort((a,b)=>b.score-a.score||(a.id>b.id?1:-1));
const chosen=[],used=new Set(),counts=boroughs.map(()=>0);
function fill(min,max){
  for(const p of sorted){
    const i=p.district.index;
    if(counts[i]>=max||used.has(nameKey(p.name))||p.wid&&used.has(p.wid))continue;
    if(chosen.some(q=>distance(p,q)<min))continue;
    chosen.push(p);counts[i]++;used.add(nameKey(p.name));if(p.wid)used.add(p.wid);
  }
}
// OSM density varies enormously between parks and central shopping
// districts. Give all neighbourhoods a selection, even the least dense.
fill(165,6);fill(128,12);fill(110,25);fill(82,5);
// Pick IDs with the original map above so previously earned stamps
// survive the park resurfacing. Move affected pickups to a level stretch
// beside the same arch. Never route an arrival to a bridge in mid-air.
prepareParkDrives(roads);
const finalStreets=new Streets(roads);
for(const p of chosen){
  if(finalStreets.snap(p,{r:.2,filter:onRoad,ground:true}))continue;
  const [,,,X,Z]=raw[p.id];
  const next=finalStreets.snap({x:X,z:Z},{r:80,filter:onRoad,ground:true});
  if(!next)throw new Error('No level approach for '+p.name);
  const x=+next.x.toFixed(1),z=+next.z.toFixed(1);
  Object.assign(p,{x,z,street:next.road.n||'',district:districtAt(x,z),
    side:Math.round(Math.atan2(X-x,z-Z)*100)/100,gap:Math.round(next.gap)});
}
// On the December extract these four POIs project under a structure
// or across a deck. Keep their OSM name & location, but put the ride-by
// stamp on the nearest checked, open approach (local x,z in metres).
const access=new Map([
  ['n5300027986',[-2145.6,4851.6]],   // Barclay St
  ['w812959162',[-1384.3,2528.8]],    // Gay St
  ['w997819338',[2191.6,-317.7]],     // John Finley Walk
  ['n12925573373',[3819.4,-10258]]    // W 179th
]);
for(const p of chosen){
  if(!access.has(p.id))continue;
  const [x,z]=access.get(p.id);
  const stop=finalStreets.snap({x,z},{r:1,filter:onRoad,ground:true});
  const [,,,X,Z]=raw[p.id];
  if(!stop||Math.hypot(X-x,Z-z)>72)continue;
  Object.assign(p,{x,z,district:districtAt(x,z),street:stop.road.n||'',
    side:Math.round(Math.atan2(X-x,z-Z)*100)/100,gap:Math.round(Math.hypot(X-x,Z-z))});
}
const rows=chosen.sort((a,b)=>a.district.index-b.district.index||b.score-a.score)
  .map(p=>[p.id,p.x,p.z,p.group,p.name,p.zh,p.street,p.year,p.credit,p.side,p.gap]);
writeFileSync('public/island/prints.json',JSON.stringify(rows)+'\n');
console.log('Ride journal',rows.length,'of',candidates.length,'by district:',counts.join(' '));
console.log('Categories',Object.keys(family).map(k=>k+' '+rows.filter(e=>e[3]===k).length).join(', '));
