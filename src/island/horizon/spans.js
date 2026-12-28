// Map axes in metres, surveyed from the OSM bridge ways and tower areas.
// Widths clear both the game's (simplified) carriageways and cycle paths.
// The northern pair is placed along the game's GW alignment. These are
// visual approximations, not measurements for engineering or navigation.
import * as THREE from 'three';
import {addPierCourt,ventHouse} from './piers.js';
import {structureBoxes} from '../../bridges.js';
import {lightsMaterial} from '../../shaders.js';

export const spans=[
  {id:'Brooklyn',a:[-1208.73,5443.70],b:[-873.10,5793.67],rise:82.9,side:19.6,anchors:[[186,42],[232,22]],deck:9,stone:true,tint:0xab9378,trim:0xd2bc9c},
  {id:'Manhattan',a:[-631.43,5273.07],b:[-458.36,5681.81],rise:102,side:25.7,anchors:[[307,26],[286,27]],deck:25,tint:0x4f7387,trim:0x86a5ae},
  {id:'Williamsburg',a:[774.08,4655.77],b:[1226.2,4836.74],rise:94,side:24.9,anchors:[[128,28],[141,28]],deck:18,tint:0x736967,trim:0xb49b88},
  {id:'Triborough',a:[4726.75,-2743.05],b:[4937.65,-2380.85],rise:96,side:23.1,anchors:[[104,24],[112,24]],deck:9,tint:0x839090,trim:0xc3c9bb},
  {id:'Washington',a:[2108.5,-10660.6],b:[3137.9,-10396.8],rise:182,side:25.5,anchors:[[169,26],[155,27]],deck:18,tint:0x858888,trim:0xb2bdc0}
];

// In the Dec 19 extract, nine tower area records span the deck as
// continuous office blocks (two on the Queensboro truss). Four other
// coarse outlines cut across active slip roads. Only retire those remote
// solids, keyed by coordinate and height. The shop registry is untouched.
const crossings=[
  [2565.6,23.3,110],[2826.7,171.2,110],
  [5843.5,-13165.7,108.6],[-3388.1,-360.2,33.3],
  [5248.8,-13944.1,56.5],[-716.1,5949.8,52.5]
];
export function towerFootprint(b){
  return crossings.some(([x,z,h])=>x===b.p[0]&&z===b.p[1]&&b.h===h)||
    spans.some(({a,b:end,rise})=>Math.abs(b.h-rise)<.2 &&
    [a,end].some(([x,z])=>Math.hypot(b.p[0]-x,b.p[1]-z)<32));
}

export function frame({a,b}){
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;
  function at(u,v,h=0){return {x:a[0]+u*tx-v*tz,z:a[1]+u*tz+v*tx,y:h,tx,tz};}
  return {at,L};
}

function build(scene,contacts,s,lamps){
  const {at,L}=frame(s),{rise:H,side:S,anchors,deck,stone,tint,trim}=s;
  const kit=structureBoxes(s.id),steel=stone?0x645348:tint;
  const beam=(a,b,r=.55,c=steel)=>kit.beam(at(...a),at(...b),r,c);
  function slab(u,v,y,w,d,h,c=tint,solid=false){
    const p=at(u,v);
    kit.tower(p,y,y+h,w,d,c);
    if(solid)contacts.box(s.id+' bridge tower',p.x,y,p.z,w,h,d,-Math.atan2(p.tz,p.tx));
  }
  function lamp(u,v,h){
    const {x,z}=at(u,v);
    lamps.push(x,h,z);
  }
  for(const u of [0,L]){
    if(stone){
      // Paired pointed arches over the upper promenade. The streets in
      // this map sit on three different levels. Leave the centre open.
      for(const v of [-S,S]){
        slab(u,v,0,15.7,8.5,4.4,0x756458,true);
        slab(u,v,4.4,11,6.4,H-10.4,tint,true);
      }
      // A narrow arched passage in the median lets the promenade
      // through. The lower supports fit between both surveyed decks.
      slab(u,-.18,0,13,2.72,5.6,0x746a5b,true);
      slab(u,-1.11,5.6,11,.76,8.6,tint,true);
      slab(u,.954,5.6,11,.56,8.6,tint,true);
      slab(u,-.18,14.2,11,2.72,15,tint,true);
      slab(u,0,29.2,10,4.4,H-35.2,tint,true);
      for(const v of [-S,0,S]){
        const w=v===0?4.4:6.4;
        for(const h of [31.2,48.8,51.2]){
          slab(u,v,h,11.61,w+.69,.66,trim,true);
          slab(u,v,h-.35,11.32,w+.42,.35,0x766450);
        }
        for(const f of [-1,1])for(const sign of [-1,1]){
          slab(u+f*(v===0?5:5.5),v+sign*(w/2-.42),31.6,.53,.89,17.2,0xbba78b);
        }
      }
      for(const sign of [-1,1]){
        const center=sign*S*.5;
        for(const side of [-1,1]){
          const pieces=28;
          for(let j=0;j<pieces;j++){
            const t=j/pieces,inner=7.9*(1.-Math.pow(t,1.76));
            const width=S*.5-inner,h=52+t*22;
            slab(u,center+side*(inner+width*.5),h,10.6,width,22/pieces+.01,tint,true);
            const edge=7.9*(1.-Math.pow((j+1)/pieces,1.76));
            for(const f of [-1,1]){
              const cut=j%3===0?0xc2aa8d:trim;
              beam([u+f*5.48,center+side*inner,h],
                   [u+f*5.48,center+side*edge,h+22/pieces],1.03,cut);
            }
            for(const t of [-.57,.57]){
              beam([u+t*4.12,center+side*inner,h],
                   [u+t*4.12,center+side*edge,h+22/pieces],.58,0x846e52);
            }
          }
        }
      }
      slab(u,0,H-9,11.3,2*S+6,6.8,tint,true);
      for(const h of [74.6,78.85,80.3])slab(u,0,h,11.94,2*S+6.93,.49,trim,true);
      for(let j=-11;j<=11;j++)for(const f of [-1,1]){
        slab(u+f*5.85,j*1.9,79.25,.63,.56,.94,0xd2c3aa);
      }
      slab(u,0,H-3,12.2,2*S+7,1.4,trim,true);
      for(const v of [-S,0,S])slab(u,v,H-1.6,9,6.5,1.8,tint,true);
    }else{
      // Four tapering posts, cruciform bracing and cross beams.
      const tiers=H>140?14:10;
      for(const side of [-1,1]){
        const v=side*S;
        slab(u,v,.0,13,9,4.75,0x78736d,true);
        for(let j=0;j<tiers;j++){
          const y=4.75+(H-5)*j/tiers,t=4.75+(H-5)*(j+1)/tiers;
          const r=4.3-1.94*j/tiers,R=4.3-1.94*(j+1)/tiers;
          const p=(k,f)=>[u+(k<2?-1:1)*(f?R:r),v+(k%2?1:-1)*(f?R:r)*.65,f?t:y];
          for(const [i,k] of [[0,1],[1,3],[3,2],[2,0]]){
            beam(p(i,0),p(i,1),1.24,tint);
            beam(p(i,1),p(k,1),.75,trim);
            beam(p(i,0),p(k,1),.62,tint);
            beam(p(k,0),p(i,1),.56,tint);
          }
          const a=at(u,v);
          contacts.box(s.id+' steel pier',a.x,y,a.z,2*r+.85,t-y,r*1.3+.85,-Math.atan2(a.tz,a.tx));
        }
        slab(u,v,H-.3,6.5,6.2,.96,trim,true);
        if(s.id==='Manhattan'){
          slab(u,v,H+.66,4.25,4.25,3.6,tint,true);
          slab(u,v,H+4.26,2.66,2.66,1.85,trim,true);
        }
      }
      const first=Math.max(H*.49,deck+14);
      const count=H>140?4:3;
      for(let j=0;j<count;j++){
        const h=first+(H-first-3)*j/(count-1);
        slab(u,0,h,4,S*2,1.7,trim,true);
        if(!j)continue;
        const y=h-(H-first-3)/(count-1)+1.7;
        for(let k=-2;k<2;k++){
          const v=k*S*.5,V=(k+1)*S*.5;
          beam([u,v,y],[u,V,h],1.01,tint);
          beam([u,V,y],[u,v,h],.87,tint);
        }
      }
    }
    for(const v of [-S,S])lamp(u,v,H+1);
  }
  for(const side of [-1,1]){
    const v=side*S, y=deck+1.48;
    // Suspension cable sampled on a parabola with intermediate hangers.
    const ends=[[-anchors[0][0],side*anchors[0][1]],[L+anchors[1][0],side*anchors[1][1]]];
    const sections=[[ends[0][0],0],[0,L],[L,ends[1][0]]];
    for(const [from,to] of sections){
      const steps=Math.ceil((to-from)/10);
      const point=k=>{
        const t=k/steps;
        const lift=from<0?t**1.58:from===0?(2*t-1)**2:(1-t)**1.58;
        const edge=from<0?ends[0][1]:from===0?v:ends[1][1];
        const slot=v+(edge-v)*(from<0?1-t:t);
        return [from+(to-from)*t,slot,y+6.3+(H-9-y)*lift];
      };
      for(let i=0;i<steps;i++){
        const a=point(i),b=point(i+1);
        beam(a,b,stone ? .91 : 1.21,trim);
        if(i%2===0)lamp(a[0],a[1],a[2]+.36);
        // Fan the Brooklyn cables out to abutments clear of the ramps.
        if(stone&&from<0&&a[0]<-125)continue;
        if(i>0)beam([a[0],v,y],a,.346,steel);
        beam([a[0],v,y],[b[0],v,y],.82,steel);
        beam([a[0],v,y-3.7],[b[0],v,y-3.7],.81,steel);
        beam([a[0],v,y-3.7],[b[0],v,y],.32,trim);
        beam([a[0],v,y],[b[0],v,y-3.7],.32,trim);
        if(i%3===0)lamp(a[0],v,y+.78);
      }
    }
    for(const [u,edge] of ends){
      slab(u,edge,0,7.4,5.8,y+6.9,tint,true);
      slab(u,edge,y+6.9,8,6,1,trim,true);
    }
    if(stone)for(const u of [0,L])for(let i=2;i<9;i++)for(const dir of [-1,1]){
      beam([u,v,H-4],[u+dir*i*16,v,y],.31,0x976749);
    }
  }
  return kit.flush(scene);
}

export function addSpans(scene,contacts,vent=true){
  const lamps=[];
  const built=spans.map(s=>build(scene,contacts,s,lamps));
  const court=addPierCourt(scene,contacts,lamps);
  const shaft=vent&&ventHouse(scene,contacts,lamps);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3));
  const mat=lightsMaterial();
  mat.uniforms.uSize.value=5.4;
  const lights=new THREE.Points(geo,mat);
  lights.name='Suspension cable lights';
  scene.add(lights);
  return {built,lights,court,shaft};
}
