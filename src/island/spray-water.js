// Spray from the volunteer's brass sprinkler. Flight times index the
// valve at *emission*, so the top of the fan never leads the handle.
import * as T from 'three';
import {COMMON,env} from '../shaders.js';
import {streetUniforms,streetFragment} from '../cycle/street-probe.js';
import {gravity,opening,hold,outlet} from './spray-path.js';

const air=/* glsl */`
uniform vec4 uValve; // local clock, time since bell, wet road, water shut-off
uniform vec3 uSunDir;
varying vec3 vPos;
varying vec4 vGlass;
varying vec2 vShape;
float powerAt(float t){
  float held=uValve.y-t;
  return smoothstep(0.,${opening},held)*(1.-smoothstep(${hold},${hold+.61},held));
}
const float g=${gravity},y0=${outlet.y},z0=${outlet.z};
vec3 spray(vec3 seed,float t,float kind,out vec3 velocity,inout float fade){
  float now=uValve.x-t;
  float p=powerAt(t);
  float up=2.79+4.87*p;
  float flight=(up+sqrt(up*up+2.*g*y0))/g;
  float reach=(2.54+4.51*p-z0)/flight;
  float fan=2.*seed.x-1.;
  float wave=sin(now*6.7+fan*3.)*.064+sin(now*12.)*.021;
  float flex=(seed.z-.5)*kind;
  float climb=up*(1.-.17*fan*fan + .083*(seed.y-.5)+.143*flex)+wave;
  float speed=reach*(1.-.061*abs(fan)+.064*flex);
  vec3 start=vec3(.058*fan,y0+.009*(seed.y-.5),z0);
  vec3 v=vec3((.9+.22*p)*fan+.26*flex+wave,climb,speed);
  float impact=(v.y+sqrt(v.y*v.y+2.*g*y0))/g;
  float s=min(impact,t);
  vec3 pos=start+(v-vec3(0.,.5*g*s,0.))*s;
  velocity=v-vec3(0.,g*s,0.);
  if(t>impact){
    float q=t-impact;
    float a=seed.z*19.;
    float w=(.55+1.38*seed.y);
    vec3 bounce=vec3(cos(a)*w,w,.54+sin(a)*w);
    pos+=q*(bounce-vec3(0.,.5*g*q,0.));
    velocity=bounce-vec3(0.,g*q,0.);
    fade*=kind*(1.-smoothstep(.02,.29,q));
  }
  fade*=smoothstep(.018,.078,pos.y) * (1.-smoothstep(uValve.w-.25,uValve.w,pos.z));
  return pos;
}
void project(vec3 pos,vec3 speed,vec2 plane){
  vec4 eye=modelViewMatrix*vec4(pos,1.);
  vec3 v=mat3(modelViewMatrix)*speed;
  vec2 along=v.xy+eye.xy*(v.z/max(.05,-eye.z));
  along/=max(length(along),.0001);
  eye.xy+=along*plane.y+vec2(-along.y,along.x)*plane.x;
  vPos=(modelMatrix*vec4(pos,1.)).xyz;
  gl_Position=projectionMatrix*eye;
}`;

const glass=/* glsl */`
uniform vec3 uSunDir,uSunCol;
uniform float uNight;
varying vec3 vPos;
varying vec4 vGlass;
varying vec2 vShape;
vec3 prism(vec3 ray,float t){
  // A faint arc at the anti-solar angle belongs to the viewer. Do not
  // paint a fixed rainbow on the surface or on night-time droplets.
  float theta=dot(-uSunDir,ray);
  vec3 d=(theta-vec3(.735,.748,.762))/.012;
  return max(vec3(0.),1.-d*d)*(.31+1.71*t)*(1.-uNight);
}
void main(){
  if(vGlass.a<.004)discard;
  vec3 ray=normalize(vPos-cameraPosition);
  float r=dot(vShape,vShape);
  float edge=1.-smoothstep(.06,.984,r);
  edge=mix(edge,edge*edge,vGlass.b);
  float sun=max(0.,dot(ray,uSunDir));
  vec3 light=mix(vec3(.28,.51,.68),vec3(.185,.368,.578),uNight);
  light+=.335*vGlass.g*vec3(.93,.95,1.);
  light+=uSunCol*(.052+.43*sun*sun)+prism(ray,vGlass.b);
  float glint=smoothstep(.789,.99,vGlass.r);
  float core=1.-smoothstep(0.,.64,r);
  light+=core*(.063+.829*glint);
  float bead=1.-smoothstep(.021,.165,dot(vShape-vec2(-.159,.126),vShape-vec2(-.159,.126)));
  light+=bead*(.78+1.17*glint)*vGlass.r*(1.-vGlass.b);
  gl_FragColor=vec4(light,edge*vGlass.a);
}`;

function patch(root,geom,uniforms,name,vertexShader,fragmentShader,order){
  const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,
    forceSinglePass:true,depthWrite:false,vertexShader,fragmentShader});
  const m=new T.Mesh(geom,mat);
  m.name=name;
  m.frustumCulled=false;
  m.renderOrder=order;
  m.userData.owned=true;
  root.add(m);
  return m;
}

const silk=air+/* glsl */`
void main(){
  float t=position.x,edge=position.y,k=position.z;
  float f=1.;
  vec3 v;
  vec3 p=spray(vec3(k,fract(k*7.45),.50),t,0.,v,f);
  float flash=sin((t-uValve.x)*73.+k*31.);
  float clear=1.-smoothstep(.11,.396+.515*powerAt(t),t);
  float spray=.009+.002*flash+.004*clear;
  project(p,v,vec2(edge*spray,0.));
  vShape=vec2(edge,0.);
  vGlass=vec4(.40+.26*flash,k,.077,f*clear*(.36+.18*flash));
}`;

const rain=air+/* glsl */`
attribute vec4 aSeed;
void main(){
  float t=fract(uValve.x/1.986+aSeed.w)*1.986;
  float f=1.;
  vec3 v;
  vec3 p=spray(aSeed.xyz,t,1.,v,f);
  float glint=.5+.5*sin(t*26.+aSeed.x*35.);
  float size=.004+.009*aSeed.y;
  float mist=step(.92,aSeed.w);
  size*=1.+mist*13.7;
  float h=mix(size+.0027*length(v),size*1.29,mist);
  project(p,v,position.xy*vec2(size,h));
  vShape=position.xy;
  vGlass=vec4(glint,aSeed.z,mist,f*mix(.35+.43*aSeed.w,.079,mist));
}`;

const splash=/* glsl */`
varying vec3 vPos;
varying vec2 vRoad;
void main(){
  vRoad=position.xz;
  vec4 p=modelMatrix*vec4(position,1.);
  vPos=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
// Wet only the lane hit by the fan. Feather the patch into the existing
// asphalt, using the same block-by-block reflection probe as the windows.
const asphalt=/* glsl */`
${COMMON}
${streetFragment}
uniform float uAutumn;
uniform vec4 uValve;
varying vec3 vPos;
varying vec2 vRoad;
void main(){
  vec2 uv=vRoad;
  float t=uValve.x;
  float rain=uValve.z;
  vec2 axis=uv-vec2(0.,2.25);
  float field=length(vec2(axis.x*.63,axis.y-clamp(axis.y,0.,4.07*rain)));
  float edge=field-.32*vnoise(uv*2.65)-.184*vnoise(uv*9.36);
  float wet=1.-smoothstep(.42,1.205,edge);
  wet*=smoothstep(.98,1.58,uv.y);
  wet*=1.-smoothstep(7.35,8.,uv.y);
  if(wet<.012)discard;
  float moved=smoothstep(1.19,2.19,uValve.y)*(1.-smoothstep(11.,12.11,uValve.y));
  vec2 tap=uv-vec2(0.,2.46+4.26*moved);
  vec2 delta=uv+(.155*sin(t*3.3))-(floor(uv*1.68)+.5)/1.68;
  float flick=length(delta)*32.-t*16.;
  float flash=cos(flick)*(1.-smoothstep(.25,1.94,length(tap)));
  float ring=sin(length(tap)*19.-t*12.4)/(1.+dot(tap,tap));
  vec2 ripple=vec2(.016*flash,.029*ring)+.118*(vec2(vnoise(uv*10.+t*.19),vnoise(uv*8.7))-.5);
  vec3 n=normalize(vec3(ripple.x,1.,ripple.y));
  vec3 look=normalize(vPos-cameraPosition);
  vec3 ray=reflect(look,n);
  vec3 gl=streetReflection(vPos,ray,uSkyCol,uNight,uSnow,uAutumn);
  float fresh=pow(1.-max(0.,-look.y),3.);
  vec3 base=mix(vec3(.016,.023,.031),gl,.137+.53*fresh);
  base+=.083*max(0.,flash)+pow(max(0.,dot(ray,uSunDir)),77.)*uSunCol;
  gl_FragColor=vec4(base,wet*(.51+.31*fresh));
}`;

export function water(root){
  const valve=new T.Vector4(0,-10,0,11);
  const uniforms={...env,...streetUniforms,uValve:{value:valve}};
  const jet=new T.BufferGeometry(),xyz=[],tri=[];
  const rows=13,n=72;
  for(let j=0;j<rows;j++){
    for(let i=0;i<=n;i++){
      const a=xyz.length/3;
      for(const e of [-1,1])xyz.push(1.805*i/n,e,(j+.5)/rows);
      if(i<n)tri.push(a,a+1,a+2,a+2,a+1,a+3);
    }
  }
  jet.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  jet.setIndex(tri);
  patch(root,jet,uniforms,'Fan • brass head',silk,glass,3);
  const beads=new T.InstancedBufferGeometry();
  beads.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  beads.setIndex([0,1,2,2,3,0]);
  beads.instanceCount=5393;
  const samples=new Float32Array(beads.instanceCount*4);
  let seed=90533;
  for(let i=0;i<samples.length;i++){
    seed=Math.imul(1664525,seed)+1013904223|0;
    samples[i]=(seed>>>0)/4294967296;
  }
  beads.setAttribute('aSeed',new T.InstancedBufferAttribute(samples,4));
  patch(root,beads,uniforms,'Fan • airborne mist',rain,glass,4);
  const lane=new T.PlaneGeometry(6,7.04).rotateX(-Math.PI/2).translate(0,.026,4.495);
  patch(root,lane,uniforms,'Fan • wet street',splash,asphalt,2);
  return valve;
}
