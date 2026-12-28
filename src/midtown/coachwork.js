import {BoxGeometry,BufferAttribute,CanvasTexture,Vector4,InstancedBufferAttribute,DynamicDrawUsage} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Finishing pass on the project's Tripo meshes. Dimensions are in the
// normalized local space of each generated car. No extra draw per car.
const sockets = {
  // rear and front plate centres, sill / door line, finish
  sedan:[.76,.474,.929,1], suv:[.84,.714,1.048,2],
  taxi:[.82,.46,.909,3], van:[.66,.703,1.08,4], pickup:[.76,.62,.941,5],
  // The six larger or service vehicles keep their factory paint and wheels.
  police:[.825,.525,1.,6], ambulance:[.700,.525,1.22,6], truck:[1.225,.675,1.3,6],
  bus:[.625,.416,1.01,6], schoolbus:[.875,.927,1.15,6], firetruck:[.975,.55,1.42,6]
};
// Hub centres measured after normalise(): front Z, rear Z, tyre radius,
// half track. These five shapes have the same sockets in both car packs.
export const axles={
  sedan:[-1.272,1.321,.322,.727],suv:[-1.431,1.431,.354,.746],
  taxi:[-1.366,1.266,.326,.699],pickup:[-1.614,1.428,.355,.727],
  van:[-1.362,1.362,.332,.737]
};
// Front and rear face distances from the centre after normalise(). Each pair
// was sampled over the width of the plate on the corresponding Tripo body.
// Projecting the registration onto wrinkled bumper triangles used to wrap
// numerals under the SUV, and left a hole in the pickup's tailgate.
const ends = {
  sedan:[2.217,2.144], suv:[2.401,2.327], taxi:[2.311,2.205],
  van:[2.315,2.258], pickup:[2.54,2.491],
  police:[2.465,2.361], ambulance:[2.788,2.715], truck:[3.603,3.553],
  bus:[4.155,4.182], schoolbus:[3.807,3.875], firetruck:[3.11,3.692]
};
// Head and tail sockets in the normalised model, measured from both
// sides. XY = centre, ZW = half size. Final four values are depth cutoffs
// and the upward slopes of the two lens strips toward the fenders.
const lenses={
  sedan:[[.556,.670,.154,.056],[.654,.855,.072,.108],[1.70,1.86,.170,.070]],
  suv:[[.631,.867,.156,.045],[.657,1.04,.148,.056],[1.86,1.91,.083,-.090]],
  taxi:[[.617,.689,.162,.054],[.619,.857,.091,.087],[1.74,1.88,.134,.046]],
  pickup:[[.666,.891,.136,.061],[.733,.894,.069,.121],[2.10,2.35,.051,.056]],
  van:[[.621,.924,.133,.070],[.772,1.087,.041,.060],[1.91,2.06,.035,.018]],
  police:[[.585,.751,.155,.057],[.641,.884,.116,.094],[2.01,1.84,.030,.100]],
  ambulance:[[.691,.955,.165,.092],[.963,.925,.041,.177],[2.44,2.59,.05,.03]],
  truck:[[.748,.655,.100,.047],[.751,1.225,.135,.052],[3.42,3.4,0,0]],
  bus:[[.817,.539,.207,.056],[.961,.551,.110,.106],[3.95,4.13,.194,0]],
  schoolbus:[[.841,.872,.133,.054],[.832,1.116,.073,.071],[3.53,3.81,.025,0]],
  firetruck:[[.816,1.035,.101,.069],[1.118,1.071,.065,.109],[2.85,3.56,.02,0]]
};
function bracket(body,type,spec){
  const parts=[body];
  for(const sign of [-1,1]){
    const back=sign===1;
    const depth=back?.078:.123;
    const plate=new BoxGeometry(.348,.174,depth);
    plate.translate(0,spec[back?0:1],sign*(ends[type][back?1:0]-depth/2));
    parts.push(body.index?plate:plate.toNonIndexed());
  }
  const result=mergeGeometries(parts);
  if(!result)return body;
  const {position,normal}=result.attributes;
  // The body uses the source texture. Only the two outward-facing quads
  // sample the atlas. The other faces are the dark surround / mounting pad.
  const panels=new Uint8Array(position.count);
  for(let i=body.attributes.position.count;i<position.count;i++)
    panels[i]=position.getZ(i)*normal.getZ(i)>0?2:1;
  result.setAttribute('aPanel',new BufferAttribute(panels,1));
  return result;
}

let atlas;
const ids=new WeakMap();
function registration(){
  if(atlas)return atlas;
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  const prefix=['WST','ICE','LUX','KNO','HLY','BOW','HLL','SNO','NYC','JUN','KEN','CRV','MQT','RED','BLU','MID'];
  for(let i=0;i<32;i++){
    x.save();x.translate(256*(i%4),128*(i>>2));
    x.fillStyle='#151a24';x.fillRect(0,0,256,128);
    const gold=i%4===2;
    x.fillStyle=gold?'#f9bb30':'#f4f2df';x.fillRect(9,8,238,112);
    x.fillStyle='#17243c';x.fillRect(9,8,238,10);x.fillRect(9,112,238,8);
    x.font='bold 16px Arial';x.fillText('N E W   Y O R K',128,29);
    x.font='bold 55px Arial';x.fillText(prefix[i%16]+'·'+(192+(i*457)%800),128,69,215);
    x.font='12px Georgia';x.fillText('MANHATTAN',128,103);
    for(const a of [38,218])for(const b of [28,101]){x.beginPath();x.arc(a,b,4,0,Math.PI*2);x.fill();}
    x.restore();
  }
  // An original cab livery, the roof light and a fare panel on the last row.
  x.clearRect(0,896,1024,128);
  x.fillStyle='#151727';x.beginPath();x.arc(173,960,57,0,Math.PI*2);x.fill();
  x.font='900 44px Arial';x.fillText('NYC',61,959,98);
  x.fillStyle='#ffcf36';x.font='900 91px Arial';x.fillText('T',173,964);
  x.fillStyle='#191c28';x.fillRect(259,902,249,114);
  x.fillStyle='#ffce60';x.font='bold 54px Arial';x.fillText('TAXI',384,960,194);
  x.fillStyle='#131621';x.font='bold 31px Arial';x.fillText('METERED FARE',641,946,212);
  x.font='18px Arial';x.fillText('FLAT RATE TO JFK',641,978,201);
  atlas=new CanvasTexture(c);atlas.anisotropy=4;atlas.flipY=false;
  return atlas;
}

export function fitTrim(type,model,capacity){
  const spec=sockets[type];if(!spec || typeof document==='undefined')return;
  if(!model.hi.hasAttribute('aPanel'))model.hi=bracket(model.hi,type,spec);
  if(!model.hi.hasAttribute('aPanel'))return;
  const attr=new InstancedBufferAttribute(new Float32Array(capacity*2),2);
  attr.setUsage(DynamicDrawUsage);model.hi.setAttribute('aRoad',attr);
  const m=model.hiMaterial;
  m.defines.TRIMMED=1;
  m.uniforms.uAxle={value:new Vector4(...(axles[type]||[0,0,0,0]))};
  const [head,tail,bias]=lenses[type];
  m.uniforms.uHead={value:new Vector4(...head)};
  m.uniforms.uTail={value:new Vector4(...tail)};
  m.uniforms.uLensFit={value:new Vector4(...bias)};
  m.uniforms.uTrim={value:new Vector4(...spec)};
  m.uniforms.uPlates={value:registration()};
  return attr;
}
export function carMark(attr,i,c,running,wheels=false){
  if(!ids.has(c))ids.set(c,Math.abs(Math.round(c.x*149.1+c.z*941.17))%28);
  // Keep the original two-float instance layout. The low five bits
  // select the plate, bit five means all four real wheels are present.
  attr.setXY(i,ids.get(c)+(wheels?32:0),running?1:0);
}

export const registrationFragment=`
  uniform vec4 uTrim,uAxle,uHead,uTail,uLensFit;
  uniform sampler2D uPlates;
  varying vec3 vRoad;
  vec3 plateColour(vec2 coords,vec3 n){
    if(vRoad.z<1.5)return vec3(.033,.044,.055)*(1.+.34*n.y);
    float id=mod(floor(vRoad.x+.5),32.);
    vec2 tile=vec2(mod(id,4.),floor(id*.25));
    vec2 st=clamp(vec2(coords.x,1.-coords.y),.008,.992);
    vec3 pigment=texture2D(uPlates,(st+tile)*vec2(.25,.125)).rgb;
    return pigment*mix(vec3(.85,.876,.93),vec3(.613,.591,.548),uNight);
  }
  float inkBox(vec2 st){
    vec2 edge=max(fwidth(st)*.77,vec2(.003));
    vec2 q=1.-smoothstep(.5-edge,.5+edge,abs(st-.5));
    return q.x*q.y;
  }
  // Anchor the graphics to body coordinates, including when banking on a ramp.
  vec3 graphic(vec3 col,vec2 st,float i,vec3 lighting){
    vec2 uv=(clamp(st,.009,.991)+vec2(mod(i,4.),floor(i/4.)))*vec2(.25,.125);
    vec4 decal=texture2D(uPlates,uv);
    return mix(col,decal.rgb*lighting,inkBox(st)*decal.a);
  }
`;

export const trimFragment=registrationFragment+`
  // Tint only the sheet metal on the originally white vehicles. Dark parts
  // include glass and rubber. The generated pickup also has pale tyres and
  // a pale windscreen, so isolate those by the two measured hub positions.
  float wheelRadius(vec3 p){
    float z=p.z<0.?-1.638:1.434;
    return length(vec2((p.z-z)*.9,p.y-.351));
  }
  vec3 painted(vec3 src,vec3 tint,vec3 p){
    if(uTrim.w>5.)return src*tint;
    // Remove only the original painted tyres in active sockets. There is
    // no hole when a car is far away or the detail budget is exhausted.
    if(vRoad.x>31.5 && p.y<2.12*uAxle.z && abs(p.x)>uAxle.w-.64*uAxle.z){
      vec2 d=vec2((p.z-(p.z<0.?uAxle.x:uAxle.y))*.915,p.y-uAxle.z);
      if(dot(d,d)<1.106*uAxle.z*uAxle.z)discard;
    }
    if(uTrim.w==3.)return src;
    float value=dot(src,vec3(.28,.58,.14));
    float body=smoothstep(.198,.553,value)*smoothstep(.235,.416,p.y);
    float coloured=smoothstep(.062,.24,max(src.r,max(src.g,src.b))-min(src.r,min(src.g,src.b)));
    body*=1.-coloured;
    if(uTrim.w==5.){
      body*=smoothstep(.345,.393,wheelRadius(p));
      if(p.z<.804 && p.z>-1.44)body*=1.-.89*smoothstep(1.02,1.12,p.y)*(1.-smoothstep(1.413,1.55,p.y));
    }
    return src*mix(vec3(1.),tint,body);
  }
  // Emit on the original fender triangles themselves. No pair of quads
  // hangs in front of the grille on curved or shorter high-detail bodies.
  // At a pickup's tail its open bed is visible from above. A decal on
  // the outside must stop at the seam instead of wrapping onto the lining.
  bool insideBed(vec3 p){
    return p.z>.851 && p.y>.628 && p.z<2.396 && abs(p.x)<.753;
  }
  vec3 socketLights(vec3 col){
    bool front=vLocal.z<0.;
    if(abs(vLocal.z)<(front?uLensFit.x:uLensFit.y))return col;
    if(uTrim.w==5. && insideBed(vLocal))return col;
    vec4 lens=front?uHead:uTail;
    vec2 d=vec2(abs(vLocal.x),vLocal.y)-lens.xy;
    d.y-=d.x*(front?uLensFit.z:uLensFit.w);
    d/=lens.zw;
    vec2 q=abs(d);
    if(max(q.x,q.y)>1.1)return col;
    float aa=clamp(.49*length(fwidth(d)),.035,.36);
    float edge=length(max(q-.67,0.))-.288;
    float cover=1.-smoothstep(-aa,aa,edge);
    float on=vRoad.y*uNight;
    if(front){
      // A pair of projectors, a lower running strip and an amber corner.
      vec2 lensUV=vec2((q.x-.343)*1.63,d.y-.118);
      float core=exp(-7.4*dot(lensUV,lensUV));
      float drl=1.-smoothstep(.061,.154+aa,abs(d.y+.608));
      float amber=smoothstep(.659,.804,d.x)*(1.-drl);
      vec3 glass=mix(col,vec3(.172,.198,.247),.66)+.242*core+.204*drl;
      vec3 lamps=vec3(1.67,1.605,1.472)*(.11+core+.581*drl);
      return mix(col,mix(glass+on*lamps,vec3(.764,.31,.064)*(.478+.83*on),amber),cover);
    }
    float led=1.-smoothstep(.072,.245+aa,abs(q.y-.457));
    float ribs=.71+.22*cos(d.x*27.);
    vec3 lensRed=vec3(.315,.018,.02)+vec3(.287,.039,.021)*led;
    vec3 lit=vec3(1.01,.062,.019)*on*(.143+.65*led+.112*ribs);
    return mix(col,mix(col,lensRed,.694)+lit,cover);
  }
  // Keep all small fittings in body coordinates. These coatings follow the
  // original panel curvature, including on a sloped bridge or in motion.
  float strip(float d,float w){
    float aa=clamp(.58*fwidth(d),.0007,.016);
    return 1.-smoothstep(w-aa,w+aa,abs(d));
  }
  vec3 trimBody(vec3 col,vec3 rgb,vec3 ref,float snow){
    if(uTrim.w>5.)return col;
    vec3 p=vLocal;
    float w=abs(p.x);
    float rear=step(0.,p.z);
    bool cab=uTrim.w==3.;
    vec3 light=mix(vec3(.82,.855,.908),vec3(.532,.517,.502),uNight)+.24*ref;
    float a=clamp(1.-snow,0.,1.);
    // The painted blue surfaces in the taxi texture are its glass and
    // brightwork. Give the glazing a neutral tint and reflective pillar.
    if(cab){
      float blue=smoothstep(.09,.25,rgb.b-min(rgb.r,rgb.g));
      if(p.y>.875 && p.y<1.392){
        float side=smoothstep(.574,.664,w);
        float bar=(1.-smoothstep(.047,.074,abs(p.z+.048)))*side;
        float rim=1.-smoothstep(.012,.026,abs(p.y-.894));
        vec3 mirror=(.075+.53*ref)*vec3(.782,.852,.912);
        col=mix(col,mix(mirror,vec3(.044,.052,.068),max(bar,rim)),blue*a);
      }
      if(p.y<.87 && p.z<-1.72){
        float lamp=smoothstep(.44,.528,w);
        float bar=smoothstep(.80,.96,cos(p.y*172.));
        vec3 chrome=mix(vec3(.055)+.202*ref+bar*.096,vec3(.421,.554,.626)+ref*.51,lamp);
        col=mix(col,chrome,blue*a);
      }
      if(w>.738&&p.y>.314&&p.y<.881){
        float dir=-sign(p.x);
        col=graphic(col,vec2((p.z+.524)*dir/.593,(.599-p.y)/.296)+.5,28.,light);
        col=graphic(col,vec2((p.z-.578)*dir/.334,(.59-p.y)/.165)+.5,30.,light);
        float check=mod(floor(p.z*18.)+floor((p.y-.353)*18.),2.);
        if(p.y>.353&&p.y<.464&&abs(p.z)<.891)col=mix(col,vec3(.054,.046,.033),check*.87);
      }
      if(p.y>1.433&&w<.395&&abs(p.z)<.67){
        col=graphic(col,vec2((p.z-.163)*-sign(p.x)/.546,(1.543-p.y)/.17)+.5,29.,light+uNight*vec3(.913,.621,.331));
      }
    }
    vec3 chrome=vec3(.238,.245,.259)+ref*.71;
    vec3 gasket=vec3(.024,.033,.046)+ref*.079;
    float trim=uTrim.w;
    bool suv=trim==2., pickup=trim==5., van=trim==4.;
    // Rear defroster threads stop inside the original glazing.
    if(p.y>uTrim.z && !pickup && p.z>.76 && w<.66){
      float dark=1.-smoothstep(.24,.47,dot(rgb,vec3(.28,.58,.14)));
      if(cab)dark=smoothstep(.085,.2,rgb.b-rgb.r);
      float pane=dark*(1.-smoothstep(.565,.667,w));
      float wire=strip(fract(p.y*16.)-.5,.027);
      col=mix(col,vec3(.065,.074,.096)+.563*ref,pane*a*.59);
      col=mix(col,vec3(.188,.131,.058),wire*pane*a*.41);
    }
    if(w>.69 && !van){
      float base=cab?.887:uTrim.z;
      if(p.y>base-.135&&p.y<base+.059&&p.z>-.96&&p.z<(suv?1.726:pickup?.733:1.203)){
        float slope=suv?.047*smoothstep(.57,1.72,p.z):0.;
        float y=p.y-base-slope;
        if(!pickup&&!cab){
          col=mix(col,gasket,strip(y,.009)*a*.39);
          col=mix(col,chrome,strip(y+.013,.005)*a*.45);
        }
        vec2 pos=pickup?vec2(-.218,.529):cab?vec2(.027,1.):suv?vec2(.079,1.084):vec2(.063,.951);
        float h=pickup?.979:cab?.839:suv?.993:.855;
        vec2 handle=vec2(min(abs(p.z-pos.x),abs(p.z-pos.y)),p.y-h);
        float outline=inkBox(handle/vec2(.183,.041)+.5);
        col=mix(col,gasket,outline*a*.734);
        col=mix(col,chrome,inkBox((handle-vec2(0.,.008))/vec2(.151,.018)+.5)*a*.963);
      }
      if(p.y<.516 && abs(p.z)<.94 && !cab){
        float sill=pickup?.369:suv?.35:.245;
        col=mix(col,gasket,(1.-smoothstep(sill,sill+.012,p.y))*.676*a);
        col=mix(col,chrome,strip(p.y-sill-.012,.007)*a*.664);
      }
    }
    if(van && p.z< -2.04 && w<.508 && p.y>.783 && p.y<1.05){
      // A satin surround and four louvres in the moulded nose.
      float h=p.y-.914;
      vec2 q=vec2(w-.376-.30*h,abs(h)-.077);
      float edge=length(max(q,0.))-.038;
      float bars=strip(abs(abs(h)-.051)-.025,.006);
      float trimLine=strip(edge,.008);
      vec3 grille=mix(gasket,chrome,.21*bars+.81*trimLine);
      col=mix(col,grille,(1.-smoothstep(.003,.012,edge))*a);
    }
    if(van && w>.72 && p.y>1.245 && p.y<1.918 && p.z>-.185){
      float divider=strip(min(abs(p.z-.584),abs(p.z-1.463)),.031);
      col=mix(col,gasket,divider*a);
    }
    if(pickup){
      float z=p.z;
      float y=p.y;
      float hub=wheelRadius(p);
      float tire=(1.-smoothstep(.354,.378,hub))*smoothstep(.453,.585,w);
      vec3 rubber=vec3(.048,.052,.057)+.032*rgb+.049*ref;
      float alloy=1.-smoothstep(.178,.205,hub);
      vec3 steel=vec3(.104,.108,.124)+rgb*.412+ref*.318;
      col=mix(col,mix(rubber,steel,alloy),tire);
      // Cab windows, pillars, two door handles, headlamps and tail lenses.
      if(y>.99&&y<1.55&&z<.97&&z>-1.36){
        float windshield=smoothstep(-1.29,-1.207,z-.84*(y-1.054))*(1.-smoothstep(.781,.855,z));
        float sides=smoothstep(.629,.729,w);
        float glass=smoothstep(1.045,1.079,y)*(1.-smoothstep(1.463,1.503,y))*windshield;
        float edge=min(abs(z+.087),min(abs(z-.733),abs(z+.859-.58*(y-1.05))));
        float frame=(1.-smoothstep(.035,.065,edge))*sides;
        vec3 pane=vec3(.036,.054,.074)+ref*.476+.024*rgb;
        col=mix(col,mix(pane,vec3(.037,.04,.047),frame),glass*a);
      }
      // Ribbed bed liner, tailgate release and non-slip bumper tread.
      if(insideBed(p)){
        float rib=.5+.5*cos(p.x*115.);
        return mix(col,gasket+(.023+.065*rib)*smoothstep(.775,1.2,y),.891*a);
      }
      if(z>2.415&&y>.89&&w<.368){
        float latch=inkBox(vec2(w/.251,(y-.955)/.079)+.5);
        col=mix(col,gasket,latch*a);
        col=mix(col,chrome,inkBox(vec2(w/.185,(y-.975)/.022)+.5)*a);
      }
      if(z>2.237&&y<.681){
        float top=strip(y-.604,.016)*step(.211,w);
        col=mix(col,gasket+chrome*(.13+.39*top),.94*a);
      }
      if(z< -2.24&&w>.461){
        float bulb=inkBox(vec2((z+2.415)/.331,(y-.867)/.151)+.5)*smoothstep(.413,.552,w);
        col=mix(col,vec3(.47,.49,.514)+.51*ref,bulb);
      }
      if(z>2.26&&w>.489){
        float tail=inkBox(vec2((z-2.448)/.233,(y-.874)/.343)+.5)*smoothstep(.594,.657,w);
        float bar=strip(y-.976,.014)+strip(y-.876,.014)+strip(y-.741,.012);
        vec3 lens=vec3(.39,.022,.021)+ref*.097+vec3(.247,.035,.016)*bar;
        lens=mix(lens,chrome*.89,strip(y-.806,.027));
        col=mix(col,lens,tail*a);
      }
    }
    if(!pickup && p.z>1.885 && p.y<1.145){
      if(w<.533){
        float bar=uTrim.x+.127;
        float len=van?.225:cab?.363:suv?.524:.501;
        float edge=(1.-smoothstep(len-.06,len,w))*a;
        col=mix(col,gasket,strip(p.y-bar,.022)*edge*.87);
        col=mix(col,chrome,strip(p.y-bar-.008,.009)*edge*.94);
      }
      if(p.y<.642){
        float edge=suv?.566:van?.503:cab?.517:.487;
        float flare=.056*smoothstep(.41,.812,w);
        float d=p.y-edge+flare;
        col=mix(col,gasket,(1.-smoothstep(-.075,.0,d))*.828*a);
        col=mix(col,chrome,strip(d+.04,.014)*a*.675);
        float reflector=inkBox(vec2((w-.596)/.167,(d-.012)/.042)+.5);
        col=mix(col,vec3(.48,.038,.018)+.14*ref,reflector*a);
      }
    }
    if(abs(p.z)>1.516&&p.y<1.16){
      float red=smoothstep(.00,.087,rgb.r*.64-max(rgb.g,rgb.b));
      if(rear>.5 && w>.37 && p.y>.54 && p.y<1.1 && (!cab||p.z>1.941)){
        float height=cab?.853:suv?1.036:.903;
        float edge=p.y-height-.065*(w-.615);
        float bars=strip(abs(edge)-.034,.011);
        vec3 lens=vec3(.303,.018,.024)+.128*ref+vec3(.357,.052,.025)*bars;
        lens=mix(lens,chrome*.82,strip(edge+.083,.013)*smoothstep(.482,.522,w));
        col=mix(col,lens,red*a);
      }
    }
    return col;
  }`;
