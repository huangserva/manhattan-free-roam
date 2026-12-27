import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {env,COMMON} from '../shaders.js';

const vec=(...a)=>new T.Vector3(...a), quat=()=>new T.Quaternion();
const identity=quat(), yAxis=vec(0,1,0);
const colourByMap=new WeakMap();
const dyes=[[1,1,1],[.121,.486,.513],[.63,.192,.155],[.437,.229,.565],[.88,.484,.117],[.275,.45,.243]];
function coat(map,kit,shade){
  let cache=colourByMap.get(map);
  if(!cache)colourByMap.set(map,cache=new Map());
  const key=kit+'-'+shade;
  if(cache.has(key))return cache.get(key);
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...env,pigment:{value:map},
      uCloth:{value:shade?(kit==='hoodie'?1:kit==='jogger'?2:kit==='worker'?0:3):0},
      uDye:{value:new T.Vector3(...dyes[shade])}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 pos,norm;
      varying vec2 st;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        pos=(modelMatrix*vec4(transformed,1.)).xyz;
        norm=mat3(modelMatrix)*objectNormal;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:COMMON+`
      uniform sampler2D pigment;
      uniform float uCloth;
      uniform vec3 uDye;
      varying vec3 pos,norm;
      varying vec2 st;
      void main(){
        vec3 rgb=texture2D(pigment,st).rgb;
        // Dye just the red or blue fabric, not hands, faces or metal.
        // Tailored jackets take a softer tint in their dark woven areas.
        float fabric=0.;
        if(uCloth==1.)fabric=smoothstep(.035,.134,rgb.r-2.18*max(rgb.g,rgb.b));
        else if(uCloth==2.)fabric=smoothstep(.019,.09,rgb.b-1.16*max(rgb.r,rgb.g));
        else if(uCloth==3.)fabric=.59*(1.-smoothstep(.031,.108,rgb.r+rgb.g+rgb.b));
        float intensity=max(rgb.r,max(rgb.g,rgb.b));
        rgb=mix(rgb,uDye*(intensity*(uCloth==3.?2.06:1.19)+.013),fabric*(1.-smoothstep(1.416,1.53,pos.y)));
        vec3 n=normalize(norm),eye=cameraPosition-pos;
        if(dot(n,eye)<0.)n=-n;
        vec3 direct=lambert(n,pos);
        vec3 ambient=vec3(.075+.103*uNight);
        vec3 col=rgb*(ambient+direct)*(.65+.35*smoothstep(.03,.38,pos.y));
        col+=vec3(.089,.077,.055)*pow(max(0.,1.-dot(normalize(eye),n)),4.)*(.72+.28*n.y);
        gl_FragColor=vec4(applyFog(col,length(eye)),1.);
      }`
  });
  cache.set(key,m);
  return m;
}

// A two-link limb in metres. Keep its bend in the pole plane and bound
// both the folded and extended poses. The result includes the endpoint
// we actually reached, for testing hand-to-prop contact.
export function limb(a,b,c,pole){
  const upper=b.p.clone().sub(a.p), lower=c.p.clone().sub(b.p);
  const l=upper.length(),m=lower.length(),axis=vec(),u=vec(),v=vec();
  const q=quat(),r=quat(),reached=vec();
  upper.normalize();lower.normalize();
  return (start,above,target,end)=>{
    axis.copy(target).sub(start);
    const d=T.MathUtils.clamp(axis.length(),Math.abs(l-m)+.00005,l+m-.00005);
    if(axis.lengthSq()<1e-12)axis.set(0,-1,0);
    axis.normalize();
    const x=(l*l-m*m+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-x*x));
    u.copy(pole).addScaledVector(axis,-axis.dot(pole));
    if(u.lengthSq()<1e-10)u.set(Math.abs(axis.x)<.7?1:0,Math.abs(axis.x)<.7?0:1,0).cross(axis);
    u.normalize().multiplyScalar(h).addScaledVector(axis,x);
    v.copy(axis).multiplyScalar(d).sub(u);
    q.setFromUnitVectors(upper,u.normalize());
    r.setFromUnitVectors(lower,v.normalize());
    a.turn(q,above);b.turn(r,q);c.turn(end,r);
    return reached.copy(start).addScaledVector(axis,d);
  };
}

// Local +Z faces the pavement edge. A clone shares the pre-existing
// character geometry and textures, but never the animated bones.
export function performer(source,height,kit='',shade=0){
  if(!source?.rig)return;
  const rig=clone(source.rig), skins=[];
  rig.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
  if(!skins.length)return;
  for(const m of skins)m.skeleton.pose();
  rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(height);
  rig.updateMatrixWorld(true);
  const bones={};
  rig.traverse(b=>{
    if(!b.isBone)return;
    const key=b.name.replace(/^mixamorig:?/i,'');
    const q=b.getWorldQuaternion(quat()),parent=b.parent.getWorldQuaternion(quat()).invert();
    bones[key]={p:b.getWorldPosition(vec()),turn(delta,above){
      b.quaternion.copy(above).invert().multiply(delta).multiply(q).premultiply(parent);
    }};
  });
  if(!bones.Head||!bones.Spine||!bones.Hips)return;
  const pivot=bones.Spine.p,spine=bones.Spine,head=bones.Head,hip=bones.Hips.p;
  const torso=quat(),look=quat(),rot=new T.Euler(), shift=vec(),hands=[];
  const basis=vec(),sideFns=[],feet=[];
  const pelvis=vec();
  let seated=false;
  for(const [label,sign] of [['Right',-1],['Left',1]]){
    const get=k=>bones[label+k];
    if(!['UpLeg','Leg','Foot','Arm','ForeArm','Hand','HandMiddle1'].every(get))return;
    const arm=get('Arm'),wrist=get('Hand'),ankle=get('Foot'),leg=get('UpLeg');
    const elbows=vec(.61*sign,-.72,-.84),knees=vec(.15*sign,0,1);
    const sleeve=limb(arm,get('ForeArm'),wrist,elbows);
    const trouser=limb(leg,get('Leg'),ankle,knees);
    pelvis.addScaledVector(leg.p,.5);
    // A seated reader's weight rests on the third step. Each shoe
    // stays on the first tread while the upper body can lean or turn.
    const shoe=vec(sign*.166,.171+ankle.p.y,sign>0?.486:.455);
    const foot=vec();
    feet.push(foot);
    const palm=get('HandMiddle1').p.clone().sub(wrist.p),len=palm.length()*.74;
    palm.normalize();
    const palmQ=quat(),goal=vec(),dir=vec(),start=vec(),contact=vec();
    hands.push(contact);
    sideFns.push((hand,index)=>{
      start.copy(leg.p).add(shift);
      foot.copy(trouser(start,identity,seated?shoe:ankle.p,identity));
      start.copy(arm.p).sub(pivot).applyQuaternion(torso).add(pivot).add(shift);
      dir.set(hand[3]??0,hand[4]??-.8,hand[5]??.32).normalize();
      palmQ.setFromUnitVectors(palm,dir);
      goal.set(hand[0],hand[1],hand[2]).addScaledVector(dir,-len);
      elbows.y=hand[1]>height*.8?-.99:-.61;
      elbows.x=sign*(index?.7:.61);
      contact.copy(sleeve(start,torso,goal,palmQ)).addScaledVector(dir,len);
    });
  }
  for(const mesh of skins){
    const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    if(!mat.map)return;
    mesh.material=coat(mat.map,kit,shade);
    mesh.frustumCulled=false;
  }
  const face=vec();
  const pose=(t,{right,left,turn=0,tilt=0,lean=0,nod=0,gaze=0,bend=0,sit=false})=>{
    const step=.5+.5*Math.sin(2.17*t);
    seated=sit;
    if(sit)shift.set(.003*Math.sin(t*1.86),.611-.003*step,0).sub(pelvis);
    else shift.set(.014*Math.sin(t*1.86),-.006*step-bend,0);
    rig.position.copy(shift);
    torso.setFromEuler(rot.set(tilt+.012*step,turn+.018*Math.sin(1.4*t),lean+.012*Math.cos(t*2.06),'YXZ'));
    spine.turn(torso,identity);
    look.setFromEuler(rot.set(nod+.022*Math.sin(1.86*t),gaze,.016*Math.cos(2.48*t),'YXZ')).premultiply(torso);
    head.turn(look,torso);
    face.copy(head.p).sub(pivot).applyQuaternion(torso).add(pivot).add(shift);
    basis.set(0,.01,.075).applyQuaternion(look);face.add(basis);
    sideFns[0](right||[-.316,hip.y-.189,.1],0);
    sideFns[1](left||[.312,hip.y-.189,.096],1);
  };
  // Curl just the first two knuckles. This turn uses local axes measured
  // in the hand's own bind frame, preserving the thumb's original spread.
  for(const label of ['Right','Left']){
    for(const k of ['Middle','Index','Pinky','Ring'])for(const j of [1,2]){
      const key=label+'Hand'+k+j;
      const b=rig.getObjectByName('mixamorig'+key)||rig.getObjectByName('mixamorig:'+key);
      if(b)b.rotateOnAxis(yAxis,(label==='Right'?-1:1)*.18);
    }
  }
  return {rig,pose,face,hands,feet,height,release(){
    for(const m of skins)m.skeleton.dispose();
  }};
}
