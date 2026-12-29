// A reflected silhouette for each large mass, using its own map extent
// and the live camera. We don't traverse the detailed city a second time.
// Redrawing interiors and the street simulation in water cost more than
// the wind-broken image can resolve. Distinct lamps sit on the waterline.
import * as T from 'three';
import {env} from '../../shaders.js';
import {towerFootprint} from './spans.js';

function silhouette(city){
  const mass=[],plan=[];
  function row(x,z,h,seed,w,d){
    mass.push(x,z,h,seed);
    plan.push(w,d);
  }
  const quay=city.island.quay;
  for(const set of [city.buildings,quay?.bodies??city.island.banks])for(const b of set){
    if(b.h<15||(b.m&&!b.terrace&&b.kind===undefined)||b.wtc||towerFootprint(b))continue;
    let x=Infinity,X=-Infinity,z=Infinity,Z=-Infinity;
    for(let i=0;i<b.p.length;i+=2){
      x=Math.min(x,b.p[i]);z=Math.min(z,b.p[i+1]);
      X=Math.max(X,b.p[i]);Z=Math.max(Z,b.p[i+1]);
    }
    row((X+x)*.5,(Z+z)*.5,b.t||b.h,b.s*.001,(X-x)*.81,(Z-z)*.81);
  }
  // The open trade plaza uses a separate set of meshes.
  row(-2461.37,4810.07,417,.985,67,67);
  // Only the occasionally lit quays. Thin, brighter emitters break
  // into long highlights at glancing angles. Keep the park front dark.
  const edge=city.island.shore;
  const shore=[];
  for(let j=0,i=edge.length-2;j<edge.length;i=j,j+=2){
    const x=edge[i],z=edge[i+1],dx=edge[j]-x,dz=edge[j+1]-z;
    const n=Math.ceil(Math.hypot(dx,dz)/26);
    for(let k=0;k<n;k++){
      const px=x+dx*k/n,pz=z+dz*k/n;
      shore.push(px,pz);
      const s=((j*157+k*7643)%9331)/9331;
      if(s<.325||pz< -6200)continue;
      row(px,pz,-(4+s**3*26),s,2.4+s*5,2.4+s*5);
    }
  }
  if(quay){
    for(let j=0;j<quay.lights.length;j+=2){
      const x=quay.lights[j]*.25,z=quay.lights[j+1]*.25;
      shore.push(x,z);
      const s=((j*1663+62)%1013)/1013;
      row(x,z,-(6+16*s*s),s,3.8+s*3,3.8+s*3);
    }
  }
  const quad=new T.PlaneGeometry(),g=new T.InstancedBufferGeometry();
  g.setAttribute('position',quad.attributes.position);
  g.setIndex(quad.index);
  g.setAttribute('aMass',new T.InstancedBufferAttribute(new Float32Array(mass),4));
  g.setAttribute('aPlan',new T.InstancedBufferAttribute(new Float32Array(plan),2));
  g.instanceCount=mass.length/4;
  const mat=new T.ShaderMaterial({
    name:'Harbor • inverted skyline',side:T.DoubleSide,uniforms:{uNight:env.uNight},
    vertexShader:`
      attribute vec4 aMass;
      attribute vec2 aPlan;
      varying vec4 unit;
      varying float haze;
      void main(){
        vec2 diff=aMass.xy-cameraPosition.xz;
        float len=max(.001,length(diff));
        vec2 side=vec2(diff.y,-diff.x)/len;
        float height=abs(aMass.z);
        float width=dot(abs(side),aPlan);
        float y=position.y+.5;
        vec2 loc=aMass.xy+position.x*side*width;
        unit=vec4(position.x*width,y*height,aMass.z,aMass.w);
        haze=1.-smoothstep(1680.,6410.,len);
        gl_Position=projectionMatrix*viewMatrix*vec4(loc.x,-y*height,loc.y,1.);
      }`,
    fragmentShader:`
      varying vec4 unit;
      varying float haze;
      uniform float uNight;
      void main(){
        float key=unit.w;
        vec2 pane=floor(unit.xy/vec2(4.4,5.6));
        vec3 a=fract((pane.xyx+key*31.)*vec3(.176,.197,.107));
        a+=dot(a,a.yzx+17.82);
        float pick=fract((a.x+a.y)*a.z);
        float office=step(73.,unit.z);
        vec3 tint=key<.86?vec3(1.,.677,.319):vec3(.651,.799,.99);
        vec3 day=mix(vec3(.126,.16,.189),vec3(.39,.367,.335),key);
        day+=.077*pick;
        float crown=smoothstep(unit.z*.885,unit.z,unit.y)*office;
        float area=step(.788-.097*office,pick);
        vec3 night=vec3(.021,.033,.051)+tint*(area*(.153+.313*key)+crown*.241);
        night*=1.-smoothstep(.66,1.,unit.y/max(1.,unit.z))*.61;
        if(unit.z<0.){
          if(uNight<.01)discard;
          night=tint*(.34+.291*key)*(1.-smoothstep(.25,1.,unit.y/-unit.z));
        }
        gl_FragColor=vec4(mix(day,night,uNight)*haze,haze);
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;
  return {mesh,shore};
}

export function waterReturn(city,scene,ships,water){
  const {mesh,shore}=silhouette(city),image=new T.Scene(),tugs=[];
  const projection=new T.Matrix4();
  const target=new T.WebGLRenderTarget(608,352,{depthBuffer:true,generateMipmaps:false});
  target.texture.name='Harbor • reflected light';
  image.add(mesh);
  // Reuse the actual span steel, stone and moving ferry transforms.
  const trim=new T.ShaderMaterial({
    side:T.DoubleSide,name:'Harbor • bridge and ferry reflection',uniforms:{uNight:env.uNight},
    vertexShader:`
      varying vec3 tint;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        p=modelMatrix*p;
        p.y=-p.y;
        tint=vec3(.42,.391,.334);
        #ifdef USE_INSTANCING_COLOR
          tint=instanceColor;
        #endif
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tint;
      uniform float uNight;
      void main(){gl_FragColor=vec4(tint*mix(.64,.28,uNight),1.);}`
  });
  for(const part of scene.children){
    if(!part.isInstancedMesh||!part.material?.defines?.SUSPENSION)continue;
    const beam=new T.InstancedMesh(part.geometry,trim,0);
    beam.instanceMatrix=part.instanceMatrix;
    beam.instanceColor=part.instanceColor;
    beam.count=part.count;
    beam.frustumCulled=false;
    image.add(beam);
  }
  for(const {boat} of ships.hulls){
    const copy=new T.Mesh(boat.geometry,trim);
    copy.matrixAutoUpdate=false;copy.frustumCulled=false;
    tugs.push([boat,copy]);image.add(copy);
  }
  const color=new T.Color(),last=new T.Vector3(Infinity,0,0);
  let riverside=0;
  function update(renderer,camera){
    const p=camera.position;
    if(last.distanceToSquared(p)>24**2){
      last.copy(p);
      let d2=Infinity;
      for(let i=0;i<shore.length;i+=2)d2=Math.min(d2,(shore[i]-p.x)**2+(shore[i+1]-p.z)**2);
      riverside=water(p.x,p.z)?1:1-T.MathUtils.smoothstep(d2,160**2,422**2);
    }
    const weight=Math.max(riverside,T.MathUtils.smoothstep(p.y,19,78));
    env.uReflect.value=weight;
    if(!weight||!env.uChart.value)return;
    for(const [boat,copy] of tugs){
      boat.updateMatrix();
      copy.matrix.copy(boat.matrix);
      copy.matrixWorldNeedsUpdate=true;
      copy.visible=boat.visible;
    }
    const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(color);
    try{
      renderer.setClearColor(0,0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(image,camera);
    }finally{
      renderer.setRenderTarget(before);
      renderer.setClearColor(color,alpha);
    }
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    env.uReturnMatrix.value.copy(projection);
    env.uReturn.value=target.texture;
  }
  function dispose(){
    mesh.geometry.dispose();
    mesh.material.dispose();
    // The spans and vessels share geometry with the main scene.
    trim.dispose();
    target.dispose();
    if(env.uReturn.value===target.texture)env.uReturn.value=null;
    env.uReflect.value=0;
  }
  return {update,dispose,instances:mesh.geometry.instanceCount};
}
