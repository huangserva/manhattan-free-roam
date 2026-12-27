import * as T from 'three';
import { env } from '../shaders.js';
import { M } from './parts.js';

// Faces share the game's ungraded display-space pipeline, post-process and
// wet-street reflection mask. Coordinates and lamp positions are shop-local.
const vertex=/* glsl */`
  attribute vec4 finish;
  varying vec3 p,n,w,eye,base;
  varying vec2 tc;
  varying float m,beam;
  uniform vec3 sun;
  void main(){
    p=position;n=normal;tc=uv;m=finish.a;
    base=finish.rgb/255.;
    w=(modelMatrix*vec4(position,1.)).xyz;
    vec3 E=cameraPosition-w;
    eye=vec3(dot(E,modelMatrix[0].xyz),dot(E,modelMatrix[1].xyz),dot(E,modelMatrix[2].xyz));
    beam=max(0.,dot(sun,normalize(mat3(modelMatrix)*n)));
    // Use the CPU-composed model-view transform. At the northern end of the island
    // pre-multiplying projection and view hid letters a few mm above the fascia.
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  }
`;
const fragment=/* glsl */`
  varying vec3 p,n,w,eye,base;
  varying vec2 tc;
  varying float m,beam;
  uniform float night,time,snow,hasMaps;
  uniform vec3 mist,lamp;
  uniform sampler2D prints,film,brick,stone,brickN,stoneN;
  float sat(float x){return clamp(x,0.,1.);}
  float hash(vec2 a){
    vec3 r=fract(a.xyx*vec3(.1031,.1030,.0973));
    r+=dot(r,r.zyx+33.33);
    return fract((r.x+r.y)*r.z);
  }
  float grain(vec2 a){
    vec2 g=floor(a),f=fract(a);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(g),hash(g+vec2(1.,0.)),f.x),
               mix(hash(g+vec2(0.,1.)),hash(g+vec2(1.,1.)),f.x),f.y);
  }
  // Approximate a wide brass pendant with a softened microfacet lobe.
  vec2 fixture(vec3 N, vec3 V, vec3 src, float rough){
    vec3 L=src-p;
    float d2=max(.0001,dot(L,L));
    L*=inversesqrt(d2);
    float NL=sat(dot(N,L)), fall=1./(1.+.64*d2);
    float cone=.5+.5*smoothstep(.3,.8,L.y);
    vec3 H=normalize(V+L);
    float a=rough*rough+.043;
    float b=sat(dot(N,H));b=b*b*(a-1.)+1.;
    float D=min(1.9,.12*a/(b*b));
    return vec2((NL+.18)*cone,D*NL)*fall;
  }
  void main(){
    vec3 N=normalize(n),V=normalize(eye);
    vec3 alb=base,emission=vec3(0.);
    float y=p.y, dist=length(w-cameraPosition);
    float inside=1.-smoothstep(-.68,-.02,p.z);
    float back=smoothstep(3.35,5.32,-p.z);
    float face=1.-smoothstep(.15,.78,abs(p.z));
    float shade=.94,metal=.04,rough=.65;
    vec2 uv=abs(N.y)>.65?p.xz:(abs(N.x)>.65?p.zy:p.xy);
    float speckle=hash(floor(uv*248.));
    int mat=int(m+.5);
    if(mat==${M.photo}){
      alb=texture2D(film,tc).rgb;
      metal=.026;
    }else if(mat==${M.letters}||mat==${M.print}||mat==${M.lightbox}){
      vec4 art=texture2D(prints,tc);
      if(art.a<.44)discard;
      alb=art.rgb;
      if(mat==${M.letters})emission=art.rgb*mix(.386,1.02,night);
      if(mat==${M.lightbox})emission=art.rgb*mix(.36,.61,night);
      rough=.51;metal=.09;
    }else if(mat==${M.wood}||mat==${M.floor}){
      vec2 coord=uv;
      if(mat==${M.floor}){
        float line=floor(uv.x*4.7);
        vec2 planks=vec2(uv.x*4.7,uv.y*.48+hash(vec2(line,.324)));
        vec2 joint=min(fract(planks),1.-fract(planks));
        alb*=.82+.32*hash(floor(planks));
        float aa=min(.13,fwidth(planks.x)+.002);
        float cut=smoothstep(.002,.015+aa,min(joint.x,joint.y*9.6));
        alb*=.58+.42*cut;
        coord.x+=floor(planks.y)*.72+line*4.61;
      }
      float curl=grain(coord*vec2(5.,1.5))*.16;
      float stria=grain(vec2((coord.x+.031*curl)*91.,coord.y*2.1));
      alb*=.80+.28*stria+.13*speckle+.04*curl;
      rough=.34+.14*stria;
      metal=mat==${M.floor}?.18:.10;
    }else if(mat==${M.tile}||mat==${M.check}){
      bool check=mat==${M.check};
      vec2 tile=uv*(check?vec2(2.31):vec2(3.02,6.04));
      if(!check)tile.x+=.5*mod(floor(tile.y),2.);
      vec2 u=fract(tile),side=min(u,1.-u);
      float a=clamp(fwidth(tile.x),.0001,.078);
      float gr=smoothstep(.009,.023+a,min(side.x,side.y));
      if(check&&mod(floor(tile.x)+floor(tile.y),2.)<.5)alb=vec3(.158,.165,.174);
      alb*=.94+.09*hash(floor(tile));
      alb=mix(vec3(.32,.30,.28),alb,gr);
      rough=.25+.4*(1.-gr);metal=.13*gr;
    }else if(mat==${M.stone}||mat==${M.brick}||mat==${M.terrazzo}){
      bool mill=mat==${M.brick};
      if(hasMaps>.5){
        vec2 at=uv/(mill?3.86:2.15);
        vec3 surface=mill?texture2D(brick,at).rgb:texture2D(stone,at).rgb;
        vec3 deviation=mill?texture2D(brickN,at).rgb:texture2D(stoneN,at).rgb;
        if(mill){
          float line=smoothstep(.48,.67,dot(surface,vec3(.25,.6,.15)));
          alb=mix(alb*surface/vec3(.51,.402,.35),vec3(.64,.60,.51),line*.76);
        }else alb*=.68+surface*.79;
        vec3 t=abs(N.x)>.65?vec3(0,0,1):vec3(1,0,0);
        N=normalize(N+(deviation.r-.5)*t*.85+(deviation.g-.5)*cross(N,t)*.85);
        rough=.35+.56*deviation.b;
      }
      if(mat==${M.terrazzo}){
        float chip=grain(p.xz*57.);
        alb*=.80+.23*chip+.10*speckle;metal=.17;rough=.31;
      }
    }else if(mat==${M.grill}){
      alb*=.35+.65*smoothstep(.037,.12,length(fract(uv*21.)-.5));
      metal=.29;rough=.55;
    }else if(mat==${M.bulb}||mat==${M.neon}||mat==${M.chase}){
      float chase=mat==${M.chase}?.4+1.6*pow(.5+.5*sin(p.x*4.3-time*3.85),3.):1.;
      emission=alb*(mat==${M.bulb}?2.76:1.59)*mix(.52,1.,night)*chase;
    }else if(mat==${M.brass}||mat==${M.steel}){
      metal=mat==${M.brass}?.61:.78;
      rough=.165+.08*speckle;
    }else if(mat==${M.porcelain}){
      rough=.20;metal=.19;
    }else if(mat==${M.rubber}){
      metal=.049;rough=.61;
    }else if(mat==${M.cloth}||mat==${M.paper}){
      alb*=.92+.13*speckle;
      metal=.02;rough=.84;
    }else{
      alb*=.944+.094*speckle;
      metal=.10;rough=.46;
    }

    float facing=sat(dot(N,V)),rim=pow(1.-facing,3.);
    vec3 R=reflect(-V,N);
    vec3 src=vec3(sign(p.x)*1.927,3.21,p.z< -2.65?-4.1:-1.33);
    vec2 light=fixture(N,V,src,rough);
    light+=fixture(N,V,vec3(0.,3.15,-3.03),rough)*.97;
    light+=fixture(N,V,vec3(src.x,2.8,.42),rough)*.69;
    float crown=.91+.09*smoothstep(.01,.17,4.05-y);
    float baseShade=.72+.28*smoothstep(.04,.50,y);
    float corner=min(3.5-abs(p.x),p.z+5.88);
    float occl=(.72+.28*smoothstep(-.04,.48,corner));
    // Smooth shadows at the toes of the back counter and the side shelves.
    if(N.y>.85&&y<.105){
      float edge=min(p.z+4.25,2.68-abs(p.x));
      edge=min(edge,max(1.76-abs(p.x),-1.15-p.z));
      occl*=.43+.57*smoothstep(-.02,.54,edge);
      baseShade=1.;
    }
    float overhang=smoothstep(2.39,3.15,y)*face;
    vec3 daylight=mix(vec3(.47,.52,.60)+vec3(.63,.53,.43)*beam,
                      vec3(.31,.335,.39)+vec3(.29,.29,.256)*smoothstep(-5.6,.0,p.z),inside);
    vec3 dusk=mix(vec3(.21,.25,.33)+.17*max(N.y,0.),vec3(.17,.14,.15),inside);
    float window=smoothstep(-3.8,.1,p.z)*(1.-smoothstep(.0,.62,p.z));
    float spill=light.x+.43*inside+.10+.15*back+.12*window+.16*overhang;
    float accents=pow(.53+.47*cos(p.x*2.54),4.)*exp(-abs(y-2.81));
    vec3 diffuse=mix(daylight,dusk,night)+lamp*(spill+.51*accents)*mix(.62,1.09,night);
    vec3 rgb=alb*diffuse*occl*crown*baseShade*shade;
    float band=(1.-smoothstep(.052,.23,abs(R.y-.55)));
    float stencil=pow(max(.5+.5*cos(6.17*R.x+1.76*p.x),.0),8.);
    float pin=pow(max(.0,dot(R,normalize(vec3(.62,.58,.65)))),18.);
    vec3 reflection=mix(vec3(.112,.069,.045),vec3(.43,.51,.61),smoothstep(-.34,.89,R.y));
    reflection+=lamp*(.48*band+.36*stencil+.46*pin);
    reflection=mix(reflection,reflection*alb*1.28,metal*.76);
    rgb+=reflection*metal*(.28+.71*rim)+light.y*lamp*(.12+metal);
    // Keep pale stock and marble below the bloom threshold. Light sources
    // are added after this shoulder so bulbs can still bloom.
    rgb*=mix(1.,.835,inside);
    float peak=max(rgb.r,max(rgb.g,rgb.b));
    float excess=max(peak-.705,0.);
    rgb*=(peak-excess+excess/(1.+3.55*excess))/max(.0001,peak);
    // Diffuse prints over the counter, illuminated mat in the street window.
    if(mat==${M.photo})rgb=mix(rgb,alb,p.z < -3. ? .54 : .83);
    rgb+=emission;
    float snowCap=snow*step(.86,N.y)*step(.061,p.z)*step(2.7,y)*step(0.,.4+speckle*.65+grain(uv*8.)*.25-.65);
    rgb=mix(rgb,vec3(.81,.871,.93)*mix(.92,.59,night),snowCap*.89);
    gl_FragColor=vec4(mix(rgb,mist,smoothstep(32.,250.,dist)*.66),1.);
  }
`;

let finish;
function solid(){
  if(finish)return finish;
  const uniforms={night:env.uNight,time:env.uTime,sun:env.uSunDir,snow:env.uSnow,mist:env.uFogCol,
    lamp:{value:new T.Vector3()},prints:{value:null},film:{value:null},hasMaps:{value:0},
    ...Object.fromEntries(['brick','brickN','stone','stoneN'].map(k=>[k,{value:null}]))};
  finish=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment});
  finish.name='Venue • merchandise and architecture';
  if(typeof document!=='undefined'){
    import('../midtown/finishes.js').then(m=>m.wallMaps()).then(maps=>{
      for(const [key,u] of Object.entries(maps))uniforms[key].value=u.value;
      uniforms.hasMaps.value=1;
    }).catch(()=>{}); // Jointed floors and paneled rooms also work without textures.
  }
  return finish;
}

export function mountBody(root,parts,atlas,t,film=null){
  const mat=solid();
  const body=new T.Mesh(parts.finish(),mat);
  body.name=t.name+' • floor, frontage and fixtures';body.layers.enable(6);body.layers.enable(7);
  const hue=t.hue;
  body.onBeforeRender=()=>{
    mat.uniforms.prints.value=atlas;
    mat.uniforms.film.value=film;
    mat.uniforms.lamp.value.set((hue>>16)/255,((hue>>8)&255)/255,(hue&255)/255);
    mat.uniformsNeedUpdate=true;
  };
  root.add(body);
  return ()=>{
    if(mat.uniforms.prints.value===atlas)mat.uniforms.prints.value=null;
    if(mat.uniforms.film.value===film)mat.uniforms.film.value=null;
    body.onBeforeRender=()=>{};
    body.geometry.dispose();
    atlas?.dispose();
    body.removeFromParent();
  };
}
