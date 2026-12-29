// Details too narrow for a map solid. Model the clock tower, pier facade,
// track bed and facade ribs in the same metric frame as the quays.
import * as T from 'three';
import {structureBoxes} from '../../bridges.js';
import {env} from '../../shaders.js';
import {terminalDetails} from './hoboken.js';

function side(x,z,X,Z){
  const w=Math.hypot(X-x,Z-z),tx=(X-x)/w,tz=(Z-z)/w;
  return {w,tx,tz,at:(a,b=0,y=0)=>({tx,tz,x:x+a*tx-b*tz,z:z+a*tz+b*tx,y})};
}

// Narrow rails over a shared dark ballast bed, at the actual approach
// angles from the OSM rail ways. No generic street grid across the yard.
function yard(kit,lines,lamps){
  for(let i=0;i<lines.length;i++){
    const p=lines[i];
    for(let j=2;j<p.length;j+=2){
      const {w,at}=side(p[j-2]*.1,p[j-1]*.1,p[j]*.1,p[j+1]*.1);
      if(w<.1)continue;
      kit.tower(at(.5*w),0,.112,w+.13,3.6,i%2?0x473f38:0x554f4a);
      for(const v of [-.77,.77])kit.tower(at(.5*w,v),.112,.26,w+.08,.23,0x958e84);
      if(w<59 || i%2===0)continue;
      for(let u=12;u<w-4;u+=33){
        const point=at(u,1.85);
        kit.tower(point,.09,6.4,.18,.18,0x514e45);
        kit.tower(at(u,.42),6.4,6.61,.25,3.27,0x6e6358);
        if(i%3===0&&((u-12)/33+i+j)%2===0)lamps.push(point.x,6.81,point.z);
      }
    }
  }
}

function ribbons(kit,building){
  const {p,h,m,kind,top,s}=building;
  if(top<63||kind>6||h-m<18)return;
  const stone=kind<2||kind===5;
  const cap=stone?0xc2ae90:kind===3?0x7b919e:0x8a918c;
  const mullion=stone?0x93735c:0x35414b;
  for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
    const {w,at}=side(p[k],p[k+1],p[j],p[j+1]);
    if(w<6)continue;
    // Shallow reveals stay inside the normal clearance of the building.
    // Alternate the treatment so that neighbouring towers read differently.
    const crown=h>top-12 || m<.1;
    if(crown||top>111)kit.tower(at(w/2),h-.82,h-.14,w+.21,.63,cap);
    if(top<103)continue;
    if(stone||s%3===2){
      const n=Math.max(1,Math.round(w/(stone?6.3:9.8)));
      for(let i=0;i<n;i++){
        kit.tower(at(i*w/n),m,h-.21,stone?.88:.5,.56,stone?cap:mullion);
      }
    }else if(w>9){
      for(let y=m+14+(s%5)*1.5;y<h-3;y+=18.9){
        kit.tower(at(w/2),y,y+.86,w,.54,mullion);
        kit.tower(at(w/2),y+.86,y+1.28,w,.64,cap);
      }
    }
  }
}

export function fixtures(group,plan,lamps){
  const district=structureBoxes('Tidewater',false);
  const terminal=structureBoxes('Lackawanna',false);
  if(plan.bodies.some(b=>b.site===-2)){
    terminalDetails(group,terminal,lamps,plan.piers,plan.bodies);
    yard(terminal,plan.tracks,lamps);
    terminal.flush(group);
  }
  for(const b of plan.bodies)ribbons(district,b);
  for(let j=0;j<plan.lights.length;j+=2){
    const x=plan.lights[j]*.25,z=plan.lights[j+1]*.25;
    district.tower({x,z,tx:1,tz:0},0,3.35,.18,.18,0x38352e);
  }
  district.flush(group);
}

// Contact shadows for the planted edge. At night the same ground pass
// carries the pools from individual lamps. Keep it below raised decks.
export function quayFloor(lamps,trees){
  const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(2,2);
  geo.setIndex(quad.index);
  geo.setAttribute('position',quad.attributes.position);
  const n=(lamps.length+trees.length)/2;
  const positions=new Float32Array(n*3);
  let j=0;
  for(const points of [lamps,trees]){
    const lamp=points===lamps;
    for(let i=0;i<points.length;i+=2,j+=3){
      positions[j]=points[i]*(lamp?.25:.5);
      positions[j+1]=points[i+1]*(lamp?.25:.5);
      positions[j+2]=lamp?12.3:-6.4;
    }
  }
  geo.instanceCount=n;
  geo.setAttribute('aPool',new T.InstancedBufferAttribute(positions,3));
  const mat=new T.ShaderMaterial({
    uniforms:{...env},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 aPool;
      uniform float uNight;
      varying vec2 at;
      varying vec2 intensity;
      void main(){
        at=position.xy;
        float lamp=step(0.,aPool.z);
        vec2 q=aPool.xy+position.xy*vec2(1.,-1.)*abs(aPool.z);
        vec4 p=viewMatrix*vec4(q.x,.085,q.y,1.);
        float fade=1.-smoothstep(2450.,4560.,-p.z);
        intensity=vec2(lamp,fade*mix((1.-uNight)*.58,uNight*.52,lamp));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 at,intensity;
      void main(){
        vec3 col=mix(vec3(.051,.052,.048),vec3(1.,.577,.214),intensity.x);
        float w=max(0.,1.-dot(at,at));
        gl_FragColor=vec4(col,w*w*w*intensity.y);
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Waterfront pools';
  mesh.frustumCulled=false;
  return mesh;
}
