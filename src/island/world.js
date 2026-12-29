import {filterIconBuilding,clearIconApproaches} from './icons-sites.js';
import {prepareTerraces} from './terraces.js';
import {grove} from './horizon/river-park.js';
import {prepareTradeCenter} from './trade-plans.js';
import {matineeStreet} from '../matinee/path.js';
import {prepareParkDrives} from './park-drives.js';
import {preparePorches} from './porches.js';
import {ELM} from '../matinee/plans.js';
import {clearValley} from '../valley/alignment.js';
import {roadEdge} from './kerbs.js';
import {readPrints} from './journal.js';
import {PlaceGrid,districtAt,shopKinds} from './boroughs.js';

// Pyosmium area ids, not entrance ids. The first island export did not
// keep location=underground on these subway polygons. Exclude only the
// old fallback solids, after resolving shop hosts against the source order.
// Street-level entrances and adjacent surface buildings are independent.
const belowStreet=new Set([
  1625328218, // 168th Street
  1625382142, // Delancey Street–Essex Street
  1625855778, // Chambers Street–World Trade Center–Park Place–Cortlandt Street
  1625918324  // 9th Street
]);
const buried=b=>b.civic&&belowStreet.has(b.osm)&&b.h===9.5+b.osm%19;

// Save keys use coordinates, never the transient position in a map result.
const stems='Field Tide Finch Night Hart Hazel Cedar Birch Blue Olive Maple Green Gold Anchor Pine Metro Pearl Mill Fox Sunset Union High Rose Oak Light Ivy River Brick Echo East Finch Tulip Steel Fire Mint Muse Fleet Dune Owl Ferry Iris Stone Red City Reed Crane Hyde Tide Pine Lucky Penny Brook Ruby Ember Park Garden Harbor Dawn Lake Finch Juno Aspen Wren North South Cloud Moss Daisy Cove Pearl Jet Lake Wind Elm Finch Pearl Key Star Lantern Copper Willow Sunday Birchwood Mercer Waverly Bowery Franklin Murray Prince Liberty Manor Beacon Broad Foundry Alpine Orchard Hawthorn Walker Grove Baxter Lenox Rosewood Magnolia Perry Delancey Crosby Bond Clifton Wicker Goldleaf Fountain Sparrow Greenway Summer Bleecker Essex Canal Sidecar Thompson Garden Harrison Ellis Varick Pearl Linden Spring Astor Hudson Ginkgo Hudson Perry Granite Mulberry Lafayette Sullivan Canal Hudson'.split(' ');
const ends='House Stop Co Studio Room Store Point Bay Hill Way Yard Corner Works Lane Club Hall Dock Box Gate Row Shop Bench Square Bell Mill Loop Alley Loft Garden Line Post Door Tree Depot Spot Market Moon Arc Finch Board Pier Station Court Loft Side Annex Parlour Standard Doors Supply Depot Market Square Street Paper Loft Hall Room District Signs Castle Square Exchange Crossing Fish Place Studio Collective Society Goods Loft Park Springs Works Circle Bridge Lane Rooms Point Studio Yard Edition Table Market Corner Loft Company Workshop Mill Corner Society Square Terrace Lodge Bridge Street Arts Spot'.split(' ');
function venueName(seed,used){
  let n=seed;
  for(let j=0;j<64;j++){
    const a=stems[n%stems.length],b=ends[Math.floor(n/stems.length)%ends.length];
    const suffix=stems[Math.floor(n/373)%stems.length];
    const name=(n%3===0&&a!==suffix)?a+' & '+suffix:a+' '+b;
    if(a!==b&&name.length<=18&&!used.has(name)){used.add(name);return name;}
    n=(Math.imul(n,1664525)+1013904223)>>>0;
  }
  for(const a of stems)for(const b of ends){
    const name=a+' '+b;
    if(a!==b&&name.length<=18&&!used.has(name)){used.add(name);return name;}
  }
  throw new Error('No unique storefront names left');
}

export function venue(row,used=new Set()){
  const [host,x,z,nx,nz,kind,seed,street]=row;
  const id='i'+seed.toString(36);
  // Reserve the old generated slot too, so other names stay deterministic.
  const original=venueName(seed,used);
  const name=id===ELM&&kind==='theatre'?'Elm Theatre':original;
  if(name!==original)used.add(name);
  // Local +Z is the pavement. Yaw on a shop rotates its +Z towards +X.
  const yaw=Math.atan2(nx,nz);
  const along=(u,d)=>({x:x+u*nz+d*nx,z:z-u*nx+d*nz,y:0,yaw:-yaw});
  const u=(X,Z)=>(X-x)*nz-(Z-z)*nx;
  const d=(X,Z)=>(X-x)*nx+(Z-z)*nz;
  const district=districtAt(x,z);
  const site={
    id,host,name,n:name+' · '+shopKinds[kind][1],zh:name+' · '+shopKinds[kind][0],
    kind,seed,street,x,z,nx,nz,y:0,yaw,district,enterable:true,u,d,along,
    door:{x,y:0,z,yaw,width:7.2,height:4.2,depth:6},counter:along(0,-3.37),spawn:along(0,2.72),
    face:null,room:null,
    matches:(a,b,c,f)=>Math.abs(a+c-2*x)<.01&&Math.abs(b+f-2*z)<.01,
    contains:p=>p.y<3.99&&p.y>0&&Math.abs(u(p.x,p.z))<3.59&&d(p.x,p.z)<.18&&d(p.x,p.z)>-6.02,
    atCounter:p=>p.y<3.8&&Math.abs(u(p.x,p.z))<2.45&&d(p.x,p.z)<-2.1&&d(p.x,p.z)>-5.98,
    open(X,Z){
      const b=d(X,Z),a=Math.abs(u(X,Z));
      if(!site.room||a>3.469||b>0.018||b< -5.855)return false;
      return b<-.172||a<1.06*site.room.userData.openAmount;
    },
  };
  return site;
}

export function omitBridgeTowers(city){
  // The map gives the Queensboro Bridge's two towers as thin slabs 110 m high standing across the roadway. Put
  // up as buildings they are two office blocks astride the bridge, which has its own towers (bridges.js): left out.
  city.mapped ??= city.buildings.length;
  let earlier=0;
  city.buildings = city.buildings.filter((b,i) => {
    if (b.h < 100 || b.p.length !== 8) return true;
    const dx = (b.p[0] + b.p[4]) / 2 - 2091, dz = (b.p[1] + b.p[5]) / 2 + 280, along = dx * 0.875 + dz * 0.485, off = Math.abs(dz * 0.875 - dx * 0.485);
    if(!(along > -20 && along < 600 && off < 20))return true;
    if(i<city.island?.frontShift)earlier++;
    return false;
  });
  if(earlier)city.island.frontShift-=earlier;
}

export function expandCity(city,extra,rows,banks,printRows=[]){
  for(const [n,tag] of extra.lanes)if(city.roads[n])city.roads[n].bk=tag;
  const combined=city.buildings.concat(extra.buildings);
  const used=new Set();
  const shops=rows.map(row=>{
    const s=venue(row,used);
    const b=combined[s.host];
    if(!b||b.gameShop||buried(b)||filterIconBuilding(b))throw new Error('Store map mismatch '+s.id);
    Object.defineProperty(b,'gameShop',{value:s});
    return s;
  });
  city.mapped=combined.length;
  // Preserve the display seeds on every street beyond the retired Pine
  // Street slab. Room and photo ids use the original array independently.
  let frontShift=Infinity,kept=0;
  city.buildings=combined.filter(b=>{
    if(b.osm===218675660)frontShift=kept;
    if(filterIconBuilding(b)||buried(b))return false;
    kept++;return true;
  });
  city.roads=city.roads.concat(extra.roads);
  prepareParkDrives(city.roads);
  matineeStreet(city.roads);
  const grid=new PlaceGrid(shops);
  const trees=city.trees.concat(extra.trees,grove),edge=roadEdge(city.roads);
  // Remove precisely the obstructing trees. Preserve the original Midtown
  // tree indices (also used by Christmas lights and screenshot controls).
  for(let i=0;i<trees.length;i+=3)if(grid.reserved(trees[i],trees[i+1],.48)||edge(trees[i],trees[i+1],0,true)<.29)trees[i+2]=0;
  city.trees=clearValley(clearIconApproaches(trees));
  city.areas=city.areas.filter(a=>{
    if(a.k!=='water')return true;
    let x=Infinity,X=-Infinity,z=Infinity,Z=-Infinity;
    for(let i=0;i<a.p.length;i+=2){
      x=Math.min(x,a.p[i]);X=Math.max(X,a.p[i]);
      z=Math.min(z,a.p[i+1]);Z=Math.max(Z,a.p[i+1]);
    }
    return X-x<400&&Z-z<400;
  }).concat(extra.areas);
  city.places=city.places.concat(extra.places);
  city.meta.name='Manhattan';
  city.meta.bounds=extra.bounds;
  const trade=prepareTradeCenter(city.buildings);
  city.island={frontShift,grid,shops,banks,trade,shore:extra.shore,prints:readPrints(printRows)};
  preparePorches(city,edge);
  city.island.terraces=prepareTerraces(city.buildings);
  return city;
}

// Stream the extension in parallel with the classic city. If a host or
// cached copy lacks a shard, leave the original Midtown game playable.
import {readGrid} from './read-grid.js';

export async function loadCity(base,extend=true){
  const paths=typeof __GAME_ISLAND__==='undefined'?null:__GAME_ISLAND__;
  // A Response stream has a single consumer. Take the initial requests
  // once, and leave subsequent loads and other base paths independent.
  const early=globalThis.__manhattanGrids;
  delete globalThis.__manhattanGrids;
  async function load(file){
    const part=paths?.[file];
    if(part&&typeof DecompressionStream==='function'){
      try{
        const url=base+part;
        const packed=await (early?.get(url)??early?.files?.grid(url)??fetch(url));
        if(packed?.ok&&packed.body){
          const stream=packed.body.pipeThrough(new DecompressionStream('gzip'));
          const response=new Response(stream);
          if(file==='city'||file==='island/island')return readGrid(await response.arrayBuffer());
          return await response.json();
        }
      }catch{/* Fallback to the open JSON on older browsers or interrupted transfers. */}
    }
    const res=await fetch(base+file+'.json');
    if(!res.ok)throw new Error(file+'.json: HTTP '+res.status);
    return res.json();
  }
  const [city,expansion]=await Promise.all([load('city'),extend?
    Promise.all([...['island/island','island/shops','island/banks'].map(load),load('island/prints').catch(()=>[])]).catch(err=>{
      console.warn('Island download failed. Opening the Midtown edition.',err);return null;
    }):null]);
  if(!expansion)return city;
  return expandCity(city,...expansion);
}

// Index shoreline segments in latitude strips. A low ride may cross on
// an actual pier/footbridge or street deck, but cannot ride over a river.
export function waterfront(city){
  const bands=new Map(),mask=new Map();
  function index(target,key,item){
    if(!target.has(key))target.set(key,[]);
    target.get(key).push(item);
  }
  function shape(p,type){
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const x=p[i],z=p[i+1],X=p[j],Z=p[j+1];
      if(z===Z)continue;
      const seg={x,z,Z,k:(X-x)/(Z-z),type};
      for(let k=Math.floor(Math.min(z,Z)/24);k<=Math.floor(Math.max(z,Z)/24);k++)index(bands,k,seg);
    }
  }
  shape(city.island.shore,0);
  // Masks are indexed per polygon so overlaps stay wet/dry respectively.
  let n=0;
  for(const a of city.areas){
    if(a.k==='water'&&!a.coast||a.k==='pier'){
      const id=++n*(a.k==='pier'?-1:1);
      shape(a.p,id);
      if(a.o)for(const ring of a.o)shape(ring,id);
    }
  }
  // The entire road network stays in the city. A wet probe needs only
  // the local segments, so keep a road reference and its end vertex.
  function deck(road,end){
    const p=road.p,x=p[end-2],z=p[end-1],X=p[end],Z=p[end+1],w=road.w*.5+.08;
    const dx=X-x,dz=Z-z;
    if(!(dx*dx+dz*dz))return;
    for(let i=Math.floor((Math.min(x,X)-w)/48);i<=Math.floor((Math.max(x,X)+w)/48);i++)
      for(let j=Math.floor((Math.min(z,Z)-w)/48);j<=Math.floor((Math.max(z,Z)+w)/48);j++){
        const key=i*1024+j;
        let list=mask.get(key);
        if(!list)mask.set(key,list=[]);
        list.push(road,end);
      }
  }
  for(const r of city.roads)for(let i=2;i<r.p.length;i+=2)deck(r,i);
  const odd=new Set();
  return function water(x,z){
    odd.clear();
    const row=bands.get(Math.floor(z/24));
    if(row)for(const a of row){
      if((a.z>z)!==(a.Z>z)&&x<a.x+(z-a.z)*a.k){
        if(!odd.delete(a.type))odd.add(a.type);
      }
    }
    if(odd.size===1&&odd.has(0))return false;
    for(const id of odd)if(id<0)return false;
    const ways=mask.get(Math.floor(x/48)*1024+Math.floor(z/48));
    if(ways)for(let j=0;j<ways.length;j+=2){
      const road=ways[j],i=ways[j+1],p=road.p,w=road.w*.5+.08;
      const a=x-p[i-2],b=z-p[i-1],dx=p[i]-p[i-2],dz=p[i+1]-p[i-1];
      const t=Math.max(0,Math.min(1,(a*dx+b*dz)/(dx*dx+dz*dz)));
      if((a-t*dx)**2+(b-t*dz)**2<=w*w)return false;
    }
    return true;
  };
}
