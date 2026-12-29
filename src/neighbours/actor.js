import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {swatches,cut,tailoring} from './wardrobe.js';
import {env,COMMON} from '../shaders.js';

const vec=(...a)=>new T.Vector3(...a), quat=()=>new T.Quaternion();
const identity=quat(), yAxis=vec(0,1,0);
const colourByMap=new WeakMap();
function coat(map,kit,shade,track,pool){
  let cache=colourByMap.get(map);
  if(!cache)colourByMap.set(map,cache=new Map());
  const key=kit+'-'+shade+(track?'-track':'')+(pool?'-pool':'');
  if(cache.has(key))return cache.get(key);
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...env,pigment:{value:map},
      uCloth:{value:shade?(cut[kit]||0):0},
      uTrack:{value:track?1:0},
      uDye:{value:new T.Vector3(...(swatches[shade]||[1,1,1]))}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 pos,norm;
      varying vec2 st;
      varying vec3 vJacket;
      void main(){
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        pos=(modelMatrix*vec4(transformed,1.)).xyz;
        norm=mat3(modelMatrix)*objectNormal;
        st=uv;
        vJacket=position+vec3(.5,0.,.5);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:COMMON+`
      ${tailoring}
      uniform sampler2D pigment;
      uniform float uCloth,uTrack;
      uniform vec3 uDye;
      varying vec3 pos,norm;
      varying vec2 st;
      varying vec3 vJacket;
      void main(){
        vec3 rgb=texture2D(pigment,st).rgb;
        rgb=dyedJacket(rgb,uDye,uCloth,vJacket);
        if(uTrack>.5){
          float navy=smoothstep(.018,.072,rgb.b-max(rgb.r,rgb.g)*1.025);
          float cuff=smoothstep(.031,.072,vJacket.y)*(1.-smoothstep(.514,.54,vJacket.y));
          rgb=mix(rgb,vec3(.083,.112,.158)*(.25+rgb.b),cuff*navy);
        }
        vec3 n=normalize(norm),eye=cameraPosition-pos;
        if(dot(n,eye)<0.)n=-n;
        vec3 direct=lambert(n,pos);
        vec3 ambient=vec3(.075+.103*uNight);
        ${pool?`
        // The keeper is just inside the spill of the lamps on the coping.
        float bounce=max(0.,dot(n,vec3(-.388,.81,.441)));
        float apron=max(0.,dot(n,vec3(.782,.166,-.592)));
        ambient+=uNight*(.292+.71*apron)*vec3(.98,.749,.426)+vec3(.119,.411,.709)*bounce;
        `:''}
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
export function performer(source,height,kit='',shade=0,options={}){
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
    const foot=vec(),planted=vec(),footQ=quat(),axisX=vec(1,0,0);
    feet.push(foot);
    const palm=get('HandMiddle1').p.clone().sub(wrist.p),len=palm.length()*.74;
    palm.normalize();
    const palmQ=quat(),roll=quat(),goal=vec(),dir=vec(),start=vec(),contact=vec();
    hands.push(contact);
    sideFns.push((hand,index,strike,pole)=>{
      if(options.reader)knees.x=sign*(pole?.knee??.15);
      start.copy(leg.p).add(shift);
      if(strike){
        planted.set(strike[0],strike[1]+ankle.p.y,strike[2]);
        footQ.setFromAxisAngle(axisX,strike[3]||0);
        foot.copy(trouser(start,identity,planted,footQ));
      }else foot.copy(trouser(start,identity,seated?shoe:ankle.p,identity));
      start.copy(arm.p).sub(pivot).applyQuaternion(torso).add(pivot).add(shift);
      dir.set(hand[3]??0,hand[4]??-.8,hand[5]??.32).normalize();
      palmQ.setFromUnitVectors(palm,dir);
      if(hand[6])palmQ.premultiply(roll.setFromAxisAngle(dir,hand[6]));
      goal.set(hand[0],hand[1],hand[2]).addScaledVector(dir,-len);
      if(pole)elbows.fromArray(pole.elbow);
      else elbows.set(sign*(index?.7:.61),hand[1]>height*.8?-.99:-.61,-.84);
      contact.copy(sleeve(start,torso,goal,palmQ)).addScaledVector(dir,len);
    });
  }
  for(const mesh of skins){
    const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    if(!mat.map)return;
    mesh.material=coat(mat.map,kit,shade,options.track,options.pool);
    mesh.frustumCulled=false;
  }
  const face=vec();
  const pose=(t,{right,left,turn=0,tilt=0,lean=0,nod=0,gaze=0,bend=0,sit=false,walk=null})=>{
    const step=.5+.5*Math.sin(2.17*t);
    seated=sit;
    if(walk)shift.fromArray(walk.pelvis).sub(pelvis);
    else if(sit)shift.set(.003*Math.sin(t*1.86),.611-.003*step,0).sub(pelvis);
    else shift.set(.014*Math.sin(t*1.86),-.006*step-bend,0);
    rig.position.copy(shift);
    torso.setFromEuler(rot.set(tilt+.012*step,turn+.018*Math.sin(1.4*t),lean+.012*Math.cos(t*2.06),'YXZ'));
    spine.turn(torso,identity);
    look.setFromEuler(rot.set(nod+.022*Math.sin(1.86*t),gaze,.016*Math.cos(2.48*t),'YXZ')).premultiply(torso);
    head.turn(look,torso);
    face.copy(head.p).sub(pivot).applyQuaternion(torso).add(pivot).add(shift);
    basis.set(0,.01,.075).applyQuaternion(look);face.add(basis);
    sideFns[0](right||[-.316,hip.y-.189,.1],0,walk?.feet[0],walk?.poles?.[0]);
    sideFns[1](left||[.312,hip.y-.189,.096],1,walk?.feet[1],walk?.poles?.[1]);
  };
  // Measure the hinge axes before the first joint moves. In particular
  // a rope handle needs flexion across the palm, not a twist about the
  // long axis of an outstretched finger.
  for(const label of ['Right','Left']){
    const sign=label==='Right'?1:-1;
    for(const k of ['Middle','Index','Pinky','Ring'])for(const j of [3,2,1]){
      const key=label+'Hand'+k+j;
      const b=rig.getObjectByName('mixamorig'+key)||rig.getObjectByName('mixamorig:'+key);
      if(!b)continue;
      if(options.grip){
        const hinge=vec(0,0,sign).applyQuaternion(b.getWorldQuaternion(quat()).invert());
        b.rotateOnAxis(hinge,options.grip*[0,1.09,1.22,.62][j]);
      }else if(j<=2&&!options.reader)b.rotateOnAxis(yAxis,-sign*.18);
    }
  }
  return {rig,pose,face,look,hands,feet,height,hipHeight:pelvis.y,
    ankles:[bones.RightFoot.p.y,bones.LeftFoot.p.y],release(){
    for(const m of skins)m.skeleton.dispose();
  }};
}
