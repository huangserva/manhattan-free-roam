// Stretched foil and cable glass, lit in the same coordinates as the
// street. The bell effect is fictional. There are no imported façades.
import {streetFragment,streetUniforms} from '../cycle/street-probe.js';
import {iconMaterial} from './icons-kit.js';

const foil=/* glsl */`
  uniform vec4 uScore;
  uniform float uAutumn;
  vec3 tradeFace(float kind,vec2 cell,vec3 n,vec3 eye,vec3 r,float dist){
    vec2 delta=wp.xz-vec2(-1577.8,363.6);
    vec2 xy=vec2(dot(delta,vec2(.87758256,.47942554)),dot(delta,vec2(-.47942554,.87758256)));
    vec2 view=vec2(dot(n.xz,vec2(.87758256,.47942554)),dot(n.xz,vec2(-.47942554,.87758256)));
    bool front=abs(view.x)<abs(view.y);
    float x=front?xy.x:xy.y,y=wp.y;
    float fres=pow(max(0.,1.-abs(dot(n,eye))),3.);
    float up=smoothstep(-.11,.76,r.y);
    vec3 sky=mix(vec3(.66,.78,.83),vec3(.19,.41,.69),up)*mix(1.,.096,uNight);
    if(kind<9.5){
      float tension=clamp(cell.x,0.,1.);
      float fromWest=xy.x+5.34;
      float around=fromWest+max(.0,11.4-xy.y)*.36;
      float onset=.029*around+.081*(y-7.)+.21*sin(around*.289-y*.24);
      float local=uScore.x-mix(onset,1.,uScore.w);
      float band=smoothstep(.0,.68,local)*(1.-smoothstep(1.6,3.55,local));
      float after=smoothstep(.04,.55,local-2.9)*(1.-smoothstep(3.49,4.66,local));
      float diagonal=sin(around*.316-y*.175+uScore.y);
      vec3 warm=vec3(1.,.501,.184);
      vec3 veil=mix(vec3(.099,.72,1.),warm,.5+.49*diagonal);
      float gold=exp(-.055*max(0.,y-7.));
      vec3 inside=mix(vec3(.109,.25,.397),warm,gold*.78);
      vec2 apertures=vec2(x*.196+y*.1,y*.177);
      vec2 g=fract(apertures)-.5;
      float lamp=exp(-25.*dot(g,g))*smoothstep(.43,.74,hash21(floor(apertures)));
      inside+=warm*(.39*lamp+1.19*pow(lamp,4.));
      vec3 lining=mix(vec3(.37,.485,.621),vec3(.935,.919,.833),smoothstep(-.52,.58,n.y));
      float lit=clamp(dot(n,uSunDir),.0,.97);
      vec3 film=mix(lining,sky,.22+.31*fres)*(.764+.234*lit+.093*up);
      film+=.26*pow(max(.0,dot(r,uSunDir)),29.)*uSunCol;
      film=mix(film,inside*(.64+.19*lit)+.13*sky,uNight);
      film+=veil*(band*1.56+after*.38)*mix(.92,.555,uNight)*(.6+.44*tension);
      float bead=1.-smoothstep(.0,.14,tension);
      vec3 outCol=film*(.58+.42*smoothstep(.0,.38,tension))-.07*bead;
      return max(outCol,vec3(.013));
    }
    // The recessed exhibition wall is at a different depth from the
    // mullions. The post spacing stays anchored as a rider turns.
    vec3 street=sky;
    if(dist<95.)street=mix(street,streetReflection(wp,r,sky,uNight,uSnow,uAutumn),1.-smoothstep(55.,95.,dist));
    float q=front?dot(eye.xz,vec2(.87758256,.47942554)):dot(eye.xz,vec2(-.47942554,.87758256));
    vec2 slope=vec2(q,eye.y)/max(.24,dot(n,eye));
    vec2 inner=vec2(x,y)-slope*3.6;
    vec2 tile=inner*vec2(.205,.20);
    vec2 parts=fract(tile);
    float back=.34+.62*hash21(floor(tile));
    float beam=max(stripe(tile.x,.028),stripe(tile.y,.042));
    float ceiling=stripe(tile.y+.143,.009)*smoothstep(.045,.09,min(parts.x,1.-parts.x));
    vec3 tungsten=vec3(1.,.57,.273);
    vec3 home=mix(vec3(.067,.174,.21),vec3(.62,.413,.26),back*back);
    home*=.44+.71*uNight;
    home+=vec3(1.,.709,.35)*ceiling*(.26+.98*uNight);
    if(y<13.&&dist<100.){
      // Two gallery depths. Artwork on the far wall, a low timber
      // counter, fittings and an installation suspended in front.
      float low=1.-smoothstep(9.,13.,y);
      vec2 wall=vec2(x,y)-slope*5.9;
      vec2 poster=vec2(fract(wall.x*.204+.11)-.5,wall.y-2.14);
      vec2 edge=abs(poster)-vec2(.284,1.26);
      float outside=max(edge.x*4.902,edge.y);
      float art=1.-smoothstep(-.016,.017,outside);
      float mat=1.-smoothstep(-.03,.01,outside-.112);
      vec2 paper=poster*vec2(1.84,.41);
      float seed=floor(wall.x*.204+.11);
      float issue=mod(seed,4.);
      if(issue>1.5)paper.x=-paper.x;
      float disc=length(paper-vec2(.105,.116));
      float cut=1.-smoothstep(.26,.27,disc);
      float ink=1.-smoothstep(.297,.316,abs(paper.x+paper.y*.56));
      float hue=hash21(vec2(seed,2.6));
      vec3 printInk=mix(vec3(.19,.292,.416),vec3(.91,.312,.129),smoothstep(.44,.47,hue));
      vec3 painting=mix(vec3(.826,.70,.513),printInk,ink);
      painting=mix(painting,mix(vec3(.952,.656,.09),vec3(.11,.188,.247),ink),cut);
      if(mod(issue,2.)>.5){
        float rings=length(paper+vec2(.36,.28));
        float lines=stripe(rings*6.71,.33);
        vec3 field=mix(vec3(.036,.176,.198),vec3(.169,.351,.412),step(1.5,issue));
        painting=mix(field,vec3(1.,.641,.28),lines*(1.-smoothstep(.681,.703,rings)));
        painting=mix(painting,vec3(.977,.784,.52),1.-smoothstep(.141,.159,disc));
      }
      vec3 display=mix(vec3(.092,.055,.037),painting,art);
      home=mix(home,display*(.50+.44*uNight),mat*low);
      float floorLight=1.-smoothstep(-1.30,.06,wall.y);
      home=mix(home,vec3(.21,.14,.101),floorLight*low);
      home+=tungsten*exp(-1.1*max(0.,abs(wall.y-3.82)))*(.17+.1*cos(wall.x*1.28));
      vec2 desk=vec2(x,y)-slope*2.39;
      float u=fract(desk.x*.087+.39)-.5;
      float counter=(1.-smoothstep(.21,.215,abs(u)))*(1.-smoothstep(.99,1.014,desk.y))*smoothstep(-.06,.0,desk.y);
      vec3 wood=vec3(.208,.098,.058)*(1.-.35*stripe(desk.x*9.,.094));
      wood+=tungsten*.79*smoothstep(.871,.913,desk.y);
      home=mix(home,wood,counter*low);
      vec2 suspended=vec2(x,y)-slope*1.58;
      float id=floor(suspended.x*.58);
      float dropHeight=2.66+1.14*hash21(vec2(id,-3.));
      vec2 a=vec2((fract(suspended.x*.58)-.5)/.58,suspended.y-dropHeight);
      float pendant=length(a*vec2(1.36,.67));
      float cord=stripe(suspended.x*.58+.5,.003)*smoothstep(0.,.14,a.y);
      float zone=low*(1.-smoothstep(4.,5.3,suspended.y));
      home*=1.-.72*cord*zone;
      home+=tungsten*(1.41*(1.-smoothstep(.12,.159,pendant))+.37*exp(-5.*pendant))*zone;
      if(!front&&y>4.9){
        // A diagonal exhibition stair on the rear plane.
        float h=desk.y-5.5-fract(desk.x/19.)*6.08;
        float flight=1.-smoothstep(.22,.256,abs(h+.13*fract(desk.x*2.46)));
        float post=stripe(desk.x/.74,.024)*smoothstep(.0,.1,h)*(1.-smoothstep(1.23,1.26,h));
        float handrail=1.-smoothstep(.016,.049,abs(h-1.25));
        float zone=smoothstep(5.08,5.32,desk.y)*(1.-smoothstep(12.44,12.75,desk.y));
        home=mix(home,vec3(.044,.068,.074),max(flight,post*.86)*zone);
        home+=tungsten*.65*handrail*zone;
      }
      float nearArc=1.-smoothstep(9.,13.,y);
      float wave=smoothstep(.0,1.2,uScore.x)*(1.-smoothstep(5.,8.4,uScore.x));
      home+=mix(vec3(.04,.33,.52),tungsten,.5+.49*sin(x*.34+uScore.y))*nearArc*wave*.32;
    }
    home*=1.-.66*beam;
    vec3 pane=mix(home,street,mix(.484,.13,uNight)+fres*.4);
    if(kind>10.5)pane=mix(pane,vec3(.115,.181,.21),.147);
    float band=1.-smoothstep(.026,.048,abs(y-1.36));
    pane=mix(pane,vec3(.69,.765,.78),.33*band*(1.-smoothstep(16.,37.,dist)));
    return pane*(.92+.084*hash21(vec2(floor(x*.64),floor(y*.3))))+.014;
  }
`;
export const skinMaterial=score=>iconMaterial(streetFragment+foil,{...streetUniforms,uScore:{value:score}});

// Barycentric patches, zero displacement on all three edges. Each vertex
// normal comes from differentiating the same surface as the relief.
export function cushion(k,A,B,C,depth=.545,N=9){
  let [x,y]=A,ux=B[0]-x,uy=B[1]-y,vx=C[0]-x,vy=C[1]-y;
  if(ux*vy-uy*vx<0){[ux,vx]=[vx,ux];[uy,vy]=[vy,uy];}
  const m=k.b,s=Math.sin(k.a),c=Math.cos(k.a),nz=ux*vy-uy*vx;
  const start=m.start((N+1)*(N+2)/2,N*N,0xddedf3,0,8);
  for(let i=0;i<=N;i++){
    const u=i/N,length=N-i+1;
    for(let j=0;j<length;j++){
      const v=j/N,w=Math.max(0,1-u-v),f=27*u*v*w;
      const zu=depth*27*v*(w-u),zv=depth*27*u*(w-v);
      const nx=uy*zv-zu*vy,ny=zu*vx-ux*zv;
      const mag=Math.hypot(nx,ny,nz);
      const q=m.count;
      m.glow=f;
      m.vertex(...k.pos(x+ux*u+vx*v,y+uy*u+vy*v,depth*f),(c*nx+s*nz)/mag,ny/mag,(c*nz-s*nx)/mag);
      if(j<length-1)m.tri(q,q+length,q+1);
      if(j<length-2)m.tri(q+1,q+length,q+length+1);
    }
  }
  return start;
}
