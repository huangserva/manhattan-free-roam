import * as T from 'three';
import { env } from '../shaders.js';

// All storefront glazing is a single transparent draw. The opening moves
// the real leaf vertices so raycasting and offline clearance checks agree.
let shared;
function glazing(){
  if(shared)return shared;
  shared=new T.ShaderMaterial({
    name:'Venue • brass-trimmed sliding glass',
    uniforms:{night:env.uNight,snow:env.uSnow},
    transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:/* glsl */`
      varying vec3 W,N;
      varying vec2 tc;
      varying float side;
      attribute float leaf;
      void main(){
        W=(modelMatrix*vec4(position,1.)).xyz;
        N=normalize(modelMatrix[2].xyz);
        tc=uv;side=leaf;
        // Use the CPU-composed model-view transform. At the northern end of the island
        // pre-multiplying projection and view hid letters a few mm above the fascia.
        gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
      }
    `,
    fragmentShader:/* glsl */`
      varying vec3 W,N;
      varying vec2 tc;
      varying float side;
      uniform float night,snow;
      float hash(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
      }
      void main(){
        if(side>1.5){
          vec2 q=abs(2.*tc-1.);
          float o=smoothstep(.0,.89,1.-dot(q,q));
          gl_FragColor=vec4(.039,.024,.019,o*(side-2.));
          return;
        }
        vec3 E=normalize(cameraPosition-W);
        float front=abs(dot(N,E)), edge=max(abs(tc.x-.5),abs(tc.y-.5));
        vec3 R=reflect(-E,N);
        vec3 hit=W+R*(16.3/max(front,.11));
        vec2 facade=vec2(dot(hit.xz,vec2(.846,.532)),hit.y);
        vec2 tile=facade/vec2(2.13,3.03);
        float row=hash(vec2(floor(facade.x/15.),13.));
        float sky=smoothstep(23.+29.*row,24.+29.*row,hit.y);
        float window=step(.53,hash(floor(tile)))*step(.21,fract(tile.x))*step(fract(tile.x),.8)*
                     step(.2,fract(tile.y))*step(fract(tile.y),.78);
        vec3 reflection=mix(vec3(.194,.243,.298),vec3(.637,.772,.897),sky);
        reflection=mix(reflection,mix(vec3(.073,.119,.176),vec3(.09,.153,.255),sky),night);
        reflection+=vec3(1.,.705,.429)*window*(1.-sky)*(.27+.59*night);
        float dirt=hash(floor(tc*vec2(225.,368.)));
        float frost=snow*smoothstep(.446,.503,edge)*(.1+.39*dirt);
        reflection=mix(reflection,vec3(.75,.79,.814),frost);
        float alpha=clamp(.104+.64*pow(1.-front,3.)+frost,.09,.81);
        if(abs(side)>.5){
          vec2 p=vec2(side*(tc.x-.5)+.5,tc.y);
          vec2 frame=min(p,1.-p);
          vec2 aa=clamp(fwidth(p)*.56,.0002,.028);
          float bars=1.-smoothstep(.011,.011+aa.y,abs(p.y-.413));
          float edge=max(1.-smoothstep(.03,.03+aa.x,frame.x),
                         1.-smoothstep(.026,.026+aa.y,frame.y));
          float pull=(1.-smoothstep(.013,.013+aa.x,abs(p.x-.141)))*
                     (1.-smoothstep(.088,.088+aa.y,abs(p.y-.485)));
          float seal=max(pull,max(bars,edge));
          vec3 brass=mix(vec3(.39,.224,.115),vec3(.93,.723,.403),.48+.42*cos(p.x*89.-R.x*4.));
          brass+=vec3(.22,.15,.078)*pull;
          reflection=mix(reflection,brass,seal);alpha=mix(alpha,1.,seal);
          // Opposing enamel arrows travel with the two physical glass leaves.
          vec2 q=(p-vec2(.35,.413))*vec2(1.15,2.59);
          float feather=clamp(fwidth(q.x),.001,.022);
          float disk=1.-smoothstep(.107,.107+feather,length(q));
          float arrow=1.-smoothstep(.015,.015+feather,abs(q.x+abs(q.y)*.83-.029));
          arrow*=1.-smoothstep(.055,.055+feather,abs(q.y));
          reflection=mix(reflection,mix(vec3(.036,.225,.182),vec3(.72,1.,.899),arrow),disk);
          alpha=mix(alpha,1.,disk);
        }
        gl_FragColor=vec4(reflection,alpha);
      }
    `
  });
  shared.forceSinglePass=true;
  return shared;
}

export function mountPanes(root,shadows){
  const points=[],uv=[],leaf=[],index=[];
  function pane(x,y,z,w,h,dir){
    const a=points.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      points.push(x+(u-.5)*w,y+(v-.5)*h,z);
      uv.push(u,v);leaf.push(dir);
    }
    index.push(a,a+1,a+2,a,a+2,a+3);
  }
  for(const [x,y,z,wx,wz,dx,dz,amount] of shadows){
    const a=points.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      points.push(x+(u-.5)*wx+(v-.5)*dz,y,z-(u-.5)*wz+(v-.5)*dx);
      uv.push(u,v);leaf.push(2+amount);
    }
    index.push(a,a+2,a+1,a,a+3,a+2);
  }
  for(const sign of [-1,1])pane(sign*2.307,1.562,-.092,2.06,2.08,0);
  pane(0,2.837,-.092,6.68,.361,0);
  const start=points.length/3;
  for(const sign of [-1,1])pane(sign*.575,1.323,.0,1.15,2.59,sign);
  const geo=new T.BufferGeometry();
  const p=new T.Float32BufferAttribute(points,3);
  geo.setAttribute('position',p.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('leaf',new T.Float32BufferAttribute(leaf,1));
  geo.setIndex(index);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,glazing());mesh.renderOrder=3;
  mesh.name='Front glazing and automatic doors';mesh.layers.enable(6);root.add(mesh);
  let progress=0;
  const data=root.userData;
  data.openAmount=0;
  data.step=(near,dt)=>{
    const elapsed=Number.isFinite(dt)?Math.max(0,dt):0;
    const next=T.MathUtils.clamp(progress+(near?1:-1)*elapsed/.36,0,1);
    if(next===progress)return;
    progress=next;
    const t=data.openAmount=progress*progress*(3-2*progress);
    for(let i=start;i<p.count;i++)p.setX(i,points[3*i]+leaf[i]*1.15*t);
    p.needsUpdate=true;
  };
  return ()=>{
    data.step=()=>{};
    mesh.removeFromParent();
    geo.dispose();
  };
}
