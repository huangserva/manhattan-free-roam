// Leaves from nearby deciduous trees. One pooled mesh, no alpha cards,
// no per-frame spawning. The bicycle's slipstream is anchored in metres.
import * as T from 'three';
import {treeRandom} from '../tree-geometry.js';
import {COMMON,env} from '../shaders.js';

const MAX=5200, reach=40;
const shape=[[-.04,-1.04],[-.22,-.46],[-.72,-.34],[-.57,.02],[-.9,.39],[-.35,.38],
  [-.29,.68],[0,1],[.37,.55],[.31,.34],[.84,.46],[.61,-.05],[.76,-.33],[.16,-.45],[.04,-1.04]];
function sprig(){
  const g=new T.InstancedBufferGeometry();
  const xyz=[0,.03,.02],idx=[];
  for(let i=0;i<shape.length;i++){
    const [x,z]=shape[i];
    xyz.push(x,.09*Math.abs(x)+.04*Math.sin(i),z);
    idx.push(0,i+1,(i+1)%shape.length+1);
  }
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  for(const a of ['aHome','aFall']){
    const v=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);
    v.setUsage(T.DynamicDrawUsage);
    g.setAttribute(a,v);
  }
  return g;
}
function tint(){
  return new T.ShaderMaterial({
    uniforms:{...env,uBike:{value:new T.Vector4()},uPush:{value:0}},side:T.DoubleSide,
    vertexShader:`
      uniform float uTime, uPush;
      uniform vec4 uBike;
      attribute vec4 aHome, aFall;
      varying vec3 world, ink;
      void main(){
        vec2 home=aHome.xy;
        float seed=aHome.z;
        float distanceToEye=length(home-cameraPosition.xz);
        float fade=1.-smoothstep(28.,38.,distanceToEye);
        if(fade<=.01){gl_Position=vec4(2.0,2.0,2.0,1.0);return;}
        float air=aFall.w;
        float age=fract(uTime*(.073+.061*seed)+aFall.x);
        float drift=uTime*(1.15+seed)+aFall.x*17.;
        float fall=smoothstep(0.,.93,age);
        float high=air*(1.-fall);
        float up=step(.01,air);
        fade*=1.-up*smoothstep(.88,1.,age);
        home+=up*vec2(1.6*fall+.77*sin(drift),1.05*cos(2.1*drift)*sin(age*3.14));
        vec2 delta=home-uBike.xy;
        float across=dot(delta,vec2(-uBike.w,uBike.z));
        float behind=-dot(delta,uBike.zw);
        float wake=uPush*(1.-up)*(1.-smoothstep(.3,1.66,abs(across)))*
          smoothstep(-.85,.82,behind)*(1.-smoothstep(1.1,4.7,behind));
        float lift=(.13+.33*seed)*wake;
        home+=wake*sign(across)*(.36+.54*aFall.y)*vec2(-uBike.w,uBike.z);
        float roll=(.7+.6*sin(drift*2.6))*up+lift*6.;
        vec3 p=position*aHome.w*fade;
        p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
        float angle=aFall.x*6.28+up*drift+lift*4.;
        p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
        world=p+vec3(home.x,.014+.014*seed+high+lift,home.y);
        ink=mix(vec3(.585,.178,.051),vec3(1.,.759,.178),aFall.y)*(.74+.38*aFall.z);
        ink*=1.-.24*abs(position.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:COMMON+`
      varying vec3 world, ink;
      void main(){
        vec3 light=lambert(vec3(0.,1.,0.),world);
        gl_FragColor=vec4(ink*(light+.065),1.);
      }
    `,
  });
}
export function leafFall(scene,trees,city,player){
  let mesh,x0=Infinity,z0=Infinity;
  function refresh(x,z){
    const {aHome,aFall}=mesh.geometry.attributes;
    const nearby=trees.nearby(x,z,reach+6);
    let count=0;
    for(const i of nearby){
      const X=trees.data[3*i],Z=trees.data[3*i+1],height=trees.heights[i];
      if(Math.hypot(x-X,z-Z)>reach+6||height<1.6)continue;
      const rng=treeRandom(i^0x2acca19),warm=trees.rand[i];
      const n=Math.ceil(97+74*warm);
      for(let j=0;j<n&&count<MAX;j++){
        const r=rng(),u=.32+(j<4?2.3:j%5===0?6.8:8.2)*r*(j%5===0?1:r);
        const angle=rng()*Math.PI*2;
        const a=X+Math.cos(angle)*u,b=Z+Math.sin(angle)*u;
        const size=.049+.058*rng(),h=j<4?.72*height:0;
        const k=rng(),start=rng(),tone=warm*.52+.48*rng(),light=rng();
        if(city.island.grid.reserved(a,b,.05)||player.colliders.hitPoint(a,b,.04,.18))continue;
        aHome.setXYZW(count,a,b,k,size);
        aFall.setXYZW(count,start,tone,light,h);
        count++;
      }
      if(count===MAX)break;
    }
    mesh.geometry.instanceCount=count;
    aHome.needsUpdate=aFall.needsUpdate=true;
    x0=x;z0=z;
  }
  return (eye,inside)=>{
    if(!env.uAutumn.value||eye.y>31||inside){
      if(mesh)mesh.visible=false;
      return;
    }
    if(!mesh){
      mesh=new T.Mesh(sprig(),tint());
      mesh.name='Windfall';mesh.frustumCulled=false;
      scene.add(mesh);
    }
    if(Math.hypot(x0-eye.x,z0-eye.z)>4.6)refresh(eye.x,eye.z);
    const uniforms=mesh.material.uniforms;
    uniforms.uPush.value=player.cycling?Math.min(1,Math.abs(player.cycle.speed)*.102):0;
    uniforms.uBike.value.set(player.pos.x,player.pos.z,Math.sin(player.yaw),-Math.cos(player.yaw));
    mesh.visible=mesh.geometry.instanceCount>0;
  };
}
