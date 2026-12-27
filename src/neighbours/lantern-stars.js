// A fan of flares behind the pediment. Times are on the projector's
// clock, so the trail follows the same path at low and high frame rates.
import * as T from 'three';
import {seeded} from '../midtown/batch.js';
import {stand} from './lantern-beam.js';

const finale=[
  [16.87,-9.66,20.42,0],[17.82,8.66,21.45,1],[18.76,-2.31,22.08,2],
  [19.71,11.62,19.76,0],[20.65,-11.81,19.87,2],[21.59,2.49,22.09,1],
  [22.54,7.7,21,0],[23.48,-6.11,21,1]
];
const rays=76,tail=14,slots=8;
export function lightsAt(spec,t,bells){
  let n=0;
  for(const [time,x,y,k] of finale){
    const age=t-time;
    if(age>=0&&age<2.73)spec[n++].set(x,y,age,k);
  }
  for(const bell of bells){
    const age=t-bell.t;
    if(age>=0&&age<2.61&&n<slots)spec[n++].set(bell.x*1.21,bell.y+11.37,age,bell.colour);
  }
  return n;
}

export function rockets(parent,night){
  const pos=[],flight=[],rand=seeded(6841);
  for(let s=0;s<slots;s++){
    for(let i=0;i<rays;i++){
      const y=(i+.5)/rays*2-1,r=Math.sqrt(1-y*y),a=i*2.39996323;
      const speed=i%6?4+.79*rand():1.66+1.65*rand();
      const seed=rand();
      for(let j=0;j<tail;j++){
        pos.push(r*Math.cos(a)*speed,y*speed,r*Math.sin(a)*speed);
        flight.push(s,j/(tail-1),seed);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('flight',new T.Float32BufferAttribute(flight,3));
  const shots=Array.from({length:slots},()=>new T.Vector4());
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{night,shell:{value:shots}},
    vertexShader:/*glsl*/`
      attribute vec3 flight;
      uniform vec4 shell[${slots}];
      uniform float night;
      varying vec4 tint;
      void main(){
        vec4 v=shell[int(flight.x)];
        v.y+=3.48;
        float a=flight.y,s=flight.z;
        float life=v.z-.354;
        float t=life-a*(.169+.13*s)-.061*s;
        vec3 center=vec3(v.xy,21.31+v.w*.85);
        vec3 point;
        vec3 gold=vec3(1.,.53,.092);
        vec3 color=v.w<.5?vec3(.21,.88,1.):v.w>1.5?vec3(1.,.19,.099):gold;
        float alpha=1.;
        if(t<0.){
          float h=clamp(1.+t/.354,0.,1.);
          point=center+vec3(-v.x*.072,-9.23,0.)*(1.-h);
          alpha=smoothstep(0.,.23,h)*.064;
          color=gold;
        }else{
          point=center+position*(1.-exp(-t*2.63));
          point.y-=1.66*t*t;
          point.x+=.27*t*t;
          alpha=(1.-smoothstep(.65+s*.74,1.67+.61*s,t))*(.78+.22*cos(34.*t+90.*s));
          alpha*=smoothstep(0.,.08,life);
        }
        vec4 eye=modelViewMatrix*vec4(point,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((1.-a*.62)*(5.3+5.5*s)*projectionMatrix[1][1]*19./max(1.,-eye.z),1.5,23.);
        tint=vec4(color,alpha*(1.-a)*(.16+.84*night));
      }`,
    fragmentShader:/*glsl*/`
      varying vec4 tint;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r=dot(uv,uv);
        float core=exp(-r*18.);
        vec3 color=tint.rgb*(2.1*core+.38*exp(-r*4.))+vec3(.48)*core*core;
        gl_FragColor=vec4(color,tint.a);
      }`
  });
  const lights=new T.Points(geometry,mat);
  lights.position.set(-stand.x,0,-stand.z);
  lights.name='Wall Street • chrysanthemums';
  lights.userData.owned=true;
  lights.frustumCulled=false;
  lights.visible=false;
  parent.add(lights);
  return (t,bells)=>{
    const count=lightsAt(shots,t,bells);
    geometry.setDrawRange(0,count*rays*tail);
    lights.visible=count>0;
  };
}
