// Small, reversible near-field additions. The map, roofs, lamps and quest
// anchors still belong to their original systems, including after a jump.
import {env} from '../shaders.js';
import {useWallScans} from '../island/masonry.js';
import {roadEdge} from '../island/kerbs.js';
import {wireBin} from '../island/wire-bin.js';
import {boxwood} from '../island/boxwood.js';
import {detailLayer} from '../island/afternoon.js';
import {BlockBatch} from './blocks-geometry.js';
import {displayAtlas} from './blocks-atlas.js';
import {blockMaterial} from './blocks-material.js';
import {frontages,districtPlates,reserved} from './blocks-fronts.js';
import {stands} from '../island/cycle-stands.js';
import {frontSeat} from '../island/front-steps.js';
import {callSheet} from '../neighbours/places.js';
import {sidewalk,rooftop} from './blocks-fittings.js';
import {tile,wallMaps} from './finishes.js';
import {kerbTrim} from '../island/kerb-craft.js';
import {stackFinish} from './chimney.js';
import paving from './maps/tarmac.webp';
import {soilMap} from '../island/soil.js';
import {extraScans} from '../island/weathering.js';
import uTurf from './maps/turf.webp';
import uRepair from './maps/repairs.webp';
import uFinish from './maps/patina.webp';
import uPlane from './maps/platanus.webp';

import {roofSupports} from './blocks-support.js';
import {stackClearance} from './blocks-stacks.js';
const span=58,reach=76;
const cell=v=>Math.floor(v/span);
const code=(a,b)=>a*65536+b;
const gap=(v,j)=>Math.max(j*span-v,0,v-(j+1)*span);
const stats=()=>({shops:0,halls:0,signs:0,cabinets:0,balconies:0,porches:0,parlours:0,oriels:0,returns:0,hoods:0,archedParlours:0,archedSashes:0,buildings:0,escapes:0,rails:0,planters:0,bollards:0,stands:0,locked:0,canopies:0,cloth:0,baskets:0,covers:0,grates:0,guards:0,lofts:0,units:0,tanks:0,copings:0});

function siteGrid(city){
  const cells=new Map();
  const get=(i,j)=>{
    const key=code(i,j);
    if(!cells.has(key))cells.set(key,{roads:[],trees:[]});
    return cells.get(key);
  };
  for(const r of city.roads){
    if(r.k!==0||r.c>2||r.w<4.25||r.y?.some(h=>h>.3))continue;
    const p=r.p;
    for(let n=0;n+3<p.length;n+=2){
      const x=p[n],z=p[n+1],X=p[n+2],Z=p[n+3],length=Math.hypot(X-x,Z-z);
      if(length<.12)continue;
      const s={x,z,length,ux:(X-x)/length,uz:(Z-z)/length,half:r.w*.5,name:r.n,named:!!r.n};
      for(let i=cell(Math.min(x,X)-30);i<=cell(Math.max(x,X)+30);i++)
        for(let j=cell(Math.min(z,Z)-30);j<=cell(Math.max(z,Z)+30);j++)get(i,j).roads.push(s);
    }
  }
  for(let n=0;n<city.trees.length;n+=3){
    if(!(city.trees[n+2]>0))continue;
    const x=city.trees[n],z=city.trees[n+1];
    cells.get(code(cell(x),cell(z)))?.trees.push([x,z]);
  }
  return cells;
}

function nearest(roads,x,z,nx,nz){
  let found,best=18;
  for(const s of roads){
    const t=Math.max(0,Math.min(s.length,(x-s.x)*s.ux+(z-s.z)*s.uz));
    const dx=s.x+t*s.ux-x,dz=s.z+t*s.uz-z,d=Math.sqrt(dx*dx+dz*dz);
    if(d-s.half>=best||(nx!==undefined&&nx*dx+nz*dz<d*.69))continue;
    found=s;best=d-s.half;
  }
  if(found)return {ux:found.ux,uz:found.uz,name:found.name,gap:best};
}

// Make trim and interactions from the same local dimensions. Delay insertion
// until each tile has been laid out, so its own storefronts never reject their
// sill planters. SolidField ignores the owner when the tile is hidden.
function context(g,colliders,slot,x0,z0,roads){
  const field=colliders.contacts,parts=[];
  return {
    g,stats:slot.stats,colliders,
    street:(x,z,nx,nz)=>nearest(roads,x,z,nx,nz),
    terrace(site){
      (slot.balconies??=[]).push({...site,owner:slot.owner});
    },
    frontSteps(door,run,n,w,seed,street){
      const seat=frontSeat(g,door,run,n,w,seed,street);
      if(seat)(slot.seats??=[]).push({...seat,owner:slot.owner});
      // A newspaper rests lengthwise on the first 267 mm tread. Never
      // choose the front steps reserved for a resident or their belongings.
      else if(n>=3&&w>1.66){
        const d=run-.134;
        const step={x:g.x+g.a*door-g.b*d,z:g.z+g.b*door+g.a*d,
          y:.171,angle:-Math.atan2(g.b,g.a),owner:slot.owner};
        (slot.landings??=[]).push(step);
        return {slot,step};
      }
    },
    inside:(x,z)=>x>=x0&&x<x0+span&&z>=z0&&z<z0+span,
    clear(u,d,r,y,Y){
      const x=g.x+g.a*u-g.b*d,z=g.z+g.b*u+g.a*d;
      if(y<2&&nearest(roads,x,z)?.gap<r-.02)return false;
      if(y>2&&colliders.hitPoint(x,z,y,Y))return false;
      return !colliders.hitPoint(x,z,y+.02,Y)&&!field?.hit(x,z,y+.03,Y,r);
    },
    pending(x,z,r){
      for(const p of parts){
        if(p.y>2.12||p.y+p.h<.03)continue;
        const X=x-p.x,Z=z-p.z;
        if(p.depth===undefined){
          if(X*X+Z*Z<(r+p.w)**2)return true;
          continue;
        }
        if(X*X+Z*Z>(p.w+p.depth+r)**2)continue;
        const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
        if(Math.abs(X*c-Z*s)<p.w*.5+r&&Math.abs(X*s+Z*c)<p.depth*.5+r)return true;
      }
      return false;
    },
    solid(name,u,y,d,w,h,depth){
      const x=g.x+g.a*u-g.b*d,z=g.z+g.b*u+g.a*d;
      parts.push({name,x,y,z,w,h,depth,yaw:-Math.atan2(g.b,g.a)});
    },
    install(){
      if(!field)return;
      for(const p of parts){
        const {name,x,y,z,w,h,depth,yaw}=p;
        slot.solids.push(depth===undefined?field.post(name,x,y,z,w,h,slot.owner):
          field.box(name,x,y,z,w,h,depth,yaw,slot.owner));
      }
    }
  };
}

function additionalChimneys(xmas){
  const targets=xmas?.gifts?.targets||[];
  let pending,finish;
  const skins=new Map();
  return (eye,on)=>{
    for(const t of targets){
      const special=Math.abs(t.x-644.26)<.4&&Math.abs(t.z+298.29)<.4&&Math.abs(t.top-190)<.25;
      const dist=eye.distanceTo(t.group.position);
      const active=on&&!special&&t.group.visible&&dist<110;
      const old=skins.get(t);
      if(active&&!pending)pending=wallMaps().then(m=>{finish=stackFinish(t.body.material,m);})
        .catch(e=>console.warn('Rooftop finish',e));
      if(active&&finish){
        if(!old&&t.body.material!==finish)skins.set(t,t.body.material);
        t.body.material=finish;
      }else if(old){
        if(t.body.material===finish)t.body.material=old;
        skins.delete(t);
      }
      if(special||!t.group.visible||t.unscaledLevel===undefined)continue;
      const near=active?Math.max(0,Math.min(1,(89-dist)/66)):0;
      const soft=(t.live?1:.67)*near*near*(3-2*near);
      t.light.material.uniforms.uSoftBase.value=soft;
      t.light.material.uniforms.uLevel.value=t.unscaledLevel*(1-.845*soft);
      t.glow.material.uniforms.uPower.value=t.unscaledFlare*(1-.725*soft);
    }
    // Set by the nearest draw, not the role of a possibly reused target.
    if(finish&&skins.size){
      let closest=Infinity;
      for(const t of skins.keys()){
        const d=eye.distanceToSquared(t.group.position);
        if(d<closest){closest=d;finish.uniforms.site.value.set(t.x,t.top+6.5,t.z);}
      }
    }
    return skins.size;
  };
}

export function cityBlocks({scene,city,player,study,street,xmas,peds,trees}){
  const soil=soilMap(trees,env);
  const ageStreet=extraScans(tile,{uFinish,uRepair,uTurf,uPlane});
  const {colliders}=player,field=colliders.contacts;
  const equipment=scene.children.filter(o=>o.userData.plantType);
  const targets=xmas?.gifts?.targets||[];
  const supports=roofSupports(scene,colliders,city);
  const clearance=stackClearance(equipment,targets);
  const stages=city.island?callSheet():[];
  const tiles=new Map(),g=new BlockBatch(),chimneys=additionalChimneys(xmas);
  let sites,mat,nameplate,enabled=true,loaded=false,active=false,queue=[],last={x:Infinity,z:0,y:0};
  let targetCount=0,pavingSettled=false;
  function initialize(){
    sites=siteGrid(city);
    if(city.island)nameplate=districtPlates(city,colliders,span,(i,j)=>{
      const site=sites.get(code(i,j));
      if(!site?.roads.length)return;
      return {street:(...args)=>nearest(site.roads,...args)};
    });
    mat=blockMaterial(displayAtlas());
    wallMaps().then(useWallScans).catch(e=>console.warn('Facade scans',e));
    tile(paving).then(t=>{env.uPaving.value=t.value;loaded=true;})
      .catch(e=>console.warn('Street paving',e))
      .finally(()=>{pavingSettled=true;});
  }
  function build({id,i,j,k}){
    const x=i*span,z=j*span;
    const slot={stats:stats(),owner:{visible:true},solids:[],mesh:null,i,j,k};
    tiles.set(id,slot);
    g.reset();
    if(k===-1){
      const site=sites.get(code(i,j));
      if(!site?.roads.length)return;
      const B=context(g,colliders,slot,x,z,site.roads);
      // A frontage can cross the tile border. Look in the adjoining
      // tree cells too, without changing the tree-well ownership.
      B.streetTrees=[];
      for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        const trees=sites.get(code(a,b))?.trees;
        if(trees)B.streetTrees.push(...trees);
      }
      const pots=[];
      const awnings=street?.near(x+span/2,z+span/2,66,pots).filter(o=>o.kind==='awning')||[];
      B.nameplate=nameplate;
      frontages(B,city,colliders,x,z,span,awnings);
      const edge=city.island?roadEdge(city.roads):null;
      sidewalk(B,site.roads,site.trees,edge);
      stands(B,site.roads,site.trees,edge,street,stages,reserved);
      for(const item of pots)if(B.inside(item.x,item.z)){
        if(item.piece==='basket'){wireBin(g,item);slot.stats.baskets++;}
        else if(item.piece==='planter'||item.piece==='pairedPlanter')boxwood(g,item);
        else kerbTrim(g,item);
      }
      B.install();
      peds?.fitStreet(slot.solids);
    }else rooftop({g,stats:slot.stats,colliders,city},equipment,x,z,k*span,span);
    slot.mesh=g.mesh(mat);
    if(slot.mesh){
      slot.mesh.name='Midtown block '+id;
      if(k===-1){
        slot.mesh.layers.enable(detailLayer);
        if(Math.hypot(gap(last.x,i),gap(last.z,j))<44)
          scene.userData.trimEpoch=(scene.userData.trimEpoch||0)+1;
      }
      scene.add(slot.mesh);
    }
  }
  function unload(id,slot){
    slot.owner.visible=false;
    for(const shape of slot.solids)field.remove?.(shape);
    if(slot.mesh){scene.remove(slot.mesh);slot.mesh.geometry.dispose();}
    tiles.delete(id);
  }
  function refresh(eye,on){
    queue=[];
    const {x,y,z}=eye;
    last={x,y,z};
    const roof=y>7;
    for(const [id,slot] of tiles){
      const {i,j,k}=slot;
      const d=Math.hypot(gap(x,i),gap(z,j),k<0?Math.max(0,y-25):gap(y,k));
      if(!on||d>93||(k>=0&&y<4))unload(id,slot);
      else if(slot.mesh)slot.mesh.visible=d<74;
    }
    if(!on)return;
    function schedule(i,j,k,d){
      const id=i+','+j+','+k;
      if(d<reach&&!tiles.has(id))queue.push({i,j,k,d:d+(k>=0?6:0),id});
    }
    for(let i=cell(x-reach);i<=cell(x+reach);i++)for(let j=cell(z-reach);j<=cell(z+reach);j++){
      const d=Math.hypot(gap(x,i),gap(z,j));
      schedule(i,j,-1,Math.hypot(d,Math.max(0,y-25)));
      if(roof)for(let k=Math.max(0,cell(y-reach));k<=cell(y+reach);k++)
        schedule(i,j,k,Math.hypot(d,gap(y,k)));
    }
    queue.sort((a,b)=>a.d-b.d);
  }
  function update(eye){
    const on=enabled&&study.enabled;
    scene.userData.trimShade=!!(on&&city.island?.grid);
    if(supports.wing)supports.wing.visible=on;
    if(clearance.sync(on)){
      supports.clear();
      if(on)for(const t of targets)if(t.group.visible)supports.fit(t);
      // An old cabinet must not outlive its base when a new round begins.
      for(const [id,slot] of tiles)if(slot.k>=0)unload(id,slot);
      last.x=Infinity;
    }
    targetCount=chimneys(eye,on);
    env.uPavingOn.value=on&&loaded?1:0;
    ageStreet(on&&pavingSettled,env.uAutumn.value,performance.now());
    soil(eye,env.uTurfOn.value>0);
    if(on!==active||Math.hypot(eye.x-last.x,eye.z-last.z,eye.y-last.y)>3.5){
      active=on;
      refresh(eye,on);
    }
    if(!on||!queue.length)return;
    if(!sites)initialize();
    // At most one non-empty tile per tick. Empty air above and between
    // rooftops should not delay the next visible piece of architecture.
    const budget=performance.now()+2;
    do{
      const item=queue.shift();
      build(item);
      if(tiles.get(item.id).mesh)break;
    }while(queue.length&&performance.now()<budget);
  }
  return {
    update,tiles,clearance,supports,
    setEnabled(v){enabled=!!v;},
    get enabled(){return enabled&&study.enabled;},
    get stats(){
      const out={...stats(),triangles:0,draws:0,remaining:queue.length,targets:targetCount,displaced:clearance.displaced.length,supports:supports.decks.length,paving:env.uPavingOn.value};
      for(const {stats:s,mesh} of tiles.values())if(mesh?.visible){
        for(const key in s)out[key]+=s[key];
        out.draws++;out.triangles+=mesh.geometry.index.count/3;
      }
      return out;
    }
  };
}
