// The model's flue is off centre. The old delivery placement checked the
// flue, not its much wider plinth. Where the plinth overhangs, cantilever
// it from the host roof without moving any delivery target or beacon.
import {buildingMaterial,flatMaterial} from '../shaders.js';
import {buildingsMesh} from '../city.js';
import {BlockBatch} from './blocks-geometry.js';

// The Tripo model of 30 Rock replaces the tower, but not its western
// 70 m wing. The game keeps the OSM hull for delivery and collisions.
// Restore that exact wing, recessed slightly behind the hand-finished
// north face and the original OSM shell if the landmark fails to load.
function westWing(scene,city){
  const b=city.buildings.find(b=>b.h===70&&b.m===10&&city.landmarks?.[b.lm]?.id==='rockefeller30');
  if(!b)return null;
  // This ring has a re-entrant corner at the north-east setback. Offset
  // edges inwards instead of scaling towards a centre across that recess.
  const ring=b.p,n=ring.length;
  const edge=i=>{
    const x=ring[(i+2)%n]-ring[i],z=ring[(i+3)%n]-ring[i+1];
    const len=Math.hypot(x,z);
    return [-z/len,x/len];
  };
  const p=[];
  for(let i=0;i<n;i+=2){
    const [a,c]=edge((i+n-2)%n),[d,e]=edge(i),m=.07/(1+a*d+c*e);
    p.push(ring[i]+(a+d)*m,ring[i+1]+(c+e)*m);
  }
  const wing=buildingsMesh([{...b,p,m:0,h:b.h-.014}],buildingMaterial());
  wing.name='30 Rock • west wing';
  wing.visible=false;
  scene.add(wing);
  return wing;
}

export function roofSupports(scene,colliders,city){
  const wing=westWing(scene,city);
  const solids=[],decks=[],mat=flatMaterial(),field=colliders.contacts;
  const g=new BlockBatch();
  function clear(){
    for(const shape of solids)field.remove(shape);
    for(const m of decks){scene.remove(m);m.geometry.dispose();}
    decks.length=solids.length=0;
  }
  function fit(t){
    if(Math.abs(t.x-644.26)<.4&&Math.abs(t.z+298.29)<.4&&Math.abs(t.top-190)<.25)return;
    const {body,top:y}=t,geo=body.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    const {min,max}=geo.boundingBox,angle=t.group.rotation.y;
    const c=Math.cos(angle),s=Math.sin(angle);
    const u=(min.x+max.x)*.5+body.position.x,v=(min.z+max.z)*.5+body.position.z;
    const x=t.x+c*u+s*v,z=t.z-s*u+c*v;
    const w=max.x-min.x+.19,d=max.z-min.z+.19;
    const carried=(X,Z)=>colliders.hitPoint(X,Z,y-.12,y-.01);
    const corners=[];
    for(const a of [-1,0,1])for(const b of [-1,0,1]){
      if(!a&&!b)continue;
      const U=a*(w*.5-.205),V=b*(d*.5-.205);
      const X=x+c*U+s*V,Z=z-s*U+c*V;
      if(!carried(X,Z))corners.push([X,Z]);
    }
    if(!corners.length)return;
    g.reset();g.frame(x,z,c,-s);
    const wall=0xa59a8c,steel=0x575563;
    g.box(0,y-.129,d/2,w,.254,d,wall,0,true);
    g.box(0,y-.343,d/2-.058,w-.116,.179,d-.116,steel,0,true);
    g.box(0,y-.457,d/2-.108,w-.216,.061,d-.216,0x938879,0,true);
    const record=(X,Y,Z,width,h,depth,yaw)=>{
      if(field)solids.push(field.box('chimney support',X,Y,Z,width,h,depth,yaw,t.group));
    };
    record(x,y-.489,z,w,.487,d,angle);
    for(const [X,Z] of corners){
      // Angle the braces towards the actual supporting wall, ending just
      // inside the building. Each brace gets a short chain of solid OBBs.
      const distance=Math.hypot(t.x-X,t.z-Z);
      if(distance<.1)continue;
      const a=(t.x-X)/distance,b=(t.z-Z)/distance;
      let reach=.12;
      while(reach<distance&&!carried(X+a*reach,Z+b*reach))reach+=.12;
      const run=Math.min(reach+.28,distance),drop=Math.min(3.6,.65+run*.84);
      g.frame(X,Z,a,b);
      g.box(run/2,y-.574,.14,run,.185,.28,steel,0,true);
      g.beam(0,y-.563,.114,run,y-.563-drop,.228,steel);
      const pieces=Math.ceil(Math.hypot(drop,run)/.23),turn=-Math.atan2(b,a);
      record(X+a*run/2,y-.667,Z+b*run/2,run,.186,.28,turn);
      for(let i=0;i<pieces;i++){
        const f=(i+.5)/pieces;
        record(X+a*run*f,y-.664-drop*(i+1)/pieces,Z+b*run*f,.206+run/pieces,.202+drop/pieces,.228,turn);
      }
    }
    const mesh=g.mesh(mat),geometry=mesh.geometry;
    geometry.setAttribute('aColor',geometry.getAttribute('tint'));
    geometry.deleteAttribute('tint');geometry.deleteAttribute('tile');
    mesh.name='Roof corbels';
    scene.add(mesh);decks.push(mesh);
  }
  return {clear,fit,decks,solids,wing};
}
