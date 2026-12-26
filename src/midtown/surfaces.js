import * as T from 'three';
import {env} from '../shaders.js';

// Coordinates stay in the building's own frame. In particular reflections move
// with the viewer, while the masonry joints, snow and grime stay put.
const surfaceVertex=`
varying vec3 site, viewRay;
void main(){
  site=position;
  vec3 world=(modelMatrix*vec4(position,1.)).xyz;
  viewRay=(world-cameraPosition)*mat3(modelMatrix);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const shared=`
varying vec3 site, viewRay;
uniform float uNight,uSnow;
float hash12(vec2 p){
  vec3 t=fract(p.xyx*vec3(.1031,.1030,.0973));t+=dot(t,t.yzx+33.33);
  return fract((t.x+t.y)*t.z);
}
float grain(vec2 p){
  vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);
}
float field(vec2 p){return grain(p)*.56+grain(p*2.1)*.31+grain(p*5.7)*.13;}
float stripe(float x,float w){
  float aa=max(fwidth(x),.0001)*.63;
  return 1.-smoothstep(w-aa,w+aa,abs(x));
}
float sd(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,vec2(0)))+min(max(d.x,d.y),0.);}
float tile(vec2 p,vec2 scale,out float k){
  vec2 g=p/scale;
  g.x+=mod(floor(g.y),2.)*.5;
  k=hash12(floor(g));
  vec2 border=(.5-abs(fract(g)-.5))*scale;
  vec2 aa=max(fwidth(p)*.66,vec2(.001));
  vec2 seam=smoothstep(vec2(.008)-aa,vec2(.011)+aa,border);
  return seam.x*seam.y;
}`;
function mat(fragmentShader,options={}){
  return new T.ShaderMaterial({uniforms:{uNight:env.uNight,uSnow:env.uSnow},
    vertexShader:surfaceVertex,fragmentShader:shared+fragmentShader,...options});
}
export function paving(root){
  const g=new T.PlaneGeometry(59.35,17.58);
  g.rotateX(-Math.PI/2);g.translate(56.20,.024,0);
  const m=mat(`
    void main(){
      vec2 p=site.xz;
      vec3 v=normalize(viewRay);
      float f=field(p*1.55),rough=grain(p*32.);
      float z=abs(p.y);
      float edge=abs(z-3.26);
      bool trim=edge<.32||abs(z-5.87)<.2;
      float salt;
      float seams=tile(p,trim?vec2(.66,.23):vec2(1.31,.648),salt);
      vec3 cool=mix(vec3(.36,.397,.43),vec3(.13,.155,.205),uNight);
      vec3 base=cool*(.87+.21*salt+.08*(rough-.5)+.18*(f-.5))*(trim?.67:1.);
      float runner=stripe(edge-.276,.022)+stripe(edge-.217,.009)+stripe(z-5.91,.018);
      base+=vec3(.55,.36,.155)*min(1.,runner);
      // Screen-space-independent approximation of the facing display lights,
      // clipped at storefront height, broken up by rain in the stone.
      vec3 r=vec3(v.x,abs(v.y),v.z);
      float wet=field(p*vec2(4.,2.));
      r.x+=(wet-.5)*.068;
      r.z+=(grain(8.*p)-.5)*.080;
      float gap=(8.55-sign(r.z)*p.y)/max(.03,abs(r.z));
      vec2 store=vec2(p.x+r.x*gap,gap*r.y);
      float u=abs(fract((store.x-26.45)/7.35)-.5);
      float reflectShop=(1.-smoothstep(.26,.47,u))*(1.-smoothstep(2.25,5.,store.y));
      float refl=reflectShop*step(25.,store.x)*step(store.x,87.);
      float shine=pow(1.-abs(v.y),2.);
      float warm=exp(-abs(z-5.16)*.73)*.43+exp(-abs(8.3-z)*.6)*.67;
      float light=0.;
      for(int i=0;i<6;i++){
        float x=i==0?29.75:i==1?38.5:i==2?47.:i==3?55.5:i==4?(p.y>0.?64.:61.5):(p.y>0.?72.5:70.5);
        vec2 q=vec2(p.x-x,z-4.2);
        float d=length(q);
        light+=1.1/(1.+dot(q,q)*1.4);

        base*=.45+.55*smoothstep(.41,1.45,d);
      }
      // Warm streaks under each bank of lamps and the tree, mottled by the stone.
      float toTree=-p.x/min(r.x,-.02);
      float az=abs(p.y+toTree*r.z)+.9*(f-.5);
      float tree=(1.-smoothstep(1.,10.,az))*(1.-smoothstep(11.,31.,r.y*toTree));
      float spread=pow(max(.0,1.-az*.115),3.);
      float halo=exp(-abs(z-2.)*.4)*exp(-max(0.,p.x-27.)*.052);
      float pools=.14*halo+.18*warm+.25*light;
      vec3 golden=vec3(1.,.61,.28);
      vec3 sheen=(golden*(refl*.46+tree*(.23+.54*spread))+
                  vec3(.16,.21,.32)*(.3+.45*f))*(.21+.79*shine)*(.33+1.12*wet);
      base+=golden*pools*mix(.25,1.,uNight)+sheen*mix(.3,1.,uNight);
      base*=.69+.31*seams;
      float snow=smoothstep(.4,.68,f+.17*(rough-.5)+.08)*smoothstep(.05,.30,.64-abs(z-4.8)+f*.55);
      snow+=smoothstep(7.64,8.34,z+f*.67)*smoothstep(.30,.76,f);
      base=mix(base,vec3(.85,.90,1.)*mix(vec3(1.),vec3(.49,.45,.45)+pools*.73,uNight)*(.94+.11*rough),min(1.,snow)*uSnow);
      float shadow=(1.-smoothstep(.3,.95,abs(z-5.15)))*(.23+.77*smoothstep(.0,.32,light));
      float pad=1.-smoothstep(7.15,8.36,z);
      base*=.74+.26*pad;
      gl_FragColor=vec4(base*(1.-.45*shadow),1.);
    }`);
  const obj=new T.Mesh(g,m);
  obj.name='Channel Gardens • rain-polished granite';root.add(obj);
}
let glazing;
export function panes(root,sections){
  glazing ||= mat(`
    void main(){
      vec3 v=normalize(viewRay);
      float fres=pow(1.-abs(v.z),3.);
      float df=16.9/max(.12,abs(v.z));
      vec2 rp=vec2(site.x,site.y)+df*v.xy;
      float h=grain(vec2(rp.x*.8,rp.y*.12));
      float shop=(.09+.85*smoothstep(.38,.68,h))*(1.-smoothstep(2.6,4.7,rp.y));
      float b=field(site.xy*vec2(6.,1.8));
      float frost=(1.-smoothstep(.05,.239,site.y-.38+.35*(b-.5)))*uSnow;
      vec3 sky=mix(vec3(.48,.62,.76),vec3(.075,.098,.145),uNight);
      vec3 sheen=sky+vec3(.76,.50,.26)*shop;
      vec2 u=fract(rp/vec2(3.18,3.3)+vec2(0.,-.18));
      float room=(1.-smoothstep(.16,.286,abs(u.x-.5)))*(1.-smoothstep(.21,.35,abs(u.y-.5)));
      sheen+=room*vec3(.68,.45,.27)*(.18+.82*step(.43,hash12(floor(rp/vec2(3.18,3.3)))));
      sheen+=smoothstep(.884,1.,h)*.37;
      sheen=mix(sheen,vec3(.72,.77,.84),frost*.8);
      gl_FragColor=vec4(sheen,.16+fres*.43+frost*.34);
    }`,{transparent:true,depthWrite:false});
  const pos=[],idx=[];
  for(const [x,y,z,w,h] of sections){
    let i=pos.length/3;
    pos.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const o=new T.Mesh(g,glazing);o.renderOrder=3;o.name='Recessed storefront glass';root.add(o);
}
export function roofSurface(root){
  const g=new T.PlaneGeometry(41.59,14.9);g.rotateX(-Math.PI/2);g.translate(20.89,.032,7.53);
  const m=mat(`
    void main(){
      vec2 p=site.xz;
      float d=min(sd(p-vec2(17.73,6.48),vec2(1.38,3.1)),sd(p-vec2(29.99,9.62),vec2(3.33,2.75)));
      d=min(d,sd(p-vec2(36.36,5.59),vec2(1.5,3.29)));
      d=min(d,min(sd(p-vec2(7.47,8.2),vec2(4.84,5.38)),min(min(p.x,41.8-p.x),min(p.y,15.-p.y))-.17));
      float tiny=grain(p*36.),cloud=field(p*vec2(.82,1.44)), f=field(p*vec2(.48,1.87));
      d=min(d,sd(p-vec2(23.37,4.237),vec2(1.071,.75)));
      d=min(d,sd(p-vec2(27.92,12.695),vec2(.87,.47)));
      float piping=sd(p-vec2(27.45,2.43),vec2(9.15,.37));
      float a=sd(p-vec2(25.912,13.21),vec2(8.34,.57));
      a=min(a,sd(p-vec2(21.7,9.44),vec2(.56,3.98)));
      a=min(a,sd(p-vec2(17.95,11.9),vec2(.62,1.73)));
      a=min(a,sd(p-vec2(35.79,11.38),vec2(.55,2.37)));
      float walking=1.-smoothstep(-.42,.46,a+cloud*.72-.33);
      float stepIndex=floor((p.x-14.1)*1.94);
      vec2 boot=vec2((fract((p.x-14.1)*1.94)-.5)*.514,p.y-13.314-.115*cos(stepIndex*3.14)-.116*sin(p.x*.88));
      float prints=(1.-smoothstep(.86,1.3,length(boot*vec2(6.65,13.61))))*step(14.,p.x)*step(p.x,27.787);
      float k;
      float seam=tile(p,vec2(1.,1.9),k);
      vec3 gravel=vec3(.29,.31,.34)*(.82+.24*k+.22*tiny)*(.68+.32*seam);
      float loose=clamp(.72+.21*cloud+(f-.5)*.36-(.59-.13*f)*walking-.49*prints,.0,1.);
      float snow=smoothstep(.029,.54,loose-.32*(1.-smoothstep(.0,.4,d))+.1*(tiny-.5))*uSnow;
      vec3 col=mix(gravel,vec3(.86,.9,.99)*(.643+.26*f+.16*cloud+.077*tiny),snow);
      float lit=0.;
      for(int i=0;i<4;i++){
        vec2 src=i==0?vec2(17.75,9.9):i==1?vec2(27.9,12.54):i==2?vec2(23.37,4.5):vec2(36.3,9.23);
        vec2 off=p-src;
        lit+=1./(.98+.23*dot(off,off));
      }
      vec3 light=mix(vec3(.93,.94,1.),vec3(.31,.35,.48)+vec3(.71,.42,.18)*lit,uNight);
      float ao=.50+.28*smoothstep(.0,.39,d)+.22*smoothstep(.0,2.2,d);
      ao*=.64+.36*smoothstep(-.16,.68,piping);
      ao*=.84+.16*smoothstep(-.25,.8,sd(p-vec2(25.91,9.46),vec2(.774,.978)));
      gl_FragColor=vec4(col*light*ao,1.);
    }`);
  const obj=new T.Mesh(g,m);obj.name='Windblown snow and service path';root.add(obj);
}
