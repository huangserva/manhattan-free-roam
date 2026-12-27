// The terra cotta medallions and sash reflections use the two existing
// float channels in a Kit. No imported picture of a façade, extra atlas
// of floors or render-to-texture pass.
import { streetFragment,streetUniforms } from '../cycle/street-probe.js';
import { iconMaterial } from './icons-kit.js';

import { displayCase } from './iron-displays.js';

const ceramic=streetFragment+displayCase+/* glsl */ `
uniform float uAutumn;
uniform float uEscapement;
float petal(float d,float r,float w,float aa){
  return 1.-smoothstep(w-aa,w+aa,abs(d-r));
}
vec3 tradeFace(float kind, vec2 st, vec3 n, vec3 eye, vec3 r, float dist) {
  if(kind>9.5){
    float a=uEscapement-st.x;
    float fire=smoothstep(.0,.186,a)*(1.-smoothstep(3.91,4.63,uEscapement));
    float intensity=.12+uNight*.91+fire*mix(3.88,1.64,uNight);
    return albedo*(.49+intensity);
  }
  float id=floor(st.x*.5+.0002);
  vec2 q=st-vec2(2.*id,0.);
  float dice=hash21(vec2(id,id*.113));
  float alt=hash21(vec2(id*.713,-id));
  vec2 aa=max(vec2(.0001),fwidth(q)*.51);
  float visibility=1.-smoothstep(.145,.49,max(aa.x,aa.y));
  float face=abs(dot(n,vec3(.93,.085,.35)));
  float grazing=1.-clamp(dot(n,eye),0.,1.);
  float exposure=max(0.,dot(r,uSunDir));
  float uplight=1.-smoothstep(5.,34.,wp.y);
  float edge=.55+.45*face;
  vec3 ambient=vec3(1.,.726,.43)*(.32+.33*uplight+.47*smoothstep(65.,84.,wp.y))*edge*uNight;
  vec3 lum=min(lambert(n,wp),mix(vec3(2.3),vec3(.65,.6,.54),uNight))+ambient;
  if(kind>8.5) {
    // Course joints are rebated, the quatrefoil is lighter on the upper rim.
    vec2 v=(q-.5)*2.;
    float radius=length(v);
    float lobes=1.-2.*abs(v.x*v.y)/max(.0001,dot(v,v));
    float a=max(.007,aa.x+aa.y);
    float centre=petal(radius,.205,.071,a)+petal(radius,.74,.048,a);
    float ring=petal(radius,.89,.018,a)+petal(radius,.398+.248*lobes,.073,a);
    float square=petal(max(abs(v.x),abs(v.y)),.953,.038,a);
    float base=mix(.89,1.,dice);
    float carved=(.21*centre+.22*ring-.105*square);
    float shadow=1.-.21*smoothstep(.88,.97,q.y);
    vec3 shade=albedo*base*lum*shadow;
    return shade*(1.+visibility*(carved-.109*(1.-ring)*(1.-centre)+v.y*.065));
  }
  bool shop=id>1500.;
  // Street lamps and trees carry across several windows as the rider
  // passes. The lower floor has a separate line of transom lights.
  float sky=smoothstep(.01,.74,r.y);
  vec3 reflected=mix(vec3(.101,.142,.182),vec3(.46,.686,.864),sky);
  reflected=mix(reflected,vec3(.037,.078,.115)+sky*.083,uNight);
  if(dist<77. && wp.y<33.){
    vec3 local=streetReflection(wp,r,reflected,uNight,uSnow,uAutumn);
    reflected=mix(local,reflected,smoothstep(52.,76.,dist));
  }
  float seam=shop?.766:.504;
  vec2 clip=min(q,1.-q);
  float sill=(1.-smoothstep(.019-aa.y,.019+aa.y,abs(q.y-seam)));
  float rail=1.-smoothstep(.023-aa.y,.023+aa.y,clip.y);
  float bar=1.-smoothstep(.044-aa.x,.044+aa.x,clip.x);
  if(shop)bar=max(bar,1.-smoothstep(.016-aa.x,.016+aa.x,abs(q.x-.5)));
  float shadow=1.-.34*smoothstep(.82,.99,q.y);
  // Lined roller blinds and curtains seen behind the two rails.
  vec2 inside=q+.097*vec2(dot(eye.xz,vec2(-n.z,n.x)),eye.y)/max(.32,dot(n,eye));
  float halfDrop=.43+.61*alt;
  float drop=smoothstep(halfDrop-aa.y-.012,halfDrop+aa.y+.012,q.y)*step(.34,dice);
  float sheer=(1.-smoothstep(.073,.21,min(inside.x,1.-inside.x)))*alt;
  float behind=mix(.36,.94,max(drop,sheer));
  vec3 dark=vec3(.071,.091,.108)+vec3(.28,.223,.16)*(behind-.33)*dice;
  float bulb=smoothstep(.46,.49,alt);
  vec3 warm=mix(vec3(.71,.78,.89),vec3(1.,.715,.39),step(.21,dice));
  float wallLamp=shop?(.53+.27*alt):(.02+.78*bulb*(.57+.41*dice));
  vec3 insideLight=mix(dark,warm*wallLamp*(1.-.45*drop),uNight);
  float fresnel=mix(.43+.16*sky,.94,grazing*grazing);
  vec3 pane=mix(insideLight,reflected,fresnel*mix(1.,.51,uNight));
  pane+=pow(exposure,96.)*uSunCol*.85;
  if(shop&&wp.y<5.26&&dist<99.)pane=windShop(q,id,n,eye,r,pane,reflected,dist);
  pane*=shadow*(.91+.16*dice);
  return mix(pane,albedo*lum*.77,visibility*max(max(sill,bar),rail));
}
`;
export const ironMaterial=()=>iconMaterial(ceramic,{...streetUniforms,uEscapement:{value:-1}});

// Add one rectangular glazed bay or relief between the two jambs. q.x
// increases from left to right with a blank unit between individual IDs.
export function panel(k,a,b,y,h,col,id=0,relief=false,store=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
  const s=k.b,kind=relief?9:8;
  const idx=s.start(4,2,col,0,0);
  for(let j=0;j<4;j++){
    const u=j===1||j===2,p=u?b:a,v=j>=2;
    s.glow=(store?1600+id:id)*2+Number(u);s.metal=kind+Number(v)*.01;
    s.vertex(p[0],v?y+h:y,p[1],-dz/w,0,dx/w);
  }
  s.quad(idx,idx+1,idx+2,idx+3);
}
