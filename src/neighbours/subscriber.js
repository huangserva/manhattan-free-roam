import {Group,MathUtils,Vector3} from 'three';
import {performer} from './actor.js';
import {shade,freeProps,smooth} from './props.js';
import {hallway} from './hall.js';
import {stepsFor} from './paper-steps.js';
import {unseal} from '../island/passage.js';

// Ring a bell on a quiet street. One copy stays with this address after
// the carrier has ridden away. No opening into an adjacent shop or yard.
export function fitsHall(world,a){
  const {x,z,c,s,building:b}=a;
  if(b.gameShop||b.lm!=null||b.m||b.o?.length||b.h<5)return false;
  const host=world._cell(x,z)?.map(i=>world.items[i]).find(o=>o.p===b.p);
  if(!host)return false;
  for(const u of [-1.125,-.55,0,.55,1.125]){
    for(const d of [-.08,-.51,-1.05,-1.6,-2.19,-2.68]){
      const X=x+u*c+d*s,Z=z-u*s+d*c;
      if(!world._inside(host,X,Z)||world.venues?.reserved(X,Z,.025))return false;
    }
  }
  return true;
}

const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
const lerp=(a,b,t)=>a+(b-a)*t;

function visitor(ctx,entry,lateral,press,roll,person){
  const {player,scene,people}=ctx;
  const field=player.colliders.contacts;
  const {x,z,c,s,run,n}=entry;
  const kit=people.locals.has(person?.kit)?person.kit:'hoodie';
  const body=performer(people.locals.get(kit),1.724,kit,person?.shade??3);
  if(!body)return;
  const seam=unseal(scene,entry);
  if(!seam){body.release();return;}
  const home=new Group(),props=new Group();
  home.position.set(x,0,z);home.rotation.y=Math.atan2(s,c);
  home.add(props,body.rig);home.name='Morning delivery • '+entry.street;
  const hall=hallway(props,entry);
  const page=press.print(props),rollCopy=roll.clone(false);
  home.add(rollCopy);
  // Roll and printed page use the same resources as the street. Only
  // the previously folded paper transfers to the receiving household.
  const dark=shade(props,0,0,.24,.122);
  const shoes=[shade(props,0,0,.098,.145),shade(props,0,0,.098,.145)];
  scene.add(home);
  const walk=stepsFor(entry,lateral,body.hipHeight,person?.style);
  const angle=home.rotation.y;
  const sound=[[-.028,'unlatch',1],...walk.steps.map((a,i)=>
    [a.end,'sole',i<4?.28:i%2?.68:.55]),[3.298,'shut',.9],[walk.unfold-.233,'newsprint',1]];
  sound.sort((a,b)=>a[0]-b[0]);
  let cue=0;
  function block(d,h,length){
    return field.box('newspaper subscriber',x+s*d,.171,z+c*d,.922,h,length,angle,home);
  }
  let shape=block(run*.5,1.795+n*.171,run);
  let clock=-.22,age=13,gaze=0,closed=false,seated=false;
  const paper=new Vector3();
  function close(){
    if(closed)return;
    closed=true;
    seam.close();
    hall.root.visible=false;
  }
  const now={entry,body,walk,home,hall,page,roll:rollCopy,no:person?.number,
    get elapsed(){return clock;},get shape(){return shape;},get closed(){return closed;},
    ring(){
      if(!seated||age<2.12)return;
      const X=player.pos.x-x,Z=player.pos.z-z;
      if(X*s+Z*c>run&&X*X+Z*Z<17*17){age=0;return now;}
    },
    update(dt){
      const t=clock+=dt;
      age+=dt;
      const X=player.pos.x-x,Z=player.pos.z-z;
      gaze=MathUtils.damp(gaze,clamp(Math.atan2(X*c-Z*s,X*s+Z*c-run),-.98,.98),7,dt);
      while(cue<sound.length&&sound[cue][0]<=t){
        const [,kind,volume]=sound[cue++];
        const level=volume*(1-Math.hypot(X,Z)/31);
        if(level>0)ctx.audio?.streetSound?.(kind,level);
      }
      const a=walk.sample(t,gaze,age);
      this.pose=a;
      if(!closed){
        seam.turn(a.open);hall.leaf.rotation.y=a.open;
        if(t>=3.316)close();
      }
      body.pose(t,a);
      for(let i=0;i<2;i++){
        const [u,y,d]=a.walk.feet[i];
        const rise=d<.512?n:clamp(1+Math.floor((run-d)/.267),1,n);
        const gap=y-.171*rise;
        shoes[i].visible=gap>=-.025&&gap<.082;
        shoes[i].position.set(u,.171*rise+.0065,d+.044);
      }
      const grip=body.hands[walk.hand];
      const t0=smooth((t-walk.pick)/.079);
      const dx=lateral>0?.067:lateral<0?-.067:.075;
      paper.set(lateral,.22,run-.134);
      paper.lerp(grip,t0);const hold=t0*(1-a.lift);
      paper.x+=dx*hold;paper.y-=.067*hold;paper.z+=.021*hold;
      const mid=(body.hands[0].x+body.hands[1].x)*.5;
      paper.x=lerp(paper.x,mid,a.lift);
      rollCopy.position.copy(paper);
      rollCopy.rotation.set(.48+a.lift*1.4,.097*Math.sin(a.lift*Math.PI),0);
      rollCopy.scale.y=rollCopy.scale.z=1-a.read*.86;
      rollCopy.visible=a.read<.67;
      dark.position.set(lateral,.176,run-.134);dark.visible=a.lift<.15;
      page.visible=a.read>.031;
      page.scale.set(.586+.414*a.read,.063+.937*a.read,1);
      page.position.set(.042*a.fold,1+.008*Math.sin(t*1.64)-.036*(1-a.read),a.seat+.425);
      page.rotation.set(.238+.096*a.greet,.062*gaze,-.047*a.fold);
      if(!seated&&a.sit>=1){
        field.remove(shape);shape=block(a.seat+.188,1.495,.889);seated=true;
      }
    },
    dispose(){
      close();field.remove(shape);scene.remove(home);
      freeProps(props);body.release();
    }};
  now.update(0);
  return now;
}

export function subscribers(ctx,press){
  let live;
  function clear(){live?.dispose();live=undefined;}
  return {
    get current(){return live;},
    accept(arc,roll,person){
      const a=arc.landing?.entry;
      if(live||!a||!ctx.people?.locals?.has('hoodie')||!a.slot.owner.visible)return false;
      const p=ctx.player.pos,X=p.x-a.x,Z=p.z-a.z;
      const u=X*a.c-Z*a.s,d=X*a.s+Z*a.c;
      if(Math.hypot(u,d)>29||Math.abs(u)<1.04&&d<a.run+.94)return false;
      if(!fitsHall(ctx.player.colliders,a))return false;
      const side=(arc.step.x-arc.landing.x)*a.c-(arc.step.z-arc.landing.z)*a.s;
      live=visitor(ctx,a,Math.abs(side)<.001?0:side,press,roll,person);
      return !!live;
    },
    ring(){return live?.ring();},clear,
    update(dt){
      if(!live)return;
      const p=ctx.player.pos,a=live.entry;
      if(!a.slot.owner.visible||!a.slot.mesh.visible||(a.x-p.x)**2+(a.z-p.z)**2>51*51){
        clear();return;
      }
      if(dt>0)live.update(dt);
    }
  };
}
