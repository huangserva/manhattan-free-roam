import {Quaternion,Vector3} from 'three';
import {smooth} from './props.js';

const mix=(a,b,k)=>a+(b-a)*k;
const cue=(t,a,b)=>smooth((t-a)/(b-a));

// Right, then left. Each set was fit to the skinned knuckles in metres.
// Sheet edge clearance, depth, extra room for the rolled end, height and
// forward offset above the centre of the roll.
const grips={
  hoodie:[[.031,.023,.053,.072,.048],[.047,.043,.026,.074,.061]],
  coat:  [[.041,.026,.031,.084,.040],[.029,.025,.047,.082,.042]],
  suit:  [[.055,.036,.028,.071,.050],[.055,.036,.028,.072,.055]]
};

// Bind before the visitor is attached to the house. In the T-pose the
// palm faces down. Turn its normal toward the paper or toward the rider.
function bindHand(rig,side,kit){
  const [margin,depth,end,rise,front]=(grips[kit]||grips.hoodie)[side>0?1:0];
  const label=side>0?'LeftHand':'RightHand';
  const joint=name=>rig.getObjectByName('mixamorig'+label+name)||rig.getObjectByName('mixamorig:'+label+name);
  const tip=joint('Middle1').getWorldPosition(new Vector3());
  const palm=tip.sub(joint('').getWorldPosition(new Vector3()));
  // performer() targets a point 74% of the way from wrist to knuckle.
  const reach=palm.length()*.26;
  palm.normalize();
  const inward=new Vector3(0,-1,0).projectOnPlane(palm).normalize();
  const hinge=new Vector3().crossVectors(palm,inward);
  const thumb=inward.clone().multiplyScalar(side);
  const hinges=[];
  function curl(b,axis,grip,pick){
    if(!b)return;
    const home=b.quaternion.clone(),local=axis.clone().applyQuaternion(b.getWorldQuaternion(new Quaternion()).invert());
    hinges.push((hold,take)=>{
      b.quaternion.copy(home);b.rotateOnAxis(local,grip*hold+pick*take);
    });
  }
  for(const digit of ['Index','Middle','Ring','Pinky']){
    const fold=kit==='suit'?(digit==='Pinky'?.21:digit==='Ring'?.58:1):1;
    curl(joint(digit+'1'),hinge,.96,.51*fold);
    curl(joint(digit+'2'),hinge,.52,.45*fold);
    curl(joint(digit+'3'),hinge,.17,.29*fold);
  }
  curl(joint('Thumb1'),thumb,kit==='coat'?.89:.61,.85);
  curl(joint('Thumb2'),hinge,.13,.21);
  const dir=new Vector3(),normal=new Vector3(),rest=new Vector3(),roll=new Quaternion(),cross=new Vector3();
  const p=new Vector3(),f=new Vector3(),n=new Vector3();
  let held=0,curled=0;
  return (h,a,page,bundle,take,spread,gaze,lateral)=>{
    const wave=side*a.fold<0?a.greet:0;
    const release=cue(wave,0,.35),grip=spread*(1-release),pick=take*(1-spread);
    if(pick>0){
      const across=lateral?.145*(1-cue(a.lift,.35,.746)):0;
      p.set(bundle.x+side*(.088-across),bundle.y+rise,bundle.z+front);
      f.set(0,-.4,1).normalize();
      p.addScaledVector(f,-reach);
      for(let i=0;i<3;i++){
        h[i]=mix(h[i],p.getComponent(i),take);
        h[3+i]=mix(h[3+i],f.getComponent(i),take);
      }
    }
    if(grip>0){
      const corner=end*(1-cue(a.read,0,.32));
      // At 51 mm below centre, the printed outer edge bends 36 mm back.
      // Hook four fingers around that edge, leaving the thumb behind it.
      const edge=.5*page.geometry.parameters.width*page.scale.x;
      p.set(side*(edge+margin+corner),-.051*page.scale.y,-.036*page.scale.z+depth);
      f.set(side*.346,.287,1).normalize().applyQuaternion(page.quaternion);
      p.applyQuaternion(page.quaternion).add(page.position).addScaledVector(f,-reach);
      for(let i=0;i<3;i++){
        h[i]=mix(h[i],p.getComponent(i),grip);
        h[3+i]=mix(h[3+i],f.getComponent(i),grip);
      }
    }
    const approach=4*take*(1-take),swing=4*spread*(1-spread);
    h[1]+=.031*approach+mix(.063,.076,take)*swing;
    h[2]+=.022*approach+.036*take*swing;
    h[0]+=side*mix(.034,.031,take)*swing;
    dir.set(h[3],h[4],h[5]).normalize();
    rest.copy(inward).applyQuaternion(roll.setFromUnitVectors(palm,dir));
    normal.copy(rest);
    if(pick>0)normal.lerp(n.set(0,-1,-.4).normalize(),take);
    if(spread>0){
      n.set(-side,0,.346).normalize().applyQuaternion(page.quaternion);
      normal.lerp(n,spread);
    }
    if(wave>0)normal.lerp(n.set(Math.sin(gaze),-.08,Math.cos(gaze)),cue(wave,.28,.95));
    h[6]=Math.atan2(cross.crossVectors(rest,normal).dot(dir),rest.dot(normal));
    if(grip!==held||pick!==curled){
      for(const bend of hinges)bend(grip,pick);
      held=grip;curled=pick;
    }
  };
}

// A shin can contribute nearly half of a heel vertex on the source
// models. Keep each outsole rigid, then fade back to the original ankle
// weights through the shoe upper. Fit the lower support line at the
// heel and forefoot in bind space so neither end floats on a flat tread.
function fitSoles(mesh,height){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const bones=mesh.skeleton.bones;
  const names=bones.map(b=>b.name.replace(/^mixamorig:?/i,''));
  return ['Right','Left'].map(label=>{
    const leg=names.indexOf(label+'Leg'),foot=names.indexOf(label+'Foot');
    const ankle=bones[foot].getWorldPosition(new Vector3()),sole=[];
    for(let i=0;i<position.count;i++){
      const y=position.getY(i)*height;
      if(y>.075||position.getX(i)*ankle.x<0)continue;
      let shin=-1,shoe=-1;
      for(let k=0;k<4;k++){
        const id=skinIndex.getComponent(i,k);
        if(id===leg)shin=k;
        if(id===foot)shoe=k;
      }
      if(shin>=0&&shoe>=0){
        const old=skinWeight.getComponent(i,shin);
        const extra=old*(1-cue(y,.023,.075));
        skinWeight.setComponent(i,shin,old-extra);
        skinWeight.setComponent(i,shoe,skinWeight.getComponent(i,shoe)+extra);
      }
      if(y<.023)sole.push([y,position.getZ(i)*height-ankle.z]);
    }
    if(!sole.length)return {tilt:0,drop:0};
    // Bisect the angle until the lowest support switches from heel to toe.
    // The offset rotates the sole about its existing ankle joint.
    let lo=-.18,hi=.18,slope=0,base=0;
    for(let k=0;k<22;k++){
      slope=(lo+hi)*.5;base=Infinity;
      let toe=false;
      for(const [y,z] of sole)if(y-z*slope<base){base=y-z*slope;toe=z>0;}
      if(toe)hi=slope;else lo=slope;
    }
    const tilt=Math.atan(slope);
    return {tilt,drop:ankle.y+(base-ankle.y)*Math.cos(tilt)};
  });
}

// The back panel on the long coat is weighted to both thighs. As they
// bend, compress the hanging fabric under the seat. Never edit the GLB
// shared with walking pedestrians. Once seated the panel stays still.
function coatTail(geometry,h){
  const p=geometry.attributes.position,tail=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)*h,z=p.getZ(i)*h;
    const k=cue(y,.53,.605)*(1-cue(y,.695,.945))*(1-cue(z,-.163,-.052));
    if(k)tail.push([i,p.getY(i),p.getZ(i),k/h]);
  }
  let last=0;
  return sit=>{
    if(last===sit)return;
    last=sit;
    for(const [i,y,z,k] of tail){p.setY(i,y+.08*k*sit);p.setZ(i,z+.099*k*sit);}
    p.needsUpdate=true;
  };
}

// Open the knees before leaning forward. If the roll landed beyond a
// shoe, take it from the outside instead. The other palm steadies the
// body above the opposite knee until it can catch the end of the roll.
function settle(t,a,walk,lateral,kit){
  const {end,pick}=walk,{lift,seat}=a,tuck=a.walk.pickUp;
  const coat=kit==='coat',suit=kit==='suit';
  const settling=cue(t,end-.09,end+.32)*(1-cue(t,end+.62,pick-.06));
  const support=coat?.066-.041*tuck+.036*settling:suit?.021+.012*settling+.007*tuck:0;
  if(lateral)a.turn+=Math.sign(lateral)*(coat?.314:.302)*tuck;
  a.walk.pelvis[1]+=support*a.sit;
  if((suit||coat)&&a.sit){
    a.tilt+=(coat?(lateral?.073:.108):.038)*tuck;
  }
  const clear=cue(t,end-.82,end-.51)*(1-cue(t,end+.04,end+.39));
  a.right[0]-=.108*clear;a.left[0]+=.108*clear;
  const open=cue(t,end-.29,end+.15)*(1-cue(lift,.41,.87));
  if(open>0){
    const reach=cue(t,end+.05,pick-.55)*(1-cue(lift,.49,.79));
    const around=cue(t,end-.31,end-.03)*(1-cue(t,end+.23,end+.54));
    const brace=(lateral?.792:coat?.72:suit?.729:.71)+.097*(1-cue(t,pick-.57,pick-.285));
    a.walk.poles=[a.right,a.left].map((h,j)=>{
      const d=j?1:-1,active=walk.hand===j;
      const knee=mix(.15,!lateral?.719:active?-.21:.378,open);
      const guide=active?(lateral?[1.3,.33,.26]:[-1.09,-.48,-.072]):coat?[.46,1,.35]:[.91,.87,-1.18];
      const elbow=[d*mix(j?.7:.61,guide[0],reach),mix(-.61,guide[1],reach),mix(-.84,guide[2],reach)];
      h[0]=mix(h[0]+d*.095*around,d*(active?(lateral?.37:.066):(lateral?.26:.333)),reach);
      h[1]=mix(h[1]+.063*around,active?.74:brace,reach);
      if(active)h[1]+=.46*reach*(1-reach)*(1-lift);
      h[2]=mix(h[2],seat+(active?.488:suit?.381:.409),reach);
      h[3]=mix(h[3],active?0:d*.055,reach);
      h[4]=mix(h[4],active?-.78:-.24,reach);
      h[5]=mix(h[5],.851,reach);
      return {knee,elbow};
    });
  }
  return support*cue(lift,.6,.99);
}

// The hands and the moving paper share one coordinate system. Only
// the hand that waves leaves the fore-edge after the sheet has opened.
export function readerMotion(body,page,roll,walk,lateral,kit){
  body.rig.updateMatrixWorld(true);
  const right=bindHand(body.rig,-1,kit),left=bindHand(body.rig,1,kit);
  const mesh=body.rig.getObjectByProperty('isSkinnedMesh',true);
  // Only the visitor owns the corrected skin. The walking crowd keeps
  // the original geometry and the same textures.
  mesh.geometry=mesh.geometry.clone();
  const shoes=fitSoles(mesh,body.height);
  const tail=kit==='coat'?coatTail(mesh.geometry,body.height):null;
  function update(t,a,gaze){
    tail?.(a.sit);
    a.walk.feet=a.walk.feet.map(([x,y,z,angle],j)=>[x,y-shoes[j].drop,z,angle+shoes[j].tilt]);
    const {read,lift,seat,greet,fold}=a;
    const offset=settle(t,a,walk,lateral,kit);
    a.right[1]+=offset;a.left[1]+=offset;
    const b=roll.position;
    b.set(lateral*(1-cue(lift,.35,.746)),.22+.739*lift+offset,
      seat+mix(.456,.384,lift)+.132*Math.sin(lift*Math.PI));
    roll.rotation.set(.52+lift*1.36,0,0);
    roll.scale.y=roll.scale.z=1-read*.86;
    roll.visible=read<.67;
    page.visible=read>.031;
    page.scale.set(.592+.408*read,.063+.937*read,.06+.94*read);
    page.position.set(.018*fold,mix(b.y,.997+offset+.007*Math.sin(1.64*t)-.052*greet,read),
      mix(b.z,seat+.411-.021*greet,read));
    page.rotation.set(.251+.112*greet,.121*gaze*read,.073*fold);
    if(t>walk.pick-.46){
      const take=cue(t,walk.pick-.46,walk.pick-.038);
      const hand=cue(lift,.663,.961),free=cue(lift,.45,.716);
      right(a.right,a,page,b,walk.hand===0?take:0,walk.hand===0?hand:free,gaze,lateral);
      left(a.left,a,page,b,walk.hand===1?take:0,walk.hand===1?hand:free,gaze,lateral);
    }
    body.pose(t,a);
  }
  return {update,dispose(){mesh.geometry.dispose();}};
}
