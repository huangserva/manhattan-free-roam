// World-locked aerial shading. Map values are unlit spatial data, never a
// colour overlay or a screenshot. Map north and scale match horizon.py.
// Only the full island uses these lookups. An older/offline host can still
// draw the old shoreline, light map and playable city if a file is missing.
export const air=/* glsl */`
uniform float uChart;
float aloft(){return smoothstep(17.,122.,cameraPosition.y);}
vec3 horizonLight(){
  vec3 sky=mix(vec3(.766,.802,.832),vec3(.199,.217,.297),uNight);
  return mix(uFogCol,sky,aloft());
}
`;

export const atlas=/* glsl */`
uniform sampler2D uHarbor;
vec2 chartUV(vec2 pos){
  return vec2(.5,.5+3776./26624.)+
   mat2(.874619707,-.48480962,.48480962,.874619707)*pos/vec2(13312.,26624.);
}
float survey(vec2 uv){
  vec2 inside=min(uv,1.-uv);
  return uChart*smoothstep(.0,.032,min(inside.x,inside.y));
}
float heightAt(float r){return 537.397*r*r;}
`;

// Warm arterial streets, cooler service streets. Distant roads use their
// actual centre lines after the detailed pavement tiles go out of range.
// Soft light extends under facades by metres, not to the tops of towers.
export const cityFloor=/* glsl */`
vec3 lamplight(vec2 p,float road,float spill,float grain){
  float hue=clamp(.22+road*.57+.37*(grain-.5),.0,1.);
  vec3 lamp=mix(vec3(.76,.829,.86),vec3(1.,.63,.283),hue);
  float pools=.82+.29*grain;
  return lamp*(pools*(.099+.372*road)*road+.148*spill);
}
vec3 blocksBelow(vec3 col, vec3 wp,float dist){
  vec2 uv=chartUV(wp.xz);
  float view=uChart*max(aloft(),smoothstep(440.,1500.,dist));
  if(view<.001)return col;
  vec3 area=texture2D(uHarbor,uv).rgb;
  float major=area.g, yard=smoothstep(.71,.91,area.b);
  vec3 wide=textureLod(uHarbor,uv,2.1).rgb;
  float grain=vnoise(wp.xz*.046);
  float mass=smoothstep(.018,.3,area.r);
  float farBank=1.-smoothstep(.541,.651,wide.b);
  float coverage=max(max(farBank,yard),smoothstep(1250.,2170.,dist));
  float scene=survey(uv);
  float superblock=textureLod(uHarbor,uv,3.1).r;
  vec3 base=mix(vec3(.276,.263,.245),vec3(.425,.408,.379),mass);
  base=mix(base,vec3(.16,.233,.166),yard*.94);
  base*=.681+.33*grain-.247*smoothstep(.025,.181,superblock);
  base=mix(base,vec3(.114,.142,.166),major);
  base=mix(vec3(.25,.244,.223),base,scene);
  base=mix(base,vec3(.6,.665,.728),uSnow*.73*(1.-major));
  base*=mix(vec3(.94,.937,.944),vec3(.128,.158,.208),uNight);
  vec3 remote=mix(col*mix(.675,.92,uNight),base,coverage);
  remote+=uNight*lamplight(wp.xz,major,wide.g,grain)*scene*(1.+.61*farBank);
  // Distant buildings lie outside the moving sun map. Use their mapped
  // heights to continue the same shadow direction across the river.
  if(farBank>.03 && uNight<.99){
    vec2 beam=uSunDir.xz/max(.1,uSunDir.y);
    float a=heightAt(textureLod(uHarbor,chartUV(wp.xz+beam*9.),.0).r);
    float b=heightAt(textureLod(uHarbor,chartUV(wp.xz+beam*31.),.75).r);
    float d=heightAt(textureLod(uHarbor,chartUV(wp.xz+beam*78.),1.13).r);
    float shadow=smoothstep(-2.,7.,max(max(a-9.,b-31.),d-78.));
    float light=smoothstep(.17,.63,wide.g);
    remote*=1.+farBank*scene*(.22+.36*light-.58*shadow)*(1.-uNight);
    remote+=vec3(.017,.028,.012)*farBank*scene*(1.-uNight);
  }
  return mix(col,remote,view);
}
`;

export const aerialWalls=/* glsl */`
vec3 skylight(vec3 col,vec3 wp,vec3 n,float seed,float lit,float dist){
  float a=aloft();
  if(a<=0.)return col;
  vec2 uv=chartUV(wp.xz);
  float mapOn=survey(uv);
  float plane=max(.0,n.y);
  float high=smoothstep(19.,123.,wp.y);
  vec3 c=col;
  if(uNight<.999){
    // Broad, slow patches of cloud shadow. A second scale breaks up the
    // regular grid of similarly proportioned blocks.
    float wind=texture2D(uClouds,wp.xz*.000082+vec2(.20+uTime*.000039,.45)).r;
    float sun=max(0.,dot(n,uSunDir));
    float direct=lit*smoothstep(.03,.48,sun);
    float shadow=(1.-direct)*(.355-.13*high);
    float cloud=.295*smoothstep(.413,.661,wind);
    float seam=0.;
    if(mapOn>.0){
      // Two levels of low frequency ambient occlusion and a long cast
      // shadow beyond the dynamic shadow camera. The cap is not its own
      // blocker. Use the actual wall normal to leave the local footprint.
      vec2 q=wp.xz+n.xz*6.;
      float rim=textureLod(uHarbor,chartUV(q),1.94).r;
      seam=mapOn*.255*smoothstep(wp.y*.64,wp.y*.64+21.,heightAt(rim));
      float far=smoothstep(.64,.98,distance(wp.xz,uShadowInfo.xy)/uShadowInfo.z);
      if(far>.001&&direct>.02){
        vec2 beam=uSunDir.xz/max(.1,uSunDir.y);
        vec3 heights=vec3(14.,45.,128.);
        vec3 h=vec3(textureLod(uHarbor,chartUV(q+beam*heights.x),.0).r,
                    textureLod(uHarbor,chartUV(q+beam*heights.y),.6).r,
                    textureLod(uHarbor,chartUV(q+beam*heights.z),1.6).r);
        vec3 occl=smoothstep(vec3(-6.),vec3(8.),537.397*h*h-heights-wp.y);
        shadow+=.55*far*mapOn*max(max(occl.x,occl.y),occl.z);
      }
    }
    vec3 city=c*(1.-shadow)*(1.-seam)*(1.-cloud);
    city*=mix(vec3(.892,.956,1.05),vec3(.981,.963,.916),direct);
    city+=smoothstep(66.,339.,wp.y)*sun*vec3(.028,.025,.021);
    c=mix(c,city,1.-uNight);
  }
  if(uNight>.0){
    // Blue light from the sky on the cap, warm light from the foot.
    vec3 ambient=vec3(.016,.026,.048)*(.34+.78*plane+.69*high);
    float salt=hash21(vec2(floor(seed*251.),13.));
    c+=uNight*(ambient+vec3(.026,.013,.004)*(1.-high)*salt);
    if(mapOn>.0){
      float spread=textureLod(uHarbor,chartUV(wp.xz+n.xz*7.),1.74).g;
      // An MSAA edge can extrapolate a near-vertical wall below the
      // street. Underground positions can never amplify the lamp falloff.
      float rise=.33+.9*exp(-max(.0,wp.y)*.048);
      c+=uNight*mapOn*rise*spread*vec3(.37,.20,.08);
    }
    c+=uNight*max(vec3(.0),col-.13)*(.15+.34*salt);
  }
  return mix(col,c,a);
}
`;

// Tar, gravel and silver-coated felt at block scale. Work in the local
// axes of each building. Fold the strip detail away before it aliases.
export const patches=/* glsl */`
vec3 roofField(vec3 felt,vec4 plan,vec2 hi,float key,float dist){
  vec2 p=plan.xy, lo=plan.zw;
  float strength=aloft();
  if(strength<=.001)return felt;
  vec2 uv=p+vec2(.031,.013)*key;
  float seed=hash21(vec2(key,71.4));
  vec3 tint=seed<.27?vec3(.245,.246,.249):seed<.58?vec3(.367,.335,.302):
            seed<.75?vec3(.45,.435,.392):vec3(.609,.599,.584);
  float repair=hash21(floor(uv/vec2(5.,6.))+key*.5);
  float grain=vnoise(uv*.191);
  float damp=vnoise(uv*.093+key*.05);
  float stripe=fract(uv.x*.64+.6*floor(uv.y*.043));
  float runs=(1.-smoothstep(.013,.112,abs(stripe-.5)))*(1.-smoothstep(100.,450.,dist));
  vec3 coal=mix(felt,tint,.86)*(.719+.21*grain+.167*repair+.22*(damp-.5)-.129*runs);
  vec2 room=min(p-lo,hi-p);
  float e=min(room.x,room.y);
  float px=max(.024,max(fwidth(p).x,fwidth(p).y));
  // Gravel, a zinc flashing band, runoff in the inner gutter and stains
  // from roof drains. The coordinates run along the longest wall.
  float lip=1.-smoothstep(.234-.44*px,.234+.44*px,e);
  float rim=(1.-smoothstep(.26,1.21+grain*.6+px*.44,e))*(1.-lip);
  float repeatBar=step(.619,seed);
  float folds=abs(fract((p.x-p.y)*.42)-.5)*2.;
  vec3 zinc=mix(vec3(.215,.221,.225),vec3(.574,.547,.473),repeatBar);
  zinc*=.83+.17*smoothstep(.014,.08+px*.43,folds);
  coal=mix(coal*(1.-.496*rim),zinc,lip);
  vec2 from=mod(uv,vec2(8.15,10.38));
  float vent=1.-smoothstep(.47,.54+px*.41,length(from-vec2(2.,6.)));
  float pipe=1.-smoothstep(.19,.33+px*.43,length(from-vec2(2.14,5.89)));
  coal+=step(.46,seed)*smoothstep(.43,1.58,e)*(pipe*vec3(.33)-vent*coal*.76);
  return mix(felt,coal,strength*(1.-smoothstep(480.,2040.,dist)));
}
`;


// River normals change both the reflected skyline and the sky. Project
// world position rather than screen UV, so zooms and cropped views align.
export const estuary=/* glsl */`
uniform sampler2D uReturn;
uniform mat4 uReturnMatrix;
uniform float uReflect;
vec3 harbor(vec3 wp,vec3 view,float dist){
  vec2 p=wp.xz,uv=chartUV(p);
  float bound=survey(uv);
  float t=uTime;
  vec2 current=mat2(.95,-.312,.312,.95)*p;
  vec2 wave=texture2D(uClouds,current*vec2(.00125,.00342)+t*vec2(.00037,-.00069)).rg;
  vec2 tex=texture2D(uClouds,current*vec2(.027,.070)+t*vec2(-.012,.026)).rg;
  vec2 grain=texture2D(uClouds,current*vec2(.0057,.021)+t*vec2(.0024,.0063)).rg;
  vec2 longWave=texture2D(uClouds,current*.000137+vec2(.423,.376)+t*.000019).rg;
  float fine=1.-smoothstep(38.,674.,dist);
  float flow=clamp(.6*longWave.g+.3*wave.r+.21*grain.g,.0,1.);
  float ripples=.56*(grain.r-.5)+(wave.r-.5)*.24+(tex.r-.5)*(.39+.56*fine);
  vec2 slope=(grain-.5)*.136+(wave-.5)*.089+(tex-.5)*(.074+.28*fine);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflected=reflect(-view,n);
  float grazing=pow(1.-max(dot(n,view),0.),4.);
  vec3 sky=skyAt(normalize(vec3(reflected.x,max(.015,reflected.y),reflected.z)));
  float shoal=texture2D(uHarbor,uv).b;
  vec4 layer=vec4(.0);
  if(uReflect>.001&&dist<6800.){
    vec4 projected=uReturnMatrix*vec4(wp,1.);
    vec2 st=.5+.5*projected.xy/max(.00001,projected.w);
    float angle=1.-abs(view.y);
    float rate=mix(.47,1.,angle)*(.56+.44*fine);
    vec2 bend=(vec2(.363,.762)*slope+vec2(.026,.157)*ripples)*rate;
    float radius=(.003+.015*angle)*rate;
    vec2 width=vec2(.117,1.)*radius;
    vec2 pos=st+bend;
    if(all(greaterThan(pos,vec2(0.)))&&all(lessThan(pos,vec2(1.)))){
      layer=.45*texture2D(uReturn,pos)+.23*texture2D(uReturn,pos-width)
            +.19*texture2D(uReturn,pos+width)+.13*texture2D(uReturn,pos-width*2.);
      if(uNight>.02){
        vec2 streak=width*(1.32+.69*grain.y);
        layer.rgb+=uNight*(.16*texture2D(uReturn,pos+streak).rgb
          +.085*texture2D(uReturn,pos+streak*2.4).rgb+.057*texture2D(uReturn,pos-streak*2.2).rgb);
      }
      layer*=uReflect;
    }
  }
  // A turbid channel with a cooler sky reflection and long wind lanes.
  float striation=vnoise(current*vec2(.0028,.00118)+longWave*.56);
  vec3 water=mix(vec3(.047,.124,.143),vec3(.133,.278,.276),flow+.42*(striation-.5));
  water+=vec3(.029,.054,.032)*min(1.,shoal*2.8)*bound;
  water*=.75+.46*wave.r+.97*ripples;
  water*=mix(vec3(.86,.93,.993),vec3(.109,.149,.236),uNight);
  float dark=layer.a;
  vec3 reflectedSky=sky*(1.-dark)+layer.rgb;
  vec3 col=mix(water,reflectedSky,.123+.58*grazing);
  col*=1.-.237*dark*(1.-uNight);
  float band=clamp(.29+.47*wave.r+2.9*ripples,.0,1.);
  col+=uNight*layer.rgb*(.424+.831*band)*(.796+.197*grazing);
  col+=uNight*vec3(.024,.048,.066)*(.65+wave.g*.24+longWave.r*.29+1.3*ripples);
  float sun=max(dot(reflected,uSunDir),0.);
  float gleam=pow(sun,420.)*1.72+pow(sun,29.)*.123;
  col+=uSunCol*gleam*(1.-.9*dark);
  col*=mix(.72,1.,sunShadow(wp,vec3(0.,1.,0.)));
  return col;
}
`;

// Air handlers occupy exactly the same solids as the detailed close-up
// equipment. This material fills the distance between those and the city
// skyline, where even a 5 m condenser can still span forty pixels.
export const condenser=/* glsl */`
vec3 cabinet(vec3 base,vec3 q,vec3 size,vec3 n,vec3 at){
  float dist=distance(cameraPosition,at);
  float visible=smoothstep(21.,48.,dist);
  if(visible<.001)return base;
  float key=hash21(floor(at.xz*.1));
  vec3 zinc=mix(vec3(.263,.275,.288),vec3(.545,.541,.514),key);
  vec3 dark=vec3(.078,.085,.093);
  vec3 coat=zinc;
  if(n.y>.9){
    vec2 metric=q.xz*size.xz;
    vec2 edge=(.5-abs(q.xz))*size.xz;
    vec2 px=max(fwidth(metric),vec2(.003));
    float aa=.5*(px.x+px.y);
    float margin=min(edge.x,edge.y);
    float rim=1.-smoothstep(.083,.137+aa,margin);
    vec2 cells=max(vec2(1.),floor(size.xz/(2.+key*.7)+.33));
    vec2 unit=size.xz/cells;
    vec2 within=(fract((q.xz+.5)*cells)-.5)*unit;
    float radius=min(unit.x,unit.y)*.335;
    float r=length(within);
    float outer=1.-smoothstep(radius-aa*.61,radius+aa*.61,r);
    float fan=1.-smoothstep(radius*.837-aa*.56,radius*.837+aa*.56,r);
    float hub=1.-smoothstep(radius*.17,radius*.19+aa*.65,r);
    float grid=1.-smoothstep(.01,.02+aa*.48,abs(fract(within.x*7.)-.5)*.14);
    vec2 seam=unit*.5-abs(within);
    coat*=.85+.28*rim-.33*(1.-smoothstep(.011,.04+aa*.26,min(seam.x,seam.y)));
    if(key<.73){
      coat=mix(coat,dark,outer);
      coat+=.28*(outer-fan)+.19*hub+.065*fan*grid*(1.-smoothstep(.02,.16,aa));
    }else{
      float hatch=max(abs(within.x)/unit.x,abs(within.y)/unit.y);
      coat*=.93-.42*(1.-smoothstep(.256,.31+aa*.12,hatch));
    }
  }else{
    float s=q.x+q.z;
    float band=1.-smoothstep(.162,.218,abs(q.y-.53));
    float ribs=.5+.5*cos(s*36.);
    float gap=1.-smoothstep(.015,.103+fwidth(s),abs(fract(s*3.)-.5));
    coat*=.68+.18*ribs;
    coat=mix(coat,dark,band*(.77-.35*gap));
    coat*=.54+.46*smoothstep(.016,.142,q.y);
  }
  return mix(base,coat,visible);
}
`;


// Field markings on an existing mapped polygon. No raised collision plane.
export const fieldLines=/* glsl */`
vec3 parkDeck(vec3 base,vec2 p){
  vec2 q=mat2(.994529,-.104459,.104459,.994529)*(p-vec2(-2421.08,2982.74));
  vec2 z=abs(q);
  float aa=clamp(.52*max(fwidth(q.x),fwidth(q.y)),.02,1.3);
  if(max(z.x-63.,z.y-52.)<.0){
    base=mix(vec3(.163,.306,.199),vec3(.19,.355,.22),step(.5,fract((q.x+54.)/11.35)));
    vec2 edge=z-vec2(52.,23.);
    float stripe=abs(max(edge.x,edge.y));
    float halfLine=z.y<23.?z.x:20.;
    float box=z.x<52.?abs(max(37.-z.x,z.y-15.)):20.;
    float marks=min(min(stripe,halfLine),min(abs(length(q)-8.),box));
    base=mix(base,vec3(.846,.861,.724),1.-smoothstep(.065,.154+aa,marks));
  }else{
    if(p.x< -2324.&&p.x> -2632.&&p.y>3282.&&p.y<3386.){
      float board=dot(p,vec2(.9916,.1293));
      float plank=1.-smoothstep(.13,.2,abs(fract(board/.36)-.5));
      return vec3(.456,.424,.385)*(.82+.25*vnoise(p*.27)+.095*plank);
    }
    float variation=vnoise(p*.066)+.29*vnoise(p*.39);
    base*=.668+.43*variation;
    if(z.x<115.&&z.y<113.)base=mix(base,vec3(.273,.269,.252),.88);
    // Long walks with planting down the centre on the two Hudson fingers.
    vec2 a=abs(mat2(.99984,-.018,.018,.99984)*(p-vec2(-2400.,2578.)));
    if(a.x<129.&&a.y<16.)base=mix(vec3(.138,.262,.158)*(.7+.52*variation),
       vec3(.456,.399,.328),smoothstep(7.,8.,a.y)+.52*step(121.,a.x)*step(a.y,7.));
  }
  return base;
}
`;


// Several blocks away, a pane occupies less than a pixel and the close
// shader spends most of its time tracing rooms the lens cannot resolve.
// Preserve the city's six facade families, material, bay rhythm, floor
// heights and lamp seed while integrating window coverage over the pixel.
export const remoteWall=/* glsl */`
vec3 longLens(vec3 wall,vec3 wp,vec3 n,vec3 view,vec4 data,float crown,
              float seed,float style,float glass,float deck,vec3 light,out float win){
  float fh=style<.5?3.3:style<1.5?3.:style<2.5?3.5:style<3.5?4.:style<4.5?3.6:3.8;
  float gf=mix(4.3,5.8,step(1.5,style));
  vec2 q=vec2(data.x,(data.y-gf)/fh);
  vec2 p=fract(q),id=floor(q);
  vec2 footprint=fwidth(q);
  vec2 width=clamp(.55*footprint,vec2(.002),vec2(1.));
  vec2 coverage=style<.5?vec2(.46,.6):style<1.5?vec2(.4,.56):
    style<2.5?vec2(.52,.72):style<3.5?vec2(.93,.91):style<4.5?vec2(.94,.5):vec2(.8,.76);
  vec2 pane=1.-smoothstep(.5*coverage-width,.5*coverage+width,abs(p-.5));
  vec2 shade=mix(pane,coverage,smoothstep(vec2(.217),vec2(.545),width));
  float ground=1.-step(gf,data.y);
  win=shade.x*shade.y*(1.-.88*deck);
  float rim=1.-smoothstep(.58,.89,data.w-data.y);
  win*=1.-.79*rim;
  float block=hash21(vec2(id.y,seed*173.3)+3.1);
  float pick=hash21(id+seed*91.7);
  float blur=smoothstep(.254,.949,max(width.x,width.y));
  float facing=max(dot(n,view),.0);
  float scuff=.83+.11*block+.12*seed;
  vec3 masonry=wall*light*scuff;
  masonry*=1.-.24*(1.-smoothstep(.0,25.,data.y));
  vec3 r=reflect(-view,n);
  vec2 horizon=normalize(r.xz+vec2(.00001));
  vec2 probe=wp.xz+horizon*(85.+135.*seed);
  float neighbour=heightAt(textureLod(uHarbor,chartUV(probe),1.37).r);
  float sky=smoothstep(-15.,57.,wp.y+r.y*171.-neighbour*.9);
  float air=clamp(.29+wp.y*.001+sky*.34-.15*facing,.0,1.);
  vec3 sheen=mix(vec3(.099,.13,.149),vec3(.56,.687,.767),air);
  sheen*=.66+.23*abs(dot(n.xz,vec2(.51,.84)))+.28*seed;
  sheen+=.125*pow(max(.0,dot(r,uSunDir)),24.);
  vec3 day=mix(vec3(.148,.147,.139)*light,sheen,.38+.49*glass);
  day*=mix(.74+.28*pick+.154*block,1.,blur);
  vec3 tone=mix(vec3(1.,.756,.461),vec3(.689,.812,.963),step(.62,fract(seed*5.1+block*.37)));
  float frac=.16+.4*fract(seed*13.7);
  float lit=max(step(1.-frac,pick),step(.9,block));
  float lamp=mix(lit*(.73+.47*pick),(.13+frac)*.66,blur);
  vec3 night=vec3(.018,.031,.057)+tone*lamp*(.78-.48*glass+.18*ground);
  // At river distance a single mullion can be narrower than a pixel.
  // Retain the envelope of each group of bays and storeys. Integrating
  // the strips across the actual pixel keeps their mean stable in a pan.
  if(glass>.5 && crown>34. && deck<.5){
    float key=floor(seed*255.+.5);
    vec2 repeatSize=vec2(5.+mod(key,3.),3.+mod(key,2.));
    vec2 group=q/repeatSize;
    vec2 span=max(footprint/repeatSize,vec2(.002));
    vec2 duty=vec2(.166,.143);
    vec2 a=group+(duty-span)*.5,b=a+span;
    vec2 fill=((floor(b)-floor(a))*duty+min(fract(b),duty)-min(fract(a),duty))/span;
    vec2 visible=1.-smoothstep(vec2(.285),vec2(.596),span);
    vec2 frame=(clamp(fill,0.,1.)-duty)*visible;
    float reach=smoothstep(34.,88.,crown)*(1.-ground);
    float office=vnoise(group+vec2(.173*key,.61*key));
    float resolved=visible.x*visible.y;
    float ribs=dot(frame,vec2(.40,.285));
    vec3 reflection=day*(1.+.53*(office-.5)*resolved)+vec3(.053,.073,.087)*sky;
    day=mix(day,reflection*(1.-ribs),reach);
    vec3 suite=mix(vec3(1.,.693,.39),vec3(.633,.816,1.),step(.46,fract(key*.183)));
    float working=smoothstep(.45,.79,office)*resolved;
    vec3 glow=night*(1.+.63*(office-.5)*resolved)+suite*.172*working*blur;
    night=mix(night,glow*(1.-1.17*ribs),reach);
  }
  vec3 result=mix(masonry,mix(day,night,uNight),win);
  result+=uNight*ground*vec3(.16,.096,.058);
  float wash=smoothstep(crown-max(crown*.07,6.),crown,data.y)*step(110.,crown);
  result+=uNight*wash*step(.45,fract(seed*3.3))*(.15+.25*deck)*tone;
  return result;
}
`;
