import * as T from 'three';
import { COMMON,env } from '../shaders.js';

// Close detail for the five everyday body styles. The four corners of every
// vehicle share this indexed unit-radius assembly and one instanced draw.
// +X faces out. The left wheel is turned around Y rather than reflected,
// keeping normals, winding and the direction of rolling consistent.
const TAU=Math.PI*2, CAP=32, NEAR=18;
const LINER=0, BRAKE=1, DISC=2, POCKET=3, ALLOY=4, BRIGHT=5, SPOKE=6, TYRE=7, TREAD=8;
function assembly(){
  const positions=[], normals=[], kinds=[], index=[];
  const add=(p,n,k)=>{positions.push(...p);normals.push(...n);return kinds.push(k)-1;};
  function profile(k,count,...outline){
    for(let i=1;i<outline.length;i++){
      const [r0,x0]=outline[i-1], [r1,x1]=outline[i];
      const dr=r1-r0, dx=x1-x0, len=Math.hypot(dr,dx);
      const start=kinds.length;
      for(let j=0;j<count;j++){
        const a=j*TAU/count, c=Math.cos(a), s=Math.sin(a);
        const n=[dr/len,-c*dx/len,-s*dx/len];
        const q=add([x0,c*r0,s*r0],n,k), next=start+((j+1)%count)*2;
        add([x1,c*r1,s*r1],n,k);
        if(r0)index.push(q,q+1,next);
        if(r1)index.push(next,q+1,next+1);
      }
    }
  }
  function face(k,...pts){
    const [a,b,c]=pts.map(p=>new T.Vector3(...p));
    const normal=b.sub(a).cross(c.sub(a)).normalize().toArray();
    const q=kinds.length;
    for(const p of pts)add(p,normal,k);
    for(let i=2;i<pts.length;i++)index.push(q,q+i-1,q+i);
  }
  // Each spoke has an axial recess, a machined outer face and dark flanks.
  function block(a,k,outer,inner,back){
    const c=Math.cos(a),s=Math.sin(a);
    const point=([x,r,t])=>[x,r*c-t*s,r*s+t*c];
    const p=outer.map(point), q=inner.map(point);
    const u=outer.map(([,r,t])=>point([back,r,t]));
    face(k,...q);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(k===SPOKE?BRIGHT:k,p[i],p[j],q[j],q[i]);
      face(k===SPOKE?POCKET:k,p[j],p[i],u[i],u[j]);
    }
  }
  // Inner barrel incl. an inboard cap, vented disc, carrier and caliper.
  profile(POCKET,20,[0,-.29],[.606,-.29],[.606,.276]);
  profile(DISC,24,[.487,-.01],[.487,.041],[0,.041]);
  profile(DISC,24,[.213,.047],[.484,.047]);
  block(.45,BRAKE,[[.10,.335,-.142],[.115,.542,-.105],[.115,.542,.11],[.10,.335,.154]],
    [[.137,.37,-.103],[.155,.505,-.084],[.155,.505,.096],[.137,.37,.109]],-.07);
  profile(POCKET,16,[.202,.045],[.194,.246],[0,.246]);
  profile(ALLOY,16,[0,.293],[.103,.293],[.115,.277],[.19,.272],[.2,.245]);
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    block(a,SPOKE,[[.255,.165,-.076],[.287,.619,-.124],[.287,.619,.127],[.255,.165,.07]],
      [[.285,.167,-.049],[.316,.616,-.089],[.316,.616,.094],[.285,.167,.047]],.173);
    const t=a+TAU/10, y=.151*Math.cos(t), z=.151*Math.sin(t);
    const bolt=(x,r,j)=>[x,y+r*Math.cos(j*TAU/6),z+r*Math.sin(j*TAU/6)];
    face(BRIGHT,...Array.from({length:6},(_,j)=>bolt(.304,.023,j)));
    for(let j=0;j<6;j++)face(POCKET,bolt(.304,.023,j),bolt(.271,.031,j),
      bolt(.271,.031,j+1),bolt(.304,.023,j+1));
  }
  // Flange, rubber bead, sidewall, shoulder, flat running surface and back.
  profile(BRIGHT,24,[.60,.267],[.618,.322],[.655,.322],[.675,.292]);
  profile(TYRE,24,[.649,.292],[.73,.341],[.874,.342],[.968,.307]);
  profile(TREAD,24,[.968,.307],[1.012,.245],[1.012,-.246],[.945,-.318]);
  profile(TYRE,24,[.945,-.318],[.695,-.318],[0,-.293]);
  // Fixed arch and backing. They hide the cut edge of the original mesh
  // without connecting the top of the steered tyre to the body.
  const lip=(i,x,r)=>{
    const a=-2.03+4.06*i/18;
    return [x,r*Math.cos(a),r*Math.sin(a)];
  };
  for(let j=0;j<18;j++){
    face(LINER,[-.63,-.54,0],lip(j,-.63,1.186),lip(j+1,-.63,1.186));
    face(LINER,lip(j,-.63,1.186),lip(j,.294,1.18),lip(j+1,.294,1.18),lip(j+1,-.63,1.186));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('part',new T.Uint8BufferAttribute(kinds,1));
  g.setIndex(index);
  return g;
}

function finish(){
  return new T.ShaderMaterial({
    uniforms:{...env},
    vertexShader:`
      attribute float part;
      attribute vec4 motion;
      varying vec3 wp,n,local;
      varying vec2 surface;
      varying float wheelY;
      void main(){
        vec3 p=position, N=normal;
        local=p;
        surface=vec2(part,motion.w);
        if(part>1.5){
          // Roll the disc and wheel. The knuckle and caliper only steer.
          mat2 spin=mat2(motion.y,motion.x,-motion.x,motion.y);
          p.yz=spin*p.yz;N.yz=spin*N.yz;
          if(part>7.5)p.y=max(-1.,p.y);
        }
        if(part>.5){
          float c=cos(motion.z),s=sin(motion.z);
          mat2 turn=mat2(c,s,-s,c);
          p.xz=turn*p.xz;N.xz=turn*N.xz;
        }
        wheelY=p.y;
        wp=(instanceMatrix*vec4(p,1.)).xyz;
        n=mat3(instanceMatrix)*N;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      ${COMMON}
      varying vec3 wp,n,local;
      varying vec2 surface;
      varying float wheelY;
      void main(){
        float kind=surface.x;
        vec3 N=normalize(n),V=normalize(cameraPosition-wp),R=reflect(-V,N);
        float radius=length(local.yz);
        float stripe=smoothstep(.08,.21,R.y);
        float rim=1.-max(0.,dot(V,N));
        vec3 shade=lambert(N,wp)+uNight*vec3(.23,.25,.32);
        float wet=clamp(uSnow,0.,1.);
        float metal=.45;
        vec3 paint=vec3(.215,.237,.265);
        if(kind<.5){
          paint=vec3(.028,.031,.038);metal=.011;
        }else if(kind<1.5){
          paint=mix(vec3(.31,.24,.157),vec3(.53,.083,.044),step(.73,surface.y));metal=.115;
        }else if(kind<2.5){
          float slots=step(.398,radius)*step(.92,cos(21.*atan(local.y,local.z)));
          paint=vec3(.216,.21,.203)*(.91+.09*cos(radius*132.))*(1.-.59*slots);
          metal=.10;
        }else if(kind<3.5){
          paint=vec3(.063,.075,.089);metal=.084;
        }else if(kind<4.5){
          paint=radius<.094?vec3(.066,.076,.093):vec3(.319,.33,.349);
        }else if(kind<5.5){
          paint=vec3(.522,.535,.567);metal=.448;
        }else if(kind<6.5){
          paint=vec3(.43,.46,.494)*(.54+.46*surface.y);metal=.199+.26*surface.y;
        }else{
          // Moulded sidewall bead, three rain channels and diagonal sipes.
          float detail=1.-smoothstep(4.,10.,length(cameraPosition-wp));
          float bead=smoothstep(.926,.993,cos(radius*81.));
          float rib=step(.948,cos(local.x*35.));
          float tooth=step(.823,cos(45.*atan(local.y,local.z)+abs(local.x)*11.));
          float cut=kind<7.5?bead*.025:-.033*max(rib,tooth);
          paint=vec3(.085,.089,.099)*(1.-.29*wet)+cut*detail;
          metal=.041+.059*wet;
        }
        vec3 sky=mix(vec3(.124,.117,.102),vec3(.62,.718,.853),stripe)*(1.-.58*uNight);
        sky+=vec3(.76,.54,.31)*exp(-abs(R.y-.274)*24.);
        vec3 col=paint*shade+sky*metal*(.52+.48*rim);
        col+=uNight*displayLight(wp,N)*vec3(.89,.51,.23)*metal;
        // Ambient occlusion at the tread contact, inside the liner and under the lip.
        col*=mix(.492,1.,smoothstep(-1.,-.54,wheelY))*(1.-.477*smoothstep(.373,1.,wheelY));
        col*=kind>3.5&&kind<6.5?.66+.329*smoothstep(-.83,.39,wheelY):1.;
        gl_FragColor=vec4(applyFog(col,length(wp-cameraPosition)),1.);
      }`
  });
}

// Per-corner roll, not a clock. A turn advances the outside wheel further.
// Traffic records have no steering rack, so infer curvature from travel.
function movement(history,c,axle){
  let s=history.get(c);
  if(!s){
    s={x:c.x,z:c.z,h:c.h,left:0,right:0,steer:0};
    history.set(c,s);
  }
  const dx=c.x-s.x,dz=c.z-s.z;
  const yaw=Math.atan2(Math.sin(c.h-s.h),Math.cos(c.h-s.h));
  const mid=c.h-yaw*.5;
  const travel=dx*Math.sin(mid)-dz*Math.cos(mid);
  if(dx*dx+dz*dz<36&&Math.abs(yaw)<.95){
    s.left=(s.left+(travel+axle.w*yaw)/axle.z)%TAU;
    s.right=(s.right+(travel-axle.w*yaw)/axle.z)%TAU;
    if(Math.abs(travel)>.009)s.steer=Math.atan((axle.y-axle.x)*yaw/travel);
  }else s.steer=0;
  s.x=c.x;s.z=c.z;s.h=c.h;
  s.steer=T.MathUtils.clamp(c.steer??s.steer,-.53,.53);
  return s;
}
const tones={sedan:.84,taxi:.61,suv:.47,pickup:.36,van:.74};
export function wheelBatch(scene){
  const geometry=assembly(), motion=new T.InstancedBufferAttribute(new Float32Array(CAP*16),4);
  geometry.setAttribute('motion',motion.setUsage(T.DynamicDrawUsage));
  const mesh=new T.InstancedMesh(geometry,finish(),CAP*4);
  mesh.name='Road wheels';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;scene.add(mesh);
  const history=new WeakMap();
  const m=new T.Matrix4(), local=new T.Matrix4();
  const parked={left:0,right:0,steer:0};
  function begin(){mesh.count=0;}
  function place(c,matrix,axle,d2,still){
    if(d2>NEAR*NEAR || mesh.count>=CAP*4 || !axle)return false;
    const {x:front,y:rear,z:r,w:track}=axle;
    const s=still?parked:movement(history,c,axle);
    const tangent=Math.tan(s.steer);
    for(let side=-1;side<=1;side+=2){
      const roll=side<0?s.left:-s.right;
      const steer=Math.atan(tangent/(1-side*track*tangent/(rear-front)));
      for(let j=0;j<2;j++){
        local.makeScale(side*r,r,side*r).setPosition(side*track,r,j?rear:front);
        mesh.setMatrixAt(mesh.count,m.multiplyMatrices(matrix,local));
        motion.setXYZW(mesh.count++,Math.sin(roll),Math.cos(roll),j?0:steer,tones[c.type]);
      }
    }
    return true;
  }
  function end(){
    mesh.visible=mesh.count>0;
    if(mesh.visible){
      mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
      motion.clearUpdateRanges();motion.addUpdateRange(0,mesh.count*4);
      mesh.instanceMatrix.needsUpdate=motion.needsUpdate=true;
    }
  }
  return {mesh,begin,place,end};
}
