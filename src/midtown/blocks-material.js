import {arcadeGlass} from '../island/arcade-glass.js';
import {displayRows} from './blocks-atlas.js';
import {filigree} from '../island/filigree.js';
import {porchAtlas,porchSurface} from '../island/porches-material.js';
import {ShaderMaterial} from 'three';
import {COMMON,env} from '../shaders.js';
import {stoneUniforms,streetMasonry} from '../island/masonry.js';

import {roomAtlas} from '../island/domestic.js';
import {streetUniforms,streetFragment} from '../cycle/street-probe.js';

// Author colours in the city's display space, including bright windows.
export function blockMaterial(map){
  const mat=new ShaderMaterial({
    uniforms:{...env,...stoneUniforms,...streetUniforms,uRooms:{value:roomAtlas()},uDisplays:{value:map},uPorch:{value:porchAtlas()}},
    vertexShader:`
      attribute vec3 tile,tint,sconce;
      varying vec3 wp,wn,uvId,dye,lampVector;
      void main(){
        lampVector=sconce.y>0.?vec3(sconce.x*.125,sconce.y/32.-position.y,sconce.z*.125):vec3(0.);
        wp=position; wn=normal; uvId=tile; dye=tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:COMMON+`
    ${streetMasonry}
    ${filigree}
    uniform sampler2D uDisplays,uPorch,uRooms;
    uniform float uAutumn;
    ${streetFragment}
    vec4 detailTile(float k,vec2 uv){
      return texture2D(uRooms,(vec2(mod(k,4.),floor(k*.25))+clamp(uv,.008,.992))*.25);
    }
    vec3 opposite(vec3 pos,vec3 ray,vec3 sky,float d){
      vec3 env=sky*(.33+.64*smoothstep(-.17,.61,ray.y));
      if(d>27.)return env;
      vec3 town=streetReflection(pos,ray,sky,uNight,uSnow,uAutumn);
      return mix(town,env,smoothstep(15.,27.,d));
    }
    varying vec3 wp,wn,uvId,dye,lampVector;
    float line(float d,float thickness,float aa){
      return 1.-smoothstep(thickness,thickness+aa,abs(d));
    }
    ${arcadeGlass(displayRows)}
    vec4 display(vec2 q,float id){
      vec2 cell=vec2(mod(id,4.),floor(id/4.));
      return texture2D(uDisplays,(cell+clamp(q,.014,.986))*vec2(.25,1./${displayRows}.));
    }
    void main(){
      vec3 e=cameraPosition-wp;
      float dist=length(e);
      if(dist>48. && smoothstep(48.,67.,dist)>=fract(52.982*.97*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
      vec3 v=e/max(dist,.001),n=normalize(wn);
      vec2 q=vec2(uvId.x,1.-uvId.y),p=q-.5;
      float id=floor(uvId.z+.5),facing=max(.035,dot(n,v));
      vec3 light=lambert(n,wp);
      // Short-range warm bounce on this entry only. Decay towards the
      // fence, leave the room behind the sash in its own lighting.
      if(uNight>.01){
        float r2=dot(lampVector,lampVector);
        if(r2>.00001&&r2<11.56){
          float front=max(0.,dot(n,lampVector)*inversesqrt(r2));
          float fall=(.67-.67*smoothstep(3.8,11.56,r2))/(.67+r2);
          light+=vec3(.885,.515,.253)*fall*(.312+.688*front)*uNight;
        }
      }
      vec3 col=dye*light;
      float aa=max(fwidth(q.x),fwidth(q.y))+.0001;
      if(id==255.){
        // Reeded vestibule glass. Suppress the flutes below two pixels;
        // the larger silhouette of the opposite side of the street stays.
        float reed=sin(q.x*119.38)*(1.-smoothstep(.008,.027,aa));
        vec3 f=normalize(n+vec3(n.z,0.,-n.x)*(.041*reed));
        vec3 sky=mix(vec3(.52,.66,.82),vec3(.064,.112,.217),uNight);
        vec3 town=opposite(wp,reflect(-v,f),sky,dist);
        float edge=smoothstep(.0,.146,.5-max(abs(p.x),abs(p.y)));
        vec3 behind=dye*(.22+.33*q.y+.11*reed+.75*uNight);
        col=mix(behind,town,.384+.45*pow(1.-facing,2.)-.251*uNight)*(.57+.43*edge);
      }else if(id>=252. && id<=254.){
        col=hallLight(q,dye,v,n,wp,facing,id,aa,dist);
      }else if(id==250. || id==251.){
        // Real scanned stone, projected in metres across the stair and
        // the planting border. Keep the lip legible at a rider's angle.
        vec3 stone=texture2D(uStoneScan,wp.xz*.39).rgb;
        vec3 age=mix(vec3(1.),.18+stone*1.62,uWallDetail);
        if(id==250.){
          float margin=.5-abs(p.x);
          float wear=smoothstep(.06,.29,margin)*(1.-smoothstep(.52,.98,q.y));
          float edge=line(q.y-.993,.018,aa);
          col*=age*(.67+.33*smoothstep(0.,.107+aa,margin));
          col*=.72+.28*smoothstep(0.,.21+aa,q.y)+.089*wear+.19*edge;
          vec3 snow=vec3(.86,.915,1.)*(light+vec3(.041,.077,.119)*uNight);
          col=mix(col,snow,uSnow*(.78-.55*wear+.1*age.r));
        }else{
          float wall=max(abs(p.x),abs(p.y));
          float graze=mix(p.x,p.y,step(abs(p.x),abs(p.y)));
          float t=(graze+.5)*6.;
          float grout=line(fract(t)-.5,.021,aa*4.);
          vec3 frame=col*age*(.84+.24*hash21(vec2(floor(t),step(abs(p.x),abs(p.y))))-.41*grout);
          vec3 earth=vec3(.211,.158,.104)*light*age;
          earth*=.48+.52*smoothstep(.02,.24,length(p));
          earth+=vec3(.271,.102,.023)*uAutumn*smoothstep(.98,1.18,age.g)*light;
          col=mix(earth,frame,smoothstep(.365-aa,.373+aa,wall));
          col*=1.-.39*line(wall-.366,.006,aa);
          col=mix(col,light*vec3(.82,.88,.98),uSnow*.66);
        }
      }else if(id==242.){
        vec2 r=q*vec2(4.,15.);
        vec2 wire=abs(fract(vec2(r.x+r.y,r.y-r.x))-.5);
        float ink=min(wire.x,wire.y);
        float cover=1.-smoothstep(.039,.089+aa*2.,ink);
        float high=1.-smoothstep(.012,.065,aa);
        float fade=mix(.27,cover,high);
        col=mix(vec3(.079,.128,.103),col*(1.33-.39*q.y)+.075,fade);
      }else if(id==243.){
        float rib=.74+.26*sin(q.x*3.142);
        float band=sin(wp.y*120.)*(1.-smoothstep(.01,.073,aa));
        col=(col+.08*dye+uNight*vec3(.82,.19,.04))*(rib+.073*band);
      }else if(id==245.){
        float wear=vnoise(wp.xz*6.);
        float edge=min(q.y,1.-q.y);
        float grain=vnoise(vec2(q.x*9.,q.y*19.+wear*1.9));
        float fine=1.-smoothstep(.01,.12,aa);
        col*=.88+.21*wear+fine*(.39*(grain-.5)-.31*line(edge,.018,.025));
        if(uSnow>.01 && n.y>.8)
          col=mix(col,vec3(.864,.912,.987)*light,uSnow*(.531+.419*wear));
      }else if(id==246.){
        float r=length(p);
        if(r>.495)discard;
        col*=.78+.58*(.5-p.y)-.44*smoothstep(.32,.44,r);
        col*=1.-.54*line(p.y-.31*p.x,.044,.011)*(1.-step(.288,r));
      }else if(id==247.){
        vec3 blue=vec3(.131,.21,.343)*light;
        if(q.y<.19)col=blue;
        if(q.y<.137 && q.y>.064 && abs(p.x)<.39)
          col=mix(col,.91*light,step(.21,fract(q.x*19.)));
        if(abs(q.y-.22)<.011 || abs(q.y-.905)<.026)col=vec3(.67,.15,.109)*light;
        if(q.y>.31 && q.y<.84 && abs(p.x)<.391){
          float rule=fract((q.y-.31)*10.);
          float cells=max(line(p.x+.11,.009,aa),line(p.x-.18,.009,aa));
          float entry=step(.35,rule)*step(rule,.63)*step(.32,fract(13.*q.x));
          col=mix(col,blue,max(cells,max(entry*.64,step(rule,.091)))*(1.-smoothstep(.014,.12,aa)));
        }
      }else if(id==244.){
        // Scalloped cotton valance, with a double stitched edge. Fade
        // canvas folds once the whole strip occupies fewer than six pixels.
        float lobe=sqrt(max(.0,1.-4.*p.x*p.x));
        float edge=.792+.204*lobe-q.y;
        if(edge<.0)discard;
        float rib=1.-smoothstep(.023,.151,aa);
        col*=.94+rib*(.108*lobe-.11*line(p.x-.44,.017,aa));
        col=mix(col,vec3(.86,.693,.419)*(light+.09),rib*line(edge-.057,.022,aa*.46));
      }else if(id==249.){
        // An index in the red byte selects the two-sided sign above the
        // walk. Diffuse lacquer picks up sun, acrylic lights at dusk.
        float k=floor(dye.r*255.+.5);
        vec2 at=vec2(k,${displayRows-1}.);
        vec3 board=texture2D(uDisplays,(at+clamp(q,vec2(.019,.01),vec2(.981,.99)))*vec2(.0625,1./${displayRows}.)).rgb;
        float bulbs=.43+.38*step(7.5,k);
        float lettering=smoothstep(.35,.82,board.g);
        col=board*(.47+.58*light+uNight*(bulbs+.37*lettering));
      }else if(id==238. || id==239. || id==241.){
        float iron=casting(q,id);
        if(iron>0.)discard;
        col*=.82+.48*smoothstep(-.052,.0,iron);
        col+=dye*(.096+.52*pow(1.-facing,3.));
      }else if(id==240.){
        vec2 edge=smoothstep(vec2(.0),vec2(.27,.18),.5-abs(p));
        float frost=hash21(floor(q*vec2(17.,32.)));
        vec3 amber=dye*(.516+.32*edge.x*edge.y+.115*frost);
        vec3 flame=vec3(.985,.762,.457)*exp(-dot(p,p)*8.);
        col=mix(amber*.72+light*dye*.28,amber*1.15+flame*.77,uNight);
      }else if(id>=230.&&id<238.){
        float k=id-230.;
        vec2 at=vec2(mod(k,4.),2.+floor(k*.25));
        vec3 enamel=texture2D(uPorch,(at+clamp(q,.016,.984))*.25).rgb;
        col=enamel*(.46+.7*light+.45*uNight);
      }else if((id>=20.&&id<60.)||id>=112.){
        float k=floor(dye.r*255.+.5);
        if(k>223.)k=id>=112.?id-80.:id-20.;
        vec2 at=vec2(mod(k,4.),floor(k*.25)+24.*step(127.5,k));
        vec3 sign=texture2D(uDisplays,(at+clamp(q,vec2(.01,.045),vec2(.99,.955)))*vec2(.25,1./${displayRows*8}.)+vec2(0.,4./${displayRows}.)).rgb;
        col=sign*(.58+.5*light+.42*uNight);
      }else if(id==18.){
        // A darker, set-back passage beyond the glazed doors.
        vec2 van=vec2(p.x,p.y+.09);
        float jamb=1.-smoothstep(.012,.052,abs(abs(van.x)-.252));
        float ceiling=line(p.y+.225,.019,aa);
        float door=step(abs(p.x),.24)*step(-.24,p.y);
        vec3 corridor=mix(vec3(.34,.259,.16),vec3(.14,.107,.08),door);
        col=corridor*(1.-.82*abs(p.y))+.06*light+jamb*.082+ceiling*.12;
      }else if(id>=108. && id<112.){
        vec4 leaf=detailTile(id-96.,q);
        float stalk=smoothstep(.25,.71,leaf.r);
        if(leaf.a<.421 || leaf.b+stalk<uSnow*.71)discard;
        vec3 green=mix(vec3(.125,.241,.117),vec3(.36,.49,.218),leaf.b);
        vec3 russet=mix(vec3(.357,.101,.074),vec3(.839,.305,.093),dye.g);
        vec3 tint=mix(green,russet,smoothstep(.41,.71,.48*leaf.b+.52*dye.r)*uAutumn);
        tint*=.36+leaf.g*.95;
        col=mix(tint,vec3(.246,.17,.108),stalk)*(light+.088);
        col=mix(col,vec3(.681,.732,.812)*light,uSnow*smoothstep(.69,.93,leaf.g));
      }else if(id>=60.){
        float kind=mod(id-60.,8.);
        float variant=floor((id-60.)*.125);
        // Shallow displays move past a deeper wall as the eye crosses a pane.
        vec2 parallax=clamp(vec2(-dot(v.xz,vec2(n.z,-n.x)),v.y)/facing,-2.25,2.25);
        // Across a bank of lights the displays share ceiling and floor lines.
        // Recesses, side shelves and full-height panes break up the repetition.
        float slot=mod(variant,3.)-1.;
        float hero=1.-abs(slot);
        vec2 wall=p*vec2(.66+.142*hero,.835)+.50+parallax*.093+vec2(slot*.095,.019);
        bool hifi=kind==6.;
        // Reading room / ladder end, floral worktable / hanging plants,
        // counter / workroom. Separate stock keeps adjoining panes distinct.
        float shelf=kind+(variant==0.||variant==2.||variant==4.?36.:0.);
        if(hifi){
          // Three shelf bays, the main stereo, headphones and framed prints.
          shelf=variant==3.?kind:(variant==5.?3.:32.+variant-step(3.5,variant));
          wall=p*vec2(.89,.86)+.50+parallax*.054;
        }
        // Slot 42 is divided into two tea room walls and a lower,
        // transparent strip. Keep the pot on the moving foreground plane.
        bool tea=kind==1.&&dye.r<.21;
        if(tea){
          shelf=42.;
          float scroll=variant==(dye.r>.09?5.:1.)?1.:0.;
          wall=vec2(.5*(scroll+clamp(wall.x,.03,.97)),.656*clamp(wall.y,.03,.97));
        }
        vec3 room=display(wall,shelf).rgb;
        vec2 pane=vec2(.90,.93)*p+.50+parallax*.026;
        if(variant==5.)pane.x=.69+.51*p.x+parallax.x*.025;
        if(hifi)pane=p*.96+.50+parallax*.021;
        float counter=kind+8.;
        if(tea){
          counter=42.;
          pane=vec2(pane.x,clamp(.704+.63*(pane.y-.413),.698,.98));
        }
        vec4 objects=display(pane,counter);
        float onShow=variant==3.||(!hifi&&variant==5.)?1.:0.;
        if(tea)onShow=variant==3.||variant==1.?1.:0.;
        objects.a*=onShow;
        float reveal=.55+.45*smoothstep(0.,.132,min(min(q.y,1.-q.y),min(q.x,1.-q.x)));
        float recess=.62+.38*clamp(facing+.14,0.,1.);
        vec3 tint=tea?(dye.r>.09?vec3(1.,.9,.83):vec3(.87,.94,.98)):dye;
        vec3 interior=mix(room*recess,objects.rgb,objects.a)*tint*reveal;
        interior*=mix(vec3(.76,.78,.84),vec3(1.,.977,.948),.63*onShow+.37*hero);
        // The shade sits behind the glass, so street reflections cross it.
        float roll=.082+.082*step(1.5,variant)+.12*(1.-onShow)*(1.-hero);
        float blinds=1.-smoothstep(roll-aa,roll+aa,q.y);
        float fold=.76+.22*smoothstep(.0,.69,fract(q.y*52.));
        float bottom=1.-smoothstep(.004,.005+aa,abs(q.y-roll));
        vec3 linen=mix(vec3(.293,.212,.149),vec3(.486,.402,.299),reveal*fold);
        interior=mix(interior,linen,blinds*.81);
        interior=mix(interior,vec3(.16,.12,.105),bottom*.78);
        vec3 sky=mix(vec3(.49,.64,.75),vec3(.08,.136,.229),uNight);
        vec3 r=reflect(-v,n);
        float horizon=smoothstep(-.22,.46,r.y);
        float breaks=hash21(floor(vec2(r.x+r.z,r.y)*vec2(15.,21.)));
        vec3 reflection=sky*(.34+.57*horizon+.27*breaks);
        reflection+=vec3(.88,.66,.43)*smoothstep(.91,.96,breaks)*uNight*.45;
        reflection=mix(reflection,opposite(wp,r,sky,dist),.84);
        col=mix(interior,reflection,.19+.67*pow(1.-facing,2.7));
        col+=light*.071;
      }else if(id==1.){
        col+=dye*(.26+.32*pow(1.-facing,3.)+.38*pow(max(0.,dot(reflect(-v,n),uSunDir)),22.));
      }else if(id==2.){
        col=dye*(.73+.61*uNight);
      }else if(id==3.){
        float f=fract(12.*q.y);
        col*=.42+1.1*f;
        col*=.52+.48*smoothstep(.0,.09,min(q.x,1.-q.x));
      }else if(id==4. || id==5.){
        float d=length(p);
        if(d>.492)discard;
        float rim=line(d-.43,.027,aa)+line(d-.48,.008,aa);
        float lo=1.-smoothstep(.02,.066,aa);
        if(id==4.){
          float a=atan(p.y,p.x)+2.1*d;
          float blade=smoothstep(-.04,.1,sin(a*7.))*.29;
          float grill=line(fract(d*18.)-.5,.046,aa*11.);
          float strut=line(sin(4.*a)*d,.019,aa*3.);
          col*=.19+blade+.83*rim+lo*(.71*grill+.55*strut);
          if(d<.12)col=dye*light*.69;
          col+=.035+.085*rim;
        }else{
          // Sunken cast-iron rim, rust in the seat and worn diamond
          // knurling. Use footprint-filtered ridges, not a white ring.
          vec2 r=abs(fract(vec2(q.x+q.y,q.y-q.x)*12.)-.5);
          float ridge=1.-smoothstep(.095,.132+aa*6.,min(r.x,r.y));
          float grid=(.16+.33*ridge)*lo*(1.-smoothstep(.357,.389,d));
          float gap=line(d-.416,.012,aa);
          float lip=line(d-.388,.005,aa*.85);
          float ring=line(d-.224,.004,aa)*lo;
          float inset=(1.-smoothstep(.211,.227,d));
          float rust=vnoise(wp.xz*23.);
          float pick=line(abs(p.x)-.303,.029,aa)*line(p.y,.013,aa);
          col*=vec3(.925,.857,.81)*(.698+grid*(1.-inset)+.197*lip+.143*ring+.37*rust-.38*gap);
          col+=vec3(.117,.049,.023)*rust*(.35+.53*gap);
          col*=1.-.86*pick;
        }
      }else if(id==6.){
        float d=length(p);
        float slots=line(fract(d*12.)-.5,.23,aa*4.);
        float spokes=line(sin(atan(p.y,p.x)*7.)*d,.017,aa*4.);
        col*=.28+.81*max(slots,spokes);
        if(d<.26||d>.49)col*=.43;
        if(d>.31&&d<.34)col+=.085;
      }else if(id==7.){
        float stripe=fract(wp.y/.44);
        col*=.94+.12*hash21(vec2(floor(wp.y/.44),5.));
        col*=1.-.32*line(stripe-.03,.01,.027);
      }else if(id==8.){
        float piece=floor(q.x*7.);
        col*=.74+.38*hash21(vec2(piece,floor(wp.x)));
        col*=1.-.41*line(fract(q.x*7.)-.025,.021,aa);
        col+=.021*sin(113.*q.x+sin(q.y*7.));
      }else if(id==9.){
        col+=dye*.21*(1.-q.y);
      }
      ${porchSurface}
      if(id<4. && n.y>.89 && uSnow>.05){
        float cover=uSnow*(.73+.15*vnoise(wp.xz*3.));
        col=mix(col,vec3(.86,.915,1.)*(light+vec3(.041,.077,.119)*uNight),cover);
      }
      gl_FragColor=vec4(applyFog(col,dist),1.);
    }`
  });
  mat.defaultAttributeValues.sconce=[0,0,0];
  return mat;
}
