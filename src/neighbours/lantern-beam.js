import * as T from 'three';
import {iconMaterial,worldPoint} from '../island/icons-kit.js';
import {lanternArt} from './lantern-art.js';

// Coordinates in the local frame of Federal Hall. The lens sits beyond
// the case, towards the steps. The film and the light share the same iris.
export const stand={x:-1.084,z:46.52};
export const aperture={x:stand.x,y:1.556,z:stand.z-.626};
const projection=/*glsl*/`
  uniform vec3 uAperture,uSource;
  uniform float uIntensity;
  uniform sampler2D uLantern;
  vec3 projectLantern(vec3 stone,vec3 p,vec3 w,vec3 n){
    // Other three faces and rear portico keep the city's standard light.
    if(p.z<22.94 || uIntensity<=.001)return stone;
    vec3 ray=p-uAperture;
    float slope=max(-ray.z,.1);
    vec2 hit=uAperture.xy+ray.xy*((uAperture.z-27.16)/slope);
    vec2 uv=hit/vec2(32.,20.)+vec2(.5,0.);
    float shade=1.;
    if(p.z<26.02){
      // Resolve the shadow of each tapering shaft on the wall behind it.
      vec2 q=uAperture.xy+ray.xy*((uAperture.z-26.666)/slope);
      float x=abs(fract(q.x/3.704)-.5)*3.704;
      float radius=.783-.139*smoothstep(2.9,11.4,q.y)
        +.38*smoothstep(11.25,11.61,q.y);
      shade=mix(.038,1.,smoothstep(radius-.036,radius+.036,x));
      shade*=1.-smoothstep(12.,12.22,q.y);
    }
    vec3 front=normalize(uSource-w);
    float angle=clamp(dot(n,front),0.,1.);
    float power=pow(angle,.74)*shade;
    float fade=smoothstep(1.09,2.91,hit.y)*(1.-smoothstep(15.23,15.95,abs(hit.x)));
    vec3 ink=texture2D(uLantern,clamp(uv,.001,.999)).rgb;
    vec3 printLight=pow(ink,vec3(1.48))*vec3(1.17,1.13,1.21);
    float night=.22+.78*uNight;
    vec3 projected=stone*mix(.82,.146,uNight)+printLight*power*(.59+.54*uNight)
      *(.76+.35*min(1.,dot(stone,vec3(.4,.8,.3))));
    return mix(stone,projected,uIntensity*fade*night);
  }
`;

// Never add this sampler to other city materials. Sharing one small film
// texture between the two mesh batches also keeps the relief continuous.
export function lightTable(entry,reduced){
  const canvas=document.createElement('canvas');
  canvas.width=896;canvas.height=560;
  const draw=lanternArt(canvas.getContext('2d',{alpha:false}));
  const film=new T.CanvasTexture(canvas);
  film.generateMipmaps=false;
  film.minFilter=film.magFilter=T.LinearFilter;
  film.colorSpace=T.NoColorSpace;
  const [x,z]=worldPoint(entry.site,aperture.x,aperture.z);
  const intensity={value:0};
  const mat=iconMaterial('',{
    uLantern:{value:film},uIntensity:intensity,
    uAperture:{value:new T.Vector3(aperture.x,aperture.y,aperture.z)},
    uSource:{value:new T.Vector3(x,aperture.y,z)}
  },projection);
  const prior=new Map();
  entry.root.traverse(o=>{
    if(o.isMesh&&(o.name==='Structure'||o.name==='Trim'))prior.set(o,o.material);
  });
  // The south lettering (first quad) is battened down for the wash.
  // The north entrance retains its own inscription throughout.
  const signs=entry.root.getObjectByName('Lettering')?.geometry;
  const range=signs&&{...signs.drawRange};
  let prev=-1,on=false;
  function switchLight(v){
    if(v===on)return;
    for(const [o,base] of prior)o.material=v?mat:base;
    if(signs)signs.setDrawRange(v?6:range.start,v?signs.index.count-6:range.count);
    on=v;
  }
  return {
    update(time,strength,bells){
      const step=Math.floor(time*24);
      intensity.value=strength;
      switchLight(strength>.001);
      if(!on){prev=-1;return;}
      const frame=reduced?time<7.37?84:time<16.68?303:498:step;
      if(frame===prev)return;
      prev=frame;draw(frame/24,reduced?[]:bells);film.needsUpdate=true;
    },
    dispose(){switchLight(false);mat.dispose();film.dispose();}
  };
}

// A faint shaft in the mist, anchored to the real lens. The cone is
// entirely behind the rider on the way out. All surfaces depth-test.
export function lightCone(root){
  const geom=new T.CylinderGeometry(.042,3.4,1,28,1,true);
  const start=new T.Vector3(aperture.x-stand.x,aperture.y,aperture.z-stand.z);
  const end=new T.Vector3(-stand.x,9.23,26.8-stand.z);
  const axis=end.clone().sub(start);
  const opacity={value:0};
  const mat=new T.ShaderMaterial({
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,
    uniforms:{lamp:opacity},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 at;uniform float lamp;
      void main(){
        float f=pow(at.y,3.)*.125+.014;
        float bands=.73+.17*sin(43.982*at.x)+.1*sin(125.664*at.x);
        gl_FragColor=vec4(vec3(.69,.78,1.),f*bands*lamp);
      }`
  });
  const mesh=new T.Mesh(geom,mat);
  mesh.name='Dust in the arc light';
  mesh.userData.owned=true;
  mesh.position.copy(start).lerp(end,.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),axis.clone().normalize());
  mesh.scale.y=axis.length();
  root.add(mesh);
  return amount=>{opacity.value=amount;mesh.visible=amount>.015;};
}
