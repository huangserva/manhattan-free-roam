// Shared display-space lighting, like the host game's materials. Keep little fittings in
// indexed batches, rather than giving every light, block and pipe its own draw call.
import * as T from 'three';
import { env } from '../shaders.js';

export function seeded(s) {
  return () => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296);
}
const geometries = new Map();
function primitive(k, make) {
  if (!geometries.has(k)) geometries.set(k, make());
  return geometries.get(k);
}
export function frame(parent, x, y, z, yaw = 0) {
  const g = new T.Group();
  g.position.set(x,y,z); g.rotation.y = yaw;
  parent.add(g);
  return g;
}
const materials = new Map();
function finishMaterial(mode) {
  if (materials.has(mode)) return materials.get(mode);
  const mat = new T.ShaderMaterial({
    uniforms: { uNight: env.uNight, uSnow: env.uSnow, sun: env.uSunDir, haze: env.uFogCol },
    defines: mode === 'roof' ? { ROOF: 1 } : {},
    vertexShader: `
      attribute vec3 shade;
      attribute vec2 fx;
      varying vec3 vAlbedo, vP, vN, vW;
      varying vec2 vFx;
      void main(){
        vN = mat3(modelMatrix)*normal;
        vP = position;
        vW = (modelMatrix*vec4(position,1.)).xyz;
        vFx=fx; vAlbedo=shade;
        gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
      }`,
    fragmentShader: `
      varying vec3 vAlbedo, vP, vN, vW;
      varying vec2 vFx;
      uniform vec3 sun,haze;
      uniform float uNight,uSnow;
      float h(vec2 p) {
        vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
      }
      void main(){
        vec3 n=normalize(vN),eye=normalize(cameraPosition-vW);
        float d=length(cameraPosition-vW), facing=max(0.,dot(n,eye));
        float top=max(0.,n.y), l=max(0.,dot(n,sun)),metal=vFx.y;
        vec3 col=vAlbedo;
        vec2 w=vW.xz+vW.y*vec2(.42,1.28);
        float grain = noise(w*34.)-.5;
        float fleck = noise(w*4.)-.5;
        col*=1.+(.14*grain+.09*fleck)*(1.-.8*metal);
        float direct=max(dot(n,normalize(vec3(.42,.67,.42))),0.);
        vec3 day=vec3(.53,.55,.6)+vec3(.43,.40,.34)*l+top*.12;
        vec3 r=reflect(-eye,n);
        float rim=pow(1.-facing,3.);
        float shine=pow(max(dot(r,normalize(vec3(.65,.49,.61))),0.),25.);
        float sky=smoothstep(-.25,.75,r.y);
        vec3 highlight=vec3(.2,.27,.38)*sky+vec3(.82,.61,.37)*(shine+.24*rim);
        #ifdef ROOF
          float weather=noise(vec2((vP.x+vP.z)*10.,vP.y*1.5));
          float dirt=(.5-weather)*.13+.14*(1.-smoothstep(0.,.45,vP.y));
          col*=1.-dirt;
          float lamp=0.;
          vec3 spill=vec3(0.);
          for(int i=0;i<4;i++){
            vec3 src=i==0?vec3(17.75,2.95,9.86):i==1?vec3(27.9,3.35,12.59):i==2?vec3(23.37,1.1,4.5):vec3(36.3,2.65,9.2);
            vec3 v=src-vP; v.xz=mat2(.877,.48,-.48,.877)*v.xz;
            float lum=(.16+.84*max(0.,dot(n,normalize(v))))/(.75+dot(v,v)*.29);
            lamp+=lum*1.8;
            spill+=vec3(1.,.69,.38)*pow(max(0.,dot(r,normalize(v))),12.)/(1.+.15*dot(v,v));
          }
          vec3 night=vec3(.24,.28,.37)+vec3(.24,.25,.33)*top+vec3(.14,.18,.26)*l+vec3(1.,.65,.34)*lamp;
          float snow=uSnow*step(.86,top)*step(.0,vFx.x)*step(vFx.x,.02)*smoothstep(-.2,.15,grain+.36+fleck);
          col=mix(col,vec3(.84,.89,.97)*(1.+grain*.09),snow*.91);
          highlight+=spill*uNight;
          vec3 rgb=col*mix(day,night,uNight)+highlight*metal*(1.-snow);
        #else
          float lamp=exp(-abs(3.-vP.y)*.92);
          float interior=1.-smoothstep(-.7,.08,vP.z);
          float occlamp=.60+.4*smoothstep(.0,.63,vP.y);
          float pool=.3+.7*pow(max(0.,cos(vP.x*2.447)),2.);
          float wall=smoothstep(1.15,1.60,-vP.z);
          float falloff=exp(-.78*abs(2.42-vP.y));
          vec3 night=vec3(.47,.38,.32)+vec3(.36,.235,.12)*(lamp+direct)+vec3(.06,.10,.18)*top;
          night+=vec3(.38,.23,.11)*interior;
          night*=mix(1.,.48+.64*pool*falloff,wall);
          night+=vec3(.27,.158,.056)*pool*falloff*interior;
          day*=1.-.38*interior;
          vec3 rgb=col*mix(day,night,uNight)*occlamp;
          vec3 glint=vec3(.92,.64,.30)*(.12+.45*lamp+.28*sky)*(.28+pow(.5+.5*cos(vP.x*2.5+r.x*3.),8.));
          rgb+=metal*(highlight+glint);
        #endif
        rgb+=vAlbedo*max(0.,vFx.x)*mix(.28,1.,uNight);
        gl_FragColor=vec4(mix(rgb,haze,smoothstep(75.,425.,d)*.30),1.);
      }`
  });
  materials.set(mode,mat);
  return mat;
}
const up = new T.Vector3(0,1,0), a=new T.Vector3(), b=new T.Vector3(), s=new T.Vector3();
const q=new T.Quaternion(), m=new T.Matrix4(), nm=new T.Matrix3(), euler=new T.Euler();
const v=new T.Vector3(), normal=new T.Vector3();
export class Batch {
  constructor(mode='front') {
    this.mode=mode;
    this.p=[];this.n=[];this.c=[];this.fx=[];this.i=[];
  }
  part(g, tint, light=0,metal=0) {
    const base=this.p.length/3, pos=g.attributes.position,n=g.attributes.normal;
    const r=((tint>>16)&255)/255, gr=((tint>>8)&255)/255,bl=(tint&255)/255;
    nm.getNormalMatrix(m);
    for(let j=0;j<pos.count;j++){
      v.fromBufferAttribute(pos,j).applyMatrix4(m);
      normal.fromBufferAttribute(n,j).applyNormalMatrix(nm);
      this.p.push(v.x,v.y,v.z); this.n.push(normal.x,normal.y,normal.z);
      this.c.push(r,gr,bl);this.fx.push(light,metal);
    }
    if(g.index) for(const id of g.index.array)this.i.push(base+id);
    else for(let j=0;j<pos.count;j++) this.i.push(base+j);
  }
  solid(g,x,y,z,w,h,d,tint,light=0,metal=0,rot=0){
    if(typeof rot==='number')q.setFromAxisAngle(up,rot);
    else q.setFromEuler(euler.set(...rot,'YXZ'));
    m.compose(a.set(x,y,z),q,s.set(w,h,d));
    this.part(g,tint,light,metal);
  }
  box(x,y,z,w,h,d,tint,light=0,metal=0,rot=0){
    this.solid(primitive('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,tint,light,metal,rot);
  }
  orb(x,y,z,w,h,d,tint,light=0,metal=0,lod=6){
    this.solid(primitive('s'+lod,()=>new T.SphereGeometry(1,lod,Math.max(4,lod>>1))),x,y,z,w,h,d,tint,light,metal);
  }
  tube(x,y,z,xt,yt,zt,r,tint,light=0,metal=0,N=8,top=1) {
    const g=primitive('c'+N+':'+top,()=>new T.CylinderGeometry(top,1,1,N));
    a.set(x,y,z); b.set(xt,yt,zt).sub(a);
    const len=b.length();
    if(len<.0001)return;
    m.compose(a.addScaledVector(b,.5),q.setFromUnitVectors(up,b.multiplyScalar(1/len)),s.set(r,len,r));
    this.part(g,tint,light,metal);
  }
  build(root, label, shadow=false){
    if(!this.i.length)return;
    const g=new T.BufferGeometry();
    for(const [key,arr,dim] of [['position',this.p,3],['normal',this.n,3],['shade',this.c,3],['fx',this.fx,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,dim));
    g.setIndex(this.i);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,finishMaterial(this.mode));mesh.name=label;
    if(shadow)mesh.layers.enable(1);
    root.add(mesh);return mesh;
  }
}

export class Bulbs {
  constructor(){this.p=[];this.c=[];this.s=[];}
  dot(x,y,z,size,k=1,tint=0xffc977){
    this.p.push(x,y,z); this.c.push(((tint>>16)&255)*k/255,((tint>>8)&255)*k/255,(tint&255)*k/255);this.s.push(size);
  }
  build(group,spread=1,emission=1){
    if(!this.s.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('tint',new T.Float32BufferAttribute(this.c,3));
    g.setAttribute('radius',new T.Float32BufferAttribute(this.s,1));
    const mat=new T.ShaderMaterial({uniforms:{night:env.uNight,spread:{value:spread},emission:{value:emission}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute vec3 tint; attribute float radius; varying vec3 c; uniform float spread, emission;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);c=tint*emission;gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(radius*spread*1160.*projectionMatrix[1][1]/max(.25,-p.z),1.7,72.);}`,
      fragmentShader:`uniform float night;varying vec3 c;void main(){
        float r=length(gl_PointCoord*2.-1.); float l=pow(max(1.-r,0.),3.);
        gl_FragColor=vec4(c*(l*2.7+.68*(1.-smoothstep(.11,.32,r)))*mix(.16,1.,night),1.);}`});
    const pts=new T.Points(g,mat);pts.name='Filament lights';pts.renderOrder=8;group.add(pts);
  }
}
