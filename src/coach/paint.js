import {ShaderMaterial} from 'three';
import {COMMON,env} from '../shaders.js';
import {registrationFragment} from '../midtown/coachwork.js';
import {streetUniforms,streetFragment} from '../cycle/street-probe.js';
import {PART} from './panels.js';

const tags=Object.entries(PART).map(([name,id])=>'const float p_'+name+'='+id+'.;').join('\n');
const vertex=/* glsl */`
  attribute vec2 aRoad;
  attribute vec4 balance;
  attribute float component;
  varying vec4 motion;
  varying vec3 vLocal,vRoad,wp,wn,X,Z,vFinish;
  varying vec2 st;
  void main(){
    motion=balance;
    st=uv;
    vRoad=vec3(aRoad,component);
    vec3 p=position,N=normal;
    vLocal=p;
    bool wheel=component>=20. && component<=21.;
    // Pitch and roll around a line above the axle. The wheels are on the
    // unsprung chassis, even beyond the close range of the rolling pass.
    if(!wheel){
      mat3 rock=mat3(1.,balance.y,0., -balance.y,1.,balance.x, 0.,-balance.x,1.);
      p.y-=.412;
      p=rock*p;
      p.y+=.412;
      N=rock*N;
    }
    mat4 frame=modelMatrix*instanceMatrix;
    wp=(frame*vec4(p,1.)).xyz;
    wn=mat3(frame)*N;
    X=frame[0].xyz;Z=frame[2].xyz;
    vFinish=instanceColor;
    gl_Position=(wheel && aRoad.x>31.5)?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(wp,1.);
  }
`;

const glass=/* glsl */`
  // Project the near-side seat backs through the moving panes. A second
  // projection through to the street keeps a narrow strip of transmitted sky.
  vec3 windowPane(float part,vec3 light,vec3 reflection,vec3 eye,float F){
    bool side=part==p_side;
    float body=uTrim.w;
    bool bus=body==4.,utility=body==5.,wagon=body==2.,cab=body==3.;
    vec3 p=vLocal;
    float post=bus?-.564:utility?.128:cab?.092:.106;
    vec2 signDist=vec2(min(st.x,1.-st.x),min(st.y-.074,.93-st.y));
    float lip=side?(bus?.026:.043):.054;
    if(side){
      float split=bus?1.109:utility?.789:wagon?1.229:cab?1.108:1.042;
      float left=st.x-lip;
      float right=1.-st.x-(wagon?.033:bus?.019:utility?.071:.064);
      float fillet=.113*pow(sat(1.-st.y),3.);
      left-=fillet*.681;right-=fillet*(wagon?.11:.51);
      float pillar=abs(p.z-post-.058*(st.y-.11))-.045;
      float quarter=abs(p.z-split+.23*st.y)-.019;
      signDist=vec2(min(left,right)*(bus?3.4:1.72),signDist.y*(bus?.93:.525));
      signDist.x=min(signDist.x,pillar);
      if(!utility)signDist.x=min(signDist.x,quarter);
      if(bus)signDist.x=min(signDist.x,abs(p.z-.432)-.025);
    }else{
      signDist=vec2((signDist.x-lip)*1.376,signDist.y*(bus?.98:.696));
    }
    float edge=rounded(signDist,side?.029:.041);
    vec3 rubber=vec3(.013,.017,.021)+reflection*.096;
    vec3 steel=vec3(.143,.154,.172)*light+reflection*.71;
    float aa=clamp(.67*fwidth(edge),.001,.017);
    float rim=smoothstep(-.035-aa,-.035+aa,edge);
    float inside=smoothstep(-aa,aa,edge);
    float chrome=band(edge+.029,.0048);
    vec3 surround=mix(rubber,steel,chrome*(utility||bus?.29:.82));
    vec3 V=vec3(dot(eye,X),dot(eye,cross(Z,X)),dot(eye,Z));
    vec3 behind=p-V*(side?.427:.615);
    float seat=side?min(abs(behind.z-post-.086),abs(behind.z-1.056)):abs(abs(behind.x)-.373);
    float height=behind.y-uTrim.z;
    float top=utility||bus?.322:wagon?.271:.211;
    float head=1.-smoothstep(.013,.062,length(max(vec2(seat-.089,height-top),0.)));
    float bar=smoothstep(.059,.165,height)*(1.-smoothstep(top,top+.117,height));
    vec3 cabin=(vec3(.046,.057,.075)+vec3(.112,.12,.134)*bar)*(1.-head*.814)*(1.-.7*uNight);
    vec3 tint=mix(vec3(.68,.827,.971),vec3(.931,.971,1.),F);
    vec3 pane=cabin+reflection*tint*(.406+.518*F+.069*uSnow);
    if(!side && p.z>0.){
      float defrost=band(fract(st.y*20.)-.5,.039);
      pane=mix(pane,vec3(.148,.088,.064),.329*defrost*(1.-uNight));
    }
    pane*=.63+.37*smoothstep(.002,.034,edge);
    if(side && abs(p.z-post-.058*(st.y-.11))<.144)rim=1.;
    return mix(bodyPaint(light,reflection,F)*.73,mix(surround,pane,inside),rim);
  }
`;

const sockets=/* glsl */`
  vec3 lens(float part,vec3 light,vec3 ref){
    float u=st.x,v=st.y;
    float corner=rounded(min(st,1.-st)*vec2(1.,.4),.064);
    float edge=1.-smoothstep(.002,.023,corner);
    float activeLamp=vRoad.y*(.022+.978*uNight);
    float curve=u*1.3-v*.049;
    float amber=step(.905,u)*motion.w*sign(vLocal.x);
    float flash=step(.5,fract(uTime*1.43))*max(0.,amber);
    bool red=part==p_tail;
    vec3 lamp;
    if(red){
      float shell=smoothstep(.05,.369,v)*.219+.033;
      float running=max(band(v-.761,.059),band(v-.256,.054));
      running=max(running,band(u-.891,.022)*step(.249,v)*step(v,.767));
      float grid=.744+.256*smoothstep(-.4,.966,cos(u*184.4));
      float reverse=step(u,.324)*band(v-.489,.098);
      lamp=mix(vec3(.117,.002,.006),vec3(.417,.009,.014),shell+running*grid*.83)*light;
      lamp+=vec3(1.,.018,.005)*(activeLamp*.44+motion.z*.753)*(.46+1.854*running)*grid;
      lamp=mix(lamp,vec3(.258,.275,.3)*light+.196*ref,reverse);
    }else{
      float projector=min(length((st-vec2(.204,.537))*vec2(4.8,1.)),
        length((st-vec2(.476,.537))*vec2(4.63,1.)));
      float diode=band(projector-.206,.041);
      float rim=band(v-.176-.519*smoothstep(.59,.956,u),.052);
      float spec=.486*band(projector-.177,.063)+.328*band(v-.821,.071);
      lamp=mix(vec3(.024,.03,.034),vec3(.134,.169,.221),smoothstep(.054,.292,projector))*light;
      lamp+=ref*(.29+spec)+vec3(.618,.752,.899)*(.179*diode+.489*rim);
      lamp+=vec3(1.17,1.106,.936)*activeLamp*(1.557*rim+2.417*diode+2.257*(1.-smoothstep(.097,.199,projector)));
    }
    lamp=mix(lamp,vec3(.325,.087,.012)*light+vec3(2.88,1.24,.116)*flash,smoothstep(.892,.959,curve*.771));
    lamp+=.19*ref+vec3(.207)*band(v-.865,.022)*(1.-.861*uNight);
    return mix(lamp,.015*light+.036*ref,edge);
  }
`;
export function clearcoat(){
  return new ShaderMaterial({
    name:'Hudson • street lacquer',
    uniforms:{...env,...streetUniforms},
    vertexShader:vertex,
    fragmentShader:/* glsl */`
      ${COMMON}
      ${registrationFragment}
      ${streetFragment}
      ${tags}
      uniform float uAutumn;
      uniform vec3 uZenith;
      varying vec3 vLocal,wp,wn,X,Z,vFinish;
      varying vec4 motion;
      varying vec2 st;
      float sat(float x){return clamp(x,0.,1.);}
      float band(float d,float hw){
        float aa=clamp(.673*fwidth(d),.00062,hw*2.5);
        return 1.-smoothstep(hw-aa,hw+aa,abs(d));
      }
      float rounded(vec2 inset,float r){
        return r-length(max(vec2(r)-inset,0.))+max(0.,min(inset.x,inset.y)-r);
      }
      vec3 bodyPaint(vec3 light,vec3 ref,float F){
        float hi=max(vFinish.x,max(vFinish.y,vFinish.z));
        float low=min(vFinish.x,min(vFinish.y,vFinish.z));
        vec3 base=pow(clamp(vFinish,.033,1.),vec3(1.53))*.736;
        float dark=1.-smoothstep(.05,.43,hi);
        float satPaint=smoothstep(.053,.47,hi-low);
        base=mix(base,max(vec3(.009),base-vec3(.022)),satPaint*.42);
        if(uTrim.w==3.)base=vec3(.981,.521,.014);
        float broad=1.-smoothstep(.017,.423,abs(ref.g-.36));
        float panelShade=smoothstep(.138,.628,vLocal.y);
        vec3 pigment=base*light*(.601+.399*panelShade)*(1.-.21*F);
        return pigment+ref*(.243+.181*dark+.319*F+.069*uSnow)
              *(.59+.41*panelShade)+.056*base*broad*(1.-uNight);
      }
      ${glass}
      ${sockets}
      void main(){
        vec3 normal=normalize(wn);
        vec3 axis=cameraPosition-wp;
        float dist=length(axis);
        vec3 eye=axis/max(dist,.0001);
        float part=floor(vRoad.z+.5);
        if(part==p_plate){
          gl_FragColor=vec4(applyFog(plateColour(st,normal),dist),1.);
          return;
        }
        vec3 light=lambert(normal,wp);
        light+=vec3(1.,.65,.392)*displayLight(wp,normal)*uNight;
        vec3 ray=reflect(-eye,normal);
        vec3 sky=mix(uFogCol,uZenith,sqrt(sat(ray.y)));
        vec3 ref=mix(vec3(.13,.12,.119)*(1.-.681*uNight),sky,smoothstep(-.13,.41,ray.y));
        if(dist<26. && vLocal.y>.211 && part!=p_liner){
          vec3 street=streetReflection(wp,ray,sky,uNight,uSnow,uAutumn);
          ref=mix(ref,street,1.-smoothstep(17.,26.,dist));
        }
        float sun=pow(sat(dot(ray,uSunDir)),61.)*(1.-uNight);
        if(sun>.015)ref+=uSunCol*sun*sunShadow(wp,normal)*1.8;
        float grazing=1.-sat(dot(normal,eye));
        float F=grazing*grazing*grazing;
        if(part==p_siding){
          // Rolled sheet between two creases. Fresnel at the bright
          // shoulder remains continuous across changes in mesh density.
          float side=smoothstep(.37,.927,abs(dot(normal,X)));
          float top=uTrim.z+.034+.015*vLocal.z;
          float y=vLocal.y;
          float crown=exp(-abs(y-top+.085)*24.);
          float rocker=exp(-abs(y-.386-.026*vLocal.z)*17.);
          float shape=.186*(y-.614)+.33*crown-.229*rocker;
          float ledge=exp(-abs(y-top+.127)*93.);
          float skirt=exp(-abs(y-.37-.026*vLocal.z)*49.);
          vec3 moon=vec3(.574,.681,.831)*(1.-.61*uNight);
          ref+=moon*(max(shape*side,0.)*1.19+.163*skirt+.621*ledge*side);
          light*=1.+side*(.311*shape-.186*rocker);
          ref*=1.-side*.31*exp(-abs(y-top+.166)*29.);
        }
        vec3 paint=bodyPaint(light,ref,F);
        float fade=1.-smoothstep(25.,76.,dist);
        vec3 dark=vec3(.018,.022,.03)*light+.048*ref;
        vec3 chrome=vec3(.179,.195,.219)*light+ref*.694;
        vec3 col=paint;
        if(part==p_liner||part==p_tyre)col=.019*light+.004;
        else if(part==p_seat){
          float inset=st.y;
          float scoop=.93-.413*pow(inset,4.)-.127*pow(abs(st.x),6.);
          col=paint*scoop;
        }
        else if(part==p_hub){
          vec2 delta=vec2(vLocal.y-uAxle.z,vLocal.z-(vLocal.z<0.?uAxle.x:uAxle.y))/uAxle.z;
          col=mix(vec3(.113,.127,.153)*light,vec3(.308,.322,.344)*light,
            .5+.473*cos(atan(delta.y,delta.x)*5.))+.073*ref;
        }else if(part==p_side||part==p_wind||part==p_back){
          col=windowPane(part,light,ref,eye,F);
        }else if(part==p_mirror)col=ref*.816+.104*vec3(.41,.52,.612)*light;
        else if(part==p_head||part==p_tail)col=lens(part,light,ref);
        else if(part==p_reflector || part==p_stop){
          float shine=part==p_stop?motion.z*1.91:.061*uNight;
          col=vec3(.416,.009,.004)*light+.093*ref+vec3(1.,.018,.003)*shine;
        }else if(part==p_alloy)col=.493*chrome;
        else if(part==p_nickel)col=chrome;
        else if(part==p_moulding)col=.311*paint+.037*ref;
        else if(part==p_ebony||part==p_pad)col=dark;
        else if(part==p_signal){
          float flash=step(.5,fract(uTime*1.43))*max(0.,motion.w*sign(vLocal.x));
          col=.683*chrome+vec3(2.1,.58,.015)*flash;
        }else if(part==p_intake){
          float stripes=band(fract(vLocal.y*32.)-.5,.093);
          float fins=band(fract(vLocal.x*47.)-.5,.047);
          col=.518*dark+(.176*stripes+.048*fins)*chrome;
        }else if(part==p_flare){
          col=vec3(.047,.052,.061)*light+.073*ref;
        }else if(part==p_sign){
          col=graphic(vec3(.083),vec2(st.x,1.-st.y),29.,light+uNight*vec3(1.,.7,.3));
        }else if(part==p_siding){
          float x=abs(vLocal.x),z=vLocal.z;
          if(uTrim.w==3. && x>.77){
            float side=-sign(vLocal.x);
            if(vLocal.y>.355&&vLocal.y<.426&&abs(z)<.886){
              float squares=mod(floor(z*24.)+floor((vLocal.y-.355)*28.),2.);
              col=mix(col,dark,squares*.893);
            }
            col=graphic(col,vec2((z+.396)*side/.614,(.693-vLocal.y)/.307)+.5,28.,light);
            col=graphic(col,vec2((z-.558)*side/.391,(.671-vLocal.y)/.194)+.5,30.,light);
          }
          float salt=vnoise(vLocal.zy*vec2(6.2,31.));
          float dust=1.-smoothstep(.168,.295+.275*salt,vLocal.y);
          col=mix(col,vec3(.146,.119,.102)*light,dust*(.156+.298*uSnow)*fade);
          if(x>.801 && uTrim.w!=4.){
            float fuel=rounded(vec2(.093-abs(z-uAxle.y-.166),.061-abs(vLocal.y-uTrim.z+.094)),.036);
            if(vLocal.x>0.)col=mix(col,dark,band(fuel,.0032)*.816);
          }
        }
        if(uSnow>.001){
          float keep=.36+.64*smoothstep(.17,.553,vnoise(vLocal.xz*vec2(7.,4.2)+vLocal.y));
          float cover=snowTop(normal)*keep*(.886-.661*vRoad.y);
          if(part==p_side||part==p_wind||part==p_back)cover*=.121;
          col=mix(col,SNOW*snowNight(wp)*light,cover);
        }
        gl_FragColor=vec4(applyFog(max(col,vec3(0.)),dist),1.);
      }
    `
  });
}
