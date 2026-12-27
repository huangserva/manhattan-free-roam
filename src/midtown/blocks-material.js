import {porchAtlas,porchSurface} from '../island/porches-material.js';
import {ShaderMaterial} from 'three';
import {COMMON,env} from '../shaders.js';

// Author colours in the city's display space, including bright windows.
export function blockMaterial(map){
  return new ShaderMaterial({
    uniforms:{...env, uDisplays:{value:map},uPorch:{value:porchAtlas()}},
    vertexShader:`
      attribute vec3 tile,tint;
      varying vec3 wp,wn,uvId,dye;
      void main(){
        wp=position; wn=normal; uvId=tile; dye=tint;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:COMMON+`
    uniform sampler2D uDisplays,uPorch;
    varying vec3 wp,wn,uvId,dye;
    float line(float d,float thickness,float aa){
      return 1.-smoothstep(thickness,thickness+aa,abs(d));
    }
    vec4 display(vec2 q,float id){
      vec2 cell=vec2(mod(id,4.),floor(id/4.));
      return texture2D(uDisplays,(cell+clamp(q,.014,.986))*vec2(.25,.125));
    }
    void main(){
      vec3 e=cameraPosition-wp;
      float dist=length(e);
      if(dist>48. && smoothstep(48.,67.,dist)>=fract(52.982*.97*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
      vec3 v=e/max(dist,.001),n=normalize(wn);
      vec2 q=vec2(uvId.x,1.-uvId.y),p=q-.5;
      float id=floor(uvId.z+.5),facing=max(.035,dot(n,v));
      vec3 light=lambert(n,wp);
      vec3 col=dye*light;
      float aa=max(fwidth(q.x),fwidth(q.y))+.0001;
      if((id>=20.&&id<60.)||id>=112.){
        float k=id>=112.?id-80.:id-20.;
        vec2 at=vec2(mod(k,4.),floor(k*.25));
        vec3 sign=texture2D(uDisplays,(at+clamp(q,vec2(.01,.045),vec2(.99,.955)))*vec2(.25,.015625)+vec2(0.,.5)).rgb;
        col=sign*(.58+.5*light+.42*uNight);
      }else if(id==18.){
        // A darker, set-back passage beyond the glazed doors.
        vec2 van=vec2(p.x,p.y+.09);
        float jamb=1.-smoothstep(.012,.052,abs(abs(van.x)-.252));
        float ceiling=line(p.y+.225,.019,aa);
        float door=step(abs(p.x),.24)*step(-.24,p.y);
        vec3 corridor=mix(vec3(.34,.259,.16),vec3(.14,.107,.08),door);
        col=corridor*(1.-.82*abs(p.y))+.06*light+jamb*.082+ceiling*.12;
      }else if(id>=60.){
        float kind=mod(id-60.,8.);
        float variant=floor((id-60.)*.125);
        // Shallow displays move past a deeper wall as the eye crosses a pane.
        vec2 parallax=clamp(vec2(-dot(v.xz,vec2(n.z,-n.x)),v.y)/facing,-2.25,2.25);
        vec2 shift=vec2((mod(variant,3.)-1.)*.102,.035*step(3.,variant));
        vec3 room=display(.63*p+.50+parallax*.085+shift,kind).rgb;
        vec2 pane=.77*p+.50+parallax*.024-shift;
        if(variant>2.5)pane.x=1.-pane.x;
        vec4 objects=display(pane,kind+8.);
        objects.a*=mix(.0,1.,step(.5,variant));
        float shade=.56+.44*smoothstep(0.,.16,min(q.y,min(q.x,1.-q.x)));
        vec3 interior=mix(room,objects.rgb,objects.a)*dye*shade;
        vec3 sky=mix(vec3(.49,.64,.75),vec3(.08,.136,.229),uNight);
        vec3 r=reflect(-v,n);
        float horizon=smoothstep(-.22,.46,r.y);
        float breaks=hash21(floor(vec2(r.x+r.z,r.y)*vec2(15.,21.)));
        vec3 reflection=sky*(.34+.57*horizon+.27*breaks);
        reflection+=vec3(.88,.66,.43)*smoothstep(.91,.96,breaks)*uNight*.45;
        col=mix(interior,reflection,.12+.70*pow(1.-facing,3.));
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
        }else{
          vec2 r=fract(vec2(q.x+q.y,q.y-q.x)*19.);
          float grid=line(min(r.x,r.y)-.22,.12,aa*9.)*lo;
          col*=.65+.48*rim+.41*grid;
          if(line(abs(p.x)-.31,.025,aa)*line(p.y,.04,aa)>.4)col*=.12;
        }
        col+=.035+.085*rim;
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
}
