// The road ribbon supplies physical distances from the centre and along
// each stretch. Tyre wear bends with the lanes, aggregate stays in world
// space, even where a zebra is a second ribbon over the same carriageway.
export const roadWear = /* glsl */ `
  uniform sampler2D uPaving;
  uniform float uPavingOn;
  float streetWear(inout vec3 asphalt, inout float paint, vec3 p, vec4 a, vec4 b, vec2 aa){
    float eye = length(cameraPosition-p);
    if(eye>=66.0 || uPavingOn<.5) return 0.;
    vec2 addr = westFifty(p);
    // Leave the independently lit, wet section of West 50th intact.
    float other = smoothstep(24.,38.,abs(addr.y-39.))+
                  smoothstep(156.,178.,abs(addr.x+49.));
    float strength = (1.-smoothstep(39.,66.,eye)) * mix(1.,min(1.,other),uDistrict);
    vec2 local = vec2(dot(p.xz,vec2(.8746,.4848)),dot(p.xz,vec2(.4848,-.8746)));
    vec3 chip = texture2D(uPaving,local*.255).rgb;
    float grit = clamp((chip.g-.477)*3.8,-.87,.87);
    float variation = vnoise(local*vec2(.26,.31));
    float rut = 0.;
    if(b.w<1.5 && b.x>.5 && a.w>.2){
      float lane = a.x/a.w+mod(b.y,2.)*.5*b.x;
      float wander = .28*(vnoise(vec2(floor(lane),a.y*.084))-.5);
      float track = abs((fract(lane)-.5)*a.w+wander);
      float edge = (1.-.5*mod(b.y,2.))*b.x*a.w-abs(a.x);
      rut = (1.-smoothstep(.08,.38+aa.x,abs(track-.77))) * smoothstep(.15,.48,edge);
      rut *= .35+.65*variation;
      // Roadworks have a dark saw cut, newer infill, and a rough rolled
      // edge. Seed each intervention from a fixed point along the stretch.
      float section = floor(a.y/28.);
      float centre = 15.+section*28.;
      float key = hash21(vec2(a.z,section)+floor(b.xy)*4.7);
      float seed = fract(17.7*key);
      vec2 halfSize = vec2(.41+1.19*seed,.76+2.82*fract(key*8.1));
      vec2 box = abs(vec2(a.x-(key-.5)*min(10.,a.w*b.x),a.y-centre))-halfSize;
      float d = max(box.x,box.y)+.036*grit;
      float pixel = min(.4,max(aa.x,aa.y));
      float exists = step(.36,key)*step(centre+9.,a.z)*smoothstep(.04,.32,edge);
      float cut = 1.-smoothstep(.012,.026+pixel,abs(d));
      float infill = 1.-smoothstep(-pixel,pixel,d);
      asphalt *= 1.-strength*exists*(.16*infill+.24*cut);
    }
    asphalt *= 1.+strength*(.57*grit+.20*(variation-.5)-.29*rut);
    // Exposed aggregate in weathered thermoplastic. Suppress subpixel chips.
    float pitting = smoothstep(.26,.59,.5*grit+.49*variation);
    paint *= 1.-strength*(.63*pitting+.15*rut+.07);
    return strength*clamp(.43+.27*grit+.58*rut+.47*(variation-.5),0.,1.);
  }
`;
