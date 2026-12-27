import {Mesh,ShaderMaterial,DoubleSide} from 'three';
import {COMMON,env} from '../shaders.js';
import {Shell} from '../island/icons-pack.js';
import {count} from './kit.js';
import {stream} from './stream.js';
import {casual} from './everyday.js';
import {workshop,barriers} from './workshop.js';

const vertexShader=/* glsl */`
  uniform mat4 parts[${count}];
  attribute float hinge;
  attribute vec3 shade;
  attribute vec2 fx;
  varying vec3 posW,normW,pigment;
  varying vec2 finish;
  void main(){
    mat4 model=modelMatrix*parts[int(hinge)];
    vec4 point=model*vec4(position,1.);
    posW=point.xyz; normW=mat3(model)*normal;
    pigment=shade;finish=fx;
    gl_Position=projectionMatrix*viewMatrix*point;
  }`;
const fragmentShader=COMMON+/* glsl */`
  uniform float response;
  varying vec3 posW,normW,pigment;
  varying vec2 finish;
  void main(){
    vec3 n=normalize(normW),v=cameraPosition-posW;
    float dist=length(v); v=normalize(v);
    if(dot(v,n)<0.)n=-n;
    float rim=pow(max(0.,1.-dot(v,n)),3.);
    float glint=pow(max(0.,dot(n,normalize(v+uSunDir))),36.);
    float metal=finish.y;
    vec3 bounce=mix(vec3(.11,.12,.18),uSkyCol,reflect(-v,n).y*.5+.5);
    vec3 light=lambert(n,posW)+vec3(.135+.077*uNight);
    vec3 color=pigment*light*mix(.66,1.,smoothstep(.018,.38,posW.y));
    color+=pigment*finish.x*(.153+.46*uNight+.39*response);
    color+=metal*(bounce*(.09+.79*rim)+glint*uSunCol*.78);
    gl_FragColor=vec4(applyFog(color,dist),1.);
  }`;

// Rigid metal-and-paper street displays. Inactive neighbourhoods allocate
// neither WebGL buffers nor collisions. Navigation and saved IDs live outside.
export function streetStories(ctx){
  const {scene,player}=ctx,profiles=new Map();
  const shape=site=>site.entry?.id??(site.v%casual.length);
  function profile(site){
    const key=shape(site);
    if(!profiles.has(key)){
      const {geo,solids}=workshop(new Shell(),site);
      profiles.set(key,solids);geo.dispose();
    }
    return profiles.get(key);
  }
  return stream(ctx,site=>{
    const {geo,matrices,solids,animate}=workshop(new Shell(),site);
    profiles.set(shape(site),solids);
    const response={value:0};
    const material=new ShaderMaterial({
      vertexShader,fragmentShader,side:DoubleSide,
      uniforms:{...env,parts:{value:matrices},response}
    });
    const mesh=new Mesh(geo,material);
    mesh.name=site.entry?.id??'street-corner';
    mesh.rotation.y=site.yaw;mesh.position.set(site.x,0,site.z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    const release=barriers(player.colliders.contacts,site,solids,mesh);
    return {
      animate(clock,age,bell){response.value=.81*animate(clock,age,bell)+.68*bell;},
      dispose(){release();scene.remove(mesh);geo.dispose();material.dispose();}
    };
  },profile);
}
