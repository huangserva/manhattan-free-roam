import * as T from 'three';
import {seeded} from '../midtown/batch.js';
import {properties,shade,pulse,white,glass,gold,ink,wood,smooth,tau,v} from './props.js';
import {env} from '../shaders.js';

// Anchors and flight paths refer to the same leaf. No pasted burst
// sprite; a clump settles between passes and responds to a passing wheel.
function flakes(root,n){
  const geometry=new T.BufferGeometry();
  const shape=[[-.09,-1],[.04,-.49],[-.87,-.28],[-.56,.05],[-.71,.34],[-.2,.28],[0,1],[.26,.34],[.82,.41],[.63,.13],[.91,-.25],[.12,-.53]];
  const pts=[];
  for(let i=0;i<shape.length;i++){
    const a=shape[i],b=shape[(i+1)%shape.length];
    pts.push(0,.097,0,a[0],Math.sin(i)*.041,a[1],b[0],Math.sin(i+1)*.041,b[1]);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{uNight:env.uNight,uAutumn:env.uAutumn,uSnow:env.uSnow},
    vertexShader:`
      uniform float uNight,uAutumn,uSnow;
      varying vec3 v;
      void main(){
        vec3 leaf=mix(vec3(.42,.37,.15),vec3(.625,.311,.048),uAutumn);
        leaf=mix(leaf,vec3(.774,.821,.863),uSnow);
        float seed=float(gl_InstanceID);
        v=(leaf+vec3(.151*sin(9.43*seed),.098*sin(2.75*seed),.01))*(1.3+position.y*1.43)*(.91-.61*uNight);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 v;
      void main(){gl_FragColor=vec4(v,1.);}`
  });
  const m=new T.InstancedMesh(geometry,mat,n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.frustumCulled=false;m.userData.owned=true;root.add(m);
  return m;
}
export function sweeper(root,site,body){
  const prop=properties(root,'Street sweeper');
  const broom=prop(b=>{
    b.tube(0,.091,0,0,1.476,0,.017,wood,.011,.069,10);
    b.tube(0,1.426,0,0,1.541,0,.021,glass,.012,.165,8);
    b.box(0,.099,0,.383,.053,.106,site.paint);
    for(let i=0;i<13;i++)b.box((i-6)*.029,.036,0,.028,.071,.104,i%2?ink:0x48432e);
  });
  const can=prop(b=>{
    b.tube(0,.011,0,0,.419,0,.193,glass,0,.249,12,.86);
    b.tube(0,.373,0,0,.397,0,.177,gold,.02,.14,12);
    b.tube(0,.421,0,0,.445,0,.181,white);
    b.tube(0,.446,0,0,.45,0,.165,ink);
  });
  can.position.set(.443,.006,-.163);
  shade(root,.443,-.17,.332,.26);
  const n=47,flutter=flakes(root,n),rand=seeded(site.seed),mat=new T.Matrix4();
  const leaves=Array.from({length:n},()=>[rand()-.5,rand()-.5,rand(),rand(),rand()]);
  let impact=-3;
  const axis=v(),up=v(0,1,0);
  return function brush({t,age,gaze,visitor,pace,sound}){
    const salute=pulse(age,.513,1.691,.675);
    const r=Math.cos(t*3.35);
    const puff=smooth(1.-Math.max(0,Math.hypot(visitor.x,visitor.z)-4.3)/5.3)*pace;
    const blow=Math.max(salute,puff);
    if(blow>.46&&t-impact>3.5){sound('gust',.84);impact=t;}
    const foot=.339*r*(1-salute)-.174;
    broom.position.set(foot,.009+.009*r,.38);
    axis.set(.179-foot,1.356,-.23).normalize();
    broom.quaternion.setFromUnitVectors(up,axis);
    const hold=d=>[foot+axis.x*d,.009+axis.y*d,.38+axis.z*d,0,.15,1];
    const wave=hold(.945);
    wave[0]=wave[0]*(1-salute)+(-.326+.132*Math.sin(8*t))*salute;
    wave[1]+=salute*.552;
    body.pose(t,{tilt:.17-.143*salute,turn:-.13-.108*r,bend:.045-.038*salute,
      right:wave,left:hold(1.224),gaze:gaze*(.44+salute*.58),nod:.32-.384*salute});
    for(let i=0;i<n;i++){
      const [a,b,c,d,e]=leaves[i];
      const u=(t*.548+d)%1,th=3.42*u+tau*d,h=4*u*(1-u);
      const w=.035+.05*c;
      const x=.379*a-.239+.097*r+blow*h*(2.08*Math.cos(th)*c+.412);
      const z=.55+.294*b+(2.76+1.677*d)*h*blow;
      const y=.064+.014*e+.031*smooth(1-Math.abs(foot-x)*4)+blow*h*(.255+1.18*e);
      mat.makeRotationY(th*.32+e*6.42).multiply(temp.makeRotationX(h*e*4.23*blow));
      mat.scale(axis.set(w,w,w)).setPosition(x,y,z);
      flutter.setMatrixAt(i,mat);
    }
    flutter.instanceMatrix.needsUpdate=true;
    return {gust:blow};
  };
}
const temp=new T.Matrix4();
