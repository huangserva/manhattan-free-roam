// The road ribbon supplies distances in metres. Keep the aggregate in
// world space, but align joints, filled cracks and drains with the street.
import {pavingCuts} from '../island/resurfacing.js';
import {oldTar} from '../island/weathering.js';
import {utilityCovers} from '../island/castings.js';
const surface = /* glsl */ `
  uniform sampler2D uPaving;
  uniform float uPavingOn;
  float localWear(vec3 p, float eye){
    vec2 addr = westFifty(p);
    // Leave the independently lit, wet section of West 50th intact.
    float other = smoothstep(24.,38.,abs(addr.y-39.))+
                  smoothstep(156.,178.,abs(addr.x+49.));
    return (1.-smoothstep(39.,66.,eye)) * mix(1.,min(1.,other),uDistrict);
  }
`;

// Fractional run positions on a kerb face require no cuts in the mesh.
// Most grime is low down where runoff splashes up from the roadway.
export const kerbWear = /* glsl */ `
  ${surface}
  void kerbSurface(inout vec3 base, vec3 p, float along) {
    float eye=length(cameraPosition-p);
    float width=min(.2,fwidth(along)*.63+.0003);
    vec2 uv=(p.xz+vec2(p.y,-p.y))*.34;
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    if(eye>30. || uPavingOn<.5) return;
    float strength=localWear(p,eye)*(1.-smoothstep(16.,30.,eye));
    float grit=clamp((textureGrad(uPaving,uv,dx,dy).g-.477)*4.,-.85,.85);
    float s=along/1.5;
    float seam=(.5-abs(fract(s)-.5))*1.5;
    float joint=1.-smoothstep(-width,width,seam-(.007+.004*grit));
    float bevel=1.-smoothstep(.013,.028+width,seam);
    float age=hash21(vec2(floor(s),4.7))-.5;
    float damp=1.-smoothstep(.007,.108,p.y+.037*grit);
    float stone=.914+.23*grit+.114*age-.43*damp;
    stone+= (.14*bevel-.64*joint)*(1.-smoothstep(.012,.092,width));
    base*=mix(1.,stone,strength);
  }
`;

export const walkWear = /* glsl */ `
  ${surface}
  void walkSurface(inout vec3 base, vec3 p, vec2 s, float eye) {
    vec2 aa = fwidth(s) + .0005;
    vec2 uv = p.xz * .365;
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    if(abs(s.x) > 5. || eye > 38. || uPavingOn<.5) return;
    float strength = localWear(p,eye) * (1.-smoothstep(17.,38.,eye));
    float grit = clamp((textureGrad(uPaving,uv,dx,dy).g-.477)*4.,-.83,.83);
    // Two poured panels and narrower edging stones. Offset the end of a
    // stone from the slab joints. Each slab gets its own tint and scuff.
    float cap = step(1.36,abs(s.x));
    vec2 size = mix(vec2(1.36,1.53),vec2(.44,.77),cap);
    vec2 cell = vec2(abs(s.x)-1.36,s.y+.29*cap)/size;
    cell.y += floor(max(0.,cell.x))*.5;
    float key = hash21(mod(floor(cell)+vec2(sign(s.x)*9.,cap*11.),127.));
    vec2 d = (.5-abs(fract(cell)-.5))*size;
    vec2 w = min(aa*.69,vec2(.15));
    vec2 seam = 1.-smoothstep(-w,w,d-(.006+.004*grit));
    vec2 bevel = 1.-smoothstep(vec2(.008),vec2(.021)+w,d);
    float joint = max(seam.x,seam.y);
    float bevelLight = max(bevel.x,bevel.y);
    float close = 1.-smoothstep(.033,.16,max(aa.x,aa.y));
    vec3 tile = mix(vec3(.965,.974,.978),vec3(.919,.915,.884),cap);
    tile *= 1.+.108*(key-.5)+.18*grit;
    tile *= 1.+close*(.104*bevelLight-.478*joint)-
               .087*(1.-smoothstep(.012,.102,min(d.x,d.y)));
    base *= mix(vec3(1.),tile,strength);
  }
`;

export const roadWear = /* glsl */ `
  ${surface}
  uniform sampler2D uWear;
  uniform float uAutumn;

  // The drain is flush with the road. The opening and two banks of slots
  // fade together when the camera is too far away to resolve the bars.
  void drain(inout vec3 col, vec2 q, float pixel, float strength, float grit) {
    vec2 d=abs(q);
    if(d.y>.57 || d.x>.33) return;
    float border=max(d.x-.213,d.y-.421)+grit*.006;
    float iron=1.-smoothstep(-pixel,pixel,border);
    float surround=1.-smoothstep(.016,.062+pixel,border);
    vec3 metal=vec3(.185,.18,.169)*(1.+grit*.51);
    float frame=1.-smoothstep(.012,.027+pixel,abs(border+.01));
    float gap=max(max(d.x-.169,d.y-.366),.017-d.x);
    float apertures=1.-smoothstep(-pixel,pixel,gap);
    float slots=1.-smoothstep(.02-pixel,.02+pixel,abs(fract(q.y/.075)-.5)*.075);
    float detail=1.-smoothstep(.02,.066,pixel);
    float bolt=length(d-vec2(.173,.39));
    float rivet=1.-smoothstep(.009-pixel,.015+pixel,bolt);
    metal*=1.+detail*(.47*frame+.49*rivet)-.83*apertures*mix(.53,slots,detail);
    col=mix(col*(1.-surround*.33*strength),metal,iron*strength);
  }

  ${utilityCovers}
  ${pavingCuts}
  ${oldTar}
  float streetWear(inout vec3 asphalt, inout float paint, vec3 p, vec4 a, vec4 b, vec2 aa){
    float eye = length(cameraPosition-p);
    vec2 local = vec2(dot(p.xz,vec2(.8746,.4848)),dot(p.xz,vec2(.4848,-.8746)));
    vec2 uv=local*.255, dx=dFdx(uv), dy=dFdy(uv);
    vec2 ux=dFdx(a.yx), uy=dFdy(a.yx);
    vec2 mx=dFdx(local)/30.,my=dFdy(local)/30.;
    if(eye>=66.0 || uPavingOn<.5) return 0.;
    float strength = localWear(p,eye);
    vec3 chip = textureGrad(uPaving,uv,dx,dy).rgb;
    float grit = clamp((chip.g-.477)*3.8,-.87,.87);
    float variation = vnoise(local*vec2(.26,.31));
    float rut = 0.;
    float near = strength*(1.-smoothstep(16.,38.,eye));
    asphalt *= 1.+strength*(.45*grit+.206*(variation-.5)-.062*(1.-max(uSnow,uNight)));
    // The afternoon view at handlebar height. Broad aggregate mottling
    // stays visible past the fine grain's first mip. Rotate in world
    // space to avoid the impression of a repeating square of tarmac.
    float afternoon=near*uAutumn*(1.-max(uSnow,uNight));
    if(afternoon>.001){
      mat2 turn=mat2(.256,.322,-.322,.256);
      float bed=textureGrad(uPaving,turn*uv,turn*dx,turn*dy).g;
      float tone=clamp((bed-.477)*3.5,-.47,.42);
      asphalt*=1.+afternoon*(.33*tone+.15*grit+.064*(variation-.5)-.034);
      asphalt*=mix(vec3(1.),vec3(.954,.978,1.023),afternoon);
    }
    if(b.w<1.5 && b.x>.5 && a.w>.2){
      float lane = a.x/a.w+mod(b.y,2.)*.5*b.x;
      float wander = .28*(vnoise(vec2(floor(lane),a.y*.084))-.5);
      float track = abs((fract(lane)-.5)*a.w+wander);
      float edge = (1.-.5*mod(b.y,2.))*b.x*a.w-abs(a.x);
      rut = (1.-smoothstep(.08,.38+aa.x,abs(track-.77))) * smoothstep(.15,.48,edge);
      rut *= .35+.65*variation;
      asphalt *= 1.-(strength*.243+.105*afternoon)*rut;
      scuff(asphalt,local/30.,mx,my,afternoon,rut);
      float pixel = min(.25,max(aa.x,aa.y));
      float lengthKey = mod(floor(a.z*4.+.5),241.);
      float endZone = smoothstep(8.9,10.2,min(a.y,a.z-a.y));
      // A rolled-in utility cut where the new asphalt meets the old.
      float section = floor(a.y/31.);
      float key = hash21(vec2(lengthKey,section)+.17);
      float centre = 11.7+section*31.+key*13.;
      float seed = fract(17.7*key);
      vec2 halfSize = vec2(.26+.88*seed,.55+1.91*fract(key*8.1));
      vec2 q = vec2(a.x-(fract(seed+.26)-.5)*min(9.,a.w*b.x),a.y-centre);
      q += vec2(-q.y,q.x)*(.081*(key-.68));
      vec2 box = abs(q)-halfSize;
      float d = max(box.x,box.y)+.063*grit+.165*(variation-.5);
      float exists = step(.43,key)*step(centre+9.,a.z)*smoothstep(.04,.32,edge);
      float cut = 1.-smoothstep(.009,.024+pixel,abs(d));
      float infill = 1.-smoothstep(-pixel,pixel,d);
      asphalt *= 1.-strength*exists*(.136*infill+.219*cut*(1.-smoothstep(.02,.085,pixel)));
      if(near>0. && endZone>0.){
        if(p.y<.005&&b.w>-.5&&afternoon>.01){
          float cutKey=hash21(vec2(lengthKey+.35,floor(a.y/47.)+.17));
          resurface(asphalt,a,afternoon*endZone,cutKey,aa,grit,variation,wander,vHalfRoad);
        }
        // Reorient a different slice of the repair mask every 13 metres.
        // Carry gradients through the folds to keep the mip level stable.
        float index = floor(a.y/13.);
        float roll = hash21(vec2(lengthKey,index)+.61);
        vec2 flip = step(vec2(.5),vec2(roll,fract(13.*roll)))*2.-1.;
        vec2 scale = vec2(1./13.,.147+.064*roll)*flip;
        mat2 fold = mat2(scale.x,.024*(roll-.45),.061*flip.x,scale.y);
        vec2 strip = fold*a.yx + vec2(roll*3.,roll*7.);
        vec2 scars = textureGrad(uWear,strip,fold*ux,fold*uy).rg;
        float soften = smoothstep(0.,.047,.5-abs(fract(a.y/13.)-.5));
        float wear = near*endZone*soften*(.52+.48*variation);
        asphalt *= 1.-wear*(.62*scars.x+.355*scars.y);
        // A meandering tar seam at the edge of a paving pass, with
        // islands of the old road left exposed. Work in street metres.
        if(afternoon>.02){
          float seam=vnoise(vec2(a.y*.79,roll*16.87));
          float drift=variation*.176+.036*grit+.17*wander+.146*(seam-.5);
          float joint=abs(abs(a.x)-(.616+.517*step(0.,a.x))*a.w-drift);
          float crust=1.-smoothstep(.004,.026+aa.x,joint);
          float tar=(1.-smoothstep(.012,.087,aa.x))*crust;
          float edgeWear=smoothstep(.23,.76,.47*roll+.58*seam+.39*grit);
          asphalt*=1.-afternoon*wear*(.147*scars.x+.109*scars.y+.456*tar*edgeWear);
          paint*=1.-afternoon*wear*.46*smoothstep(.25,.68,variation+.67*grit);
        }

        if(p.y<.005&&b.w>-.5&&vHalfRoad>=2.9)
          utilityRun(asphalt,a,b,pixel,near*endZone,grit,lengthKey,section);
        float gutter = vHalfRoad - abs(a.x);
        if(gutter<.76 && vHalfRoad>=3.25 && p.y<.005 && b.w>-.5){
          // Roughness, warm sediment and stains collect against the stone.
          float fade = near*endZone;
          float dust=1.-smoothstep(.07,.53,gutter+.127*grit+.18*(variation-.5));
          float curb=1.-smoothstep(0.,.108,gutter);
          asphalt *= 1.-fade*(.37*curb+.21*dust);
          asphalt += vec3(.085,.049,.012)*dust*fade*smoothstep(.04,.59,grit);
          float side = sign(a.x);
          if(uAutumn>.01 && gutter<.6){
            float row = floor(fract(roll*7.3+side*.24)*8.);
            vec2 zoom=vec2(1./11.,side/.60*.125);
            vec2 leafUV=vec2(a.y/11.,1.-(row+gutter/.60)*.125);
            float leaf=textureGrad(uWear,leafUV,ux*zoom,uy*zoom).b;
            vec3 litter=mix(vec3(.44,.261,.126),vec3(.726,.451,.152),leaf);
            float fringe=(1.-smoothstep(.44,.59,gutter))*smoothstep(.004,.062,gutter);
            asphalt=mix(asphalt,litter,fade*fringe*uAutumn*soften*smoothstep(.021,.49,leaf));
          }
          float drainAt = 15.+section*31. + 8.*key + side*2.41;
          if(drainAt+10.<a.z) drain(asphalt,vec2(gutter-.272,a.y-drainAt),pixel*.67,fade,grit);
        }
      }
    }
    // Exposed aggregate in weathered thermoplastic. Suppress subpixel chips.
    float pitting = smoothstep(.26,.59,.5*grit+.49*variation);
    paint *= 1.-strength*(.63*pitting+.15*rut+.07);
    return strength*clamp(.43+.27*grit+.58*rut+.47*(variation-.5),0.,1.);
  }
`;
