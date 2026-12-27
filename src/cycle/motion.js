// The player remains on the same walkable world. A signed distance moves the
// rear wheel; steer about the rear contact patch, not the head or camera.
import {AXLE,RIDER_SAMPLES,walkingGap,rearGap,queueSpeed} from './clearance.js';
import {BELL_TIME} from './bell.js';

const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const wrap = a => a - Math.round(a / (2*Math.PI)) * (2*Math.PI);
const damp = (v,target,k,dt) => v + (target-v)*(1-Math.exp(-k*dt));
const EYE=1.7, STEP=.19;
export {AXLE};
export const RADIUS=.343, CRANK=.164, CHAIN_Z=.115, CHAIN_Y=.304;
export const LENGTH=2*AXLE;

// In metres, about the midpoint of the axles. The eye is just behind the
// saddle nose. A level sightline leaves both the upper storeys and the bell
// in frame. Do not alter the optical zoom used by portraits and deliveries.
export const STREET_PITCH=.069;
const EYE_BEHIND=.254;
const HEIGHT=1.381;

export function saddle(state,dt,reduced){
  const effort=state.rolling&&!state.brake?clamp(state.speed*.37,0,1):0;
  const load=state.brake?clamp(Math.abs(state.speed)*.21,0,1):0;
  const w=state.pump=damp(state.pump||0,reduced?0:effort,9,dt);
  const dip=state.plant=damp(state.plant||0,reduced?0:load,load?10:6,dt);
  const pedal=reduced?0:w,brake=reduced?0:dip;
  const a=state.phase;
  const turn=clamp(Math.abs(state.steer)/.58,0,1);
  // Transfer weight from left to right with the crank. The horizon itself
  // never bounces. Settle a little over the stem under braking.
  const side=.009*pedal*Math.sin(a);
  const weight=.005*pedal*Math.sin(2*a);
  const seat=EYE_BEHIND-.019*brake-.006*pedal+.052*turn;
  const y=HEIGHT-.021*brake+weight-.105*state.impact-.048*turn;
  const lean=state.lean;
  // Stay on the wheel chord on sloping bridge approaches. Roll with a
  // fraction of the rider's bank, never the full steering sweep.
  const rise=Math.sin(state.slope),run=Math.cos(state.slope);
  const back=clamp(seat*run+y*rise,.06,.467);
  const h=y*run-EYE-seat*rise-.848*(1-Math.cos(lean));
  const shift=.84*Math.sin(lean)+side;
  return {back,h,shift};
}

export class Cycle {
  constructor(player, {peds, audio, env, rig}={}) {
    this.player=player;
    this.audio=audio;
    this.peds=peds;
    this.env=env;
    this.rigFactory=rig;
    this.reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.distance=0;
    this.wheels=[{x:0,y:0,z:0},{x:0,y:0,z:0}];
    this.walkers=[];
    this.crossing=[];
    this.reason='';
    this.mounted=false;
    this.speed=0;
    this.roll=0;
    this.frontRoll=0;
    this.phase=.7;
    this.ring=0;
  }

  start() {
    if(this.mounted)return true;
    const p=this.player, {x,y,z}=p.pos, feet=y-EYE;
    if(p.mode!=='walk'||!p.onGround || (feet>1 && !(p.surfaces?.heightAt(x,z,feet,STEP)>0))){
      this.reason='ground';return false;
    }
    this.collect();
    this.reason='';
    if(this.door?.(x,feet,z) || this.inside(x,feet,z)){
      this.reason='door';return false;
    }
    // Turn the bike in place to fit between a shop window and the kerb.
    // Never move a player through furniture just to start riding.
    let heading;
    for(const angle of [0,15,-15,30,-30,45,-45,60,-60,75,-75,90,-90]){
      const h=p.yaw+angle*Math.PI/180;
      const why=this.obstacle(x,z,feet,h);
      if(!why){heading=h;break;}
      if(!this.reason)this.reason=why;
    }
    if(heading===undefined)return false;
    if(!this.rig && this.rigFactory)this.rig=this.rigFactory();
    this.mounted=true;
    this.pump=this.plant=0;
    this.lastX=x;this.lastZ=z;this.height=feet;
    this.previousThird=p.thirdPerson;
    p.thirdPerson=true;
    p.yaw=p.figure.h=this.camH=heading;
    p.pitch=-.19;
    p.vel.set(0,0,0);
    this.held=this.speed=this.steer=this.lean=this.impact=this.slope=this.orbit=this.lookAge=0;
    this.skid=this.wait=0;
    this.glance=0;this.nod=0;
    this.wave=0;this.waveSide=0;this.waveAge=0;
    this.pull=1;this.shoulder=.54;this.parked=1;this.pitch=.185;this.rolling=false;this.brake=false;
    this.reason='';
    this.update(0);
    return true;
  }

  stop(why='') {
    if(!this.mounted)return false;
    this.mounted=false;
    this.cupGrip=null;
    this.rig?.hide();
    const p=this.player;
    p.thirdPerson=this.previousThird;
    p._follow=null;p.hideNear=false;
    p.figure.h=p.yaw;
    p.vel.set(0,0,0);
    p.speed=this.speed=0;
    p.keys.delete('Space'); // releasing a brake must not trigger a jump
    this.reason=why;
    return true;
  }

  bell(){
    if(!this.mounted || this.ring>0)return false;
    this.ring=BELL_TIME;
    this.audio?.bikeBell?.();
    return true;
  }

  look(dx,dy){
    // At the handlebar we can look up to a cornice. Only the chase
    // camera needs the low limit to keep its boom above the pavement.
    const seated=!this.player.thirdPerson||this.rig?.firstOnly;
    const yaw=this.orbit+dx*.0032;
    this.orbit=seated?clamp(yaw,-1.45,1.45):wrap(yaw);
    this.pitch=clamp(this.pitch+dy*.003,seated?-1.08:-.12,1.17);
    this.lookAge=0;
  }

  collect(){
    const p=this.player,{x,y,z}=p.pos;
    // Include cars stopped inside a crossing. nearVehicles reuses its output
    // array for the camera and wheel tests later in this same frame.
    this.turnRoom=Infinity;
    this.crossing.length=0;
    if(p.nearVehicles)for(const car of p.nearVehicles(x,z,y-EYE,18)){
      if((car.de||car.v>1.2) && Math.abs((car.y||0)+EYE-y)<1.56){
        this.crossing.push(car);
        this.turnRoom=Math.min(this.turnRoom,rearGap(car,p.pos,p.yaw));
      }
    }
    this.walkers.length=0;
    for(const list of [p.visitors, this.peds?.people])if(list)for(const a of list){
      if(Math.abs(y-EYE-a.y)<1.5 && (a.x-x)**2+(a.z-z)**2<25)this.walkers.push(a);
    }
  }

  // At a late crossing the car may already be too close to yield. Hold
  // outside its lane until the rear clears. Otherwise both users can
  // stop nose to nose, each waiting for the other to back up.
  approaching(x,z,h){
    const p=this.player;
    if(this.turnRoom<.19&&(x-p.pos.x)*Math.sin(h)>(z-p.pos.z)*Math.cos(h))return true;
    for(const car of this.crossing){
      if(Math.abs(Math.cos(h-car.h))>.73)continue;
      const s=Math.sin(car.h),c=Math.cos(car.h);
      const dx=x-car.x,dz=z-car.z;
      const side=Math.abs(dx*c+dz*s);
      // Before committing, stop the nearest wheel outside traffic's
      // 2.1 m yield strip. Even at rest a car with an active route has
      // to be able to move off as soon as its light changes.
      const half=car.half??p.carTypes[car.type].len*.5;
      // Leave space for the overhang when a long vehicle turns. Keep
      // ordinary crossings open for a rider who entered before a sedan.
      const long=half>3;
      if(side>(long?5.74:2.94) || side<2.25 ||
         side>=Math.abs((p.pos.x-car.x)*c+(p.pos.z-car.z)*s))continue;
      const ahead=dx*s-dz*c;
      const offset=(dx*c+dz*s)*Math.cos(h-car.h)/Math.sin(h-car.h);
      const path=ahead-offset;
      const allowance=Math.min(1.4,Math.abs(offset)*.52+.47);
      if(path>-half-allowance && path<half+(long?.57:.34)*car.v+allowance)return true;
    }
    return false;
  }

  inside(x,y,z){
    return y<2 && this.player.colliders.doors?.some(d=>
      Math.abs(d.x-x)<11 && Math.abs(d.z-z)<11 && d.open(x,z));
  }

  doorAhead(x,y,z){
    return y<2 && this.player.colliders.doors?.some(d=>
      (d.x-x)**2+(d.z-z)**2<.98**2);
  }

  // Reject the full 1.8 m bike rather than a tiny proxy at the rider's hip.
  // Side clearance covers handlebars, shoes and the rider's inside shoulder.
  obstacle(x,z,y,h,lean=0) {
    const p=this.player,w=p.colliders,s=Math.sin(h),c=Math.cos(h);
    const dx=1.1*Math.sin(lean)*c,dz=1.1*Math.sin(lean)*s;
    for(const d of RIDER_SAMPLES){
      const X=x+s*d,Z=z-c*d,tip=Math.abs(d)>.5;
      const top=y+(tip ? .82 : 1.85),r=tip ? .265 : .352;
      const u=tip?Math.sign(d)*.26:0;
      const A=X+s*u,B=Z-c*u;
      if(y<1.68 && (this.water?.(A,B)??w.water?.(A,B)) &&
        !(p.surfaces?.heightAt(A,B,y,STEP)>0))return 'water';
      if(this.door?.(A,y,B)||this.inside(A,y,B))return 'door';
      if(w.hit(X,Z,y+STEP,top,r) ||
        w.contacts?.query(X,Z,y+.001,top,r,0,STEP) ||
        p.walkFurniture?.(X,y,Z))return this.doorAhead(X,y,Z)?'door':'blocked';
      if(p._carTest(X,Z,y+.12,top))return 'car';
    }
    for(const a of this.walkers){
      if(walkingGap(a.x-x,a.z-z,s,c)<0)return 'pedestrian';
    }
    if(Math.abs(lean)>.045 && (w.hit(x+dx,z+dz,y+.69,y+1.85,.30) ||
       w.contacts?.hit(x+dx,z+dz,y+.69,y+1.85,.30) ||
       p._carTest(x+dx,z+dz,y+.69,y+1.85)))return 'blocked';
    return '';
  }

  ground(x,z,feet){
    const p=this.player,w=p.colliders;
    return Math.max(w.floor(x,z,feet,STEP),
      p.surfaces?.heightAt(x,z,feet,STEP,.73)??0,
      w.contacts?.floor(x,z,feet,STEP,.14)??0);
  }

  step(ds,dh) {
    const p=this.player,h=p.yaw+dh*.5,s=Math.sin(h),c=Math.cos(h);
    const side=AXLE*2*Math.sin(dh*.5);
    const x=p.pos.x+ds*s+side*c;
    const z=p.pos.z-ds*c+side*s;
    const old=p.pos.y-EYE,y=this.ground(x,z,old);
    const edge=Math.abs(y-old)>.23;
    const next=p.yaw+dh;
    // A bike cannot drive off a bridge onto an unmodelled water surface.
    // Keep both tyres supported by the deck as the slope changes.
    const fx=Math.sin(next)*AXLE,fz=-Math.cos(next)*AXLE;
    const front=this.ground(x+fx,z+fz,y),back=this.ground(x-fx,z-fz,y);
    const b=p.bounds;
    const leave=(b && (x<b.x0-180 || x>b.x1+180 || z<b.z0-180 || z>b.z1+180));
    let why=leave||edge||Math.abs(front-y)>.24||Math.abs(back-y)>.24
      ? 'blocked' : this.obstacle(x,z,y,next,this.lean);
    // A person may step up to a stopped wheel. Permit backing away only
    // while separation is increasing; do not ignore the rest of the world.
    if(why==='pedestrian' && ds){
      const dx=x-p.pos.x,dz=z-p.pos.z;
      const clear=this.walkers.every(a=>{
        const u=a.x-p.pos.x,v=a.z-p.pos.z;
        if(u*u+v*v>1.4*1.4)return true;
        const gap=walkingGap(u-dx,v-dz,Math.sin(next),Math.cos(next));
        return gap>=0 || gap>walkingGap(u,v,Math.sin(p.yaw),Math.cos(p.yaw));
      });
      if(clear){
        const prev=this.walkers;this.walkers=[];
        why=this.obstacle(x,z,y,next,this.lean);
        this.walkers=prev;
      }
    }
    const yielding=!why && this.approaching(x,z,next);
    if(why || yielding){
      if(this.reason!=='door'||why==='door')this.reason=why||'car';
      this.held=.84;
      if(!yielding){
        this.impact=Math.max(this.impact,Math.min(1,Math.abs(this.speed)/8));
        if(Math.abs(this.speed)>3)this.audio?.bikeBump?.(this.impact);
      }
      this.wait=Math.sign(ds);
      this.speed=0;this.brake=true;
      return false;
    }
    p.pos.set(x,y+EYE,z);
    p.yaw=next;
    this.slope=Math.atan2(front-back,LENGTH);
    // Height along the wheel chord, including at a crest.
    this.height=(front+back)*.5;
    const travel=ds/Math.cos(this.slope);
    this.distance+=Math.abs(travel);
    this.roll=wrap(this.roll-travel*(1-this.skid)/RADIUS);
    this.frontRoll=wrap(this.frontRoll-travel/RADIUS/Math.cos(this.steer));
    if(this.rolling) {
      // Seven-speed hub. Use a shorter ratio when starting, then shift
      // into a taller gear to hold cadence on the long avenues.
      const ratio=clamp(1.23+this.speed*.226,1.33,5.01);
      this.phase=wrap(this.phase-travel/(RADIUS*ratio));
    }
    return true;
  }

  update(dt) {
    const p=this.player,pos=p.pos;
    if(p.mode!=='walk'||(pos.x-this.lastX)**2+(pos.z-this.lastZ)**2>4){
      this.stop();
      return false;
    }
    // A paused postcard or the pause menu must not coast through a crossing.
    if(!p.active && dt>0)return true;
    this.collect();
    this.ring=Math.max(0,this.ring-dt);
    this.held=Math.max(0,this.held-dt);
    if(!this.held)this.reason='';
    let {f,r,boost}=p._axes();
    const hard=p.active&&p.key('Space');
    const wet=clamp(this.wet??this.env?.uSnow?.value??0,0,1);
    // Do not pump the pedals repeatedly against an obstacle. Steering
    // in place and reversing remain available during that stop.
    if(this.wait && this.wait===f && !this.speed){
      const x=pos.x+Math.sin(p.yaw)*f*.13,z=pos.z-Math.cos(p.yaw)*f*.13;
      if(this.approaching(x,z,p.yaw)||this.obstacle(x,z,pos.y-EYE,p.yaw,this.lean)){
        f=0;this.held=.84;
      }else this.wait=0;
    }else this.wait=0;
    this.brake=hard || !!this.wait || f*this.speed<-.01;
    this.rolling=!hard && f>0;
    const stop=f>=0&&!r&&!hard&&this.speed>=0&&this.paperCoach?.(pos,p.yaw);
    const guide=stop||f>0&&!r&&!hard&&this.speed>=0&&this.coach?.(pos,p.yaw,this.speed);
    const free=guide ? guide.pace : boost ? 17.6 : 10.9;
    const limit=f>0&&!hard&&!r ? Math.min(free,queueSpeed(this.crossing,pos,p.yaw,this.turnRoom)) : free;
    const easing=limit<free&&this.speed>limit+.18;
    if(stop&&(stop.hold||!f&&this.speed>stop.pace)){
      this.rolling=false;this.brake=true;
    }else if(!limit&&this.speed<.14&&this.speed>=0){
      this.speed=0;this.wait=1;this.held=.84;this.reason='car';this.brake=true;
    }
    // Fixed small substeps cover low frame rates as well as narrow posts.
    const n=Math.max(1,Math.ceil(dt/.016),Math.ceil((Math.abs(this.speed)+.45)*dt/.117));
    const tick=dt/n;
    const x0=pos.x,z0=pos.z;
    for(let i=0;i<n;i++){
      const speed=this.speed,abs=Math.abs(speed);
      if(this.brake||!f){
        const drag=this.brake ? (hard?12.8:8.6)*(1-.13*wet) : .39+.0105*speed*speed;
        this.speed=Math.sign(speed)*Math.max(0,abs-drag*tick);
      }else if(f<0)this.speed=Math.max(-1.86,speed-3.28*tick);
      else {
        const effort=boost?5.97:4.22;
        const decel=limit<free ? 6.72 : guide ? 5.9 : 1.81;
        this.speed=speed<limit ? speed+effort*(1-(speed/limit)**3)*tick : Math.max(limit,speed-decel*tick);
      }
      this.speed=clamp(this.speed,-1.86,17.6);
      const moving=Math.abs(this.speed);
      // The rear brake can lock the back wheel on slush while the front
      // still rolls. A little slip reduces lateral grip and extends the turn.
      const slip=hard ? clamp((moving-3)*.2,0,1)*(.36+.58*wet) : 0;
      this.skid=damp(this.skid,slip,hard?16:23,tick);
      const rate=Math.max(.64,1.86-.078*moving);
      const range=Math.min(.58,Math.atan(rate*LENGTH/Math.max(1,moving)));
      const desired=guide ? clamp(guide.steer,-range,range) : r*range;
      this.steer=damp(this.steer,desired,guide?12:r?9.6:15,tick);
      const dyaw=this.speed*Math.tan(this.steer)*(1-.27*this.skid)/LENGTH;
      const pivot=!f&&!hard&&moving<.39 ? 1.56*r*(1-moving/.39) : 0;
      const lean=clamp(Math.atan(dyaw*this.speed*.059),-.362,.362);
      this.lean=damp(this.lean,lean,7.8,tick);
      this.impact*=Math.exp(-tick*10);
      this.parked=damp(this.parked,moving<.26?1:0,8,tick);
      if(!this.step((speed+this.speed)*.5*tick,(dyaw+pivot)*tick))break;
    }
    // A guided delivery shows the bell cue below 0.105 m/s. A final
    // substep of residual speed would roll the bicycle again on the
    // next frame, after the throw had already started. Engage the stand
    // only on hold, after the swept wheel checks, and never in reverse.
    if(stop?.hold&&this.speed>=0&&this.speed<.105)this.speed=0;
    if(easing||this.wait){this.brake=true;this.rolling=false;}
    this.lastX=pos.x;this.lastZ=pos.z;
    p.speed=Math.abs(this.speed);
    p.vel.set(dt>0?(pos.x-x0)/dt:0,0,dt>0?(pos.z-z0)/dt:0);
    p.figure.h=p.yaw;
    p.figure.x=pos.x;p.figure.z=pos.z;p.figure.y=pos.y-EYE;
    p.figure.speed=0;p.figure.air=0;
    for(let i=0;i<2;i++){
      const d=i?-AXLE:AXLE,a=this.wheels[i];
      a.x=pos.x+Math.sin(p.yaw)*d;a.z=pos.z-Math.cos(p.yaw)*d;
      a.y=this.height+d*Math.tan(this.slope);
      a.waitingTyre=!!this.wait&&!this.speed;
    }
    this.camera(dt);
    this.rig?.pose(this,p,wet);
    return true;
  }

  camera(dt){
    const p=this.player,camera=p.camera;
    const near=!p.thirdPerson || this.rig?.firstOnly;
    this.lookAge+=dt;
    if(this.lookAge>1.24 && p.speed>1.4){
      this.orbit*=Math.exp(-dt*2.96);
      this.pitch=damp(this.pitch,near?STREET_PITCH:.185,1.20,dt);
    }
    this.camH+=wrap(p.yaw-this.camH)*(1-Math.exp(-dt*8.8));
    const angle=this.camH+this.orbit;
    if(!near)this.pitch=Math.max(-.12,this.pitch);
    const {x,z}=p.pos,y=p.pos.y-.44;
    const arm=3.07+p.speed*.063;
    const flat=Math.cos(this.pitch)*arm;
    const s=Math.sin(angle),c=Math.cos(angle),Y=y+Math.sin(this.pitch)*arm+.18;
    // A modest shoulder offset keeps the crank and road in view behind the
    // parcel. Centre first in a narrow alley, then retract the whole boom.
    let X,Z;
    const sweep=offset=>{
      X=x-s*flat+c*offset;Z=z+c*flat+s*offset;
      if(near)return 0;
      const t=Math.min(p._wallCamera(x,y,z,X,Y,Z,.29),
        p.colliders.contacts?.camera(x,y,z,X,Y,Z,.235)??1);
      return p._cameraCars(x,y,z,X,Y,Z,t);
    };
    this.shoulder=damp(this.shoulder,.54,3.5,dt);
    let t=sweep(this.shoulder);
    if(t<.82 && !near && this.shoulder>.035){
      const centre=sweep(0);
      if(centre>t+.08){this.shoulder=0;t=centre;}
      else t=sweep(this.shoulder);
    }
    this.pull=t<this.pull||!dt?t:damp(this.pull,t,9,dt);
    this.first=near||this.pull*arm<1.08;
    if(this.first){
      const {shift,back,h}=saddle(this,dt,this.reduced?.matches);
      const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw);
      camera.position.set(x+cy*shift-sy*back,p.pos.y+h,z+sy*shift+cy*back);
      camera.rotation.set(-this.pitch-.039+this.slope,-p.yaw-clamp(this.orbit,-1.45,1.45),-this.lean*.24,'YXZ');
    }else{
      camera.position.set(x+(X-x)*this.pull,y+(Y-y)*this.pull,z+(Z-z)*this.pull);
      const lead=.58+Math.min(1.21,p.speed*.105);
      const aim=this.shoulder*.48*this.pull;
      camera.lookAt(x+s*lead+c*aim,y-.26+this.slope*lead,z-c*lead+s*aim);
    }
  }
}
