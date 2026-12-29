import * as T from 'three';
import {Earcut} from 'three/src/extras/Earcut.js';
import {lightsMaterial} from '../../shaders.js';
import {treeMaterial} from '../../tree-material.js';
import {quayMaterial} from './waterfront-light.js';
import {avenues} from './avenues.js';
import {fixtures,quayFloor} from './wharves.js';

// The long side of every wall is measured in metres. One strip of bays
// always terminates at a real corner, including courtyards and returns.
export function facadeGeometry(sections){
  let count=0;
  for(const b of sections){
    count+=b.p.length/2;
    for(const hole of b.o||[])count+=hole.length/2;
  }
  const vertices=count*5, positions=new Float32Array(vertices*3),
    normals=new Int8Array(vertices*3), front=new Float32Array(vertices*4),
    house=new Float32Array(vertices*3), index=[];
  let cursor=0;
  for(const b of sections){
    const bottom=b.m||-.12,top=b.h;
    const start=cursor;
    const flat=[],holes=[];
    let axisX=1,axisZ=0,longest=0;
    for(const p of [b.p,...(b.o||[])]){
      if(flat.length)holes.push(flat.length*.5);
      let area=0;
      for(let j=0,k=p.length-2;j<p.length;k=j,j+=2)
        area+=p[k]*p[j+1]-p[j]*p[k+1];
      const sign=(area>0?1:-1)*(flat.length?-1:1);
      for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
        const x=p[k],z=p[k+1],X=p[j],Z=p[j+1];
        // Triangulate the coordinates the GPU will actually receive.
        // Otherwise a collinear decimetre edge can turn inside out at 7 km.
        flat.push(Math.fround(X),Math.fround(Z));
        const dx=X-x,dz=Z-z,w=Math.sqrt(dx*dx+dz*dz);
        if(w>longest){longest=w;axisX=dx/w;axisZ=dz/w;}
        if(!w)continue;
        const nx=Math.round(127*sign*dz/w),nz=Math.round(-127*sign*dx/w);
        const i=cursor;
        for(let n=0;n<4;n++,cursor++){
          const a=3*cursor,c=4*cursor;
          positions[a]=n<2?x:X;positions[a+1]=n===1||n===2?top:bottom;positions[a+2]=n<2?z:Z;
          normals[a]=nx;normals[a+2]=nz;
          front[c]=n<2?0:w;front[c+1]=w;front[c+2]=bottom;front[c+3]=top;
        }
        if(sign>0)index.push(i,i+1,i+2,i,i+2,i+3);
        else index.push(i,i+2,i+1,i,i+3,i+2);
      }
    }
    const tri=Earcut.triangulate(flat,holes,2),offset=cursor;
    for(let j=0;j<flat.length;j+=2,cursor++){
      const x=flat[j],z=flat[j+1],a=3*cursor,c=4*cursor;
      positions[a]=x;positions[a+1]=top;positions[a+2]=z;
      normals[a+1]=127;
      front[c]=x*axisX+z*axisZ;front[c+1]=z*axisX-x*axisZ;
      front[c+2]=bottom;front[c+3]=top;
    }
    for(let j=0;j<tri.length;j+=3)index.push(offset+tri[j],offset+tri[j+2],offset+tri[j+1]);
    for(let j=start*3;j<cursor*3;j+=3){
      house[j]=b.kind;house[j+1]=b.s*.001;house[j+2]=b.top;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  geo.setAttribute('aFront',new T.BufferAttribute(front,4));
  geo.setAttribute('aHouse',new T.BufferAttribute(house,3));
  geo.computeBoundingSphere();
  return geo;
}

function addPlanting(group,points,atlas){
  if(!atlas||!points.length)return;
  const unit=new T.PlaneGeometry(2,2);
  const geo=new T.InstancedBufferGeometry(),count=points.length>>1;
  geo.setIndex(unit.index);
  for(const [k,attr] of Object.entries(unit.attributes))geo.setAttribute(k,attr);
  const place=new Float32Array(count*4),tone=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    const r=((i*3149+71)%6653)/6653,j=i*4;
    place[j]=points[i*2]*.5;place[j+1]=points[i*2+1]*.5;
    place[j+2]=.62+.68*r;place[j+3]=r*6.28;
    tone[j]=.77+.34*r;tone[j+1]=(i%17)/17;tone[j+2]=r;tone[j+3]=(i*47)%5;
  }
  geo.setAttribute('aPlace',new T.InstancedBufferAttribute(place,4));
  geo.setAttribute('aTone',new T.InstancedBufferAttribute(tone,4));
  geo.instanceCount=count;
  const grove=new T.Mesh(geo,treeMaterial('bank',atlas));
  grove.name='Waterfront planting';
  grove.frustumCulled=false;
  group.add(grove);
}

function seawall([a,b,c,d,garden],idx){
  const x=a*.1,z=b*.1,X=c*.1,Z=d*.1;
  const s=(garden?.62:1.15)/Math.hypot(X-x,Z-z);
  const u=(Z-z)*s,v=(x-X)*s;
  const h=garden?1:1.53;
  return {p:[x-u,z-v,X-u,Z-v,X+u,Z+v,x+u,z+v],h,top:h,kind:13,s:(idx*557)%1000};
}

// The caller can spread construction across frames when a cyclist
// reaches the waterfront. Only insert the complete group into the scene.
export function* quayStages(plan,atlas,scale){
  const group=new T.Group(),material=quayMaterial();
  group.name='Waterfront sections';
  group.userData.quays=true;
  // Tile at neighbourhood scale, large enough to avoid one draw per plot.
  const tiles=new Map();
  const walls=plan.walls.map(seawall);
  plan.piers.push(...walls);
  for(const b of plan.bodies.concat(walls)){
    const i=Math.floor(b.p[0]/2240)*100+Math.floor(b.p[1]/2240);
    if(!tiles.has(i))tiles.set(i,[]);
    tiles.get(i).push(b);
  }
  for(const sections of tiles.values()){
    const mesh=new T.Mesh(facadeGeometry(sections),material);
    mesh.layers.enable(1);
    mesh.matrixAutoUpdate=false;
    group.add(mesh);
    yield;
  }
  addPlanting(group,plan.trees,atlas);
  const lamps=[];
  group.add(avenues(plan));
  yield;
  fixtures(group,plan,lamps);
  yield;
  group.add(quayFloor(plan.lights,plan.trees));
  for(let i=0;i<plan.lights.length;i+=2)lamps.push(plan.lights[i]*.25,3.35,plan.lights[i+1]*.25);
  const lights=new Float32Array(lamps);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(lights,3));
  const bulbs=lightsMaterial();
  bulbs.uniforms.uScale=scale;
  bulbs.uniforms.uSize.value=8.1;
  const row=new T.Points(geo,bulbs);
  row.name='Quay lamps';
  group.add(row);
  return group;
}

export function buildQuays(...args){
  const stages=quayStages(...args);
  let result;
  do { result=stages.next(); } while(!result.done);
  return result.value;
}
