// The podium is warm in the colonnade. The tower above it has a
// different pane pitch and an inset, silver anodised window assembly.
import {DoubleSide,ShaderMaterial} from 'three';
import {COMMON,env} from '../shaders.js';
import {streetFragment,streetUniforms} from '../cycle/street-probe.js';
import {iconMaterial} from './icons-kit.js';
import {site} from './park-arch-plan.js';

const frame=/* glsl */`
uniform float uAutumn;
const vec2 line=vec2(${Math.cos(site.angle)},${Math.sin(site.angle)});
vec2 terminal(vec2 d){
  return vec2(dot(d,line),dot(d,vec2(-line.y,line.x)));
}
vec3 outsideView(vec3 world,vec3 r,float dist){
  vec3 sky=mix(vec3(.71,.77,.81),vec3(.215,.429,.67),smoothstep(.0,.8,r.y));
  sky=mix(sky,vec3(.026,.043,.072),uNight);
  if(dist<89.)sky=mix(sky,streetReflection(world,r,sky,uNight,uSnow,uAutumn),1.-smoothstep(55.,89.,dist));
  return sky;
}`;
const facade=/* glsl */`
uniform vec4 uArrival;
vec3 tradeFace(float kind,vec2 cell,vec3 n,vec3 eye,vec3 r,float dist){
  vec2 q=terminal(wp.xz-vec2(665.9,233.))-vec2(7.1,52.42);
  vec2 axis=terminal(n.xz);
  float x=abs(axis.x)>.71?q.y:q.x;
  float y=wp.y;
  vec3 straw=vec3(1.,.708,.433);
  if(kind<8.5){
    // Vein-cut travertine. Staggered bedding, open pores and a warmer
    // base wash where the recessed downlights meet the square piers.
    vec2 sheet=vec2(x*.68,(y-.26)*.78);
    float jitter=hash21(floor(sheet));
    float joint=max(stripe(sheet.x,.0042),stripe(sheet.y,.0067));
    float lineY=y+.045*vnoise(vec2(.75*x,y*1.45));
    float closeUp=1.-smoothstep(21.,83.,dist);
    float vein=vnoise(vec2(x*1.62,lineY*29.+jitter*17.))-.5;
    float pore=smoothstep(.77,.88,vnoise(vec2(x*48.,y*129.)));
    vec3 grain=albedo*(1.-.24*joint+.08*(jitter-.5)+closeUp*(vein*.143-.23*pore));
    float wash=.49+.37*exp(-.38*abs(y-5.54))+.2*exp(-1.25*abs(y-.39));
    vec3 light=min(vec3(1.41),.91*lambert(n,wp))+.098;
    return grain*mix(light,straw*(.59+.25*abs(n.z))*wash,uNight);
  }
  if(kind<9.5){
    // A single span between mullions is one room. The shadow on
    // the blind follows its inner edge as the viewing angle changes.
    vec2 tangent=normalize(vec2(-axis.y,axis.x)+vec2(.00001));
    vec2 a=vec2(dot(q,tangent)/1.64,y<30.?(y-6.83)/3.85:(y-38.)*.25);
    vec2 room=floor(a);
    float grouped=hash21(vec2(floor(room.x*.43),room.y));
    float choice=hash21(room);
    float width=max(fwidth(a.x),fwidth(a.y));
    float detail=1.-smoothstep(.26,.83,width);
    vec2 pos=fract(a);
    float sill=stripe(a.y,.149),post=stripe(a.x,.049);
    float sharp=max(sill,post);
    float glass=mix(.61,1.-sharp,detail);
    float reflection=smoothstep(-.15,.54,r.y+.00147*y);
    float fall=.06+.19*hash21(vec2(floor(atan(r.x,r.z)*10.),67.));
    vec3 scene=mix(vec3(.085,.111,.125),vec3(.37,.51,.631),reflection);
    scene*=.53+.47*smoothstep(fall-.09,fall+.06,reflection);
    float cover=choice>.66?.61*grouped:0.;
    float shadow=1.-.39*smoothstep(.16,.79,pos.y);
    float open=mix(.47,smoothstep(.49,.55,grouped),detail);
    vec3 warm=mix(vec3(1.,.716,.43),vec3(.62,.793,1.),choice*choice);
    vec3 blind=vec3(.52,.532,.50)*(.88+.11*stripe(pos.y*19.,.18));
    vec3 daylight=mix(scene,blind,smoothstep(.862-cover,.937-cover,pos.y)*detail*step(.04,cover));
    daylight+=.137*pow(1.-abs(dot(eye,n)),3.);
    vec3 offices=mix(daylight,scene*.17+warm*(.041+(.59+.29*choice)*open*shadow),uNight);
    vec3 metal=mix(vec3(.242,.239,.22),vec3(.099,.090,.076),uNight);
    return mix(metal,offices,glass);
  }
  if(kind<10.5){
    // Satin brass with separate warm and black enamel on the two
    // sides of each blade in the suspended street sculpture.
    float face=max(.03,dot(n,eye));
    float gleam=pow(max(0.,dot(r,normalize(vec3(.19,.67,-.51)))),21.);
    vec3 c=albedo*(.49+face*.41+smoothstep(-.16,.45,r.y)*.19)+straw*.28*gleam;
    return c*(1.+cell.x*(.44+uNight*.57))+.079;
  }
  // Only the sheltered paving reflects the warm downlights. Extend
  // them into low-angle streaks while keeping the stone course visible.
  vec2 tile=q*vec2(.711,.98);
  float grain=hash21(floor(tile))-.5;
  float seam=max(stripe(tile.x,.006),stripe(tile.y,.008));
  vec2 hit=q+terminal(r.xz)*min(29.,5.32/max(.1,r.y));
  float lamp=length(vec2(fract(hit.x/3.283+.5)-.5,(hit.y-2.98)*.23));
  float sheen=.086+.16*pow(1.-abs(dot(eye,n)),3.);
  vec3 lit=mix(vec3(.584,.61,.62),vec3(.205,.149,.106),uNight);
  vec2 pier=vec2((fract(q.x/9.85)-.5)*9.85,q.y-.83);
  vec2 edge=max(abs(pier)-vec2(.82,.75),vec2(0.));
  float atBase=exp(-1.81*length(edge));
  float atWindow=exp(-2.13*abs(q.y-6.37));
  float shadow=1.-.346*atBase-.34*atWindow-.16*smoothstep(.3,5.5,q.y);
  float streak=1.-smoothstep(.075,.5,abs(fract(hit.x/3.283+.5)-.5));
  float glow=(.29+.71*streak)*exp(-2.6*lamp);
  return albedo*lit*shadow*(1.+grain*.146-.38*seam)+straw*sheen*glow;
}`;
const wash=/* glsl */`
vec3 projectLantern(vec3 c,vec3 v,vec3 p,vec3 n){
  if(p.y>6.92)return c;
  vec2 q=terminal(p.xz-vec2(665.9,233.))-vec2(7.1,52.42);
  if(q.y< -3.||q.y>14.)return c;
  float d=length(vec2(fract(q.x/3.283+.5)-.5,.135*(q.y-2.98)));
  float flare=.092*exp(-3.8*d)+.048*smoothstep(0.,5.,q.y);
  float sweep=1.-smoothstep(.1,4.6,abs(q.x-21.9+uArrival.x*10.));
  float tint=uArrival.x<0.?0.:uArrival.y>.5?.48:sweep;
  return c+vec3(1.,.629,.287)*(flare+.183*tint)*(.25+.75*uNight);
}`;
export function plazaMaterial(time){
  return iconMaterial(streetFragment+frame+facade,{...streetUniforms,uArrival:{value:time}},wash);
}

export function entranceGlass(){
  return new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
    uniforms:{...env,...streetUniforms},
    vertexShader:`
     varying vec3 world,normalW;
     void main(){
       world=(modelMatrix*vec4(position,1.)).xyz;
       normalW=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     }`,
    fragmentShader:COMMON+streetFragment+frame+`
     varying vec3 world,normalW;
     void main(){
       vec3 eye=normalize(cameraPosition-world),n=normalize(normalW);
       vec3 r=reflect(-eye,n);
       float dist=length(cameraPosition-world);
       vec3 outside=outsideView(world,r,dist);
       float angle=pow(1.-abs(dot(n,eye)),3.);
       vec3 tint=vec3(.116,.217,.234);
       vec3 glass=mix(outside,tint,.17);
       gl_FragColor=vec4(applyFog(glass,dist),mix(.34,.18,uNight)+.42*angle);
     }`
  });
}
