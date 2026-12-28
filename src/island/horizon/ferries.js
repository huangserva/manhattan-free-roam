// Commuter boats in the Hudson. Dimensions and route are designed for
// the game, not timetables or survey data. Local +X points to the bow.
// Hull, wake, and the flight collision boxes share one arc-length clock.
import * as T from 'three';
import {COMMON,env} from '../../shaders.js';

const waypoints=[
  [-2755,330],[-2535,-170],[-2140,-848],[-1710,-1625],[-1340,-2290],
  [-984,-2890],[-824,-3190],[-693,-3268],[-562,-3094],[-819,-2540],
  [-1173,-1930],[-1642,-1130],[-1890,-620],[-2193,-134],[-2488,481],
  [-2568,1086],[-2678,1630],[-2814,2310],[-2938,2920],[-3057,3770],
  [-3150,4470],[-3298,5122],[-3290,5744],[-3288,6059],[-3486,6230],
  [-3730,6207],[-3867,5860],[-3715,5012],[-3555,4135],[-3462,3125],
  [-3174,2280],[-2964,1610],[-2838,919]
];
export const channel=new T.CatmullRomCurve3(waypoints.map(([x,z])=>new T.Vector3(x,0,z)),true);
channel.arcLengthDivisions=2400;
export const length=channel.getLength(), pace=10.3;
export const stations=[0,.135,.245,.397,.458,.559,.651,.746,.853,.919];
export const location=(s,p=new T.Vector3())=>channel.getPointAt(((s%length)+length)%length/length,p);
const station=new T.Vector3(),before=new T.Vector3(),after=new T.Vector3();
export function course(s,p=station,h=after){
  location(s,p);
  location(s-6,before);
  location(s+6,h).sub(before).normalize();
  return Math.atan2(-h.z,h.x);
}

const cabin=()=>new T.ShaderMaterial({
  name:'Hudson • pilot house and double hull',uniforms:{...env},side:T.DoubleSide,
  vertexShader:`
    attribute vec4 finish;
    varying vec4 vTint;
    varying vec3 w,n;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      w=p.xyz;n=normalize(mat3(modelMatrix)*normal);vTint=finish;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:COMMON+`
    varying vec4 vTint;
    varying vec3 w,n;
    void main(){
      vec3 toEye=cameraPosition-w;
      float dist=length(toEye);
      vec3 face=gl_FrontFacing?n:-n;
      float day=clamp(.71+.46*dot(face,uSunDir)+.14*face.y,.39,1.15);
      vec3 col=mix(vTint.rgb*day,vTint.rgb*vec3(.21,.222,.259),uNight);
      vec3 r=reflect(-toEye/dist,face);
      if(vTint.a>.1 && vTint.a<.45){
        col+=mix(vec3(.069,.087,.125),vec3(.253,.29,.33),smoothstep(-.05,.18,r.y))*(1.-uNight);
        col+=vec3(.918,.648,.276)*uNight*.88;
      }
      if(vTint.a>.45)col+=vTint.rgb*(.42+uNight*1.34);
      col+=uSunCol*pow(max(.0,dot(r,uSunDir)),82.)*.35;
      gl_FragColor=vec4(applyFog(col,dist),1.);
    }`
});

// Metric sections taper in plan and lift at the waterline. Merge the
// coloured surfaces in one mesh per vessel, with no external models.
function cutter(paint){
  const p=[],f=[],c=new T.Color();
  function quad(a,b,d,e,hex,light=0){
    c.setHex(hex,T.LinearSRGBColorSpace);
    p.push(...a,...b,...d,...a,...d,...e);
    for(let k=0;k<6;k++)f.push(c.r,c.g,c.b,light);
  }
  function box(x,y,z,w,h,d,hex,light=0){
    const r=w/2,s=d/2;
    const A=[x-r,y,z-s],B=[x+r,y,z-s],D=[x+r,y,z+s],E=[x-r,y,z+s];
    const lift=([X,Y,Z])=>[X,Y+h,Z];
    const a=lift(A),b=lift(B),m=lift(D),e=lift(E);
    for(const q of [[a,e,m,b],[A,B,D,E],[A,a,b,B],[B,b,m,D],[D,m,e,E],[E,e,a,A]])quad(...q,hex,light);
  }
  const white=0xd9dbd7,iron=0x343b41,glass=0x102233;
  for(const side of [1,-1]){
    const hull=[[-16,1.34,.88],[-11,1.53,1.46],[8,1.53,1.44],[13,1.13,1.23],[16,.16,1.78]];
    for(let j=1;j<hull.length;j++){
      const [[x,w,h],[X,W,H]]=hull.slice(j-1,j+1);
      for(const d of [-1,1]){
        const z=side*3+d*w,Z=side*3+d*W;
        quad([x,-.16,z],[x,h,z],[X,H,Z],[X,-.16,Z],iron);
        quad([x,.55,z+.01*d],[x,h,z+.01*d],[X,H,Z+.01*d],[X,.55,Z+.01*d],paint);
      }
    }
    box(-15.68,0,side*3,.57,.96,2.77,iron);
    box(0,1.12,side*4.65,28.3,.32,.24,iron);
    box(.22,1.56,side*3.57,23,2.42,.32,white);
    for(let i=-10;i<=10;i+=2){
      box(i,2.12,side*3.755,1.81,1.37,.093,glass,.24);
      box(i,4.11,side*3.88,.064,.8,.076,iron);
    }
    box(.32,1.61,side*3.78,23,.37,.04,paint);
    box(.14,4.89,side*3.91,22.4,.071,.075,white);
    box(.14,4.55,side*3.91,22.4,.052,.075,white);
    box(8.46,4.63,side*2.67,4.8,1.4,.09,glass,.23);
    box(-10.65,4.07,side*2.2,1.3,1.78,1.16,paint);
    box(-10.65,5.85,side*2.2,1.12,.32,.91,iron);
    box(10.1,6.57,side*2.8,.36,.23,.21,side<0?0xfe432b:0x20ed89,1);
    for(let i=0;i<4;i++)box(i*2.22-6.28,4.16,2.24*side,1.9,.66,.61,0x567d94);
  }
  box(0,1.02,0,29,.52,9.27,white);
  box(-.37,1.51,0,23,2.4,7.24,white);
  box(-.32,3.86,0,25,.28,8.59,white);
  box(8.27,4.12,0,5.96,2.06,5.27,white);
  for(const z of [-1.72,0,1.72]){
    box(11.27,4.63,z,.087,1.41,1.6,glass,.23);
    box(11.16,2.08,z,.087,1.38,1.59,glass,.23);
  }
  box(8.49,6.16,0,6.67,.41,5.78,paint);
  box(7.8,6.56,0,.2,2.12,.2,white);
  box(7.8,8.47,0,1.61,.17,.24,white);
  box(7.8,8.65,0,.19,.27,.19,white,1);
  box(-14.05,1.54,0,.14,.99,7.88,iron);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('finish',new T.Float32BufferAttribute(f,4));
  geo.computeVertexNormals();geo.computeBoundingSphere();
  return geo;
}

const trail=()=>new T.ShaderMaterial({
  name:'Hudson • propeller wash',uniforms:{...env},transparent:true,
  side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`
    varying vec2 v;
    varying vec3 wp;
    void main(){
      v=uv;wp=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
  fragmentShader:COMMON+`
    varying vec2 v;
    varying vec3 wp;
    void main(){
      float aft=v.y,side=abs(v.x),dist=distance(wp,cameraPosition);
      float rough=vnoise(wp.xz*.54+uTime*.34);
      float jet=abs(side-3.15+rough-.6);
      float spread=abs(side-5.18-aft*.203+rough*1.85);
      float ripples=.5+.5*sin(3.1*spread-.088*aft+rough*3.);
      float plume=exp(-jet*jet/(7.+aft*.75))*exp(-aft*.015);
      float bow=exp(-spread*spread/(4.+.086*aft))*(.69+.46*ripples);
      float mixIn=1.-smoothstep(29.,217.,aft);
      float alpha=clamp(.87*plume+bow*.76,0.,1.)*mixIn*(.71+.48*rough);
      vec3 foam=mix(vec3(.842,.903,.91),vec3(.171,.242,.295),uNight);
      gl_FragColor=vec4(applyFog(foam,dist),alpha);
    }`
});

function ribbon(){
  const geo=new T.BufferGeometry(),uv=[],idx=[];
  for(let i=0;i<=23;i++){
    const j=i*2,t=i*10,w=12+t*.24;
    uv.push(-w,t,w,t);
    if(i<23)idx.push(j,j+2,j+1,j+1,j+2,j+3);
  }
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  return geo;
}

export function addFerries(scene,contacts){
  const mat=cabin(),wake=trail();
  const designs=[0x185585,0xdb6421,0x1b756e].map(cutter);
  const hulls=stations.map((start,i)=>{
    const boat=new T.Mesh(designs[i%3],mat),foam=new T.Mesh(ribbon(),wake);
    const size=[1,.91,1.18,.97][i%4];
    boat.scale.setScalar(size);boat.name='Hudson shuttle '+i;foam.name=boat.name+' • wake';
    foam.frustumCulled=false;
    scene.add(boat,foam);
    const body=contacts.box('ferry hull',0,0,0,31.7*size,4.12*size,9.35*size);
    const cabin=contacts.box('ferry bridge',0,4.12*size,0,6.54*size,2.45*size,5.76*size);
    return {start,size,boat,foam,body,cabin};
  });
  const p=new T.Vector3(),h=new T.Vector3();
  function update(time,eye){
    for(const {start,size,boat,foam,body,cabin} of hulls){
      const s=start*length+pace*time;
      const yaw=course(s,boat.position,h);
      boat.rotation.y=yaw;
      for(const box of [body,cabin]){
        box.c=h.x;box.s=-h.z;
        const off=box===body?0:8.5*size;
        contacts.moveShape(box,boat.position.x+h.x*off,boat.position.z+h.z*off);
      }
      const dist2=eye.distanceToSquared(boat.position);
      boat.visible=dist2<5000**2;
      foam.visible=dist2<4400**2;
      if(!foam.visible)continue;
      const {position,uv}=foam.geometry.attributes;
      for(let i=0;i<position.count;i+=2){
        course(s-size*13.-uv.getY(i),p,h);
        const w=uv.getX(i+1);
        position.setXYZ(i,p.x+h.z*w,.061,p.z-h.x*w);
        position.setXYZ(i+1,p.x-h.z*w,.061,p.z+h.x*w);
      }
      position.needsUpdate=true;
    }
  }
  return {hulls,update};
}
