import * as T from 'three';
import {env} from '../shaders.js';
import {streetUniforms,streetFragment} from '../cycle/street-probe.js';
import {properties,shade,pulse,white,glass,gold,wood,hoop,v,smooth,tau} from './props.js';

function films(root,count){
  // Single-sided soap film, using the same footprint lookup as the wet
  // street glass. Light interference varies across the draining film.
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...env,...streetUniforms},
    vertexShader:`
      varying vec3 sphere,at;
      varying float k;
      void main(){
        vec4 mid=instanceMatrix*vec4(position,1.);
        sphere=mat3(modelMatrix)*normal;
        at=(modelMatrix*mid).xyz;
        k=float(gl_InstanceID)*3.913;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      uniform vec3 uSunDir;
      uniform float uNight,uSnow,uTime,uAutumn;
      varying vec3 sphere,at;
      varying float k;
      ${streetFragment}
      void main(){
        vec3 n=normalize(sphere),v=normalize(cameraPosition-at);
        vec3 ray=reflect(-v,n);
        float f=max(0.,dot(n,v)),rim=pow(1.-f,1.7);
        vec3 sky=mix(vec3(.665,.822,.964),vec3(.127,.24,.346),uNight);
        vec3 r=streetReflection(at,ray,sky,uNight,uSnow,uAutumn);
        float thickness=12.+5.*n.y+1.98*sin(4.*n.x+5.*n.y+k+.6*uTime)+k*.126;
        vec3 rgb=.58+.42*cos(thickness*sqrt(.32+.68*f*f)+vec3(.225,2.32,4.27));
        float shine=pow(max(0.,dot(ray,normalize(vec3(-.42,1.,.11)))),16.);
        float glint=pow(max(0.,dot(ray,uSunDir)),82.);
        vec3 film=mix(.097+1.17*r,rgb,.36+.48*rim);
        vec3 tint=film+(.2+.32*uNight)*rim+shine*.74+glint;
        float alpha=.075+.797*rim+.109*length(r)+.32*shine+.76*glint;
        gl_FragColor=vec4(tint,min(.96,alpha));
      }`
  });
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,22,14),material,count);
  mesh.name='Soap films • changing sky, foliage and façades';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;mesh.userData.owned=true;
  mesh.renderOrder=4;
  root.add(mesh);
  return mesh;
}

export function bubbleShow(root,site,body){
  const prop=properties(root,'Wire bubble wand'),tint=site.paint;
  const wand=prop(b=>{
    b.tube(0,-.076,0,0,.093,0,.018,tint,0,.16,9);
    b.tube(0,.08,0,0,.178,0,.007,gold,0,.55,8);
    hoop(b,0,.308,0,.112,.008,gold,28,1.229);
    hoop(b,0,.308,.002,.105,.003,white,28,1.196);
    b.orb(0,-.082,0,.021,.021,.021,glass,0,.34,10);
  });
  const tin=prop(b=>{
    b.tube(0,-.078,0,0,.053,0,.062,tint,0,.42,16,1.15);
    b.tube(0,.029,0,0,.055,0,.077,white,0,.11,16);
    b.tube(0,.056,0,0,.06,0,.068,glass,0,.04,16);
    for(let i=0;i<4;i++)b.orb(.054*Math.cos(i*1.88),.059,.046*Math.sin(i*1.88),.016,.014,.016,white,.03,.1,8);
  });
  const jar=prop(b=>{
    b.tube(0,.002,0,0,.247,0,.113,glass,0,.33,16,1.2);
    b.tube(0,.182,0,0,.208,0,.134,tint,0,.14,16);
    b.tube(0,.248,0,0,.263,0,.141,white,0,.27,16);
    b.tube(0,.264,0,0,.266,0,.126,0x476a73,0,.49,16);
    b.tube(.036,.105,.011,.084,.372,.058,.013,wood,0,.02,9);
    hoop(b,.084,.474,.058,.093,.007,tint);
  });
  jar.position.set(.374,.003,.154);shade(root,.374,.154,.255,.216);
  const count=26,mesh=films(root,count),mat=new T.Matrix4(),at=v();
  const particles=Array.from({length:count},(_,i)=>({i,age:-1,p:v(),r:0}));
  let delay=.08,slot=0,lastRing=-10,burst=0;
  function emit(t,lucky){
    const p=particles[slot++%count],i=p.i;
    p.age=0;p.lifetime=3.16+1.53*(Math.sin(i*11.1)*.5+.5);
    p.from=at.clone();
    p.side=.4*Math.sin(i*14.51+t);
    p.lift=.141+.18*(1+Math.sin(i*7.61));
    p.speed=1.013+.61*(.5+.5*Math.sin(i*81.26));
    p.r=lucky?.204+.106*Math.cos(i*27):.067+.096*(.5+.5*Math.sin(i*36.74));
    p.p.copy(at);
  }
  return function show({t,dt,age,gaze,pace,visitor,sound}){
    const flash=pulse(age,.31,1.58,.85),rise=.5+.5*Math.sin(t*2.45);
    const lift=.41*flash+.678*rise;
    const y=body.height*.651+.278*lift;
    body.pose(t,{turn:-.127+.13*rise,lean:.035-.043*lift,gaze,nod:.065-.202*lift,
      right:[-.207-.105*rise,y,.292+.036*lift,0,.43,1],
      left:[.184,body.height*.637,.223,0,0,1]});
    wand.position.copy(body.hands[0]);tin.position.copy(body.hands[1]);
    wand.rotation.set(.12+.09*flash,-.38-.34*Math.cos(t*1.4),.33*Math.cos(t*2.45));
    at.set(0,.308,0).applyQuaternion(wand.quaternion).add(wand.position);
    if(age>=0&&age<.44&&t-lastRing>1.03){burst=9;lastRing=t;delay=0;}
    delay-=dt;
    if(delay<=0&&(rise>.152||burst)){
      emit(t,burst>0?burst%3===0:rise>.97);
      if(burst)burst--;
      delay=burst?.068:.225+.12*rise;
    }
    let seen=0;
    for(const p of particles){
      if(p.age<0)continue;
      const u=(p.age+=dt),f=u/p.lifetime;
      p.p.x=p.from.x+p.side*u+.12*Math.sin(2.6*u+p.i);
      p.p.y=p.from.y+u*p.lift+.14*Math.sin(2.*u+p.i)*Math.min(1,u);
      p.p.z=p.from.z+u*p.speed+.14*Math.sin(1.4*u);
      const gap=p.p.distanceTo(visitor);
      const gust=smooth((2.85-gap)/2.43)*pace;
      p.p.x+=gust*(p.side>0?.65:-.65);
      p.p.y+=.175*gust;
      if(f>=1||gap<p.r+.488){
        if(f<1)sound('bubble',.89);
        p.age=-1;continue;
      }
      const r=p.r*smooth(u/.29)*smooth((1.-f)/.027);
      if(r<.003)continue;
      const w=.039*Math.sin(tau*u+p.i);
      mat.makeScale(r*(1+w),r*(1-w),r).setPosition(p.p);
      mesh.setMatrixAt(seen++,mat);
    }
    mesh.count=seen;mesh.instanceMatrix.needsUpdate=true;
    return {visible:seen};
  };
}
