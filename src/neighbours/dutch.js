import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Mesh,Vector3} from 'three';
import {ink,white,shade,properties,suncloth,tau,smooth} from './props.js';
import {REPLY_AFTER} from '../cycle/bell.js';

export const beat=.412;
const points=48,thick=6;
const green=0x19b799,melon=0xff4826,cream=0xffe8a0;
const clamp=x=>Math.max(0,Math.min(1,x));
const sceneTime=3.46;

// At each beat a different rope passes under the jumper. The loops turn
// in opposite directions, with their centres a pair of hand spans apart.
// Shift the ankle apex into the middle of that gap, not the handle cycle.
export function pattern(clock,start=-100,encore=false){
  const phase=clock/beat,step=Math.round(phase),t=(phase-step)*beat;
  const first=Math.ceil((start+.528)/beat);
  const age=clock-start,j=step-first;
  const trick=age>=0&&age<sceneTime&&j===0;
  const spin=encore&&age>=0&&age<sceneTime&&j===4;
  const turning=encore&&j===3&&age>0&&age<sceneTime;
  const ct=Math.cos(Math.PI*(phase+.056)),sn=Math.sin(Math.PI*(phase+.056));
  const airtime=spin?.361:trick?.35:.307;
  const travel=t/airtime+.5,flight=clamp(travel);
  const arc=4*flight*(1-flight),lift=4.905*airtime**2*.25*arc;
  const tuck=arc**2*(trick?.212:spin?.117:.057);
  const land=clamp((Math.abs(t)-airtime*.5)/(beat*.5-airtime*.5));
  const stance=.038+.04*smooth(land);
  const stage=age<0||age>=sceneTime?'ready':
    encore?j<4?'again':'turn':age<REPLY_AFTER?'signal':age<1.89?'cue':'bow';
  return {ct,sn,step,t,flight,arc,lift,tuck,stance,stage,spin,trick,turning,
    shot:age>.44&&j===0&&t>-.047,sign:step%2?1:-1};
}

// A bowed rope between the measured grip tips. The same profile is used
// for skin/rope clearance tests and for the low-poly round braid.
export function loopPoint(out,a,b,m,k,u){
  const t=u*2-1;
  const bend=1.036*(1-t*t)*(1+.127*t*t);
  out.lerpVectors(a,b,u);
  out.y=Math.max(.009,out.y-k*m.ct*bend);
  out.z-=m.sn*bend;
  return out;
}
function braid(parent,k){
  const g=new BufferGeometry(),n=(points+1)*thick;
  const vector=(name,dynamic=false)=>{
    const a=new BufferAttribute(new Float32Array(n*3),3);
    if(dynamic)a.setUsage(DynamicDrawUsage);
    g.setAttribute(name,a);
    return a;
  };
  const pos=vector('position',true),normal=vector('normal',true);
  const colours=vector('shade'),fx=new BufferAttribute(new Float32Array(n*2),2);
  g.setAttribute('fx',fx);
  const idx=[],uv=[],line=[];
  for(let i=0;i<thick;i++)uv.push([Math.cos(tau*i/thick),Math.sin(tau*i/thick)]);
  for(let i=0;i<=points;i++){
    line.push(new Vector3());
    const pigment=i%6===1?cream:k>0?melon:green;
    for(let j=0;j<thick;j++){
      const off=i*thick+j,other=i*thick+(j+1)%thick;
      colours.setXYZ(off,(pigment>>16)/255,((pigment>>8)&255)/255,(pigment&255)/255);
      fx.setXY(off,.28,.14);
      if(i!==points)idx.push(off,other,off+thick,other,other+thick,off+thick);
    }
  }
  g.setIndex(idx);
  const rope=new Mesh(g,suncloth);
  rope.frustumCulled=false;rope.name='Double Dutch • '+(k>0?'coral':'jade');
  parent.add(rope);
  const tangent=new Vector3(),y=new Vector3(),z=new Vector3();
  return (a,b,m)=>{
    for(let i=0;i<=points;i++)loopPoint(line[i],a,b,m,k,i/points);
    for(let i=0;i<=points;i++){
      const p=line[i];
      tangent.subVectors(line[Math.min(i+1,points)],line[Math.max(0,i-1)]).normalize();
      // Local X always progresses from left to right.
      y.set(-tangent.y,tangent.x,0).normalize();
      z.crossVectors(tangent,y);
      for(let j=0;j<thick;j++){
        const off=i*thick+j,[u,v]=uv[j],r=.0143;
        const xx=u*y.x+v*z.x,yy=u*y.y+v*z.y,zz=u*y.z+v*z.z;
        pos.setXYZ(off,p.x+r*xx,p.y+r*yy,p.z+r*zz);
        normal.setXYZ(off,xx,yy,zz);
      }
    }
    pos.needsUpdate=normal.needsUpdate=true;
    return line;
  };
}

function turner(root,p,s){
  const prop=properties(root,'Jump rope grip');
  const grip=k=>prop(b=>{
    b.tube(-.093,0,0,.145,0,0,.019,ink,0,.13);
    b.tube(-.108,0,0,-.083,0,0,.024,white);
    b.tube(.124,0,0,.152,0,0,.023,k>0?melon:green,.13,.29);
  });
  const grips=[grip(-s),grip(s)],tips=[new Vector3(),new Vector3()];
  for(const g of grips)g.rotation.y=s>0?Math.PI:0;
  shade(root,p.x,p.z,.45,.287);
  return (clock,m,gaze)=>{
    // A player's right hand faces the other player's left.
    const hand=q=>[q*.202-s*.114*m.sn,1.207-q*s*.114*m.ct,.304,q,-.133,.26];
    p.pose(clock,{right:hand(-1),left:hand(1),turn:-s*.061*m.sn,
      nod:.13-.068*m.arc,gaze:s*.18*gaze,tilt:.067,
      bend:.035+.011*(1-m.arc),lean:.032*s*m.sn});
    for(let j=0;j<2;j++){
      const h=p.hands[j];
      grips[j].position.copy(h);grips[j].position.y-=.04;
      const which=(j===0?-1:1)*s>0?1:0;
      tips[which].copy(grips[j].position);tips[which].x-=s*.151;
    }
    return tips;
  };
}

function dance(p,t,m,gaze){
  const {arc,flight,sign,spin,trick,turning,stance,lift,tuck}=m;
  p.base.rotation.y=spin?tau*smooth(flight):0;
  const side=(trick||spin?0:.033)*arc*sign;
  const shoe=s=>{
    const high=trick||spin||sign===s;
    return [s*(.146+arc*(spin?-.057:trick?.045:0)),lift+(high?tuck:.038*arc),
      -.015+arc*(trick?.174:spin?.014:sign*s*.05),arc*(trick?-.137:.023)];
  };
  const open=(trick?.136:turning?.127:spin?-.1:0)*arc;
  const fingers=s=>[side+s*(.335+open),1.083+lift+
    (trick?.247:spin?.137:.098*s*sign)*arc,.283+arc*(spin?.058:0),-.27*s,.35,.64];
  p.pose(t,{turn:sign*.138*arc,lean:.108*arc*sign,tilt:.035+stance+.16*trick*arc,
    nod:-.1+.036*arc,gaze:gaze*(spin?0:.54),right:fingers(-1),left:fingers(1),
    walk:{pelvis:[side,p.body.hipHeight+lift-stance,.015+trick*.083*arc],
      feet:[shoe(-1),shoe(1)]}});
}

function show(root,site,[centre,left,right]){
  const a=turner(root,left,-1),b=turner(root,right,1);
  const strings=[braid(root,-1),braid(root,1)];
  const mark=shade(root,0,0,.41,.243);
  const shoes=[-1,1].map(s=>shade(root,.147*s,.036,.096,.181));
  const spool=properties(root,'Spare rope and bottle');
  spool(b=>{
    for(let i=0;i<23;i++){
      const a=i*tau/23,c=a+tau/23;
      b.tube(.198*Math.cos(a)-2.34,.016,-.66+.13*Math.sin(a),
        .198*Math.cos(c)-2.34,.016,-.66+.13*Math.sin(c),.014,i%6?melon:cream);
    }
    b.tube(-2.64,.002,-.61,-2.64,.252,-.61,.058,green,.06,.36,12);
    b.tube(-2.64,.247,-.61,-2.64,.295,-.61,.041,white);
    b.tube(-2.64,.16,-.61,-2.64,.186,-.61,.059,white);
  });
  shade(root,-2.51,-.63,.399,.199);
  let previous,last=-1;
  return ({t,age,encore,gaze,sound})=>{
    const m=pattern(t,age<0?-100:t-age,encore);
    const l=a(t,m,gaze),r=b(t,m,gaze);
    dance(centre,t,m,gaze);
    mark.scale.set(.408+.19*m.arc,.241+.112*m.arc,1);
    for(let i=0;i<2;i++){
      const shoe=shoes[i],at=centre.feet[i];
      const d=clamp(1-3.8*(at.y-centre.body.ankles[i]));
      shoe.position.x=at.x;shoe.position.z=at.z+.052;
      shoe.scale.set(d*.096,d*.181,1);
      shoe.visible=d>.06;
      strings[i](l[i],r[i],m);
    }
    const slap=Math.floor(t/beat+.056),step=Math.floor(t/beat-.395);
    if(previous&&slap!==previous.slap)sound('skip',m.trick||m.spin?.91:.48);
    if(previous&&step!==previous.step)sound('landing',m.trick||m.spin?.97:.41);
    previous={slap,step};
    if(m.stage==='turn'&&last!==m.stage)sound('reply',.55);
    last=m.stage;
    return {stage:m.stage,shot:m.shot,phase:m.t,apex:m.lift,
      spin:m.spin,trick:m.trick,tips:[l,r]};
  };
}

export const dutch={
  duration:sceneTime,width:5.93,centre:1.15,height:2.49,show,
  roles:[['jogger',1.69,0,0,0,2,.389,{grip:.39}],
    ['hoodie',1.765,-2.43,0,Math.PI/2,1,.347,{grip:1}],
    ['jogger',1.794,2.43,0,-Math.PI/2,4,.347,{grip:1,track:true}]],
  space:[[-2.51,-.64,.269,.32],[-1.27,0,.74,2.16],[1.27,0,.74,2.16],
    [0,.818,.58,2.25],[0,-.818,.58,2.25]]
};
