import * as T from 'three';
import {prelude} from './winter-light.js';
import {frame,Batch,seeded} from './batch.js';
import {east,north,avenueYaw} from './sites.js';
import {vapour} from './steam.js';
import {CAR_TYPES} from '../cars.js';
const wet=prelude+`
  uniform sampler2D tarmac,tarmacN,path,pathN,stone,mirror;
  uniform mat4 lookUp;
  uniform float hasWater;
  varying float across;
  varying float isPath;
  void main(){
    vec2 wp=P.xz;
    float fifth=step(1.5,isPath),sw=isPath-2.*fifth;
    // Fifth runs across 50th. Tile joints, lane markings and the road
    // profile rotate with the street. The world-space grain is continuous.
    float e=mix(wp.x,wp.y,fifth),d=abs(across);
    vec2 uv=wp/mix(3.86,2.64,sw);
    vec3 a=texture2D(tarmac,uv).rgb, b=texture2D(path,uv).rgb;
    vec3 norm=mix(texture2D(tarmacN,uv).rgb,texture2D(pathN,uv).rgb,sw);
    vec3 tile=texture2D(stone,wp/2.21).rgb;
    float g=grain(wp*2.1),r=grain(wp*.39)*.7+grain(wp*.17)*.3,f=grain(wp*12.);
    float noisy=grain(wp*.69)*.49+g*.36+f*.15;
    float shoulder=1.-smoothstep(1.34,1.59,abs(d-4.95));
    float salt=smoothstep(.0,.51,noisy-.1);
    float t=fract((e+92.)/5.);
    // Broad resurfacing patches sit under the paint. Aggregate, filler seams,
    // salt and fine tyre tracks stay fixed in road coordinates while moving.
    float meter=mix(1.,1.506,fifth);
    float offset=across*meter;
    vec2 road=vec2(e,offset);
    float grit=grain(road*vec2(18.,24.));
    float pebble=grain(road*vec2(6.6,21.));
    vec2 uvCut=road/vec2(7.7,2.65)+vec2(.41,.07);
    uvCut.x+=floor(uvCut.y)*.421+f*.0021;
    vec2 edgeCut=min(fract(uvCut),1.-fract(uvCut));
    float run=grain(road*vec2(.48,4.2));
    float jointCut=min(edgeCut.x*7.7,edgeCut.y*2.65);
    float repair=hash(floor(uvCut));
    float tar=smoothstep(.53,.87,repair)*(1.-smoothstep(.009,.047,jointCut));
    float broad=.5+.5*sin(offset*1.832+.060*sin(e*.85));
    float smear=pow(1.-smoothstep(.0,.47,abs(d-1.17)),2.);
    float snowW=snow*smoothstep( .56,.83,shoulder*.55+noisy*.61-.08)*(.3+.7*salt);
    vec2 edge=min(fract(vec2(e/1.34,(d-5.)/1.37)),1.-fract(vec2(e/1.34,(d-5.)/1.37)));
    float joint=smoothstep(.0,.012,min(edge.x,edge.y));
    float apron=sw*smoothstep(6.06,6.077,d)*(1.-smoothstep(8.04,8.071,d));
    vec2 cell=floor(vec2(e/1.34,(d-5.)/1.37));
    float section=.88+.19*hash(cell);
    vec3 paving=mix(b*vec3(.76,.759,.72),tile*vec3(.92,.94,.96)*(.48+.52*joint)*section,apron);
    paving*=.754+.233*f+.11*g;
    float kerb=smoothstep(5.024,5.07,d)*(1.-smoothstep(5.208,5.232,d));
    paving=mix(paving,vec3(.496,.502,.53)*(.481+.58*joint),kerb);
    vec3 base=mix(a*vec3(.46,.476,.51),paving,sw);
    base*=.91+.19*g-.15*smear-.19*r;
    float white=(1.-smoothstep(.045,.078,abs(d-2.51)))+step(.1,t)*step(t,.71)*(1.-smoothstep(.033,.072,d));
    float roadTone=(repair-.46)*.104+(grit-.51)*.119+(pebble-.5)*.087+(broad-.5)*.029;
    base=mix(base*vec3(1.01,1.005,.993)*(.982+roadTone+.071*run-.26*tar),base,sw);
    float stripe=(1.-smoothstep(.258,.304,abs(fract((offset+.16)/1.07)-.5)))*step(d,4.64);
    // Zebra crossings on both sides of the Fifth Avenue junction. Keep the
    // stop bars on the two incoming approaches, never across the exit lanes.
    float street=min(abs(e+21.8),min(abs(e-91.25),abs(e-111.1)));
    float avenue=min(abs(e+48.74),min(abs(e+32.61),abs(e-28.4)));
    float crossing=mix(street,avenue,fifth);
    float approach=mix(min(abs(e+25.67),abs(e-87.10)),abs(e+52.32),fifth);
    float stopbar=(1.-smoothstep(.16,.214,approach))*step(d,4.89);
    if(fifth>.5&&e< -8.){
      float dash=smoothstep(.028,.071,t)*(1.-smoothstep(.62,.69,t));
      float dividers=min(abs(abs(offset)-2.68),abs(offset));
      white=1.-smoothstep(.045,.084,abs(abs(offset)-5.39));
      white+=dash*(1.-smoothstep(.038,.075,dividers));
      white*=smoothstep(10.32,10.52,abs(-e-40.55));
      // The former strip carried continuous lane dividers through the box.
      // Blend a lighter band of asphalt into the resurfaced intersection.
      float junction=1.-smoothstep(6.,11.,abs(e+40.5));
      float mark=abs(length(vec2(offset-8.,e+47.))-8.4);
      base*=1.+(1.-sw)*junction*(.13+.15*grit-.17*(1.-smoothstep(.06,.38,mark)));
    }
    white=mix(white,stripe,1.-smoothstep(1.83,1.88,crossing));
    white=max(white,stopbar);
    float wear=.41*grain(road*6.92)+.31*grit+.28*run;
    base=mix(base,vec3(.80,.798,.717),(1.-sw)*white*smoothstep(.179,.593,wear)*.76);
    float tracker=1.-smoothstep(.09,.325,abs(d-3.51-.056*sin(e*.41)));
    base*=1.-(1.-sw)*.115*tracker*(.29+.71*run);
    // The taxi bay and the junction get a little reflected light from the sky.
    float junction=1.-smoothstep(11.,32.,length(wp-vec2(101.,-40.5)));
    base*=1.+junction*(1.-sw)*(.09+.04*pebble);
    float light=litAt(W,vec3(0,1,0));
    float bands=.55+.45*cos(e*.71+.51*sin(e*.36));
    float lamps=.5+.5*cos(e*1.64);
    float warm=(.1+.3*lamps+.68*bands)*smoothstep(.5,7.,d);
    float streetLamp=pow(.5+.5*cos(e*.191+1.13),3.);
    vec3 day=vec3(.54,.599,.721)+light*vec3(.64,.542,.39);
    vec3 dark=vec3(.213,.275,.394)+vec3(1.,.573,.23)*warm*.56;
    dark+=vec3(.46,.31,.21)*streetLamp*smoothstep(-2.,6.,d);
    float drifting=smoothstep(.63,.84,noisy*.64+r*.24+.24*smoothstep(7.,8.9,d));
    float frost=clamp(snowW*.83+sw*snow*(.08+.55*drifting),.0,.94);
    base=mix(base,vec3(.827,.865,.92)*(.91+.14*f),frost);
    vec3 col=base*mix(day,dark,night);
    float water=1.-smoothstep(.29,.644,noisy*.64+.32*r);
    float film=clamp(.281+.741*water+.09*shoulder-.097*smear,.055,.856)*(1.-frost)*mix(.598,1.,night);
    vec3 viewDir=normalize(cameraPosition-W);
    vec2 warp=(norm.rg-.5)*.104+vec2(g-.5,f-.5)*vec2(.011,.039);
    warp+=vec2(.001,.012)*grain(wp*vec2(11.,63.))-.006;
    vec3 n=normalize(vec3(warp.x*2.,1.,warp.y*1.8));
    vec3 incoming=reflect(-viewDir,n);
    float fresnel=.16+.84*pow(1.-clamp(dot(n,viewDir),0.,1.),3.);
    float spec=pow(max(.0,dot(incoming,sunRay)),42.)*light;
    col+=vec3(1.,.78,.58)*spec*film*(1.-night);
    if(hasWater>.5){
      vec4 clip=lookUp*vec4(W,1.);
      vec2 m=clip.xy/clip.w*.5+.5;
      float ok=smoothstep(.0,.046,min(min(m.x,1.-m.x),min(m.y,1.-m.y)));
      m+=warp*(1.-water*.59);
      float rough=mix(.006,.0016,water)+.007*norm.b;
      vec3 refl=texture2D(mirror,m).rgb*.36;
      refl+=(texture2D(mirror,m+vec2(-.003,rough)).rgb+texture2D(mirror,m+vec2(.003,-rough)).rgb+
        texture2D(mirror,m+vec2(.001,rough*2.4)).rgb+texture2D(mirror,m-vec2(.001,rough*2.4)).rgb)*.16;
      float coat=ok*fresnel*film*mix(.80,.69,sw);
      coat+=ok*film*(.079+.09*night);
      col=mix(col,refl,coat);
      col+=max(refl-.294,vec3(.0))*ok*(.11+.466*film)*night*(1.-frost);
    }
    col*=1.-.42*smoothstep(7.14,8.68,d)*sw*.7;
    float edgeAO=smoothstep(4.88,5.,d)*(1.-smoothstep(5.,5.14,d));
    col*=1.-edgeAO*.43;
    gl_FragColor=vec4(air(col),1.);
  }
`;

// Follow the bends of the original road. The ground pass in the base game has
// no depth buffer; a single flush, depth-writing strip takes over here.
const spans=[[-193.34,40.05],[-174.08,40.13],[-32.8,40.81],[-27.21,40.83],[-12.16,40.71],[25.22,40.51],[53.59,40.68],[88.73,40.83]];
function centre(x){
  for(let i=1;i<spans.length;i++)if(x<=spans[i][0]){
    const [a,n]=spans[i-1],[b,m]=spans[i];
    return n+(m-n)*(x-a)/(b-a);
  }
  return 40.83;
}
function strip(g,kit){
  const p=[],attrs=[],idx=[];
  const band=(x,z,a,b,h)=>{
    const coords=[x,...spans.map(s=>s[0]).filter(u=>u>x&&u<z),z];
    let i=0;
    for(const e of coords){
      let v=p.length/3;
      for(const t of [a,b]){
        p.push(e,h,t-centre(e));attrs.push(t,+(h>.01));
      }
      if(i++)idx.push(v-2,v-1,v,v,v-1,v+1);
    }
  };
  band(-193,93.53,-5.05,5.05,.005);
  band(108.27,131.52,-5.05,5.05,.005);
  band(108.49,131.52,-8.61,-5.01,.042);
  band(108.49,131.52,5.01,8.93,.042);
  band(-193,-27.21,-8,-5.01,.042);
  band(-27.21,85,-9.84,-5.01,.042);
  band(85,93.06,-8.25,-5.01,.042);
  band(-193,-173,5.01,9.5,.042);
  band(-173,-32,5.01,11.81,.042);
  band(-32,85,5.01,10.14,.042);
  band(85,93.16,5.01,8.03,.042);
  // Fifth Avenue runs across the screen at the other end of the walk.
  // Follow the kerbs across the mouths of the plaza and the side street.
  function fifth(a,b,n0,n1,y){
    const m=p.length/3;
    for(const n of [n0,n1]){
      const e=n>32.8?100.786+(n-32.8)*.006:101.021-n*.007158;
      for(const t of [a,b]){
        p.push(e+t,y,-n);attrs.push(t*.664,2+Number(y>.01));
      }
    }
    idx.push(m,m+1,m+2,m+2,m+1,m+3);
  }
  fifth(-7.615,7.615,-31.4,32.8,.006);
  fifth(-7.615,7.615,32.8,76.2,.006);
  fifth(-14.03,-7.61,48.92,76.2,.042);
  fifth(7.61,16.52,49.92,76.2,.042);
  fifth(-15.96,-7.61,-30.3,32.80,.042);
  fifth(7.61,17.88,-28.55,28.91,.042);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('measure',new T.Float32BufferAttribute(attrs,2));
  geo.setIndex(idx);
  const mat=new T.ShaderMaterial({uniforms:kit.uniforms,vertexShader:`
    attribute vec2 measure;varying float across,isPath;varying vec3 W,P,N;
    void main(){
      across=measure.x;isPath=measure.y;
      P=position;N=vec3(0.,1.,0.);W=(modelMatrix*vec4(P,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
    }`,fragmentShader:wet});
  const o=new T.Mesh(geo,mat);o.name='West 50th • wet asphalt and granite';o.renderOrder=1;g.add(o);
}
function feet(parent){
  const geo=new T.PlaneGeometry(2,2);
  geo.rotateX(-Math.PI/2);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
    varying vec2 v;void main(){v=position.xz;
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}
    `,fragmentShader:`varying vec2 v;
      void main(){
        vec2 p=abs(v);float d=length(max(p-.45,0.));
        float a=exp(-9.*d*d)*.62*(1.-smoothstep(.79,1.,max(p.x,p.y)));
        gl_FragColor=vec4(.015,.014,.024,a); }`});
  const o=new T.InstancedMesh(geo,mat,298);
  o.name='Contact patches • pedestrians and wheels';
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;o.renderOrder=2;parent.add(o);
  const matrix=new T.Matrix4(),s=new T.Vector3();
  function patch(x,z,h,w,d,height){
    if(o.count>=o.instanceMatrix.count)return;
    matrix.makeRotationY(-h);matrix.scale(s.set(w,1,d));matrix.setPosition(x,height,z);
    o.setMatrixAt(o.count++,matrix);
  }
  return (eye,cars,traffic,loose,player,peds)=>{
    o.count=0;
    const check=p=>(Math.abs(north(p.x,p.z)-40)<12||Math.abs(east(p.x,p.z)-100)<15)&&(p.x-eye.x)**2+(p.z-eye.z)**2<58**2;
    function car(v){
      if(!check(v)||v.y>.38)return;const spec=CAR_TYPES[v.type];
      const h=v.h||0, d=(spec?.len||4.6)*.6,w=(spec?.w||1.9)*.69;
      patch(v.x,v.z,h,w,d,.012);
      if((v.x-eye.x)**2+(v.z-eye.z)**2<300){
        const sn=Math.sin(h),cs=Math.cos(h);
        for(const a of [-w*.56,w*.56])for(const b of [-d*.54,d*.54])patch(v.x+cs*a+sn*b,v.z+sn*a-cs*b,h,.325,.48,.014);
      }
    }
    for(const v of cars.closeList)if(!v.gone)car(v);
    for(const v of loose)car(v);
    for(const v of traffic.cars)car(v);
    function person(p){
      if(!p||!check(p)||p.y>.5)return;
      const e=east(p.x,p.z),n=north(p.x,p.z);
      const inFifth=e>93.16&&e<108.59;
      const d=inFifth||e>85&&n<32?Math.abs(e-101)*.66:Math.abs(n-centre(e));
      patch(p.x,p.z,p.h,.4,.33,d>5.01?.051:.012);
    }
    person(player.visibleFigure);for(const p of peds.people)person(p);
    if(player.visitors)for(const p of player.visitors)person(p);
    o.instanceMatrix.needsUpdate=true;
  };
}
export function paving(parent,kit){
  const g=frame(parent,465,0,-239.5,avenueYaw);
  strip(g,kit);vapour(g,centre);
  const b=new Batch(),rng=seeded(5531);
  for(const x of [-153,-126,-91,-58,-33,3,38,63]){
    const z=-centre(x)+1.7;
    b.tube(x,.007,z,x,.022,z,.442,0x17191e,.01,.35,28);
    b.tube(x,.023,z,x,.026,z,.383,0x393932,.03,.47,28);
    for(let k=-4;k<=4;k++){
      b.box(x+k*.069,.027,z,.026,.003,.65*Math.sqrt(1-(k/5)**2),0x181916);
    }
    for(const side of [-1,1]){
      const u=x+side*2.32,v=-centre(u)+side*4.78;
      b.box(u,.017,v,.87,.021,.39,0x171b1d);
      for(let i=0;i<12;i++)b.box(u+(i-5.5)*.067,.031,v,.036,.017,.33,0x394041,.02,.41);
    }
  }
  for(let i=0;i<430;i++){
    const x=-172+260*rng(),s=rng()<.5?-1:1,z=-centre(x)+s*(4.98+rng()*.115);
    b.orb(x,.026,z,.061+rng()*.48,.021+rng()*.064,.064+rng()*.134,0xa6a9ac,0,0,6);
  }
  const fittings=b.build(g,'Iron covers and snow on the kerb');fittings.material=kit.mat;
  return feet(parent);
}
