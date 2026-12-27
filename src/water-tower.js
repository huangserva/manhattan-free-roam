// Both passes use the same local metre axes, so the staves do not jump
// when a nearby rooftop streams in. The street still sees sky through
// the ironwork even with the close-up detail layer switched off.
import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute} from 'three';

export const TANK_SIDES=20;
const steel=0x3d4146,shadow=0x23272e,edge=0x696963,pipe=0x575550;
// Centrelines of the ties. The bottom of the vessel takes more pressure.
export const ties=[2.478,2.712,3.026,3.438,3.952,4.604,5.346];

export function towerGeometry(){
  const pos=[],tint=[],seam=[];
  function vertex(p,col){
    pos.push(p[0],p[1],p[2]);
    tint.push(col>>16,col>>8&255,col&255);
    seam.push(p[3]??-1);
  }
  function tri(a,b,c,col){
    vertex(a,col);vertex(b,col);vertex(c,col);
  }
  function quad(a,b,c,d,col){
    tri(a,b,c,col);tri(a,c,d,col);
  }
  function point(i,y,r,n=TANK_SIDES){
    const a=(i%n)*2*Math.PI/n;
    return [Math.sin(a)*r,y,Math.cos(a)*r];
  }
  for(let j=0;j<TANK_SIDES;j++){
    const foot=point(j,2.4,1.75),next=point(j+1,2.4,1.75);
    const rim=point(j,5.5,1.75),other=point(j+1,5.5,1.75);
    tri(foot,[0,2.4,0],next,shadow);
    tri(point(j,5.5,1.95),point(j+1,5.5,1.95),[0,6.6,0],j%4===0?0x424446:0x4e4e4d);
    foot[3]=rim[3]=j*4;next[3]=other[3]=(j+1)*4;
    quad(foot,next,other,rim,0x947153);
  }
  for(let j=0;j<6;j++)
    quad(point(j,0,.169,6),point(j+1,0,.169,6),point(j+1,2.4,.169,6),point(j,2.4,.169,6),pipe);

  // Four columns, two transverse bearers, flat straps in all four bays.
  for(const sign of [-1,1]){
    for(const end of [-1,1])for(let i=0;i<4;i++){
      const c=(i===0)-(i===2),s=(i===1)-(i===3);
      const p=(d,y)=>[sign*1.028+c*d-s*.095,y,end*1.028+s*d+c*.095];
      quad(p(-.095,0),p(.095,0),p(.095,2.22),p(-.095,2.22),steel);
    }
    const p=(x,z,y)=>[x,y,sign*1.028+z];
    for(const z of [-1,1]){
      const w=1.36*z;
      quad(p(-w,.122*z,2.18),p(w,.122*z,2.18),p(w,.122*z,2.4),p(-w,.122*z,2.4),steel);
      quad(p(w,.122*z,2.18),p(w,-.122*z,2.18),p(w,-.122*z,2.4),p(w,.122*z,2.4),edge);
    }
    quad(p(-1.36,-.122,2.18),p(1.36,-.122,2.18),p(1.36,.122,2.18),p(-1.36,.122,2.18),shadow);
    for(let j=0;j<4;j++){
      const c=(j===0)-(j===2),s=(j===1)-(j===3);
      const q=(x,dy)=>[c*x-s*1.078,1.176+sign*.924*x+dy,s*x+c*1.078];
      quad(q(-1.034,-.056),q(1.034,-.056),q(1.034,.056),q(-1.034,.056),steel);
      quad(q(1.034,-.056),q(-1.034,-.056),q(-1.034,.056),q(1.034,.056),shadow);
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(pos,3));
  geo.setAttribute('aColor',new Uint8BufferAttribute(tint,3,true));
  geo.setAttribute('plank',new Float32BufferAttribute(seam,1));
  geo.computeVertexNormals();
  return geo;
}

// Close inspection in flight: steel collars with a highlight on the upper
// lip, tie rods, bearing plates, drain coupling, maintenance ladder and cap.
export function tank(g,x,y,z,a,b,k){
  g.frame(x,z,a,b);
  const Y=h=>y+h*k;
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const u=side*1.028*k,v=end*1.028*k;
      g.box(u,Y(.084),v+.229*k,.458*k,.168*k,.458*k,0x827f77,0,true);
      g.box(u,Y(.198),v+.177*k,.354*k,.06*k,.354*k,shadow,0,true);
    }
    g.box(side*.232*k,Y(.109),1.94*k,.064*k,.218*k,.078*k,shadow,0,true);
    g.box(side*.232*k,Y(.044),1.935*k,.141*k,.088*k,.151*k,pipe,0,true);
    g.box(0,Y(2.355),side*1.028*k+.141*k,2.79*k,.075*k,.282*k,edge,0,true);
    g.box(side*.232*k,Y(2.94),1.931*k,.05*k,5.46*k,.066*k,edge,0,true);
    for(const level of [2.48,3.96,5.34])
      g.box(side*.232*k,Y(level),1.924*k,.052*k,.064*k,.234*k,steel,0,true);
    g.beam(side*1.05*k,Y(.21),1.102*k,side*.228*k,Y(.94),.064*k,edge);
    g.box(side*.232*k,Y(.94),1.93*k,.066*k,.064*k,.89*k,steel,0,true);
  }
  for(let j=0;j<19;j++)
    g.box(0,Y(.286+j*.292),1.924*k,.458*k,.036*k,.043*k,j%4?edge:0x91836a,0,true);

  function ring(rings,n=TANK_SIDES){
    g.lathe(0,0,n,rings.map(([h,r,col])=>[Y(h),r*k,col]));
  }
  ring([[0,.257,shadow],[.13,.257,edge],[.146,.163,steel]],8);
  ring([[.56,.163,steel],[.58,.218,edge],[.658,.218,shadow],[.672,.162,edge]],8);
  ring([[5.412,1.758,shadow],[5.454,1.947,steel],[5.5,1.957,edge],[5.537,1.897,steel]]);
  ring([[6.52,.148,steel],[6.585,.129,edge],[6.662,.022,edge]],8);
  for(const [j,h] of ties.entries()){
    ring([[h-.026,1.741,shadow],[h-.018,1.785,steel],[h+.013,1.785,edge],[h+.024,1.744,steel]]);
    // Successive turnbuckles are offset from one another and the ladder.
    const th=(j%2?12.5:2.5)*2*Math.PI/TANK_SIDES,c=Math.cos(th),s=Math.sin(th);
    g.frame(x,z,a*c+b*s,b*c-a*s);
    g.box(0,Y(h),1.796*k,.31*k,.105*k,.088*k,steel,0,true);
    for(const u of [-.091,.091])g.box(u*k,Y(h),1.828*k,.041*k,.048*k,.033*k,0x9a8c77,0,true);
    g.frame(x,z,a,b);
  }
}

// Metre-space coating shared between the flight and cycling views. Use
// interpolated stave indexing instead of a world-space angle (no wrap
// gradient) and filter small knots, ties and reveals as the tower recedes.
export const cedar=/* glsl */ `
  #ifdef WATERWORKS
  varying vec3 vCask;
  vec3 patina(vec3 wood,vec3 q){
    float u=q.x,level=q.y;
    float du=max(.0005,fwidth(u)),dv=max(.001,fwidth(level));
    if(u<0.)return wood;
    float tone=hash21(vec2(floor(u),floor(q.z*63.+.5)));
    float gap=min(fract(u),1.-fract(u));
    float seam=1.-smoothstep(.017,.026+du,gap);
    float close=1.-smoothstep(.14,.93,du);
    float drip=vnoise(vec2(u*1.5+q.z,level*1.037));
    float grain=sin(u*45.+tone*4.+.83*sin(level*5.+u*3.));
    wood*=1.+close*(.43*(tone-.5)-.41*seam)
      +.048*grain*(1.-smoothstep(.02,.095,du))+.113*(drip-.5);
    wood=mix(wood,vec3(.38,.347,.317),.57*smoothstep(.14,.9,q.z));
    float joint=8.;
    ${ties.map(h=>'joint=min(joint,abs(level-'+h+'));').join('\n    ')}
    float iron=clamp((.028+.5*dv-joint)/dv,0.,1.)*min(1.,.049/dv);
    wood*=.67+.33*smoothstep(2.4,2.73,level);
    wood*=.71+.29*smoothstep(0.,.25,5.50-level);
    return mix(wood,vec3(.195,.202,.205),iron);
  }
  #endif
`;

// Roll roofing follows the longest surveyed edge. Fine grain is sampled
// from the existing scanned finish, which already has a mip chain. No
// half-metre noise cells and no stain discontinuity at the cap triangles.
export const roofing=/* glsl */ `
  vec3 membrane(vec3 tint,vec2 xy,float key,float dist){
    float kind=hash21(vec2(key,4.));
    vec2 p=xy+vec2(key*.57,key*.125);
    float seep=vnoise(p*.15);
    float shade=.865+.19*kind;
    vec3 base=mix(tint,vec3(.39,.375,.363),.22+.36*step(.57,kind));
    base*=shade*(.9+.19*seep);
    if(dist>142.)return base;
    float close=1.-smoothstep(76.,142.,dist);
    float side=step(.63,kind);
    vec2 metres=mix(p,p.yx,side);
    float width=.91+.21*kind;
    float panel=floor(metres.x/width);
    float cut=8.73+key*.019;
    float lengthwise=fract(metres.x/width)*width;
    float joinAt=fract((metres.y+3.471*panel)/cut)*cut;
    vec2 joints=min(vec2(lengthwise,joinAt),vec2(width-lengthwise,cut-joinAt));
    vec2 pixel=max(vec2(.0001),fwidth(metres));
    vec2 line=clamp((vec2(.019,.026)+pixel*.52-joints)/pixel,0.,1.)*min(vec2(1.),.069/pixel);
    float rolled=1.-smoothstep(.1,.135,abs(kind-.85));
    float strip=hash21(vec2(panel,key))-.5;
    float mud=vnoise(p*.87+seep*1.41);
    float grit=0.;
    if(dist<95.)grit=wash(p)*.52*(1.-smoothstep(38.,95.,dist));
    float seam=clamp((.009+pixel.x*.48-abs(lengthwise-.057))/pixel.x,0.,1.)*min(1.,.032/pixel.x);
    base*=1.+close*((.116*strip-.307*max(line.x,line.y)+.142*seam)*(1.-.88*rolled)
     +grit+.156*(mud-.52)-.104*(1.-smoothstep(.12,.35,seep+.13*mud)));
    return base;
  }
`;
