// Twin blue curtain walls. The slanted ends and the Broadway face use
// the same sky. Bends in the granite arcade split it into narrow panes.
import * as T from 'three';
import {COMMON,env} from '../shaders.js';
import {streetFragment,streetUniforms} from '../cycle/street-probe.js';
import {iconMaterial} from './icons-kit.js';

const blue=/* glsl */`
  uniform vec4 uFountain;
  uniform vec4 uKeel;
  uniform float uAutumn;

  vec3 skyline(vec3 w,vec3 r,float height){
    // Distant silhouettes share a world-space horizon, including their
    // spandrels. The nearer trees and storefronts use the street survey.
    vec2 st=normalize(r.xz+vec2(.0001));
    float az=atan(st.x,st.y);
    float tower=az*13.;
    float rise=hash21(vec2(1.76,floor(tower)));
    float pitch=r.y/(.05+length(r.xz))+.91*height;
    float horizon=.14+.39*rise+.035*hash21(vec2(4.9,floor(tower*2.)));
    float aa=max(.002,fwidth(pitch));
    float sky=smoothstep(horizon-aa,horizon+aa,pitch);
    vec3 tint=mix(vec3(.67,.82,.96),vec3(.126,.343,.576),smoothstep(-.12,1.,r.y));
    float cloud=vnoise(st*3.+r.y*6.)*.72+vnoise(st*11.+r.y*14.)*.28;
    tint+=.31*smoothstep(.49,.81,cloud);
    tint=mix(tint,vec3(.031,.057,.126),uNight);
    vec2 q=vec2(tower*7.,pitch*36.);
    float lamp=smoothstep(.72,.82,hash21(floor(q)));
    float blades=(1.-stripe(q.x,.074))*(1.-stripe(q.y,.084));
    vec3 city=mix(vec3(.11,.183,.232)*(.65+.48*rise),vec3(.012,.028,.05)+lamp*vec3(.37,.21,.078),uNight);
    city*=mix(.77,1.,blades);
    return mix(city,tint,sky);
  }
  vec3 tradeFace(float kind,vec2 unused,vec3 n,vec3 eye,vec3 r,float dist){
    vec3 tangent=vec3(n.z,0.,-n.x);
    float u=dot(wp-vec3(118.,0.,-1313.),tangent);
    float h=wp.y;
    float height=smoothstep(12.,226.,h);
    float edge=1.-clamp(dot(n,eye),0.,1.);
    float wall=abs(dot(n,vec3(.88,0.,.475)));
    if(kind>12.5){
      vec2 rel=wp.xz-vec2(177.4,-1279.3);
      float radius=length(rel);
      float theta=atan(rel.x,rel.y);
      float t=uFountain.x;
      float pulse=uFountain.z*(1.-smoothstep(.035,.214,1.-cos(theta-uFountain.y)))+uFountain.w;
      float big=vnoise(rel*1.76+vec2(t*.6,-t*.31));
      float small=vnoise(rel*8.3+vec2(.15,t*1.86));
      float rippled=big*.76+small*.24;
      float foam=1.-smoothstep(.085,.883,abs(radius-16.7+rippled*.4));
      float side=1.-smoothstep(.1,.45,abs(radius-18.77));
      float light=smoothstep(.11,.74,cos(105.*theta+.35*sin(t)+1.06*big));
      vec3 hue=.49+.46*cos(3.*theta+vec3(.1,2.1,4.16)+t*.36);
      float line=.32*side+.83*foam;
      vec3 sky=mix(vec3(.048,.24,.29),vec3(.53,.747,.796),edge*.67);
      vec3 base=mix(sky,vec3(.021,.073,.105)+hue*(line+.31*light+.6*pulse),uNight);
      vec3 colour=base*(.61+.91*rippled)+line*vec3(.493,.671,.738)*(.26+small);
      colour+=smoothstep(.722,.853,small+.23*rippled)*(.14+.32*light);
      if(uKeel.z>0.){
        vec2 drift=uKeel.xy-wp.xz;
        float d=length(drift);
        float shadow=(1.-smoothstep(.316,1.942,abs(drift.x)*.8+abs(drift.y)*.235))*uKeel.z;
        float wake=max(0.,.082-.093*d)*(1.+sin(33.*d-6.8*t+.673*small));
        vec3 pool=vec3(.018,.103,.168)*(.615+.714*small)+wake*vec3(.28,.69,.94);
        colour=mix(colour,pool,shadow);
        float halo=(1.-smoothstep(.136,.64,length(drift*vec2(1.,1.338))))*uKeel.z;
        colour*=1.-.756*halo;
        float aft=smoothstep(.234,.484,drift.y)*(1.-smoothstep(.5,2.1,drift.y));
        colour+=vec3(.914,.152,.03)*aft*pow(max(0.,1.-abs(drift.x+rippled*.253-.127)*1.83),1.4)*small*shadow;
        float elapsed=clamp(uKeel.w,0.,3.);
        float swell=abs(length(wp.xz-vec2(181.83,-1296.25))-.25-elapsed*1.526+.138*rippled);
        float ring=(1.-smoothstep(0.,.131,swell))*(1.-smoothstep(.226,1.93,elapsed));
        colour+=ring*vec3(.56,.83,1.)*smoothstep(-.02,.06,uKeel.w);
      }
      return colour;
    }
    if(kind>11.5){
      // Weathered pale granite. Narrow joints break at each return.
      vec2 q=vec2(u*.489,h*1.192);
      q.x+=.5*mod(floor(q.y),2.);
      float seams=max(stripe(q.x,.006),stripe(q.y,.011));
      vec2 fleck=wp.xy+vec2(.57*wp.z,-.21*wp.z);
      float grain=(hash21(floor(fleck*97.))-.5)*(1.-smoothstep(7.,24.,dist));
      float variation=.91+.12*hash21(floor(q))+.075*grain+.056*vnoise(fleck*1.33);
      vec3 lit=min(lambert(n,wp),vec3(2.17))+vec3(.205,.171,.136)*uNight;
      float spill=pow(max(0.,cos(2.341*u)),5.)*exp(-abs(h-5.)*.15);
      return albedo*(lit+uNight*spill*vec3(.62,.356,.179))*variation*(1.-.29*seams);
    }
    // Interior of the atrium and the small storefronts behind the cables.
    if(kind>10.5){
      float strips=stripe(u/1.33,.012)+stripe(h/2.48,.017);
      float globe=.36+.49*hash21(floor(vec2(u*.14,h*.24)));
      float glow=smoothstep(.46,.6,fract(h*.32))*globe;
      vec3 lamps=vec3(1.,.768,.47)*(.45+.38*uNight);
      return albedo*mix(.42,1.,wall)+lamps*glow+.092*strips;
    }
    float top=step(8.5,kind)*step(kind,9.5);
    vec2 q=vec2(u/mix(1.33,1.485,top),(h-5.8)/mix(5.71,3.59,top));
    vec2 pane=floor(q);
    float seed=hash21(pane);
    float g=(seed-.5)*.69+(hash21(pane*.57)-.5)*.35;
    vec3 ray=normalize(r+tangent*(.019*g+.0023*sin(q.y*6.28))+vec3(0.,.011*g,0.));
    vec3 envCol=skyline(wp,ray,height);
    if(kind<8.5&&dist<67.){
      vec3 street=streetReflection(wp,ray,envCol,uNight,uSnow,uAutumn);
      envCol=mix(envCol,street,.615*(1.-smoothstep(41.,67.,dist))*(1.-smoothstep(6.,22.,h)));
    }
    float reveal=1.-smoothstep(.07,.51,fwidth(q.x));
    float sill=stripe(q.y,mix(.064,.097,top));
    float joint=max(stripe(q.y,.013),stripe(q.x,.018));
    float vertical=stripe(q.x*.25,.010);
    float ribs=clamp(.93*joint+.42*vertical,0.,1.);
    // Parallax moves ceiling lights behind the mullions.
    vec2 room=q+vec2(dot(tangent,eye),eye.y*.42)/(.7+max(.0,dot(n,eye)));
    float transom=smoothstep(.64,.82,fract(room.y))*(1.-smoothstep(.90,.98,fract(room.y)));
    float shade=mix(.745+.255*smoothstep(.25,.72,fract(q.y)),.823,smoothstep(.23,.59,fwidth(q.y)));
    float group=hash21(vec2(floor(q.x*.245),pane.y)+3.89);
    float lit=smoothstep(.32+.11*top,.49+.11*top,group)*(.42+.58*mix(seed,.5,.8));
    vec3 lamp=mix(vec3(1.,.671,.376),vec3(.69,.865,1.),step(.73,hash21(pane+21.)));
    float sheen=pow(max(0.,dot(ray,uSunDir)),147.);
    float reflectivity=.56+.22*edge+.23*height+.13*g;
    vec3 glass=envCol*mix(vec3(.745,.942,1.06),vec3(.36,.691,.96),top)*reflectivity;
    glass+=mix(vec3(.036,.093,.126),vec3(.012,.023,.042),uNight)*(.59+.49*wall);
    glass+=lamp*lit*(.066+uNight*.952)*(.64+.27*transom*reveal+.16*seed)*shade;
    glass+=vec3(.73,.66,.567)*sheen*(.21+.79*wall)*(1.-uNight);
    glass*=1.-sill*mix(.32,.52,uNight);
    vec3 trim=mix(vec3(.23,.284,.318),vec3(.054,.108,.151),top)*mix(.73+.27*wall,.16,uNight);
    float glint=stripe(q.x-.035,.009)*reveal;
    vec3 col=mix(glass,trim,ribs*.87*reveal);
    col+=vec3(.12,.143,.159)*glint*(1.-uNight);
    return col;
  }`;

export function arcadeMaterial(wave,keel){
  return iconMaterial(streetFragment+blue,{...streetUniforms,uKeel:{value:keel},uFountain:{value:wave}});
}

// A separate translucent net only spans the clear opening. Behind it are
// the escalators, bridges, balustrades and hanging pieces, not a billboard.
export function cableNet(span){
  const p=new T.BufferGeometry(),vertices=[],tex=[],triangles=[];
  for(const [a,b,y,Y] of [[-.5*span.w,-2.5,0,3.99],[2.5,.5*span.w,0,3.99],[-.5*span.w,.5*span.w,3.99,32.62]]){
    const i=vertices.length/3;
    for(const [u,v] of [[a,y],[b,y],[b,Y],[a,Y]]){
      vertices.push(u,v,0);tex.push(u/span.w+.5,v/32.62);
    }
    triangles.push(i,i+1,i+2,i,i+2,i+3);
  }
  p.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  p.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  p.setIndex(triangles);
  const m=new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.DoubleSide,
    uniforms:{...env,...streetUniforms},
    vertexShader:`
      varying vec3 wp,n;
      varying vec2 st;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:COMMON+streetFragment+`
      varying vec3 wp,n;
      varying vec2 st;
      uniform float uAutumn;
      void main(){
        vec2 q=st*vec2(11.,14.);
        vec3 eye=normalize(cameraPosition-wp);
        vec3 nn=normalize(n+vec3(.008,.019,-.009)*(hash21(floor(q))-.5));
        vec3 r=reflect(-eye,nn);
        vec3 sky=mix(vec3(.576,.756,.879),vec3(.045,.084,.177),uNight);
        vec3 colour=streetReflection(wp,r,sky,uNight,uSnow,uAutumn);
        float edge=1.-abs(dot(nn,eye));
        float light=pow(max(.0,dot(r,uSunDir)),117.);
        float coating=.22+.18*smoothstep(.20,.93,st.y)+.43*edge+.026*vnoise(q*48.);
        gl_FragColor=vec4(applyFog(mix(colour,sky,.122)+.35*light*(1.-uNight),length(wp-cameraPosition)),coating*(1.-.32*uNight));
      }`
  });
  const net=new T.Mesh(p,m);
  const [x,z]=span.at(span.w/2,.042);
  net.position.set(x,0,z);net.rotation.y=span.angle;
  net.name='Tensioned glass';
  return net;
}
