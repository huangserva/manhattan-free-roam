// Limestone blocks, night offices and tiled barrel vaults on Park Avenue.
// The local basis is shared with the structural plan, in metres.
import {iconMaterial} from './icons-kit.js';
import {streetFragment,streetUniforms} from '../cycle/street-probe.js';
import {site} from './park-arch-plan.js';

const faces=/* glsl */`
uniform float uAutumn;
uniform vec4 uDispatch;
const vec2 compass=vec2(${Math.cos(site.angle)},${Math.sin(site.angle)});
vec2 stationBasis(vec2 d){
  return vec2(dot(d,compass),dot(d,vec2(-compass.y,compass.x)));
}
float narrow(float v,float w){
  float fw=max(.001,fwidth(v)*.65);
  return 1.-smoothstep(w-fw,w+fw,abs(v));
}
vec3 tradeFace(float kind,vec2 cell,vec3 n,vec3 eye,vec3 r,float dist){
  vec2 q=stationBasis(wp.xz-vec2(665.9,233.));
  vec2 face=stationBasis(n.xz);
  bool side=abs(face.x)>abs(face.y);
  float x=side?q.y:q.x,y=wp.y;
  float detail=1.-smoothstep(16.,82.,dist);
  vec3 tungsten=vec3(1.,.59,.246),marble=vec3(.87,.84,.774);
  if(kind<8.5){
    vec2 uv=vec2(x,y)*vec2(.727,1.71);
    uv.x+=.5*mod(floor(uv.y),2.);
    float joint=max(stripe(uv.x,.004),stripe(uv.y,.009));
    float seed=hash21(floor(uv)+19.);
    float grain=(vnoise(uv*18.)-.5)*.12+(vnoise(uv*3.1)-.5)*.079;
    float soil=(1.-smoothstep(.0,1.7,y))*.29+(vnoise(vec2(x*1.6,y*.31))-.5)*.13;
    vec3 col=albedo*(1.+(seed-.46)*.068-joint*.21-soil+grain*detail);
    col=mix(col,SNOW,snowOn(n,wp,.84));
    float wash=pow(.5+.5*cos(x*2.16),2.)*.31+.31;
    float falloff=.39+.52*smoothstep(5.,20.,y);
    float glint=exp(-abs(y-17.)*.29)*.27;
    float stepLight=.36*exp(-.19*abs(y-127.));
    return col*(min(lambert(n,wp),vec3(1.9))+tungsten*uNight*
      (cell.x+wash*falloff+glint+stepLight));
  }
  if(kind<9.5){
    // Each strip is its own recessed bay. The centre line is passed
    // with the strip so the reveals never split windows at a corner.
    float col=x-cell.x;
    vec2 uv=vec2(col/max(cell.y,1.),(y-18.15)/3.747);
    vec2 key=vec2(floor(cell.x*1.2)+127.*float(side),floor(uv.y));
    float setLight=hash21(key),shade=hash21(key+21.);
    float angle=clamp(dot(n,eye),0.,1.);
    vec2 t=vec2(abs(uv.x),fract(uv.y));
    float bay=smoothstep(.086,.14,t.y)*(1.-smoothstep(.83,.87,t.y));
    float muntin=max(narrow(t.y-.57,.012),narrow(col,.033));
    float blind=.5+.5*smoothstep(.51+.5*shade,.58+.5*shade,t.y);
    float vis=max(0.,1.-smoothstep(.26,.88,fwidth(uv.y)));
    float glass=mix(.69,bay*(1.-.82*muntin),vis);
    float horiz=smoothstep(-.06,.83,r.y+.0018*y);
    float open=hash21(vec2(floor(9.*atan(r.x,r.z)),104.));
    vec3 outer=mix(vec3(.092,.105,.129),vec3(.39,.53,.64),horiz);
    outer*=.56+.44*smoothstep(.08,.32,horiz-.33*open);
    float blindHeight=step(.46,shade)*smoothstep(1.-.78*shade,1.02-.78*shade,t.y);
    vec3 venetian=marble*(.4+.23*shade)*(.87+.13*stripe(t.y*19.,.13));
    vec3 colDay=outer*(.83+.27*setLight)+.066*blind*marble+.29*pow(1.-angle,4.);
    colDay=mix(colDay,venetian,.83*blindHeight*vis);
    vec3 light=mix(tungsten,vec3(.65,.82,.97),smoothstep(.56,.91,shade));
    float on=mix(.36,smoothstep(.59,.62,setLight),vis);
    vec3 colNight=outer*.19+light*(.067+on*blind*(.84+.35*shade));
    vec3 sill=mix(vec3(.103,.105,.111),vec3(.065,.049,.034),uNight);
    return mix(sill,mix(colDay,colNight,uNight),glass);
  }
  if(kind<10.5){
    vec3 sky=mix(vec3(.5,.58,.61),vec3(.16,.32,.51),smoothstep(.1,.69,r.y))*mix(1.,.14,uNight);
    vec3 seen=sky;
    if(dist<92.)seen=mix(seen,streetReflection(wp,r,sky,uNight,uSnow,uAutumn),1.-smoothstep(54.,92.,dist));
    vec2 offset=stationBasis(eye.xz);
    float back=x-2.38*(side?offset.y:offset.x)/(.31+abs(dot(n,eye)));
    vec2 p=vec2(back,y-2.38*eye.y/(.31+abs(dot(n,eye))));
    vec2 panel=p*vec2(.53,.79);
    float trim=max(stripe(panel.x,.023),stripe(panel.y,.021));
    float bulb=length(vec2(fract(p.x*.35)-.5,p.y-4.2));
    vec3 rear=tungsten*(.27+.7*uNight)*(.24+.2*hash21(floor(panel))+.43*trim+
      .64*exp(-bulb*5.5)+.48*narrow(p.y-2.1,.05));
    float surface=mix(.539,.18,uNight)+.2*pow(1.-abs(dot(n,eye)),2.);
    return mix(rear,seen,surface)+.026;
  }
  if(kind<11.5){
    // Coffers follow the inside of the curved soffit. The reveal and
    // centre receive different colours even when the roof is in shade.
    float mid=q.x< -12.55 ? -14.94 : q.x<6.12 ? -6.80 : q.x<24.88 ? 19.04 : 28.;
    float spring=(cell.y<5.)?4.8:8.13;
    float arc=atan(q.x-mid,max(.001,y-spring));
    vec2 uv=vec2((q.y+23.)*.804,arc*max(2.,cell.y*.74));
    vec2 f=abs(fract(uv)-.5);
    float lip=max(f.x,f.y),a=max(.001,fwidth(lip));
    float recess=1.-smoothstep(.32-a,.32+a,lip);
    float bead=narrow(lip-.39,.033);
    float stud=1.-smoothstep(.059,.096,length(f));
    float fade=1.-smoothstep(.19,.68,a);
    float ring=narrow(length(f)-.223,.024);
    return albedo*(.628+fade*(-.201*recess+.195*bead+stud*.34+ring*.098));
  }
  vec2 surface=vec2(x,y)*vec2(1.25,2.4);
  float flute=stripe(surface.x,.06);
  return albedo*(.74+.26*flute+(.5-hash21(floor(surface)))*.15)
     *(.67+lambert(n,wp)*.62)+uNight*vec3(.06,.25,.32);
}
`;
const arches=/* glsl */`
vec3 projectLantern(vec3 col,vec3 localPoint,vec3 world,vec3 n){
  vec2 q=stationBasis(world.xz-vec2(665.9,233.));
  if(world.y>16.22||q.y< -30.5||q.y>30.6)return col;
  float depth=smoothstep(-26.,-17.,q.y)*(1.-smoothstep(15.,26.,q.y));
  vec3 warm=vec3(1.,.685,.388);
  float spot=pow(.5+.5*cos((q.y+23.)*1.04719755),5.);
  float sweep=(uDispatch.z>0.5)? .84:exp(-.038*pow(abs(q.y+26.-(uDispatch.x-1.42)*8.77),2.));
  float lit=smoothstep(.13,.63,uDispatch.x)*(1.-smoothstep(7.63,9.91,uDispatch.x))*sweep;
  float emitter=smoothstep(.5,1.01,traits.x)*(1.-step(7.5,traits.y));
  float arch=1.-smoothstep(13.11,16.21,world.y);
  vec3 wall=mix(col,col*(vec3(.33,.312,.30)+spot*warm*.18),depth*arch*(1.-emitter));
  return wall+arch*warm*(depth*(.028+.087*spot)+
    lit*(.08+.39*emitter+.093*col))*mix(.56,1.,uNight);
}
`;
export const archMaterial=dispatch=>iconMaterial(streetFragment+faces,{...streetUniforms,uDispatch:{value:dispatch}},arches);
