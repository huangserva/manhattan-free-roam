import { SKY } from '../shaders.js';
import { streetFragment } from '../cycle/street-probe.js';

// The two spare channels in a street panel are bay and course coordinates.
// No extra texture or attribute for the rest of the city. Procedural grains
// follow local stone, not the camera; highlights follow the reflected ray.
export const tradeGlass = /* glsl */ `
${SKY}
${streetFragment}
uniform float uAutumn;

vec3 tradeFace(float kind, vec2 q, vec3 n, vec3 eye, vec3 r, float dist) {
  vec3 s=lambert(n,wp);
  vec3 l=min(s,mix(vec3(2.2),vec3(.78,.63,.55),uNight));
  float graz=1.-abs(dot(eye,n));
  float lit=max(.0,dot(r,uSunDir));
  float far=smoothstep(100.,540.,dist);
  vec2 dp=fwidth(q);
  float vis=1.-smoothstep(.31,1.03,max(dp.x,dp.y));
  if (kind<8.5) {
    // The four marble walls use opposing cuts from a single block.
    // Mirror both over the centre of the elevation and over each saw cut.
    vec2 slab=abs(q-vec2(26.,11.));
    vec2 cut=abs(fract(slab*vec2(.25,.5))*2.-1.);
    vec2 rock=vec2(cut.x*1.22+slab.x*.121,cut.y+slab.y*.094);
    float thread=vnoise(rock*5.24)*.33+vnoise(rock*16.2)*.153;
    float seam=abs(fract(rock.x*1.299+rock.y*.764+thread)-.5);
    float drift=vnoise(rock*.91+3.74)*.23;
    float ink=(1.-smoothstep(.018,.227,seam))*.244;
    ink+=(1.-smoothstep(.016,.072,abs(seam-.292)))*.084;
    float grain=(vnoise(rock*64.)-.5)*.092;
    float joint=max(stripe(q.x,.014),stripe(q.y,.007));
    float band=smoothstep(-1.,6.,q.y)*(1.-smoothstep(19.,23.,q.y));
    float strength=1.014+drift+(hash21(floor(slab))-.5)*.073;
    strength+=vis*(grain-.31*joint)-ink*mix(1.,.45,far);
    vec3 day=albedo*(min(l,vec3(1.23))*.68+.146)+vec3(.022,.026,.042)*graz;
    // Transmission falls much faster through the darker veins. Keep
    // headroom for the game's own bloom, especially in the centre slabs.
    float ribs=stripe(q.x,.042)*.34+stripe(q.y,.027)*.31;
    float filterLight=clamp((strength-.626)*1.98,.13,1.06);
    float depth=.61+.19*band+.16*vnoise(rock*.83);
    vec3 night=mix(vec3(.071,.065,.062),vec3(.79,.57,.283),filterLight*depth);
    night*=1.-ribs*vis;
    return mix(day*strength,night,uNight);
  }
  if(kind>11.5 && kind<12.5){
    // Deep, dark blade screens and ventilation grilles in the plinth.
    float blade=stripe(q.x,.12);
    float joint=stripe(q.y,.021);
    float grate=mix(.63,.36+blade*.85,vis)*(1.-.48*joint);
    return albedo*(l+uNight*.12)*grate+vec3(.12,.136,.15)*graz*blade;
  }
  bool tower=kind<9.5;
  bool lobby=kind>12.5;
  vec2 floorId=floor(q);
  vec2 uv=fract(q);
  float office=hash21(vec2(floorId.y,dot(floor(n.xz*14.),vec2(1.,31.))));
  vec2 key=vec2(floor(q.x*(tower?.41:.60)+office*2.15),floorId.y)+floor(n.xz*9.)*1.66;
  float zone=hash21(key), pane=hash21(floorId+floor(n.xz*9.)*3.);
  float open=step(tower?.529:.487,zone*.69+.217*pane+.093*office);
  float blind=smoothstep(mix(.34,1.04,pane),mix(.36,1.06,pane),uv.y);
  float ambient=smoothstep(1.,90.,wp.y);
  // Silhouettes of neighbouring towers in silver glass. Vary the horizon
  // with elevation, azimuth and the occasional projecting vertical fin.
  vec2 ray=normalize(r.xz+vec2(.00002));
  float edge=vnoise(ray*19.)*.57+.22*hash21(floor(ray*24.));
  float slope=r.y+ambient*.45;
  float lightSky=smoothstep(edge-.18,edge+.04,slope);
  float air=smoothstep(-.22,.83,slope);
  vec3 skyline=mix(vec3(.085,.119,.164),vec3(.49,.67,.82),air);
  skyline=mix(skyline,vec3(.77,.876,.94),lightSky*.48);
  skyline+=vec3(1.,.95,.83)*pow(lit,107.)*.62*(1.-uNight);
  // Use the game's cloud field and a metre-grid probe of the actual
  // opposite buildings and tree crowns, including winter foliage.
  vec3 d=normalize(vec3(r.x,max(.021,r.y),r.z));
  vec3 sky=skyAt(d);
  skyline=mix(skyline,sky,smoothstep(.05,.72,r.y)*.69);
  if(dist<34. && wp.y<28. && uStreetOrigin.w>.5) {
    vec3 local=streetReflection(wp,r,skyline,uNight,uSnow,uAutumn);
    skyline=mix(skyline,local,(1.-smoothstep(21.,34.,dist))*.875);
  }
  vec3 tint=mix(vec3(.53,.75,1.),vec3(1.,.69,.38),hash21(key+.63));
  vec3 radiance=tint*mix(.44,.89,pane)*open*(1.-blind*.63);
  radiance=mix(vec3(.163,.136,.115),radiance,vis);
  float view=pow(graz,3.);
  if(tower||lobby) {
    float line=stripe(q.x,.023);
    float band=stripe(q.y,.079);
    float plate=stripe(q.y+.16,.007);
    float jac=1.-smoothstep(.18,.77,dp.x);
    float shade=mix(.5,blind,vis);
    float h=pow(1.-abs(n.z),2.);
    vec3 glass=skyline*(.86+.14*view-.098*h)+vec3(.048,.069,.085);
    glass+=vec3(.21,.217,.204)*mix(.5,shade*.4+pane*.6,vis)*(.68-.48*lightSky);
    if(lobby){
      vec2 inside=uv-vec2(dot(eye,vec3(n.z,0.,-n.x)),eye.y)*.062/max(.233,dot(eye,n));
      float lightBar=(1.-smoothstep(.02,.045,abs(inside.y-.835)))*smoothstep(.02,.1,inside.x)*(1.-smoothstep(.86,.93,inside.x));
      float swath=.48+.44*smoothstep(.03,.69,inside.y);
      vec3 room=vec3(.127,.101,.08)*swath+vec3(.96,.721,.418)*lightBar*.48;
      glass=mix(room,glass,.47+.4*view);
      radiance=room*.58+radiance*.265;
    }
    glass=mix(glass,.18*skyline+vec3(.014,.041,.069)+radiance*(lobby?.84:.74),uNight);
    glass*=1.-band*(lobby?.69:.18+.38*uNight)-jac*(line*.43+plate*.15);
    glass*=1.-uNight*stripe(q.y-.819,.032)*.31;
    glass+=jac*stripe(q.x+.029,.008)*(.12+.13*graz);
    return glass;
  }
  // Individually framed sash windows. Set the bronze beads far enough
  // behind the stone piers that the reveals remain visible at street level.
  bool post=kind<10.5;
  float fade=1.-smoothstep(.062,.35,max(dp.x,dp.y));
  float head=post?.86:.803;
  float aw=post?.389:.316;
  float vertical=smoothstep(aw-.025,aw+.005,abs(uv.x-.5));
  float lintel=1.-smoothstep(.111,.134,uv.y)+smoothstep(head-.021,head,uv.y);
  float rails=max(max(stripe(q.x+.5,.016),stripe(q.y+.475,.013)),
        max(stripe(q.x*3.,.019),stripe(q.y+.353,.008))*.73);
  float bevel=max(stripe(q.y-head,.036),stripe(q.y-.11,.033));
  vec3 painted=albedo*(l+vec3(.22,.21,.185)*uNight)*(.92+.08*pane);
  vec3 bronze=mix(vec3(.099,.093,.075),vec3(.079,.175,.158),float(post));
  vec3 glass=skyline*(.546+.34*view)+vec3(.143,.144,.122)*(.29+.86*pane);
  glass=mix(glass,vec3(.51,.488,.421)*(.8+.17*pane),blind*.66*fade);
  glass=mix(glass,vec3(.044,.063,.097)+radiance,uNight);
  glass*=.75+.25*smoothstep(.06,.28,min(uv.x,1.-uv.x));
  glass=mix(glass,bronze*(.54+.53*l),rails*.95*fade);
  vec3 col=mix(glass,painted,max(vertical,lintel));
  col=mix(col,bronze*(l+.27),bevel*(1.-vertical)*fade);
  return mix(painted*.67+vec3(.045),col,vis);
}
`;
