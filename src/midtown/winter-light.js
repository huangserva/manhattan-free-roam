import * as T from 'three';
import {handheld} from './input-mode.js';
import {env} from '../shaders.js';
import {east,north} from './sites.js';
import streetA from './maps/tarmac.webp';
import streetB from './maps/tarmac-n.webp';
import {streetScan,wallMaps} from './finishes.js';
import pathA from './maps/walk.webp';
import pathB from './maps/walk-n.webp';

export const GLINT=6, CAST=7;
const prelude=`
  uniform float night,snow,time;
  uniform vec3 mist,sunRay;
  uniform sampler2D depthDay;
  uniform mat4 sunView;
  uniform float hasShade;
  varying vec3 W,P,N;
  float hash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float grain(vec2 p){
    vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
  float litAt(vec3 world,vec3 n){
    if(hasShade<.5 || night>.98)return 1.;
    vec3 h=(sunView*vec4(world+n*.026,1.)).xyz*.5+.5;
    float vignette=smoothstep(.38,.495,max(abs(h.x-.5),abs(h.y-.5)));
    if(vignette>.997||h.z<.0||h.z>1.)return 1.;
    float sun=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      float d=texture2D(depthDay,h.xy+vec2(float(i),float(j))/2048.).r;
      sun+=step(h.z-.00031,d);
    }
    return mix(sun/9.,1.,vignette);
  }
  vec3 air(vec3 col){
    float r=length(W-cameraPosition);
    vec3 haze=mix(vec3(.75,.79,.88),vec3(.167,.204,.266),night);
    return mix(col,haze,1.-exp(-r*mix(.0017,.0024,night)));
  }
`;
const vertex=`
  attribute vec3 shade;
  attribute vec2 fx;
  varying vec3 W,P,N,C;
  varying vec2 F;
  void main(){
    P=position;W=(modelMatrix*vec4(position,1.)).xyz;
    N=normalize(mat3(modelMatrix)*normal);
    C=shade;F=fx;
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
  }
`;
const finish=prelude+`
  uniform sampler2D brick,brickN,stone,stoneN;
  varying vec3 C; varying vec2 F;
  void main(){
    vec3 n=normalize(N),toEye=normalize(cameraPosition-W),alb=C;
    float y=P.y,metal=F.y,shine=max(0.,F.x),rough=.68;
    vec2 uv=P.xy;
    if(abs(n.y)>.7)uv=P.xz;
    vec3 t=normalize(vec3(n.z+.00002,0.,-n.x));
    if(abs(n.y)>.9)t=vec3(.8746,0.,.4848);
    vec3 b=cross(n,t);
    float dirt=grain(uv*.91),fleck=grain(uv*37.);
    if(F.x< -1.5&&F.x> -3.5){
      bool masonry=F.x> -2.5;
      uv/=masonry?3.86:3.2;
      vec3 tex=masonry?texture2D(brick,uv).rgb:texture2D(stone,uv).rgb;
      vec3 q=masonry?texture2D(brickN,uv).rgb:texture2D(stoneN,uv).rgb;
      n=normalize(n+((q.r-.5)*t+(q.g-.5)*b)*1.65);
      rough=.39+.58*q.b;
      if(masonry){
        float mortar=smoothstep(.49,.69,dot(tex,vec3(.24,.65,.11)));
        alb=mix(C*pow(tex/vec3(.51,.402,.35),vec3(1.31)),mix(C,vec3(.66,.60,.53),.76),mortar*.82);
      }else{
        alb=C*(.57+tex*1.05);
        // Cut and bed joints with a fine bevel along the top edge.
        float row=floor(P.y/.56);vec2 joint=fract(vec2(P.x/1.41+row*.5,P.y/.56));
        vec2 dist=min(joint,1.-joint)*vec2(1.41,.56);
        float aa=clamp(fwidth(uv.x+uv.y)*2.,.001,.04);
        alb*=.68+.32*smoothstep(.002,.009+aa,min(dist.x,dist.y))+.08*smoothstep(.974,.995,joint.y);
      }
      alb*=.91+.17*dirt;
    }else if(F.x < -3.5){
      // Varnished wood with grain following the frame or floor boards.
      vec2 wood=vec2(P.x+P.z*.49,P.y+P.z*.19);
      alb*=.85+.27*grain(wood*vec2(66.,1.1))+.065*fleck;rough=.33;
    }else alb*=.919+.095*fleck+.065*dirt;
    float up=clamp(n.y,0.,1.);
    float inside=(1.-smoothstep(-.42,.02,P.z))*(1.-smoothstep(3.1,4.4,y));
    float low=1.-smoothstep(3.5,7.,y);
    float oc=.76+.24*smoothstep(.05,.7,y);
    float cornice=.74+.26*smoothstep(0.,.44,abs(y-4.4));
    float rim=pow(1.-clamp(dot(n,toEye),.0,1.),3.);
    float l=max(.0,dot(sunRay,n));
    float beam=litAt(W,n)*l;
    vec3 r=reflect(-toEye,n);
    vec3 daylight=(vec3(.52,.58,.69)*(.77+.32*up)+vec3(.84,.69,.50)*beam)*mix(.86,1.,smoothstep(3.,17.,y));
    vec3 midnight=vec3(.221,.269,.374)*(.72+.59*up+.25*max(n.z,.0));
    float s=sin(P.x*1.57+1.8),pool=pow(.5+.5*s,3.);
    float lamp=exp(-abs(y-2.82)*.86)*(.42+.83*pool);
    float spill=smoothstep(-.28,.25,P.z)*(1.-smoothstep(.26,2.1,P.z));
    vec3 bounce=vec3(1.,.618,.31)*(.57*lamp+.13*low+spill*.16*low);
    float showroom=inside*(.68+.17*pool+.11*sin(y*2.75));
    bounce+=vec3(1.,.67,.36)*showroom;
    float cover=step(.69,n.y)*step(-.2,P.z)*smoothstep(.15,.38,y)*smoothstep(.34,.62,dirt*.58+fleck*.19+.32)*snow;
    cover*=step(0.,F.x)*step(F.x,.02)*(1.-.8*metal);
    alb=mix(alb,vec3(.845,.886,.941),cover*.97);
    vec3 diffuse=mix(daylight,midnight,night)+bounce*mix(.44,1.14,night);
    vec3 col=alb*diffuse*oc*cornice;
    float poles=pow(max(.0,.5+.5*cos(P.x*2.6+4.*r.x-1.8)),10.);
    float light=pow(max(.0,dot(r,sunRay)),mix(102.,4.,rough));
    vec3 envCol=mix(vec3(.048,.042,.046),vec3(.54,.66,.84),smoothstep(-.04,.6,r.y))*mix(.8,.23,night);
    envCol+=vec3(1.,.635,.31)*poles*(.18+.42*lamp+.21*low);
    col+=(envCol*(.38+rim*.67)+vec3(.93,.78,.57)*light*(1.-night)*.74)*metal;
    col+=alb*shine*mix(.45,1.14,night);
    gl_FragColor=vec4(air(col),1.);
  }
`;
let streetMaps;
export function prepareStreetMaps() {
  return streetMaps ||= Promise.all([
    streetScan(streetA,[122,122,113]),streetScan(streetB),wallMaps(),
    streetScan(pathA,[139,138,130]),streetScan(pathB)
  ])
    .catch(e=>{streetMaps=null; throw e;});
}
export async function lighting(renderer,scene,cars) {
  const [tarmac,tarmacN,{brick,brickN,stone,stoneN},path,pathN]=await prepareStreetMaps();
  const mini=handheld();
  const size=mini?1024:2048;
  const sunMap=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
  sunMap.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
  const rt=new T.WebGLRenderTarget(mini?320:608,mini?180:342,{type:T.UnsignedByteType});
  const mirrorCam=new T.PerspectiveCamera(), sunCam=new T.OrthographicCamera(-43,43,36,-36,.1,185);
  const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
  sunCam.layers.set(CAST);mirrorCam.layers.set(GLINT);
  const uniforms={night:env.uNight,time:env.uTime,snow:env.uSnow,mist:env.uFogCol,
    sunRay:{value:new T.Vector3(-.875,.74,.273).normalize()},hasShade:{value:0},
    sunView:{value:new T.Matrix4()}, depthDay:{value:sunMap.depthTexture},
    mirror:{value:rt.texture},lookUp:{value:new T.Matrix4()},hasWater:{value:0},
    tarmac,tarmacN,brick,brickN,stone,stoneN,path,pathN};
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:finish});
  for(const pair of Object.values(cars.dynamic))for(const o of Object.values(pair))o.layers.enable(GLINT);
  cars.lights.layers.enable(GLINT);
  const c=new T.Color(),camUp=new T.Vector3(),dir=new T.Vector3(),p=new T.Vector3(),last=new T.Vector3(1e5,0,0);
  let prev=new T.Quaternion(),lastTime=-1;
  function reflect(cam){
    const eye=cam.position,e=east(eye.x,eye.z),n=north(eye.x,eye.z);
    if(eye.y>44||Math.abs(n-40)>56){uniforms.hasWater.value=0;return;}
    cam.updateMatrixWorld(true);
    const old=renderer.getRenderTarget(),oldAlpha=renderer.getClearAlpha(),before=scene.overrideMaterial;
    renderer.getClearColor(c);
    try{
      if(env.uNight.value<.98 && p.distanceToSquared(eye)>17*17){
        p.copy(eye);
        const centre=new T.Vector3(465+e*.8746+41*.4848,10,-239.5+e*.4848-41*.8746);
        sunCam.position.copy(centre).addScaledVector(uniforms.sunRay.value,82);
        sunCam.lookAt(centre);sunCam.updateMatrixWorld(true);
        uniforms.sunView.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
        scene.overrideMaterial=depth;renderer.setRenderTarget(sunMap);
        renderer.clear();renderer.render(scene,sunCam);scene.overrideMaterial=before;
        uniforms.hasShade.value=1;
      }
      if(eye.y<.1||(Math.abs(n-40)>34&&(Math.abs(e-101)>51||n< -62))||eye.y>28){uniforms.hasWater.value=0;return;}
      if(last.distanceToSquared(eye)<.0009&&Math.abs(cam.quaternion.dot(prev))>.999998&&
        env.uTime.value-lastTime<.072&&env.uTime.value>=lastTime&&uniforms.hasWater.value>.5)return;
      last.copy(eye);prev.copy(cam.quaternion);lastTime=env.uTime.value;
      cam.getWorldDirection(dir);dir.y=-dir.y;
      camUp.set(0,1,0).applyQuaternion(cam.quaternion);camUp.y=-camUp.y;
      mirrorCam.position.copy(eye);mirrorCam.position.y=.045-eye.y;
      mirrorCam.up.copy(camUp);mirrorCam.lookAt(dir.add(mirrorCam.position));
      mirrorCam.fov=cam.fov+6;mirrorCam.aspect=cam.aspect;mirrorCam.far=115;
      mirrorCam.updateProjectionMatrix();mirrorCam.updateMatrixWorld(true);
      uniforms.lookUp.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(env.uNight.value>.5?0x151c29:0x9cb3ce,1);
      renderer.clear();renderer.render(scene,mirrorCam);
      uniforms.hasWater.value=1;
    }finally{
      scene.overrideMaterial=before;renderer.setRenderTarget(old);renderer.setClearColor(c,oldAlpha);
    }
  }
  return {uniforms,mat,reflect};
}
export {prelude,vertex};
