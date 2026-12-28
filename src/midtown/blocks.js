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
import {span,cell,code,gap,stats,siteGrid,nearest,context} from './block-sites.js';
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
const reach=76;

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
