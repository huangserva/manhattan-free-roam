import * as T from 'three';
import {Batch} from '../midtown/batch.js';
import {env,COMMON} from '../shaders.js';

export const tau=2*Math.PI;
export const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
export const pulse=(age,inTime,hold,outTime)=>smooth(age/inTime)*(1-smooth((age-hold)/outTime));
export const hex=[0xb8392e,0xe7a837,0x4b8376,0x4e7c91,0xb36852,0x9f4742];
export const gold=0xd59739,glass=0x31424c,ink=0x242325,white=0xede7d4,red=0xc23425,wood=0x915634;
export const v=(...p)=>new T.Vector3(...p);

export function hoop(b,x,y,z,r,t,c,n=24,w=1){
  for(let i=0;i<n;i++){
    const a=i*tau/n,e=(i+1)*tau/n;
    b.tube(x+Math.cos(a)*r,y+Math.sin(a)*r*w,z,x+Math.cos(e)*r,y+Math.sin(e)*r*w,z,t,c,0,.3,6);
  }
}
export function loose(group,name,build){
  const b=new Batch();
  build(b);
  const m=b.build(group,name);
  // Batch.build also supplies geometry to the static storeys. Moving
  // outdoor props use the main street's shared lighting and depth maps.
  m.material=suncloth;
  return m;
}
export const suncloth=new T.ShaderMaterial({
  uniforms:{...env},side:T.DoubleSide,
  vertexShader:`
    attribute vec3 shade;
    attribute vec2 fx;
    varying vec3 at,wn,base;
    varying vec2 finish;
    void main(){
      base=shade;finish=fx;
      at=(modelMatrix*vec4(position,1.)).xyz;
      wn=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
  fragmentShader:COMMON+`
    varying vec3 at,wn,base;
    varying vec2 finish;
    void main(){
      vec3 n=normalize(wn),dir=cameraPosition-at,eye=normalize(dir);
      if(dot(n,eye)<0.)n=-n;
      float gloss=pow(max(0.,dot(n,normalize(eye+uSunDir))),45.);
      vec3 lit=base*(lambert(n,at)+vec3(.067+.128*uNight));
      lit+=base*finish.x*(.331+.669*uNight);
      lit+=finish.y*(gloss*uSunCol+.143*pow(1.-dot(eye,n),3.));
      gl_FragColor=vec4(applyFog(lit,length(dir)),1.);
    }`
});
export const properties=(root,name)=>(fn)=>loose(root,name,fn);
export function shade(root,x,z,w,d){
  const m=new T.Mesh(new T.PlaneGeometry(2,2),matShade);
  m.name='Street contact';m.rotation.x=-Math.PI/2;
  m.scale.set(w,d,1);m.position.set(x,.027,z);
  m.renderOrder=-1;root.add(m);return m;
}
const matShade=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
    void main(){float r=length(p);gl_FragColor=vec4(.016,.011,.023,.56*(1.-smoothstep(.03,1.,r)));}`
});
export function strip(group,count,mask,colour){
  // Bent handles, strings and cords travel with their two endpoints.
  const pos=new T.BufferAttribute(new Float32Array(count*6),3);
  pos.setUsage(T.DynamicDrawUsage);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',pos);
  const mat=new T.LineBasicMaterial({transparent:true,opacity:mask,depthWrite:false,
    color:colour,toneMapped:false});
  const mesh=new T.LineSegments(geo,mat);mesh.frustumCulled=false;mesh.userData.owned=true;
  group.add(mesh);
  return fn=>{
    for(let i=0;i<count;i++)fn((...args)=>{pos.array.set(args,i*6);},i);
    pos.needsUpdate=true;
  };
}
export function freeProps(group){
  group.traverse(m=>{
    if(!m.geometry)return;
    m.geometry.dispose();
    if(m.isInstancedMesh)m.dispose();
    if(m.userData.owned){
      if(m.userData.art)m.userData.art.dispose();
      m.material.dispose();
    }
  });
}
