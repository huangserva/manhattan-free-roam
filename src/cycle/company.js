import {buildCycle} from './bicycle.js';
import {RADIUS,AXLE} from './motion.js';
import {BELL_TIME} from './bell.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

// A separate line within the park's car-free carriageway. Average a
// wheelbase or two of road on either side of the front axle for the fork.
export function parkLine(plan){
  const parts=[];
  let length=0;
  for(const leg of plan.legs){
    const a=leg.pts;
    for(let i=0;i+3<a.length;i+=2){
      const x=a[i],z=a[i+1],dx=a[i+2]-x,dz=a[i+3]-z;
      const span=Math.hypot(dx,dz);
      if(span<.01)continue;
      parts.push({x,z,u:dx/span,v:dz/span,at:length,span});
      length+=span;
    }
  }
  if(length<30)return null;
  function lower(s){
    let lo=0,hi=parts.length;
    while(lo+1<hi){
      const m=(lo+hi)>>1;
      if(parts[m].at<=s)lo=m;else hi=m;
    }
    return lo;
  }
  function base(s){
    const p=parts[lower(s)];
    const d=clamp(s-p.at,0,p.span);
    return {x:p.x+p.u*d,z:p.z+p.v*d};
  }
  function sample(s){
    const a=base(s-1.55),b=base(s+1.55),p=base(s);
    const yaw=Math.atan2(b.x-a.x,a.z-b.z);
    const x=p.x*.6+(a.x+b.x)*.2-1.38*Math.cos(yaw);
    const z=p.z*.6+(a.z+b.z)*.2-1.38*Math.sin(yaw);
    return {x,z,yaw};
  }
  function near(pos,s){
    let best=Infinity,at=s;
    const last=lower(s+46);
    for(let i=lower(s-48);i<=last;i++){
      const p=parts[i],X=pos.x-p.x,Z=pos.z-p.z;
      const v=clamp(p.u*X+p.v*Z,0,p.span);
      const d=(X-p.u*v)**2+(Z-p.v*v)**2;
      if(d<best){best=d;at=p.at+v;}
    }
    return {at,offset:Math.sqrt(best)};
  }
  return {length,sample,near};
}

// This guest is part of the relaxed park ride only. No change to solo
// times, player steering, checkpoint progression or recorded controls.
export function parkRider(ctx,makeRig=buildCycle){
  const {player,cycle,scene,people,audio,peds}=ctx;
  const field=player.colliders?.contacts,owner={visible:true};
  let line,model,run,body,at=0,shape=null,alone=false;
  let together=0,joined=false,didRide=false,age=9,arrival=0,previous=0;
  const rig={
    speed:0,height:0,phase:.36,roll:0,frontRoll:0,slope:0,steer:0,lean:0,
    rolling:false,brake:false,first:false,parked:1,distance:0,impact:0,ring:0,nod:0,glance:0
  };
  function stop(){
    if(shape){field.remove(shape);shape=null;}
    if(run)run.partner=null;
    run=null;line=null;alone=false;model?.hide();
  }
  function leave(){
    if(shape){field.remove(shape);shape=null;}
    if(run)run.partner=null;
    alone=true;model?.hide();
  }
  function safe(p,feet){
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    const {x,z}=p,X=player.pos.x-x,Z=player.pos.z-z;
    if(Math.abs(X*cs+Z*sn)<.872&&Math.abs(X*sn-Z*cs)<2.14)return false;
    for(const m of peds?.people||[]){
      if(Math.abs(m.y-feet)>1.43)continue;
      if(Math.abs((m.x-x)*cs+(m.z-z)*sn)<.69&&Math.abs((m.x-x)*sn-(m.z-z)*cs)<1.26)return false;
    }
    return !cycle.obstacle(x,z,feet,p.yaw);
  }
  function present(){
    const {x,z}=body.pos;
    if(!shape)shape=field.box('park rider',x,rig.height,z,.68,1.81,1.84,-body.yaw,owner);
    else{
      shape.y0=rig.height;shape.y1=rig.height+1.81;
      shape.c=Math.cos(body.yaw);shape.s=-Math.sin(body.yaw);
      field.moveShape(shape,x,z);
    }
    model.pose(rig,body,cycle.wet??cycle.env?.uSnow?.value??0);
  }
  function start(trial){
    stop();run=trial;
    line=parkLine(trial.plan);
    if(!line||!people?.buddy||!field){leave();return;}
    for(const d of [8.4,10.6,13.8,16.4]){
      const p=line.sample(d),height=cycle.ground(p.x,p.z,0);
      if(!safe(p,height))continue;
      model??=makeRig(scene,{rider:people.buddy},null,true);
      if(!model.rider)break;
      model.root.name='Central Park • riding companion';
      body={pos:p,yaw:p.yaw};
      Object.assign(rig,{speed:0,height,phase:.36,roll:0,frontRoll:0,slope:0,steer:0,lean:0,
        rolling:false,brake:false,parked:1,distance:0,ring:0,nod:0,glance:0});
      at=d;age=9;together=0;joined=didRide=false;arrival=0;
      previous=cycle.distance;
      present();run.partner=guest;
      return;
    }
    leave();
  }
  function reply(){
    if(!run||!shape||age<1.66)return false;
    const d=Math.hypot(shape.x-player.pos.x,shape.z-player.pos.z);
    if(d>18)return false;
    age=0;joined=true;
    return true;
  }
  function signal(dt){
    if(age<.307&&age+dt>=.307){
      audio?.streetSound?.('reply',.89);
      rig.ring=BELL_TIME;
    }
    age+=dt;
    rig.ring=Math.max(0,rig.ring-dt);
    rig.glance=-.96*ease((age-.11)/.48)*ease((1.65-age)/.71);
    rig.nod=.176*ease((age-.41)/.236)*ease((1.11-age)/.371);
  }
  function update(dt,trial,active){
    const own=player.cycling&&trial?.coach&&trial.plan.course.id==='park';
    if(!own){if(run)stop();return;}
    if(trial!==run)start(trial);
    if(alone||!active||!dt)return;
    const {at:along,offset}=line.near(player.pos,at);
    if(offset>20||Math.abs(at-along)>42||line.length-at<1.5){leave();return;}
    signal(dt);
    const travel=Math.max(0,cycle.distance-previous);previous=cycle.distance;
    if(cycle.speed>1.14)didRide=true;
    const lead=at-along;
    const goal=joined?5.69:8.32;
    const pace=clamp(cycle.speed,0,10.2);
    const next=line.sample(at+Math.min(4.3,1.3+pace*.29));
    const bend=turn(next.yaw-body.yaw);
    const target=didRide?clamp(pace+(goal-lead)*.93,0,10.91-5.68*ease(Math.abs(bend)/.54)):0;
    const last=rig.speed;
    rig.speed+=clamp(target-last,-dt*6.73,dt*3.57);
    const advance=(last+rig.speed)*.5*dt;
    rig.brake=last-rig.speed>dt*.79;
    let moved=0;
    if(advance>.00001){
      // Cap each sweep at 17 cm. Disable only this bike's own body and
      // restore it even if a streamed tile is removed during the check.
      owner.visible=false;
      try{
        const count=Math.ceil(advance/.17),step=advance/count;
        for(let i=0;i<count;i++){
          const p=line.sample(at+step);
          const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
          const f=cycle.ground(p.x+sin*AXLE,p.z-cos*AXLE,rig.height);
          const b=cycle.ground(p.x-sin*AXLE,p.z+cos*AXLE,rig.height);
          const y=(f+b)*.5;
          if(Math.abs(y-rig.height)>.214||!safe(p,y)){
            rig.speed=0;rig.brake=true;break;
          }
          rig.slope=Math.atan2(f-b,2*AXLE);rig.height=y;
          moved+=Math.hypot(p.x-body.pos.x,p.z-body.pos.z);
          at+=step;body.pos=p;body.yaw=p.yaw;
        }
      }finally{owner.visible=true;}
    }
    rig.steer+=(clamp(bend*.52,-.44,.44)-rig.steer)*ease(dt*12);
    rig.lean+=(clamp(bend*rig.speed*.131,-.268,.268)-rig.lean)*ease(dt*11);
    rig.distance+=moved;
    rig.roll-=moved/RADIUS;
    rig.frontRoll-=moved/(RADIUS*Math.cos(rig.steer));
    rig.rolling=moved>.0001&&!rig.brake;
    if(rig.rolling)rig.phase-=moved/(RADIUS*(2.1+rig.speed*.14));
    rig.parked+=((rig.speed<.25?1:0)-rig.parked)*(1-Math.exp(-dt*8));
    if(joined&&lead<17&&lead>-7&&offset<4.25&&together<200){
      together=Math.min(200,together+Math.min(travel,moved*1.24));
      if(together===200){arrival=4.6;audio?.streetSound?.('reply',.84);}
    }
    arrival=Math.max(0,arrival-dt);
    present();
  }
  const guest={update,reply,stop,get body(){return shape;},get rig(){return model;},
    get motion(){return rig;},get joined(){return joined;},get metres(){return Math.floor(together);},
    get arrived(){return arrival>0;}};
  return guest;
}
