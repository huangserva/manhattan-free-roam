// Soft instanced contact shadows. Their transform is driven by the same figure
// records as the game's walking animation. No off-screen shadow render.
import * as T from 'three';
export function contacts(parent) {
  const geo=new T.PlaneGeometry(2,2);
  geo.rotateX(-Math.PI*.5);
  const mat=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=position.xz;
      gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){float d=dot(v,v);
        float a=.34*exp(-3.8*d)+.29*exp(-15.*d);
        gl_FragColor=vec4(.021,.015,.019,a*(1.-smoothstep(.72,1.,d)));
      }`});
  const o=new T.InstancedMesh(geo,mat,64);
  o.name='Foot contact';o.frustumCulled=false;
  o.instanceMatrix.setUsage(T.DynamicDrawUsage);
  o.renderOrder=1;
  parent.add(o);
  const m=new T.Matrix4();
  let count=0;
  function add(person){
    if(!person || person.y>.86 || count>=64)return;
    const x=person.x-465, z=person.z+239.5;
    const e=x*.8746+z*.4848, n=x*.4848-z*.8746;
    if(e<26.6||e>85.76||Math.abs(n)>8.54)return;
    const size=1.-.82*Math.max(.0,person.y);
    m.makeScale(.72*size,1.,.56*size);
    m.setPosition(person.x+.026,.046,person.z+.033);
    o.setMatrixAt(count++,m);
  }
  return (player,peds)=>{
    count=0;
    add(player.visibleFigure);
    for(const person of peds.people)add(person);
    o.count=count;
    if(count) o.instanceMatrix.needsUpdate=true;
  };
}
