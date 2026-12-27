// Exercise the live facade builder on the game map. No browser, world
// modifications, source extraction, downloads or stored test fixtures.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {expandCity,omitBridgeTowers} from '../../src/island/world.js';
import {friezeClearance,rowLevels} from '../../src/island/row-levels.js';
import {frontSeat} from '../../src/island/front-steps.js';
import {isRowHome} from '../../src/island/porches.js';
import {walkFree} from '../../src/midtown/walkways.js';
import {BlockBatch} from '../../src/midtown/blocks-geometry.js';
import {frontages} from '../../src/midtown/blocks-fronts.js';

const load=name=>JSON.parse(readFileSync('public/'+name+'.json','utf8'));
const map=load('city'),core=map.buildings;
const city=expandCity(map,load('island/island'),load('island/shops'),load('island/banks'));
omitBridgeTowers(city);
const homes=city.buildings.filter(isRowHome);
assert(homes.length>2000);
assert(!core.some(isRowHome));
assert(!homes.some(b=>b.gameShop||b.civic||b.ts||b.cr||!b.home));
const upper={minHeadroom:Infinity,homes:0,levels:0};
for(const b of homes){
  const top=b.h-(b.r||0),{count,pitch}=rowLevels(top,4.3,b.st?3:3.3);
  assert.ok(!(b.r&&b.o?.length),'the far shell and upper trim must agree on the roof');
  assert.ok(count>0);
  const gap=top-4.3-pitch*(count-(b.st?.22:.20));
  assert.ok(gap-.183>friezeClearance,'clear the entire window head');
  upper.minHeadroom=Math.min(upper.minHeadroom,gap);
  upper.homes++;upper.levels+=count;
}
const c=new Colliders(city.buildings);
c.venues=city.island.grid;
const g=new BlockBatch(),field=c.contacts=new SolidField(),tiles=new Set(),edges=new Map();
const tile=x=>Math.floor(x/58),key=(i,j)=>i*2048+j;
for(const house of homes){
  const p=house.p;
  let x=Infinity,X=-Infinity,z=Infinity,Z=-Infinity;
  for(let i=0;i<p.length;i+=2){
    x=Math.min(x,p[i]);X=Math.max(X,p[i]);z=Math.min(z,p[i+1]);Z=Math.max(Z,p[i+1]);
  }
  for(let i=tile(x);i<=tile(X);i++)for(let j=tile(z);j<=tile(Z);j++)tiles.add(key(i,j));
}
for(const r of city.roads){
  if(r.k!==0||r.c>2||r.w<4.25||r.y?.some(v=>v>.3))continue;
  const p=r.p;
  for(let i=0;i<p.length-2;i+=2){
    const x=p[i],z=p[i+1],X=p[i+2],Z=p[i+3],len=Math.hypot(X-x,Z-z);
    if(len<.12)continue;
    const edge={x,z,ux:(X-x)/len,uz:(Z-z)/len,len,half:r.w/2,name:r.n};
    for(let a=tile(Math.min(x,X)-30);a<=tile(Math.max(x,X)+30);a++)
      for(let b=tile(Math.min(z,Z)-30);b<=tile(Math.max(z,Z)+30);b++){
        const id=key(a,b);if(!tiles.has(id))continue;
        if(!edges.has(id))edges.set(id,[]);
        edges.get(id).push(edge);
      }
  }
}
let total=0,perry=0,tri=0,stepClearance=Infinity,checks=0;
const counts={},errors=[];
let seats=0,freeWidth=Infinity,flags=0,wide=0,deep=0,eight=0;
const bad=(type,r)=>{if(errors.length<12)errors.push([type,...r]);};
const current={visible:true};
const neighbourhood=new SolidField();
const ux=Math.sin(1.3811),uz=-Math.cos(1.3811);
function perryZone(x,z,margin=0){
  const X=x+1842.85,Z=z-2359.45;
  const u=X*ux+Z*uz,d=Z*ux-X*uz;
  return u>-364-margin&&u<432+margin&&Math.abs(d)<11+margin;
}
// Match the 3 × 3 clearance lookup in the streaming renderer, including
// trees just over a tile boundary.
let treads=0,tight=0,worst=Infinity,sconces=0,frames=0,heads=0,under=Infinity;
const nearPerry=[],hoods=[];
let grates=0,glazing=0,entries=0;
const flights=new Set();
const trees=new Map();
for(let i=0;i<city.trees.length;i+=3){
  const x=city.trees[i],z=city.trees[i+1];
  if(!(city.trees[i+2]>0))continue;
  const id=key(tile(x),tile(z));
  if(!trees.has(id))trees.set(id,[]);
  trees.get(id).push([x,z]);
}
for(const [id,roads] of edges){
  const i=Math.round(id/2048),x0=i*58,z0=(id-i*2048)*58;
  function street(x,z,nx,nz){
    let best=18,r=null;
    for(const s of roads){
      const t=Math.max(0,Math.min(s.len,(x-s.x)*s.ux+(z-s.z)*s.uz));
      const dx=s.x+s.ux*t-x,dz=s.z+s.uz*t-z,d=Math.hypot(dx,dz);
      if(d-s.half>=best||(nx!==undefined&&dx*nx+dz*nz<d*.69))continue;
      best=d-s.half;r=s;
    }
    return r?{...r,gap:best}:null;
  }
  const P=(u,d)=>[g.x+u*g.a-d*g.b,g.z+u*g.b+d*g.a];
  const solids=[],streetTrees=[];
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const cell=trees.get(id+key(a,b));
    if(cell)streetTrees.push(...cell);
  }
  const B={g,street,streetTrees,colliders:c,stats:{shops:0,buildings:0,escapes:0,planters:0,rails:0,porches:0},
    inside:(x,z)=>x>=x0&&x<x0+58&&z>=z0&&z<z0+58,
    terrace(site){
      const {x,y,z}=site;
      if(y<4||!Number.isFinite(x+y+z+site.angle))bad('balcony',[x,z]);
    },
    frontSteps(door,run,n,w,s,name){
      const a=frontSeat(g,door,run,n,w,s,name);
      if(!a){
        if(n>=3&&w>1.66){
          const step={};
          flights.add(step);
          return {slot:current,step};
        }
        return;
      }
      seats++;freeWidth=Math.min(freeWidth,a.free);
      const u=(a.x-g.x)*g.a+(a.z-g.z)*g.b;
      const d=(a.z-g.z)*g.a-(a.x-g.x)*g.b;
      if(Math.abs(u-door)+.438>w*.5-.121||d+.159+.44>=run||Math.abs(d-run+.63)>.0001)
        bad('reader',[a.x,a.z]);
    },
    clear(u,d,r,y,Y){
      const [x,z]=P(u,d);
      if(y<2&&street(x,z)?.gap<r-.02)return false;
      return !c.hitPoint(x,z,y+.02,Y)&&!field.hit(x,z,y+.03,Y,r);
    },
    solid(name,u,y,d,w,h,depth){
      if(name==='door hood'){
        heads++;
        const [x,z]=P(u,d);
        const height=y-Math.round((y-2.368)/.171)*.171;
        under=Math.min(under,height);
        if(height<2.36||d+depth*.5>1.36||Math.abs(d-depth*.5)>.001||y+h>4.07)
          bad('canopy clearance',[x,z]);
        if(street(x,z)?.name==='Perry Street')hoods.push({x,z,y,w,d,h,yaw:-Math.atan2(g.b,g.a)});
      }
      if(!['door hood','brownstone plinth','stoop handrail','stoop tread','parlour bay','garden room','areaway','parlour ironwork','flower box','window garden'].includes(name))return;
      const [x,z]=P(u,d),yaw=-Math.atan2(g.b,g.a);
      solids.push([name,x,y,z,w,h,depth,yaw,current]);
      counts[name]=(counts[name]||0)+1;
      if(name==='brownstone plinth'&&street(x,z)?.name==='Perry Street')perry++;
      if(name==='brownstone plinth')return;
      if(name==='stoop tread'&&w>2){
        if(h<.2)wide++;
        if(depth>1)deep++;
        if(h>1.3)eight++;
      }
      if(name==='stoop tread'&&h<.2){
        treads++;
        const normal=d+depth/2,at=P(u,normal);
        // Include trees belonging to a neighbouring streaming cell. Any
        // street tree might have the square bed, so bound that too.
        for(const [tx,tz] of streetTrees){
          if((tx-at[0])**2+(tz-at[1])**2>15)continue;
          const road=street(tx,tz);
          const support=road?.ux==null?1:.706*(Math.abs(road.ux*g.a+road.uz*g.b)+
            Math.abs(road.ux*g.b-road.uz*g.a));
          const side=Math.abs((tx-g.x)*g.a+(tz-g.z)*g.b-u);
          const gap=(tz-g.z)*g.a-(tx-g.x)*g.b-normal-support;
          if(side>w*.5+support||(tz-g.z)*g.a-(tx-g.x)*g.b<-.1)continue;
          worst=Math.min(worst,gap);
          if(gap<.80)tight++;
          if(road?.name==='Perry Street'&&gap<.98)nearPerry.push({at,tx,tz,gap,side});
        }
      }
      const n=Math.ceil(w/.3);
      for(let k=0;k<=n;k++){
        const [X,Z]=P(u+w*(k/n-.5),d+depth*.5),road=street(X,Z);
        checks++;
        const gap=road?.gap??Infinity;
        if(name==='stoop tread'||name==='parlour bay'||name==='garden room')stepClearance=Math.min(stepClearance,gap);
        if(gap<1.22)bad('curb',[name,X,Z,gap,road?.name]);
        if(city.island.grid.reserved(X,Z,.15))bad('entrance',[name,X,Z]);
      }
    }
  };
  g.reset();
  // Ignore unrelated shops and high-rises in this geometry test. The
  // collision checks still use *all* the underlying building footprints.
  const near={_cell:(x,z)=>c._cell(x,z)?.filter(id=>isRowHome(city.buildings[id])),
    hitPoint:c.hitPoint.bind(c)};
  frontages(B,city,near,x0,z0,58,[]);
  for(const step of flights){
    const door=step.entry;
    if(!door)continue;
    entries++;
    if(door.reveal+8>door.first||door.end>g.count||
       g.attrib[3*(door.reveal+4)+2]!==19)bad('hinged leaf',[door.x,door.z]);
  }
  flights.clear();
  total+=B.stats.porches;
  tri+=g.count/2;
  for(let i=0;i<g.count;i+=4){
    const id=g.attrib[i*3+2];
    if(id===240)sconces++;
    if(id===241)grates++;
    if(id===255)glazing++;
    if(id===238)frames++;
  }
  for(let i=0;i<g.count;i+=4)if(g.attrib[i*3+2]===250){
    flags++;
    for(let n=i;n<i+4;n++)assert.equal(g.n[n*3+1],127,'stone tread winding');
  }
  if(!g.p.subarray(0,g.count*3).every(Number.isFinite))bad('nonfinite',[x0,z0]);
  for(const part of solids){
    const s=field.box(...part);
    if(!field.hit(s.x,s.z,s.y0,s.y1,.01))bad('collision',[s.x,s.z,s.name]);
    if(perryZone(s.x,s.z,8))neighbourhood.box(...part);
    field.remove(s);
  }
}
// Follow the mapped sidewalks around Perry. Compare to the bare city
// shell and use the pedestrian solver's actual lateral offsets.
const route={contacts:neighbourhood,hitPoint:c.hitPoint.bind(c)};
let sidewalk=0,detours=0,stalls=0;
for(const r of city.roads){
  if((r.k!==1&&r.k!==2)||r.y?.some(y=>y>.3))continue;
  const p=r.p;
  for(let i=0;i<p.length-2;i+=2){
    const x=p[i],z=p[i+1],X=p[i+2],Z=p[i+3];
    const len=Math.hypot(X-x,Z-z);
    if(len<.3||!perryZone(x,z,len))continue;
    const dx=(X-x)/len,dz=(Z-z)/len;
    if(Math.abs(dx*ux+dz*uz)<.875)continue;
    for(let d=0;d<=len;d+=.3){
      const a=x+dx*d,b=z+dz*d;
      if(!perryZone(a,b))continue;
      const free=(w,o)=>[0,.47,.94].every(t=>walkFree(w,a-dz*o+dx*t,0,b+dx*o+dz*t));
      if(!free(c,0))continue;
      sidewalk++;
      if(free(route,0))continue;
      detours++;
      if(![.36,.67,.98,1.29,1.6].some(o=>free(route,o)||free(route,-o))){
        stalls++;
        bad('sidewalk',[a,b]);
      }
    }
  }
}
console.log(JSON.stringify({upper,treads,wide,deep,eight,tight,worst,entries,grates,glazing,nearPerry,heads,hoods,under,sconces,frames,sidewalk,detours,stalls,homes:homes.length,total,perry,counts,flags,checks,stepClearance,seats,freeWidth,trianglesPerFacade:Math.round(tri/total),errors},null,2));
assert.equal(tight,0);assert(worst>.80);
assert.equal(flags,counts['stoop tread']);
assert.equal(total,counts['brownstone plinth']);
assert(perry>=15);
assert(wide>9000&&deep>3000&&eight>3000);
assert(entries>100&&grates>100&&glazing>100);
assert(counts['parlour ironwork']>500);
assert(counts['parlour bay']>800);
assert(counts['garden room']>1000);
assert(stepClearance>=1.75);
assert(seats>480&&freeWidth>=.737);
assert.equal(errors.length,0);
assert.equal(field.grid.size,0);
