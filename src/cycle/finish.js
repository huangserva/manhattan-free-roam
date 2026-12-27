import * as T from 'three';
import { COMMON, env } from '../shaders.js';

// One finish for the six moving assemblies. fx.x selects the two LED lenses
// and reflective tape; fx.y varies the roughness across rubber, paint & steel.
export function cycleFinish() {
  const wet={value:0}, brake={value:0}, strike={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{...env, wet, brake, strike},
    vertexShader:`
      uniform float brake, strike;
      attribute vec3 shade;
      attribute vec2 fx;
      varying vec3 rgb, wp, n;
      varying vec2 finish;
      varying vec3 rest;
      void main() {
        finish=fx;rgb=shade;rest=position;
        vec3 local=position;
        if(fx.x>2.5)local.z+=max(0.,abs(local.x)-.19)*brake*.28;
        else if(fx.x>1.5)local.x+=strike*smoothstep(.11,.145,local.z);
        if(fx.x>1.5)finish.x=0.;
        wp=(modelMatrix*vec4(local,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
      }`,
    fragmentShader:`
      ${COMMON}
      uniform float wet, brake;
      varying vec3 rgb, wp, n;
      varying vec2 finish;
      varying vec3 rest;
      void main() {
        vec3 N=normalize(n),V=normalize(cameraPosition-wp),R=reflect(-V,N);
        float rim=pow(clamp(1.-dot(N,V),.0,1.),3.);
        float steel=max(0.,finish.y);
        float leather=step(finish.y,-.1);
        float key=max(0.,dot(N,normalize(vec3(.42,.76,.42))));
        vec3 lamps=lambert(N,wp)+uNight*(vec3(.29,.29,.35)+vec3(.24,.17,.09)*key);
        lamps+=vec3(.72,.43,.18)*displayLight(wp,N)*uNight;
        vec3 col=rgb*lamps*(1.-wet*.12*(1.-steel));
        if(leather>.5){
          vec2 grain=vec2(abs(rest.x),rest.z+rest.y*.62);
          float pores=hash21(floor(grain*780.));
          float band=abs(fract(grain.x*64.+grain.y*7.)-.5);
          float seams=smoothstep(.009,.078,band);
          col*=(.87+.24*pores)*(.58+.42*seams);
          col+=vec3(.14,.08,.052)*rim;
        }
        vec3 sky=mix(vec3(.12,.1,.11),vec3(.67,.78,.95),smoothstep(-.12,.23,R.y));
        sky*=mix(1.,.53,uNight);
        float bar=exp(-abs(R.y-.24)*22.);
        float bulb=pow(max(0.,dot(R,normalize(vec3(.65,.39,.64)))),38.);
        float spec=pow(max(0.,dot(R,uSunDir)),72.);
        float glint=exp(-abs(R.y-.58)*55.);
        // Layer a narrow glint over the brushed reflection. Copper gets
        // tinted highlights; neutral steel reflects the blue sky.
        vec3 conductor=mix(vec3(.72,.78,.84),vec3(1.12,.76,.38),
                           smoothstep(.2,.56,rgb.r-rgb.b));
        vec3 reflected=sky*(.25+.54*rim)+vec3(1.,.81,.59)*(.32*bar+bulb+.4*glint);
        col+=reflected*conductor*steel+vec3(.99,.92,.79)*spec*steel;
        col+=reflected*.13*wet;
        if(steel>.29 && rgb.r > rgb.b+.23){
          float grain=hash21(floor(vec2(rest.x*823.,(rest.y+rest.z*.27)*479.)));
          float brush=1.+.049*(grain-.5);
          float satin=exp(-abs(R.y-.82)*17.)+.82*exp(-abs(R.x+.56)*36.);
          col=col*brush*(.85+.17*key)+steel*vec3(.79,.57,.35)*satin;
        }
        // Preserve detail on polished fittings next to bright displays.
        vec3 peak=max(col-.58,0.);
        col-=peak*peak/(peak+.41);
        col+=max(.0,finish.x)*rgb*mix(.32,.87,uNight);
        if(finish.x<-.5) {
          float light=finish.x< -1.5 ? .27+.7*uNight+1.45*brake : .13+1.36*uNight;
          col=rgb*(.42+light);
        }
        gl_FragColor=vec4(applyFog(col,length(cameraPosition-wp)),1.);
      }`
  });
  function mount(parts,parent,label) {
    const mesh=parts.build(parent,label);
    mesh.material=material;
    mesh.layers.enable(6);
    return mesh;
  }
  // Two tyre footprints, the rider's soft ambient shadow and the headlight
  // cone all lie on the same wheel chord. Avoid a light per bike in the city.
  function road(parent) {
    const heading={value:0};
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{night:env.uNight,wet,brake,heading},
      vertexShader:`
        varying vec2 coord;
        void main(){
          coord=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float wet,brake,night,heading;
        varying vec2 coord;
        void main(){
          float x=coord.x,z=coord.y;
          float contact=.66*exp(-132.*x*x-38.*pow(abs(abs(z)-.555),2.));
          float shade=.46*exp(-6.4*x*x-2.2*z*z)+contact;
          float s=sin(heading), c=cos(heading);
          vec2 ray=mat2(c,s,-s,c)*vec2(x,-z-.55);
          float spot=ray.x/(.19+.22*abs(ray.y));
          float beam=.28*night*exp(-spot*spot-abs(ray.y-2.45)*.59);
          beam*=smoothstep(.0,.96,ray.y)*(1.-smoothstep(4.3,6.2,ray.y));
          float tail=(night*.19+.25*brake)*(.25+.75*wet)*
            exp(-31.*x*x-5.*pow(abs(z-1.04),2.));
          vec3 tint=vec3(1.,.872,.61)*beam+vec3(.93,.031,.02)*tail;
          float alpha=clamp(shade+tail+beam,0.,1.);
          gl_FragColor=vec4(tint/max(.001,alpha),alpha);
        }`
    });
    const shape=new T.PlaneGeometry(7.6,8.8).rotateX(-Math.PI/2).translate(0,.045,-2.4);
    const shadow=new T.Mesh(shape,mat);
    shadow.name='Tyre contact and projected light';
    shadow.renderOrder=3;
    parent.add(shadow);
    return heading;
  }
  return { wet, brake, strike, mount, road };
}
