// One passing messenger for the free ride. The park has its own controls
// and course logic. They borrow the same skeleton and bicycle, never at
// the same time. Keep the rider in the world through a dismount on foot.
import {AXLE,RADIUS} from './motion.js';
import {BELL_TIME} from './bell.js';
import {fitsCarrier,paperLine,roomToPass} from './paper-route.js';
import {deliveryKit} from './newsbag.js';

const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const tau=Math.PI*2;

export function streetCarrier(ctx,borrow,press,prepare=deliveryKit){
  const {player,cycle,nav,peds,audio}=ctx;
  const field=player.colliders?.contacts,owner={visible:true};
  let line,model,kit,at=0,shape=null,started=false,time=0;
  let last=null,wait=0,first=false,age=5,seen=false;
  const body={pos:null,yaw:0};
  const traffic={x:0,y:0,z:0,v:0,h:0};
  const rig={};
  function stop(){
    if(!line)return;
    if(shape)field.remove(shape);
    shape=null;line=null;model.hide();kit.hide();
    wait=cycle.distance+97;
  }
  function reset(){
    stop();last=null;first=false;
    wait=cycle.distance+30;
  }
  function safe(q,y){
    if(!roomToPass(q,player))return false;
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    for(const a of peds?.people||[]){
      if(Math.abs((a.y||0)-y)>1.35)continue;
      const x=a.x-q.x,z=a.z-q.z;
      if(Math.abs(x*c+z*s)<.74&&Math.abs(x*s-z*c)<1.38)return false;
    }
    return !cycle.obstacle(q.x,q.z,y,q.yaw,rig.lean||0);
  }
  function present(dt=0){
    const {x,z,yaw}=body.pos;
    body.yaw=yaw;
    if(!shape)shape=field.box('paper carrier',x,rig.height,z,.71,1.84,1.88,-yaw,owner);
    else{
      shape.y0=rig.height;shape.y1=rig.height+1.84;
      shape.c=Math.cos(yaw);shape.s=-Math.sin(yaw);
      if(shape.x!==x||shape.z!==z)field.moveShape(shape,x,z);
    }
    Object.assign(traffic,{x,y:rig.height,z,h:yaw,v:rig.speed});
    model.pose(rig,body,cycle.wet??0);
    kit.show();
    owner.visible=false;
    try{kit.update?.(rig,body,dt);}finally{owner.visible=true;}
  }
  function tryStart(){
    const near=nav.streets?.snap(player.pos,{r:4.6,ground:true,filter:(_,__,r)=>fitsCarrier(r)});
    if(!near||last===near.road)return;
    const route=paperLine(near.road,player.pos,player.yaw);
    if(!route)return;
    // All later meetings begin in the distance. The opening is staged
    // before play starts, while the slot and traffic pool are still empty.
    const distances=first?[9.65,11.3,12.25]:[58,64,72];
    for(const distance of distances){
      if(route.length-route.at-distance<(first?45:60))break;
      const s=route.at+distance,q=route.sample(s),y=cycle.ground(q.x,q.z,0);
      if(Math.abs(y)>.12||!safe(q,y))continue;
      let free=true;
      for(const d of [-2,2,4,6,8,10]){
        const p=route.sample(s+d);
        if(!safe(p,y)){free=false;break;}
      }
      if(!free)continue;
      model=borrow();
      if(!model?.rider)return;
      kit??=prepare(model,press,ctx);
      model.root.name='West Side • morning paper route';
      at=s;last=near.road;line=route;age=6;time=0;started=!first;seen=false;
      body.pos=q;
      Object.assign(rig,{speed:started?4:0,height:y,phase:.55,roll:0,frontRoll:0,
        slope:0,steer:0,lean:0,rolling:started,brake:false,first:false,parked:started?0:1,
        distance:0,impact:0,ring:0,nod:0,glance:0,greet:0});
      present();return;
    }
  }
  function reply(){
    if(!line||age<2.76||!player.cycling)return false;
    const {x,z,yaw}=body.pos,X=player.pos.x-x,Z=player.pos.z-z;
    if(Math.hypot(X,Z)>18.5||X*Math.sin(yaw)-Z*Math.cos(yaw)>5)return false;
    age=0;seen=true;return true;
  }
  function step(dt){
    const p=body.pos,dx=player.pos.x-p.x,dz=player.pos.z-p.z;
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const side=dx*c+dz*s,ahead=dx*s-dz*c;
    if(!started&&(cycle.speed>1||!player.cycling))started=true;
    // A quiet nod to a bike overtaking on the left. A bell earns a reply
    // with the free hand, unless it is needed to brake or avoid something.
    if(!seen&&started&&ahead>-7&&ahead<1&&Math.abs(side)<4){age=.4;seen=true;}
    const signal=age<.313&&age+dt>=.313;
    age+=dt;time+=dt;
    if(signal){rig.ring=BELL_TIME;audio?.streetSound?.('reply',.72);}
    rig.ring=Math.max(0,rig.ring-dt);
    const look=ease((age-.13)/.35)*ease((1.87-age)/.64);
    rig.glance+=(look*(side>0?-1.07:1.07)-rig.glance)*(1-Math.exp(-9*dt));
    rig.nod=.16*ease((age-.46)/.21)*ease((1.05-age)/.35);
    const bend=turn(line.sample(at+3.4).yaw-p.yaw);
    let pace=started?Math.min(4.51+.38*Math.sin(.99*time)+.29*Math.sin(at*.148),
      Math.sqrt(7*Math.max(0,line.length-at)),5.6-3.3*ease(Math.abs(bend)/.49)):0;
    // Resolve the wheel tracks at short intervals. Hide only the live
    // contact from its own clearance and floor queries.
    let travel=0;
    owner.visible=false;
    try{
      if(pace>0){
        const horizon=.22+rig.speed*.26+rig.speed*rig.speed/8.4;
        for(let d=.19;d<horizon+.5;d+=.51){
          const q=line.sample(at+d);
          if(!safe(q,rig.height)){
            pace=Math.min(pace,Math.sqrt(7*Math.max(0,d-.51)));break;
          }
        }
      }
      const old=rig.speed;
      rig.speed+=clamp(pace-old,-5.73*dt,2.51*dt);
      rig.brake=old-rig.speed>.49*dt;
      const advance=Math.min(line.length-at,(old+rig.speed)*.5*dt);
      if(advance>.000001){
        const n=Math.ceil(advance/.147),d=advance/n;
        for(let i=0;i<n;i++){
          const q=line.sample(at+d),S=Math.sin(q.yaw),C=Math.cos(q.yaw);
          const f=cycle.ground(q.x+S*AXLE,q.z-C*AXLE,rig.height);
          const b=cycle.ground(q.x-S*AXLE,q.z+C*AXLE,rig.height);
          const y=(f+b)*.5;
          if(Math.abs(y-rig.height)>.15||Math.abs(y)>.21||!safe(q,y)){
            rig.brake=true;rig.speed=0;break;
          }
          travel+=Math.hypot(q.x-body.pos.x,q.z-body.pos.z);
          at+=d;body.pos=q;rig.height=y;rig.slope=Math.atan2(f-b,2*AXLE);
        }
      }
    }finally{owner.visible=true;}
    rig.steer+=(clamp(bend*.415,-.35,.35)-rig.steer)*ease(dt*16);
    rig.lean+=(clamp(rig.speed*bend*.123,-.25,.25)-rig.lean)*ease(dt*13);
    rig.distance+=travel;
    rig.roll=(rig.roll-travel/RADIUS)%tau;
    rig.frontRoll=(rig.frontRoll-travel/(RADIUS*Math.cos(rig.steer)))%tau;
    rig.rolling=travel>.00001&&!rig.brake;
    if(rig.rolling)rig.phase=(rig.phase-travel/(RADIUS*(2.13+.145*rig.speed)))%tau;
    rig.parked+=((rig.speed<.21?1:0)-rig.parked)*(1-Math.exp(-dt*8));
    const wave=side<-.94&&Math.abs(bend)<.074&&!rig.brake&&ahead<2?
      ease((age-.43)/.32)*ease((1.62-age)/.41):0;
    rig.greet+=(wave-rig.greet)*(1-Math.exp(-dt*16));
    rig.salute=age;
    present(dt);
  }
  function update(dt,active,trial){
    if(trial||player.mode!=='walk'||ctx.rooms?.inside){stop();return;}
    if(!active||!dt||!field)return;
    if(!line){
      if(!player.cycling||cycle.distance<wait||player.pos.y>2.1)return;
      if(!first&&(cycle.speed<2||player.thirdPerson&&Math.abs(cycle.orbit)>1.16))return;
      wait=cycle.distance+18;tryStart();first=false;
      return;
    }
    if(Math.hypot(player.pos.x-shape.x,player.pos.z-shape.z)>75||player.pos.y>7){
      stop();return;
    }
    step(Math.min(dt,.1));
  }
  return {update,reply,stop,reset,opening(){first=true;wait=cycle.distance;},
    get post(){return kit;},get road(){return line?.name;},get mover(){return shape&&traffic;},
    get body(){return shape;},get motion(){return rig;},get rig(){return model;}};
}
