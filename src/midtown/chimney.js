import * as T from 'three';
import {env} from '../shaders.js';

// Keep the Meshy vertices, UVs and opening. The strings on both long faces
// already belong to the asset. Unwrap masonry in metres *after* fitting it
// to the target, so the lower podium no longer reads as one huge brick.
export function stackFinish(original,maps) {
  return new T.ShaderMaterial({
    uniforms:{...maps,image:original.uniforms.uMap,night:env.uNight,snow:env.uSnow,
      sun:env.uSunDir,site:{value:new T.Vector3(644.2605121,196.5,-298.2859529)}},
    vertexShader:`
      varying vec2 st;
      varying vec3 world,nWorld,local,assetN;
      void main(){
        st=uv;local=position;assetN=normal;nWorld=mat3(modelMatrix)*normal;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 world,nWorld,local,assetN;
      uniform float night,snow;
      uniform sampler2D image,brick,brickN,stone,stoneN;
      uniform vec3 sun,site;
      float grain(vec2 p){
        vec3 v=fract(p.xyx*vec3(.1031,.1137,.1121));
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
      // Bulb locations measured on each of the two symmetric catenaries.
      float spill(vec3 point,vec3 bulb){
        vec3 q=point-bulb;
        return 1./(1.+dot(q,q)*5.1);
      }
      void main(){
        vec3 n=normalize(nWorld), p=world-site, src=texture2D(image,st).rgb;
        float h=local.y,top=max(0.,n.y),w=grain(floor(world.xz*54.));
        float d=length(p.xz);
        float lamp=smoothstep(.64,.84,src.r)*smoothstep(.54,.756,src.g)
                 *(1.-smoothstep(.65,.79,src.b))*step(h,2.24)*step(4.25,abs(local.x));
        float ceramic=smoothstep(.055,.152,src.r-src.g)*smoothstep(.248,.351,src.r);
        float ice=smoothstep(.53,.75,min(src.r,src.b));
        float wall=ceramic*(1.-ice)*(1.-lamp);
        vec3 alb=src;
        float light=0.;
        if(h<3.45 && abs(local.x)>2.8){
          vec3 pos=vec3(abs(local.x),h,abs(local.z));
          light=spill(pos,vec3(4.53,1.81,.372)) + spill(pos,vec3(4.53,1.32,1.32))
               +spill(pos,vec3(4.58,1.16,2.53))+spill(pos,vec3(4.58,1.28,3.65))
               +spill(pos,vec3(4.64,1.74,4.71));
        }
        if(wall>.015){
          // Near-vertical normals need a stable projection around worn edges.
          vec3 axes=pow(max(abs(normalize(assetN)),vec3(.0001)),vec3(5.));
          axes/=dot(axes,vec3(1.));
          vec2 a=vec2(local.z,h)/3.25, b=vec2(-local.x,h)/3.25;
          vec2 up=local.xz/2.06;
          vec3 tx=texture2D(brick,a).rgb*axes.x+texture2D(brick,b).rgb*axes.z+
                  texture2D(stone,up).rgb*axes.y;
          vec3 nm=texture2D(brickN,a).rgb*axes.x+texture2D(brickN,b).rgb*axes.z+
                  texture2D(stoneN,up).rgb*axes.y;
          float mortar=smoothstep(.45,.628,dot(tx,vec3(.25,.62,.13)));
          float bed=1.-smoothstep(.27,.31,h);
          float trim=bed+smoothstep(2.41,2.438,h)*(1.-smoothstep(3.36,3.43,h))*step(2.85,abs(local.x));
          trim+=smoothstep(5.57,5.62,h);
          trim=clamp(trim+axes.y,0.,1.);
          vec2 joint=vec2(abs(local.x)>3.36?local.z:-local.x,h);
          vec3 ashlar=texture2D(stone,joint*.48).rgb;
          float seam=abs(fract((joint.x+.75)/1.38+.5)-.5);
          float aa=clamp(fwidth(joint.x),.002,.043);
          vec3 cap=mix(vec3(.458,.451,.434),vec3(.247,.258,.25),bed)*(.403+ashlar*1.153);
          // A dark copper drip rail under the coping and by the snow line.
          float lip=min(abs(h-2.52),abs(h-.236));
          float metal=(1.-smoothstep(.028,.048,lip))*step(3.04,abs(local.x));
          cap=mix(cap,vec3(.278,.174,.121)*(.88+ashlar.r*.36+1.05*exp(-abs(lip-.028)*121.)),metal);
          cap*=.68+.32*smoothstep(.002,.007+aa,seam);
          vec3 shale=vec3(.705,.525,.449)*pow(tx,vec3(1.164));
          shale=mix(shale,vec3(.547,.517,.483),mortar*.807);
          vec3 rock=mix(shale,cap,trim)*clamp(src.r*1.73+.331,.64,1.15);
          rock*=1.-.46*(1.-smoothstep(.012,.31,h))-.23*exp(-abs(h-2.646)*11.);
          rock*=1.-.33*exp(-abs(h-5.51)*5.);
          // Soot marks are strongest near the flue and below the cap.
          rock*=1.-.41*smoothstep(4.43,6.16,h)*(.35+ashlar.g);
          alb=mix(alb,rock,wall);
          vec3 axis=normalize(vec3(n.z+.0001,0.,-n.x));
          n=normalize(n+((nm.r-.5)*axis+(nm.g-.5)*cross(n,axis))*(1.66-trim)*wall);
        }
        float frost=max(ice,smoothstep(.78,.94,top)*snow*.68);
        alb=mix(alb,vec3(.834,.883,.941),frost*.74);
        float inFlue=(1.-smoothstep(.56,1.04,d))*(1.-smoothstep(-.59,.04,p.y));
        float glow=exp(-max(0.,d-1.01)*1.06)*(.24+.76*smoothstep(-2.7,.13,p.y));
        float moon=max(0.,dot(n,sun));
        vec3 day=vec3(.54,.593,.648)+vec3(.492,.45,.362)*moon+top*.098;
        vec3 sky=vec3(.405,.442,.519)+vec3(.075,.133,.19)*top+vec3(.134,.151,.188)*moon;
        sky+=vec3(.16,.091,.046)*smoothstep(-3.81,-2.84,p.y)*(1.-frost);
        vec3 col=alb*mix(day,sky,night);
        col*=1.+(w-.5)*.079*frost;
        col*=(.48+.52*smoothstep(.0,.58,h))*(1.-.77*inFlue);
        col+=vec3(1.,.47,.103)*glow*(.083+.254*night);
        col+=vec3(1.,.33,.05)*inFlue*.42*night;
        col+=alb*vec3(.874,.577,.294)*min(light,1.)*(.064+night*1.13)*(1.-lamp);
        // Frosted lanterns. Each warm core sits inside the existing glass,
        // surrounded by vertical fluting. Use the fixture's coordinates for
        // the ridges, so the rib pattern does not follow a moving observer.
        if(lamp>.002){
          vec3 pos=vec3(abs(local.x),h,abs(local.z));
          vec3 centre=pos.z<.84 ? vec3(4.53,1.813,.362) :
            pos.z<1.94 ? vec3(4.535,1.313,1.32) :
            pos.z<3.09 ? vec3(4.578,1.156,2.526) :
            pos.z<4.24 ? vec3(4.579,1.276,3.655) : vec3(4.647,1.743,4.738);
          vec3 q=pos-centre;
          float groove=.5+.5*cos(atan(q.x+.0001,q.z)*20.);
          float atten=smoothstep(.024,.131,length(q.xz));
          float fillet=pow(groove,3.)*atten;
          float hot=pow(max(.0,dot(n,normalize(cameraPosition-world))),1.63);
          vec3 glass=vec3(.711,.377,.139)+vec3(.559,.432,.274)*hot;
          glass+=vec3(.117,.103,.081)*fillet;
          glass*=1.-.49*smoothstep(.13,.198,q.y);
          glass*=.958+.042*sin(8.*centre.z+local.x);
          vec3 milk=vec3(.694,.694,.621)*(.66+.19*moon+.21*hot+.08*fillet);
          col=mix(col,mix(milk,glass,night),lamp);
        }
        gl_FragColor=vec4(col,1.);
      }`
  });
}
