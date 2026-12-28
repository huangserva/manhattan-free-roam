// Jets are in world space, following a parabola from a brass nozzle to
// the inner pool. The ribbons taper into spray at the end of the fall.
// Three banks use the same draw and the same clock as the lit water.
import * as T from 'three';
import {env} from '../shaders.js';
import {ORIGIN,radial} from './circle-plan.js';

export function outlets(pools){
  const heads=[];
  for(const [id,pool] of pools.entries()){
    const n=Math.round((pool.b-pool.a)*16.5);
    for(let j=1;j<n;j++){
      const bearing=pool.a+(pool.b-pool.a)*j/n;
      heads.push({id,bearing,radius:19.72,lift:j%4===0?1.74:j%2===1?.66:1.15,target:16.7,
        tint:(j%4===0?1:.13)+id*2});
      if(j%2)heads.push({id,bearing,radius:16.2,lift:.46,target:18.77,tint:1.57+id*2});
    }
  }
  return heads;
}
export function streams(heads,wave,keel){
  const p=[],index=[],labels=[];
  for(const [idx,{bearing,radius,target,lift,tint}] of heads.entries()){
    const base=p.length/3;
    const [a,b]=radial(bearing,radius);
    for(let i=0;i<=20;i++){
      const t=i/20;
      for(let dir=-1;dir<=1;dir+=2){
        p.push(a,.342,b);
        labels.push(t,dir,lift,tint,idx*.4488,radius-target);
      }
      if(i>0){
        const j=base+2*i;
        index.push(j-2,j-1,j,j,j-1,j+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  const m=new T.InterleavedBuffer(new Float32Array(labels),6);
  g.setAttribute('ribbon',new T.InterleavedBufferAttribute(m,4,0));
  g.setAttribute('drop',new T.InterleavedBufferAttribute(m,2,4));
  g.setIndex(index);
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{...env,uKeel:{value:keel},uPulse:{value:wave},uCentre:{value:new T.Vector2(...ORIGIN)}},
    vertexShader:`
      attribute vec4 ribbon;
      attribute vec2 drop;
      uniform vec4 uPulse;
      uniform vec2 uCentre;
      uniform vec4 uKeel;
      uniform float uNight;
      varying vec4 streak;
      varying vec3 tone;
      void main(){
        float t=ribbon.x,sec=uPulse.x;
        vec2 dir=normalize(position.xz-uCentre);
        float progress=1.-smoothstep(.016,.226,1.-dot(dir,vec2(sin(uPulse.y),cos(uPulse.y))));
        float power=progress*uPulse.z;
        // Leave an opening in the light curtain directly behind the boat.
        float cove=(1.-smoothstep(.62,2.09,distance(uKeel.xy,uCentre+17.52*dir)))*uKeel.z;
        float tall=.74+.25*sin(drop.x+sec*1.77)+.21*sin(sec+dot(dir,vec2(10.,8.)));
        float head=ribbon.z*tall+.23+power*2.21+(1.34+.69*ribbon.z)*uPulse.w;
        head*=1.-.888*cove;
        float spray=sin(t*13.+sec*4.65+drop.x)*.1*t;
        vec3 axis=vec3(-dir.y,0.,dir.x);
        vec3 poi=position-vec3(dir.x,0.,dir.y)*drop.y*t;
        poi.y+=4.*head*t*(1.-t)-t*.111;
        vec3 path=normalize(vec3(-dir.x*drop.y,4.*head*(1.-2.*t),-dir.y*drop.y));
        vec3 width=cross(path,normalize(poi-cameraPosition));
        width=normalize(width+.0004*axis);
        poi+=spray*axis+width*ribbon.y*(.057+t*t*(.146+power*.061));
        float sparkle=ribbon.w+uPulse.w*.86+power*1.09;
        vec3 night=.54+.44*cos(sparkle+vec3(0.,2.07,4.06));
        tone=mix(vec3(.73,.897,.945),night*(.795+.929*power)+vec3(.026,.153,.26),uNight);
        tone=mix(tone,vec3(.099,.437,.616),.81*cove);
        streak=vec4(t,ribbon.y,drop.x,length(poi-cameraPosition));
        gl_Position=projectionMatrix*viewMatrix*vec4(poi,1.);
      }`,
    fragmentShader:`
      varying vec4 streak;
      varying vec3 tone;
      uniform vec4 uPulse;
      uniform float uFogDensity;
      uniform vec3 uFogCol;
      void main(){
        float t=streak.x,a=streak.y;
        float cycle=(streak.x-uPulse.x*1.122+streak.z)*29.;
        float glow=.82+.18*sin(6.283*cycle*.37+a*3.8);
        float rim=(1.-smoothstep(.27,.995,abs(a)));
        float thin=.45+.55*(1.-smoothstep(.08,.38,abs(a)));
        float fall=mix(.95,glow,smoothstep(.1,.61,t));
        float haze=streak.w*uFogDensity;
        vec3 col=glow*.19+tone*mix(.75,1.25,thin);
        gl_FragColor=vec4(mix(uFogCol,col,exp(-haze*haze)),rim*thin*fall*.724);
      }`
  });
  const spray=new T.Mesh(g,mat);spray.name='Three spray banks';
  g.boundingSphere=new T.Sphere(new T.Vector3(ORIGIN[0],3.15,ORIGIN[1]),24);
  return spray;
}
