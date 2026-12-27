// Run from project root: node tools/island/icons-check.mjs
// Explicit local probes keep a moved or rotated landmark from passing just
// because the centre of its old generic building is solid.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { Player } from '../../src/player.js';
import { Colliders } from '../../src/collide.js';
import { SolidField } from '../../src/contacts.js';
import { addIslandIcons, clearIconApproaches, filterIconBuilding, skipIconSolid, iconSites } from '../../src/island/icons.js';
import { worldPoint } from '../../src/island/icons-kit.js';

const load=f=>JSON.parse(readFileSync(f,'utf8'));
const island=load('public/island/island.json');
const city=load('public/city.json');
const buildings=city.buildings.concat(island.buildings);
assert.equal(city.buildings.filter(filterIconBuilding).length,0);
assert.equal(island.buildings.filter(filterIconBuilding).length,iconSites.length+1);
assert.equal(island.buildings.filter(b=>b.osm===571801342&&skipIconSolid(b)).length,1);
const colliders=new Colliders(buildings.filter(b=>!skipIconSolid(b)));
const contacts=colliders.contacts=new SolidField();
const scene=new Scene();
const result=addIslandIcons({scene,contacts});
scene.updateMatrixWorld(true);

// Each row is [standing approach x,z, target x,z, accessible roof x,z,height].
// Where a spire narrows to a point, use its real lower walking terrace.
const probes={
  federal:[-19,2,-8,2,0,0,19.3],
  clinton: [32,10,21,10,20,9,7.55],
  exchange:[27,10,9,10,-9,-20.8,93],
  oculus:[0,22,0,5,0,0,28.94],
  oneWorld:[0,40,0,0,20,0,417],
  arch:[7,9,7,0,1,0,22.04],
  jefferson:[18,-17,4,-17,6.42,-17.25,52],
  spiral:[-22,0,-7,0,9,-19,32],
  low:[37,3,10,3,0,0,35],
  apollo:[-9.66,36,-9.66,25,-9.66,8,18.31],
  grant:[1,19,1,0,0,0,46.9],
  beacon:[0,8,0,0,0,0,12],
  cloisters:[26,-8,8,-8,4.83,-6.43,33.4],
};
function spawn(site,a,b,y,c,d){
  const [x,z]=worldPoint(site,a,b),[tx,tz]=worldPoint(site,c,d);
  const p=new Player(new PerspectiveCamera(),colliders,{x,y,z},island.bounds);
  p.active=true;p.thirdPerson=false;
  p.yaw=Math.atan2(tx-x,z-tz);p.pitch=0;
  return p;
}
const local=(site,p)=>{
  const c=Math.cos(site.angle),s=Math.sin(site.angle);
  return [c*(p.x-site.x)+s*(p.z-site.z),c*(p.z-site.z)-s*(p.x-site.x)];
};
const round=x=>Number(x.toFixed(3));
const diagnostics=[];
function check(ok,...args){if(!ok)diagnostics.push(args.join(' '));}
const results=[];
let triangles=0, shapes=0;
for(const {site,shapes:registered,root} of result.entries){
  const id=site.id;
  const [a,b,c,d,r,s,h]=probes[id];
  const source=island.buildings.filter(b=>b.osm===site.osm);
  assert.equal(source.length,1,id+' area');
  const fp=source[0].p;
  const mean=fp.reduce((a,v,j)=>(a[j%2]+=2*v/fp.length,a),[0,0]);
  assert(Math.hypot(mean[0]-site.x,mean[1]-site.z)<45,id+' location');
  shapes+=registered.length;
  assert(registered.every(o=>o.y1>o.y0&&o.radius>0),id+' invalid collision');
  root.traverse(m=>{
    if(!m.geometry)return;
    for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite),id+' non-finite vertex');
    triangles+=m.geometry.index.count/3;
  });
  const [u,v]=worldPoint(site,c,d);
  check(contacts.hit(u,v,0,1.85,.34),id,'missing wall');
  const [x,z]=worldPoint(site,a,b);
  check(!contacts.hit(x,z,0,1.85,.34)&&!colliders.hit(x,z,.7,1.85,.35),id,'blocked start');
  const walk=spawn(site,a,b,1.7,c,d);
  walk.toggleMode();
  for(let j=0;j<45;j++)walk.update(1/60);
  check(walk.onGround&&Math.abs(walk.pos.y-1.7)<.02,id,'standing');
  walk.keys.add('KeyW');
  for(let j=0;j<135;j++)walk.update(1/30);
  check(walk.camera.position.distanceTo(walk.pos)<.001,id,'first-person camera drift');
  check(!contacts.hit(walk.pos.x,walk.pos.z,walk.pos.y-1.695,walk.pos.y+.13,.32),id,'walk penetration');
  check(Math.hypot(walk.pos.x-x,walk.pos.z-z)>.75,id,'did not advance');
  check(Math.hypot(walk.pos.x-u,walk.pos.z-v)>.8,id,'crossed wall');
  const fly=spawn(site,a,b,2.2,c,d);
  fly.keys.add('KeyW');fly.keys.add('ShiftLeft');
  let blocked=false;
  for(let j=0;j<10;j++){
    const previous=fly.pos.clone();
    fly.update(.05);
    const run=fly.pos.distanceTo(previous);
    if(run<.72&&j>=1)blocked=true;
    check(!contacts.hit(fly.pos.x,fly.pos.z,fly.pos.y-.9,fly.pos.y+.38,.39),id,'boost penetration at',j);
  }
  check(!contacts.hit(fly.pos.x,fly.pos.z,fly.pos.y-.9,fly.pos.y+.38,.39),id,'boost penetration');
  check(blocked||(fly.pos.x-u)*(x-u)+(fly.pos.z-v)*(z-v)>0,id,'boost passed through');
  const arm=contacts.camera(x,1.7,z,u,1.7,v,.22);
  check(arm>0&&arm<1,id,'camera sweep');
  const roof=spawn(site,r,s,h+7,0,0);
  roof.toggleMode();
  for(let j=0;j<60;j++)roof.update(1/30);
  const y=roof.pos.y-1.7;
  const ray=new Raycaster(new Vector3(roof.pos.x+1e-5,h+6,roof.pos.z-1e-5),new Vector3(0,-1,0));
  const surface=ray.intersectObject(root,true)[0]?.point.y;
  check(roof.onGround&&Math.abs(y-h)<.1&&Math.abs(surface-y)<.19,id,'roof',round(y),'visual',surface);
  results.push({id,wall:local(site,walk.pos).map(round).join(','),boost:local(site,fly.pos).map(round).join(','),roof:round(y),surface:round(surface||0)});
}
console.table(results);
const passage=(id,a,b,c,d)=>{
  const site=iconSites.find(s=>s.id===id);
  const p=spawn(site,a,b,1.7,c,d);
  p.toggleMode();p.keys.add('KeyW');p.keys.add('ShiftLeft');
  const frames=Math.ceil((Math.hypot(c-a,d-b)/8.5+.12)*60);
  for(let j=0;j<frames;j++)p.update(1/60);
  const [x,z]=local(site,p.pos);
  check(Math.hypot(x-c,z-d)<.95,id,'passage blocked',x,z);
};
passage('arch',0,9,0,-9);
passage('cloisters',-8.3,46,-8.3,0);
passage('clinton',29,-.72,-31,-.11);
passage('low',0,32,0,26.6);
// Wall St footpaths run up the ceremonial steps in the OSM data.
// Exercise a full round trip at the two approaches and both central
// aisles. Test the actual walking solver, including low frame rates.
const hall=iconSites.find(s=>s.id==='federal');
for(const side of [-1,1])for(const aisle of [-10.91,0,10.92]){
  for(const hz of [20,24,30,60])for(const sprint of [true,false]){
    const p=spawn(hall,aisle,34*side,1.7,aisle,0);
    p.toggleMode();p.active=true;
    for(let j=0;j<hz*.3;j++)p.update(1/hz);
    if(sprint)p.keys.add('ShiftLeft');
    p.keys.add('KeyW');
    let high=0;
    for(let j=0;j<4*hz;j++){
      p.update(1/hz);
      const [u,d]=local(hall,p.pos);
      high=Math.max(high,p.pos.y-1.7);
      if(side*d<24.84)break;
    }
    const [u,d]=local(hall,p.pos);
    check(Math.abs(high-(side>0?2.772:.462))<.002&&side*d<25.1&&side*d>23&&Math.abs(u-aisle)<.46,
      'portico',side,aisle,hz,sprint,round(u),round(d),round(high));
    p.keys.delete('KeyW');p.keys.add('KeyS');
    for(let j=0;j<4*hz;j++){
      p.update(1/hz);
      if(side*local(hall,p.pos)[1]>34.2)break;
    }
    check(side*local(hall,p.pos)[1]>33.9&&Math.abs(p.pos.y-1.7)<.006,'return',side,aisle,hz,sprint);
  }
}
assert.deepEqual(clearIconApproaches(city.trees), city.trees);
const trees=clearIconApproaches(island.trees);
const omitted=(island.trees.length-trees.length)/3;
assert(omitted>0&&omitted<40);
const roads=[],paths=[],trunks=[];
let roadProbes=0,footProbes=0;
for(const r of island.roads){
  const a=r.p;
  for(let i=2;i<a.length;i+=2){
    const x=a[i-2],z=a[i-1],dx=a[i]-x,dz=a[i+1]-z;
    if(!iconSites.some(s=>Math.abs(s.x-x-dx/2)<Math.abs(dx)/2+85&&Math.abs(s.z-z-dz/2)<Math.abs(dz)/2+85))continue;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)*2));
    for(let k=0;k<=steps;k++){
      const t=k/steps, X=x+t*dx,Z=z+t*dz;
      let y=r.y?r.y[i/2-1]*(1-t)+r.y[i/2]*t:0;
      if(r.k===1&&Math.abs(X-hall.x)<40&&Math.abs(Z-hall.z)<40){
        const [u,d]=local(hall,{x:X,z:Z});
        // Hand-measured landing and riser schedule. Do not infer a
        // height from collision: a blocked stair must still fail.
        if(Math.abs(Math.abs(u)-10.9)<.36&&d>27.51&&d<32.66)
          // The walking capsule is supported at its front edge, 34 cm ahead.
          y=.154*Math.min(18,Math.max(0,18-Math.floor((d-.34-27.74)/.254)));
      }
      const radius=r.k===0?.97:.34;
      const o=contacts.query(X,Z,y+.25,y+1.91,radius);
      if(!r.k)roadProbes++;else footProbes++;
      if(o){
        (r.k?paths:roads).push([o.name,round(X),round(Z),r.w,r.n]);
        break;
      }
    }
  }
}
for(let i=0;i<trees.length;i+=3){
  const x=trees[i], z=trees[i+1];
  const o=contacts.query(x,z,.2,2.2,.22);
  if(o)trunks.push([o.name,round(x),round(z)]);
}
console.log({triangles,shapes,omitted,roadProbes,footProbes,roads:roads.slice(0,12),paths:paths.slice(0,12),trunks:trunks.slice(0,12)});
check(!roads.length,'road centres',roads.length);
check(!paths.length,'footpaths',paths.length);
check(!trunks.length,'trunks',trunks.length);
result.update({x:0,y:3,z:0});
assert(result.entries.every(e=>!e.near.visible));
result.dispose();
assert.equal(scene.children.length,0);
assert.equal(contacts.grid.size,0);
assert.deepEqual(diagnostics,[]);
