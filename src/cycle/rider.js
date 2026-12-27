import * as T from 'three';
import { COMMON, env } from '../shaders.js';
import { Batch } from '../midtown/batch.js';

const vec=(...args)=>new T.Vector3(...args);
const quat=()=>new T.Quaternion();
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1),I=quat();

function cloth(map,first,guest) {
  return new T.ShaderMaterial({
    uniforms:{...env,riderMap:{value:map},first,guest:{value:guest}}, side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      uniform bool first;
      varying vec3 wp, wn, rest;
      varying vec2 texcoord;
      void main() {
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        wp=(modelMatrix*vec4(transformed,1.)).xyz;
        wn=mat3(modelMatrix)*objectNormal;
        rest=position*1.75;
        texcoord=uv;
        vec4 eye=modelViewMatrix*vec4(transformed,1.);
        // A pulled-back elbow can put the shoulder in front of the eyes.
        // Tuck only the upper sleeve below the near edge in first person.
        // The T-pose coordinate leaves wrists and hands fully rigged.
        if(first && rest.y>1.19){
          // Keep the shirt and elbow opening below the lower edge even
          // with the wider portrait lens and the opposite arm straining
          // forward at a junction. Use eye-space depth at the seam.
          float cuff=smoothstep(.32,.56,abs(rest.x));
          float lower=eye.z*1.32-.085;
          eye.y=mix(min(lower,eye.y-.22),eye.y,cuff);
        }
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      ${COMMON}
      uniform sampler2D riderMap;
      uniform bool guest;
      uniform bool first;
      varying vec3 wp, wn, rest;
      varying vec2 texcoord;
      void main(){
        float side=abs(rest.x);
        if(first && side<.32 && rest.y>1.19) discard;
        vec3 rgb=texture2D(riderMap,texcoord).rgb;
        // Add riding gloves and reflective tape in bind space, so details
        // deform with the jacket rather than sliding along the body.
        float glove=smoothstep(.632,.64,side);
        vec3 hide=rgb*.057+vec3(.048,.063,.086);
        if(glove>.0){
          // Reinforced leather over the knuckles and a ribbed hook-and-loop
          // band at the wrist. Work in bind space to follow hand motion.
          float u=side-.714, v=rest.z+.043;
          float panel=abs(v)+.39*abs(u)-.039;
          float hem=1.-smoothstep(.0006,.0026,abs(panel));
          float knuckles=smoothstep(.030,.036,u);
          float wrist=1.-smoothstep(.014,.016,abs(u+.055));
          float padAmount=step(.0,panel)+knuckles;
          float weave=hash21(floor(vec2(u,v)*495.));
          hide+=vec3(.045,.073,.083)*(1.-min(1.,padAmount));
          hide*=.87+.26*weave;
          hide*=.78+.22*smoothstep(.0,.002,abs(fract((v+.033)*46.)-.49)*.022);
          hide+=vec3(.14,.096,.061)*hem*(1.-knuckles);
          hide=mix(hide,vec3(.027,.043,.052)*(.81+.38*weave),wrist);
          // Saddle stitch follows the tapered leather pad and folds with
          // the palm, not with the world or camera. Fade before it aliases.
          float fine=1.-smoothstep(.002,.006,max(fwidth(u),fwidth(v)));
          float stitch=1.-smoothstep(.00054,.00143,abs(panel+.004));
          float pitch=abs(fract(u*127.+v*18.)-.5);
          stitch*=1.-smoothstep(.23,.36,pitch);
          float hemstitch=1.-smoothstep(.00066,.00136,abs(u+.064));
          hemstitch*=1.-smoothstep(.2,.4,abs(fract(v*139.)-.5));
          hide+=vec3(.48,.32,.19)*fine*(hemstitch+stitch*(1.-knuckles));
          float vents=length(vec2((fract(v*91.)-.5)*.011,u-.023));
          hide*=1.-.81*fine*(1.-smoothstep(.0012,.0023,vents));
          float stripe=abs(u+.049);
          hide+=vec3(.055,.285,.264)*(1.-smoothstep(.0018,.003,stripe));
          float mark=abs(abs(u+.001)+abs(v)-.011);
          hide+=vec3(.57,.31,.092)*(1.-smoothstep(.0012,.0024,mark));
        }
        if(guest && rest.y>1.025 && rest.y<1.536 && side<.617){
          float value=dot(rgb,vec3(.24,.61,.15));
          rgb=mix(rgb,vec3(1.,.431,.082)*(.433+1.46*value),.953);
        }
        rgb=mix(rgb,hide,glove);
        float chevron=abs(rest.y-1.27-side*.45);
        float tape=(1.-smoothstep(.013,.017,chevron))*step(rest.z,-.042)*step(side,.153);
        vec3 braid=vec3(1.,.72,.28);
        float spread=clamp(fwidth(side)*.58,.00035,.004);
        if(side>.36 && side<.642){
          float fine=1.-smoothstep(.002,.006,spread*1.7);
          vec2 uv=vec2(side,rest.z+rest.y*.56);
          float weft=hash21(floor(uv*674.))-.5;
          // Bias-cut canvas. Keep the cuff and paired strips aligned with the
          // weave as the elbow bends. Taper the folds into a ribbed binding.
          float d=side+.0025*sin(rest.y*52.+rest.z*18.)+.0012*cos(rest.z*79.);
          float panel=smoothstep(.428,.488,d)*(1.-smoothstep(.621,.633,d));
          float cuff=smoothstep(.581,.585,d)*(1.-smoothstep(.608,.611,d));
          float crease=d+.09*rest.z+.0031*sin(d*103.+rest.z*26.);
          float folds=sin(crease*192.)*.53+sin((d-rest.y*.18)*330.)*.22;
          float ribs=sin(1692.*d);
          float bind=abs(d-.58);
          float seat=abs(d-.522);
          float border=min(bind,seat);
          vec3 canvas=mix(rgb,rgb*vec3(.58,.81,.91)+vec3(.012,.035,.047),.79);
          canvas*=1.+folds*.19+.22*weft*fine;
          canvas*=.51+.49*smoothstep(.0008,.0036,border);
          canvas=mix(canvas,(.39+.098*fine*ribs)*canvas+vec3(.008,.021,.028),cuff);
          float a=abs(d-.552),b=abs(d-.573);
          tape+=1.-smoothstep(.008-spread,.008+spread,a);
          tape+=1.-smoothstep(.0026-spread,.0026+spread,b);
          float band=min(abs(a-.008),abs(b-.0026));
          canvas*=.58+.42*smoothstep(.0006,.003,band);
          float needle=abs(fract(uv.y*151.+side*22.)-.5);
          float stitches=(1.-smoothstep(.26,.37,needle))*fine;
          stitches*=1.-smoothstep(.00038,.0011,abs(a-.0056));
          braid=mix(vec3(.87,.523,.19),vec3(1.,.81,.44),
                    .34+.39*fine*weft+.13*folds);
          braid*=.69+.31*smoothstep(.0001,.0014,band);
          braid+=vec3(.16,.17,.18)*stitches;
          rgb=mix(rgb,canvas,panel);
        }
        rgb=mix(rgb,braid,tape*.89);
        vec3 n=normalize(wn),v=normalize(cameraPosition-wp);
        float rim=pow(1.-abs(dot(n,v)),2.8);
        vec3 light=lambert(n,wp)+vec3(.26,.26,.32)*uNight;
        light+=vec3(.79,.48,.28)*displayLight(wp,n)*uNight;
        vec3 col=rgb*light+vec3(.065,.097,.14)*rim+vec3(.26,.21,.11)*tape*uNight;
        vec3 sheen=reflect(-v,n);
        col+=glove*vec3(.085,.077,.069)*pow(max(.0,sheen.y),6.)*(1.-.48*uNight);
        gl_FragColor=vec4(applyFog(col,length(cameraPosition-wp)),1.);
      }`
  });
}

function helmet(bank,finish) {
  const b=new Batch(), shell=new T.SphereGeometry(1,32,14,0,Math.PI*2,0,1.81);
  b.solid(shell,0,.144,-.01,.126,.112,.161,0x172034,0,.22,[.137,0,0]);
  b.solid(shell,0,.131,-.01,.125,.11,.16,0x090e14,0,.2,[.137,0,0]);
  for(const s of [-1,1]){
    for(const x of [.019,.055,.091]){
      const path=[];
      for(let j=-8;j<=10;j++){
        const a=j*.156;
        const r=Math.sqrt(1-(x/.126)**2);
        path.push(vec(x*s,.144+r*(.109*Math.cos(a)-.021*Math.sin(a)),-.01+.158*r*Math.sin(a)));
      }
      const rib=new T.TubeGeometry(new T.CatmullRomCurve3(path),22,.0135,8,false);
      b.solid(rib,0,0,0,1,1,1,x===.019?0xffa328:0x167b7c,0,.42);
    }
    const x=.105*s;
    b.tube(x,.10,.038,x,-.018,-.02,.005,0x191a26,0,.19);
    b.tube(x,.10,-.066,x,-.018,-.02,.005,0x191a26,0,.19);
    b.tube(x,-.018,-.02,0,-.038,-.076,.005,0x191a26,0,.19);
    b.orb(x,.124,.084,.019,.017,.013,0xffbb53,.24,.29,10);
  }
  b.orb(0,.124,.147,.042,.014,.006,0xff5935,.62,.15,14);
  return finish.mount(b,bank,'Vented courier helmet');
}

// The VAT crowd never evaluates this skeleton. One detached Tripo player
// gets a live pose. Solve in bike metres, avoiding precision loss in a far
// uptown block, then convert world-space joint deltas back into each parent.
export function fitRider(model,bank,finish,guest=false) {
  if(!model)return null;
  const skins=[];
  model.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
  if(!skins.length)return null;
  for(const mesh of skins)mesh.skeleton.pose();
  model.scale.setScalar(1.75);model.rotation.y=Math.PI;
  model.position.set(0,0,0);
  model.updateMatrixWorld(true);
  const bones={};
  model.traverse(bone=>{
    if(!bone.isBone)return;
    const key=bone.name.replace(/^mixamorig:?/i,'');
    const p=bone.getWorldPosition(vec()),q=bone.getWorldQuaternion(quat());
    const parent=bone.parent.getWorldQuaternion(quat()).invert();
    bones[key]={bone,p,turn(delta,above){
      bone.quaternion.copy(above).invert().multiply(delta).multiply(q).premultiply(parent);
    }};
  });
  if (!bones.Hips||!bones.Head||!bones.Neck)return null;
  const hip=bones.Hips,neck=bones.Neck,head=bones.Head;
  const legs=[],arms=[],first={value:false};
  for(const [label,side] of [['Left',-1],['Right',1]]){
    const get=suffix=>bones[label+suffix];
    if(!['UpLeg','Leg','Foot','ToeBase','Arm','ForeArm','Hand','HandMiddle1'].every(get))return null;
    // Aim each limb at its moving endpoint. Keep the bend in its anatomical
    // plane even when the same grip travels behind the direction of travel.
    function chain(a,b,c,pole) {
      const upper=b.p.clone().sub(a.p),lower=c.p.clone().sub(b.p);
      const l=upper.length(),m=lower.length();
      upper.normalize();lower.normalize();
      const start=vec(),axis=vec(),u=vec(),v=vec(),q=quat(),r=quat();
      return function(base,tilt,target,end) {
        start.copy(a.p).sub(hip.p).applyQuaternion(tilt).add(base);
        axis.copy(target).sub(start);
        const d=T.MathUtils.clamp(axis.length(),Math.abs(l-m)+.00001,l+m-.00001);
        axis.normalize();
        const x=(l*l-m*m+d*d)/(2*d);
        const h=Math.sqrt(Math.max(0,l*l-x*x));
        u.copy(pole).addScaledVector(axis,-axis.dot(pole)).normalize().multiplyScalar(h).addScaledVector(axis,x);
        v.copy(axis).multiplyScalar(d).sub(u);
        q.setFromUnitVectors(upper,u.normalize());
        r.setFromUnitVectors(lower,v.normalize());
        a.turn(q,tilt);b.turn(r,q);c.turn(end,r);
      };
    }
    const leg=chain(get('UpLeg'),get('Leg'),get('Foot'),vec(.125*side,0,-1));
    const foot=get('Foot'),toe=get('ToeBase');
    const ankle=vec(),shoe=quat(),pivot=toe.p.clone().sub(foot.p),toeIn=quat().setFromAxisAngle(Y,side*.195);
    pivot.y=-foot.p.y;
    legs.push((base,tilt,point,state)=>{
      const park=side<0?state.parked:0;
      const rock=.039+.09*side*Math.sin(state.phase);
      // Step the inside shoe clear of the platform before setting it down.
      const clear=T.MathUtils.smoothstep(park,.0,.49);
      const drop=T.MathUtils.smoothstep(park,.47,1);
      shoe.setFromAxisAngle(X,rock*(1-drop)).premultiply(toeIn);
      ankle.copy(pivot).applyQuaternion(shoe).negate();
      ankle.x+=point.x-.147*clear;
      ankle.y+=(point.y+.008)*(1-drop);
      ankle.z+=point.z+(.168-point.z)*drop;
      leg(base,tilt,ankle,shoe);
    });

    const arm=chain(get('Arm'),get('ForeArm'),get('Hand'),vec(.53*side,-.88,.58));
    const wrist=vec(),palm=quat(),reach=get('HandMiddle1').p.clone().sub(get('Hand').p).normalize();
    const dir=vec(0,-.28,-1).normalize(),straight=quat().setFromUnitVectors(reach,dir);
    const knuckles=['Index','Middle','Ring','Pinky'].map(f=>[1,2,3].map(i=>get('Hand'+f+i)));
    const bends=[-1.15,-2.33,-3.36].map(a=>quat().setFromAxisAngle(X,a).multiply(straight));
    const brakeFinger=[[-.31,-1.69,-2.89],[-.84,-2.03,-3.17]].map(set=>
      set.map(a=>quat().setFromAxisAngle(X,a).multiply(straight)));
    const turn=quat(),joints=[palm,quat(),quat(),quat()];
    const lifted=quat(),open=quat(),turnFinger=quat(),raised=vec();
    open.setFromUnitVectors(reach,vec(side*.13,.944,-.31).normalize());
    arms.push((base,tilt,point,state)=>{
      turn.setFromAxisAngle(Y,-state.steer);
      palm.copy(straight).premultiply(turn);
      wrist.copy(dir).multiplyScalar(-.084).applyQuaternion(turn).add(point);
      wrist.y+=.025;
      const pitch=!guest&&state.toss?.side===side?state.toss:null;
      const hello=guest?(side<0?state.greet||0:0)
        :state.waveSide===side&&!state.brake&&!state.wait&&Math.abs(state.speed)<.97?state.wave||0:0;
      const cup=!guest&&side===1?state.cupGrip:null;
      if(cup){
        // The left brake remains covered. Reach across the lid from the
        // right, keeping the wrist outside the corrugated paper sleeve.
        raised.copy(cup.point);
        raised.x+=.044;raised.y+=.008;raised.z+=.179;
        wrist.lerp(raised,cup.amount);
        lifted.setFromAxisAngle(Z,-1.18).multiply(straight);
        palm.slerp(lifted,cup.amount);
      }else if(pitch){
        // The parked rider keeps the other hand on the brake. Draw the
        // elbow back and extend through release, then recover the grip.
        const {age:t}=pitch,smooth=T.MathUtils.smoothstep;
        const lift=smooth(t,0,.353)*(1-smooth(t,.715,1.14));
        const out=smooth(t,.331,.611);
        raised.set(side*(.332+.246*out),1.353+.17*out+.055*Math.sin(out*Math.PI),-.146-.28*out);
        wrist.lerp(raised,lift);
        lifted.setFromAxisAngle(Z,-side*(.18+.746*out)).multiply(open);
        palm.slerp(lifted,lift);
      }else if(hello>0){
        const wave=Math.sin((guest?state.salute:state.waveAge)*13.5);
        if(guest)raised.set(-.454+.043*wave,1.573+.025*wave,-.268);
        else raised.set(.489*side+.045*wave,1.38+.017*wave,-.385);
        wrist.lerp(raised,hello);
        lifted.setFromAxisAngle(Z,(guest?.18:.244)*wave).multiply(open);
        palm.slerp(lifted,hello);
      }
      arm(base,tilt,wrist,palm);
      // Curl towards the underside of the bar in the steered frame, not
      // around the model's mirrored left/right finger axes.
      for(let digit=0;digit<knuckles.length;digit++){
        const bendsForHand=digit===0?brakeFinger[state.brake?1:0]:bends;
        for(let i=0;i<3;i++){
          joints[i+1].copy(bendsForHand[i]).premultiply(turn);
          if(cup){
            const fold=cup.close*(i+1)*.446;
            turnFinger.setFromAxisAngle(Y,fold).multiply(lifted);
            joints[i+1].slerp(turnFinger,cup.amount);
          }else if(pitch){
            const smooth=T.MathUtils.smoothstep;
            const lift=smooth(pitch.age,0,.353)*(1-smooth(pitch.age,.715,1.14));
            // Open in sequence as the bundle leaves the fingertips.
            const curl=(1-smooth(pitch.age,.505+digit*.011,.648))*(i+1)*.691;
            turnFinger.setFromAxisAngle(X,-curl).multiply(lifted);
            joints[i+1].slerp(turnFinger,lift);
          }else if(hello>0)joints[i+1].slerp(lifted,hello*.976);
          knuckles[digit][i]?.turn(joints[i+1],joints[i]);
        }
      }
    });
  }
  for(const skin of skins) {
    const mat=Array.isArray(skin.material)?skin.material[0]:skin.material;
    if(!mat.map)return null;
    skin.material=cloth(mat.map,first,guest);skin.frustumCulled=false;skin.layers.enable(6);
  }
  bank.add(model);
  const lid=helmet(bank,finish);
  const base=vec(),tilt=quat(),gaze=quat(),sway=quat(),v=vec();
  return {
    bones,model,lid,
    // A street camera sees the whole cyclist even while the player is
    // looking through the handlebars. Do not touch gameplay or the pose.
    outside(draw){
      const ownEyes=first.value,visible=lid.visible;
      try{first.value=false;lid.visible=true;return draw();}
      finally{first.value=ownEyes;lid.visible=visible;}
    },
    pose(state,feet,grips) {
      first.value=state.first;
      lid.visible=!state.first;
      const power=state.rolling?Math.min(1,Math.abs(state.speed)*.43):0;
      const bob=power*Math.sin(state.phase*2);
      base.set(-.049*state.parked+.012*power*Math.sin(state.phase),
        .966-.062*state.parked+.008*bob,.218-.025*state.impact);
      tilt.setFromAxisAngle(X,-.73-.067*power-.037*state.impact);
      tilt.premultiply(sway.setFromAxisAngle(Y,-state.steer*.49));
      gaze.setFromAxisAngle(X,-.08-.017*bob+(state.nod||0));
      gaze.premultiply(sway.setFromAxisAngle(Y,-state.steer*.78+(state.glance||0)));
      model.position.copy(base).sub(hip.p);
      hip.turn(tilt,I);
      neck.turn(gaze,tilt);
      lid.quaternion.copy(gaze);
      lid.position.copy(neck.p).sub(hip.p).applyQuaternion(tilt).add(base)
        .add(v.copy(head.p).sub(neck.p).applyQuaternion(gaze));
      for(let i=0;i<2;i++){
        legs[i](base,tilt,feet[i],state);
        arms[i](base,tilt,grips[i],state);
      }
    }
  };
}
