// Citywide grounding for the pedestrian and car instances actually in view.
// One quad per vehicle includes its underbody, feathered edge and tyre marks.
// The bike's two tyre contacts share its existing beam quad in finish.js.
import * as T from 'three';
import { CAR_TYPES } from '../cars.js';
import { east, north } from '../midtown/sites.js';

const limit=512;
const fallback={len:4.6,w:1.85};

// Fit the artwork, including generated models shorter than the nominal lane
// dimensions. Find the front and rear groups of near-ground tread vertices.
// A WeakMap lets streamed replacements get a fresh fit without a per-frame scan.
function footprint(geo,spec){
  const p=geo?.attributes.position;
  let w=spec.w/2, d=spec.len/2, track=0, front=0, rear=0, nf=0, nr=0;
  if(p?.count){
    w=0; d=0;
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),z=p.getZ(i);
      w=Math.max(w,x);d=Math.max(d,Math.abs(z));
      if(p.getY(i)>.081 || x<spec.w*.24 || Math.abs(z)<spec.len*.12)continue;
      track+=x;
      if(z<0){front+=z;nf++;}else{rear+=z;nr++;}
    }
  }
  return { w:w+.69,d:d+.83,tyre:nf+nr ? track/(nf+nr) : w*.83,
    front:nf?front/nf:-d*.62,rear:nr?rear/nr:d*.62 };
}

const vertexShader=`
  attribute vec4 contact;
  varying vec4 shape;
  varying vec2 uvLocal,extent;
  void main() {
    uvLocal=position.xz;
    shape=contact;
    extent=vec2(length(instanceMatrix[0].xz),length(instanceMatrix[2].xz));
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
  }`;
const fragmentShader=`
  varying vec4 shape;
  varying vec2 uvLocal,extent;
  void main() {
    float shade;
    if(shape.x>0.) {
      vec2 p=uvLocal*extent;
      vec2 r=max(abs(p)-extent+vec2(.98,1.27),0.);
      float body=1.-smoothstep(.03,1.02,length(r*vec2(1.,.79)));
      float axle=min(abs(p.y-shape.y),abs(p.y-shape.z));
      vec2 wheel=vec2((abs(p.x)-shape.x)*5.,axle*4.11);
      shade=min(.97,.773*body+.32*exp(-dot(wheel,wheel)));
    }else{
      float r=dot(uvLocal,uvLocal);
      shade=(.34*exp(-3.8*r)+.30*exp(-15.*r))*(1.-smoothstep(.69,1.,r));
    }
    gl_FragColor=vec4(.009,.009,.017,shape.w*shade);
  }`;

export function streetContacts({scene,cars,traffic,loose,player,study}){
  const geometry=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const contact=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
  geometry.setAttribute('contact',contact.setUsage(T.DynamicDrawUsage));
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false});
  const mesh=new T.InstancedMesh(geometry,material,limit);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name='Street contact • tyres, chassis and walkers';
  mesh.count=0;mesh.renderOrder=2;mesh.frustumCulled=false;
  scene.add(mesh);
  const matrix=new T.Matrix4(), fits=new WeakMap();
  let eye,visible;

  function stamp(o,car){
    if(mesh.count>=limit || o.gone || o.done || o.air>0)return;
    const x=o.x,z=o.z,y=o.y||0;
    const d2=(x-eye.x)**2+(y-eye.y)**2+(z-eye.z)**2;
    if(d2>=(car?56*56:32*32) || eye.y<y-.02)return;
    if(visible && (!car || d2>324) && !visible(o,car?6.79:2.73))return;
    // Avoid layering another dark patch where West 50th or the promenade
    // already renders footprints. These two studies switch on independently.
    if(study?.avenue.on && y<=(car ? .38 : .5) &&
       (Math.abs(north(x,z)-40)<12 || Math.abs(east(x,z)-100)<15))return;
    if(!car && study?.street.on && y<=.86 && east(x,z)>=26.6 &&
       east(x,z)<=85.76 && Math.abs(north(x,z))<=8.54)return;

    const h=o.h||0,s=Math.sin(h),c=Math.cos(h);
    let level=car ? .018 : Math.max(.049,y+.01),across=0,along=0;
    if(y>.01){
      // Follow the deck under the actor, never the road high overhead.
      // Use the local tangent in both directions for a diagonal crossing.
      const deck=player.surfaces,ground=deck?.heightAt(x,z,y,.21)??-Infinity;
      if(Math.abs(ground-y)<.235){
        level=ground+.024;
        const r=car ? .72 : .33;
        const a=deck.heightAt(x+c*r,z+s*r,y,.45),b=deck.heightAt(x-c*r,z-s*r,y,.45);
        const f=deck.heightAt(x+s*r,z-c*r,y,.45),t=deck.heightAt(x-s*r,z+c*r,y,.45);
        if(Math.abs(a-b)<.5)across=(a-b)/(2*r);
        if(Math.abs(t-f)<.5)along=(t-f)/(2*r);
      }else if(car || y>.14) return;
    }

    let w,d,tyre=0,front=0,rear=0;
    if(car){
      const geo=cars.models?.[o.type]?.hi;
      let fit=fits.get(geo);
      if(!fit){
        fit=footprint(geo,CAR_TYPES[o.type]||fallback);
        const axle=cars.models?.[o.type]?.hiMaterial?.uniforms.uAxle?.value;
        if(axle?.z){fit.tyre=axle.w;fit.front=axle.x;fit.rear=axle.y;}
        if(geo)fits.set(geo,fit);
      }
      ({w,d,tyre,front,rear}=fit);
    }else{
      const scale=o.scale||1;
      w=.59*scale;d=(.47+.45*(o.tilt||0))*scale;
    }
    matrix.set(c*w,0,-s*d,x, across*w,1,along*d,level, s*w,0,c*d,z, 0,0,0,1);
    const fade=1-T.MathUtils.smoothstep(d2,car?38*38:21*21,car?56*56:32*32);
    contact.setXYZW(mesh.count,tyre,front,rear,fade);
    mesh.setMatrixAt(mesh.count++,matrix);
  }
  function update(camera,crowd,inView){
    mesh.count=0;eye=camera;visible=inView;
    for(const c of loose)stamp(c,true);
    for(const c of cars.closeList)stamp(c,true);
    for(const c of traffic.cars)stamp(c,true);
    for(const p of crowd)stamp(p,false);
    mesh.visible=mesh.count>0;
    if(mesh.visible){
      mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,mesh.count*16);
      contact.clearUpdateRanges();contact.addUpdateRange(0,mesh.count*4);
      contact.needsUpdate=mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {mesh,update};
}
