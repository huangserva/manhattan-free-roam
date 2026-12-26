import {BoxGeometry,BufferAttribute,CanvasTexture,Vector4,InstancedBufferAttribute,DynamicDrawUsage} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Finishing pass on the project's Tripo meshes. Dimensions are in the
// normalized local space of each generated car. No extra draw per car.
const sockets = {
  // rear and front plate centres, sill / door line, finish
  sedan:[.76,.46,.929,1], suv:[.84,.60,1.048,2],
  taxi:[.82,.46,.909,3], van:[.66,.68,1.08,4], pickup:[.76,.62,.941,5]
};
// Front and rear face distances from the centre after normalise(). Each pair
// was sampled over the width of the plate on the corresponding Tripo body.
// Projecting the registration onto wrinkled bumper triangles used to wrap
// numerals under the SUV, and left a hole in the pickup's tailgate.
const ends = {
  sedan:[2.217,2.144], suv:[2.408,2.327], taxi:[2.311,2.205],
  van:[2.318,2.258], pickup:[2.54,2.491]
};
function bracket(body,type,spec){
  const parts=[body];
  for(const sign of [-1,1]){
    const back=sign===1;
    const depth=(type==='pickup'||type==='suv') ? .103 : .075;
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
  model.hi=bracket(model.hi,type,spec);
  if(!model.hi.hasAttribute('aPanel'))return;
  const attr=new InstancedBufferAttribute(new Float32Array(capacity*2),2);
  attr.setUsage(DynamicDrawUsage);model.hi.setAttribute('aRoad',attr);
  const m=model.hiMaterial;
  m.defines.TRIMMED=1;
  m.uniforms.uTrim={value:new Vector4(...spec)};
  m.uniforms.uPlates={value:registration()};
  return attr;
}
export function carMark(attr,i,c,running){
  if(!ids.has(c))ids.set(c,Math.abs(Math.round(c.x*149.1+c.z*941.17))%28);
  attr.setXY(i,ids.get(c),running?1:0);
}

export const trimFragment=`
  uniform vec4 uTrim;
  uniform sampler2D uPlates;
  varying vec3 vRoad;
  vec3 plateColour(vec2 coords,vec3 n){
    if(vRoad.z<1.5)return vec3(.033,.044,.055)*(1.+.34*n.y);
    vec2 tile=vec2(mod(vRoad.x,4.),floor(vRoad.x/4.));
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
  // Tint only the sheet metal on the originally white vehicles. Dark parts
  // include glass and rubber. The generated pickup also has pale tyres and
  // a pale windscreen, so isolate those by the two measured hub positions.
  float wheelRadius(vec3 p){
    float z=p.z<0.?-1.638:1.434;
    return length(vec2((p.z-z)*.9,p.y-.351));
  }
  vec3 painted(vec3 src,vec3 tint,vec3 p){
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
  vec3 trimBody(vec3 col,vec3 rgb,vec3 ref,float snow){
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
        vec3 chrome=mix(vec3(.055)+.202*ref+bar*.096,vec3(.421,.554,.626)+ref*.51+vRoad.y*uNight*vec3(1.55,1.36,1.07),lamp);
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
    if(uTrim.w==5.){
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
      if(w>.72&&y>.881&&y<.97){
        float handle=inkBox(vec2((min(abs(z+.227),abs(z-.568)))/.148,(y-.916)/.036)+.5);
        col=mix(col,vec3(.227)+.74*ref,handle);
      }
      if(z< -2.24&&w>.461){
        float bulb=inkBox(vec2((z+2.415)/.331,(y-.867)/.151)+.5)*smoothstep(.413,.552,w);
        col=mix(col,vec3(.47,.49,.514)+.51*ref+vRoad.y*uNight*vec3(1.,.93,.71),bulb);
      }
      if(z>2.26&&w>.489){
        float tail=inkBox(vec2((z-2.448)/.233,(y-.874)/.343)+.5)*smoothstep(.5,.613,w);
        col=mix(col,vec3(.54,.032,.019)*(.753+.233*cos(147.*y)+vRoad.y*uNight*1.23),tail);
      }
    }
    if(abs(p.z)>1.516&&p.y<1.16){
      float red=smoothstep(.00,.087,rgb.r*.64-max(rgb.g,rgb.b));
      if(rear>.5 && w>.37 && p.y>.54 && p.y<1.1 && (!cab||p.z>1.941)){
        float bars=pow(.5+.5*cos((p.y-.022)*118.),3.);
        vec3 lens=vec3(.325,.021,.022)+.135*ref+vec3(.273,.046,.013)*bars;
        lens+=vRoad.y*uNight*vec3(1.22,.035,.006)*(.36+bars);
        col=mix(col,lens,red*a);
      }
    }
    return col;
  }`;
