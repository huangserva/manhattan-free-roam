import {Mesh,ShaderMaterial} from 'three';
import {COMMON,env} from '../shaders.js';
import {underLights} from './footlights.js';
import {programme} from './billboard.js';
import {frontPieces} from './facade.js';
import {playbills,mount} from './plans.js';

const vertexShader=/* glsl */ `
  attribute vec4 finish;
  varying vec3 sky,N,albedo,local;
  varying vec2 item;
  flat varying float fixture;
  void main(){
    sky=(modelMatrix*vec4(position,1.)).xyz;
    local=position;
    N=mat3(modelMatrix)*normal;
    fixture=finish.a;
    albedo=finish.rgb/255.;
    item=uv;
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
  }`;
const fragmentShader=COMMON+/* glsl */ `
  varying vec3 sky,N,albedo,local;
  varying vec2 item;
  flat varying float fixture;
  uniform sampler2D displayText;
  uniform float house,applause;
  void main(){
    vec3 delta=cameraPosition-sky,n=normalize(N),v=normalize(delta);
    float r=length(delta);
    float rear=pow(1.-clamp(dot(n,v),0.,1.),3.);
    float mat=fixture;
    float opening=house*smoothstep(.002,.17,applause);
    float wave=sin(4.6*(abs(local.x)+local.z)-3.54*uTime);
    float run=smoothstep(-.17,.92,wave);
    float rush=house*exp(-3.4*abs(local.y-4.-(applause-.22)*4.37));
    float duty=mix(.74,1.,uNight);
    vec3 colour=albedo*(lambert(n,sky)+vec3(.076+.085*uNight));
    if(mat==1.){
      vec3 k=reflect(-v,n);
      float spot=pow(max(0.,dot(n,normalize(v+uSunDir))),28.);
      colour+=albedo*(vec3(.136,.121,.102)+spot*uSunCol*.66+(.17+.22*rear)*mix(vec3(.15,.093,.044),uSkyCol,k.y*.5+.5));
      colour+=vec3(.105,.054,.013)*(run+uNight+opening);
    }else if(mat==2.){
      vec3 words=texture2D(displayText,item).rgb;
      colour=words*(.826+.097*uNight+.125*rear+.143*opening);
      colour*=1.-.046*abs(sin(local.y*8.));
    }else if(mat>2.){
      float hot=mat==4.?1.12+run*.89:mat==6.?1.24:mat==3.?1.59:1.27;
      float ready=1.-house*.35*(1.-opening);
      colour=albedo*(.253+hot*duty*ready+opening*.48+2.15*rush);
      colour+=vec3(.48,.257,.081)*opening*run;
    }else{
      colour+=vec3(.086,.033,.015)*uNight;
    }
    gl_FragColor=vec4(applyFog(colour,r),1.);
  }`;

// Signs are independent of the more expensive playable rooms. Keep the
// silhouette visible from down the block even if the lobby has not loaded.
export function theatreRow({scene,city,player}){
  const list=playbills(city,player.colliders);
  const geo=new Map(),stock=new Map();
  const applause={value:0},displayText={value:null};
  const shine=underLights(applause);
  let x=Infinity,z=Infinity,y=Infinity;
  function instance(q){
    const key=q.style*2+Number(q.tall),house=q.style===0?1:0;
    displayText.value??=programme();
    if(!geo.has(key))geo.set(key,frontPieces(q));
    if(!stock.has(house)){
      const uniforms={...env,displayText,house:{value:house},applause};
      stock.set(house,new ShaderMaterial({uniforms,vertexShader,fragmentShader}));
    }
    const mesh=new Mesh(geo.get(key),stock.get(house));
    mesh.position.set(q.s.x,0,q.s.z);
    mesh.rotation.y=q.s.yaw;
    mesh.name='Stage lights • '+q.s.name;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate=false;
    shine(mesh,q);
    scene.add(mesh);
    return mesh;
  }
  for(const q of list)mount(q,player.colliders.contacts);
  function update(){
    const at=player.camera.position;
    if((x-at.x)**2+(y-at.y)**2+(z-at.z)**2<10**2)return;
    x=at.x;y=at.y;z=at.z;
    for(const q of list){
      const d=(x-q.s.x)**2+(z-q.s.z)**2+(y-6)**2;
      if(d<158**2){
        q.mesh??=instance(q);
        q.mesh.visible=true;
      }else if(d>175**2&&q.mesh)q.mesh.visible=false;
    }
  }
  return {list,update,applause};
}
