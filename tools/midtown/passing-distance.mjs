// Run the actual trigger and streaming code along sampled navigation paths.
// Ground-level centreline travel. Accounts for buildings, doors, map trees,
// parked vehicles and static contacts. It cannot predict traffic, an avatar's
// steering choices, the weather, or the visible frame rate.
import {join,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {routes,along} from './passing-routes.mjs';
import {stream} from '../../src/passing/stream.js';
import {workshop,barriers} from '../../src/passing/workshop.js';
import {casual} from '../../src/passing/everyday.js';

const root=resolve(process.argv[2]||'.');
const source=name=>import(join(root,'src',name+'.js'));
const {Shell}=await source('island/icons-pack');
const {expandCity,waterfront}=await source('island/world');
const {boroughs}=await source('island/boroughs');
const {Streets}=await source('island/streets');
const {SolidField}=await source('contacts');
const {Colliders}=await source('collide');
const {parkCars}=await source('cars');
const {RoadGraph}=await source('traffic');
const {wireCrossing}=await source('midtown/crossing');
const data=n=>JSON.parse(readFileSync(join(root,'public',n+'.json')));
const city=expandCity(...['city','island/island','island/shops','island/banks'].map(data));
const w=new Colliders(city.buildings),field=w.contacts=new SolidField();
w.water=waterfront(city);
w.venues=city.island.grid;
w.doors=city.island.shops;
for(let j=0;j<city.trees.length;j+=3){
  const h=city.trees[j+2];
  if(h>0)field.post('tree trunk',city.trees[j],0,city.trees[j+1],Math.min(.39,Math.max(.09,h*.022)),h*.67);
}
const graph=new RoadGraph(city.roads);wireCrossing(graph);
const parked=parkCars(graph,Object.keys(data('models/cars/manifest')));
const cars=new Map();
const key=(x,z)=>Math.floor(x/20)*4096+Math.floor(z/20);
for(const car of parked){
  const id=key(car.x,car.z);
  if(!cars.has(id))cars.set(id,[]);
  cars.get(id).push(car);
}

const player={
  pos:{x:0,y:1.7,z:0},colliders:w,speed:10.9,active:true,cycling:true,
  nearVehicles(x,z,y,r){
    const hits=[];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const row=cars.get(key(x+i*20,z+j*20));
      if(row)for(const a of row)if((x-a.x)**2+(z-a.z)**2<r*r)hits.push(a);
    }
    return hits;
  }
};
const shapes=new Map();
function shape(site){
  const name=site.entry?.id??(site.v%casual.length);
  if(!shapes.has(name)){
    const part=workshop(new Shell(),site);
    shapes.set(name,part.solids);
    part.geo.dispose();
  }
  return shapes.get(name);
}
const summaries=[],gaps=[];
let km=0,activations=0,frames=0,mounted=0,live=0,peak=0;
for(const line of routes(Streets,city.roads,boroughs)){
  let d=0;
  const seen=new Set(),hits=[];
  const sim=stream({city,player},site=>{
    const remove=barriers(field,site,shape(site),{visible:true});
    mounted++;live++;peak=Math.max(peak,live);
    const id=site.entry?.id??[site.x,site.z].join();
    return {
      animate(t,age){
        if(age<0||seen.has(id))return;
        seen.add(id);hits.push(d);
      },
      dispose(){remove();live--;}
    };
  },shape);
  for(d=0;d<line.length;d+=3){
    const step=along(line,d);
    player.pos.x=step.x;player.pos.z=step.z;
    sim.update(3/player.speed,false);frames++;
  }
  sim.dispose();
  let prev=0,maxGap=0,start=0;
  for(const distance of [...hits,line.length]){
    const gap=distance-prev;
    if(gap>maxGap){maxGap=gap;start=prev;}
    gaps.push(gap);prev=distance;
  }
  km+=line.length/1000;
  activations+=hits.length;
  summaries.push({name:line.name,metres:Math.round(line.length),hits:hits.length,
    max:Math.round(maxGap),start:Math.round(start)});
}
gaps.sort((a,b)=>a-b);
const quantile=q=>Math.round(gaps[Math.floor(q*gaps.length)]);
console.log(JSON.stringify({
  samples:frames,km,parked:parked.length,activations,routes:summaries.length,
  avg:Math.round(1000*km/activations),median:quantile(.5),p90:quantile(.9),p99:quantile(.99),longest:quantile(.999999),
  mounted,peak,remaining:live,remainingContacts:field.counts['street art']||0,
  details:summaries.sort((a,b)=>b.max-a.max)
}));
