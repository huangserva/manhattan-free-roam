// An operator, a hand-cranked projector and a wash of light on the
// *existing* facade. The visitor stays on the same street throughout.
import {Group,MathUtils} from 'three';
import {frame} from '../midtown/batch.js';
import {worldPoint} from '../island/icons-kit.js';
import {performer} from './actor.js';
import {freeProps,shade,smooth} from './props.js';
import {winding,operator,projector} from './lantern-cart.js';
import {rockets} from './lantern-stars.js';
import {lightTable,lightCone,stand} from './lantern-beam.js';
import {act,curtain,runningTime} from './lantern-art.js';

const clamp=MathUtils.clamp;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function booth(site){
  const [x,z]=worldPoint(site,stand.x,stand.z);
  const [ox,oz]=worldPoint(site,stand.x+operator,stand.z);
  const [sx,sz]=worldPoint(site,-6.42,54.71);
  const [tx,tz]=worldPoint(site,0,27.18);
  const yaw=Math.atan2(tx-sx,sz-tz);
  return {x,z,ox,oz,tx,tz,focus:{x:tx,z:tz},spawn:{x:sx,z:sz,yaw},a:site.angle};
}
export function inSquare(p,{x,z,a}){
  const c=Math.cos(a),s=Math.sin(a),X=p.x-x,Z=p.z-z;
  const u=X*c+Z*s,d=Z*c-X*s;
  return p.y<3.3&&d> -13&&d<14&&u> -20&&u<19&&X*X+Z*Z<20.6**2;
}

// Ring once to start. Every later ring sends another shower of sparks,
// without cutting short the reel or restarting the clock.
export function reel(){
  let t=-1,age=10,phase=0,showed=false,turn=0,burst=0;
  const bells=[];
  function ring(){
    if(t<0){t=0;turn=0;burst=0;}
    else if(t<runningTime-1.12&&age>.14){
      const x=[-5.91,5.69,-.32,8.86,-8.99][burst%5];
      bells.push({t,x,y:9.15+burst%3,colour:burst%2});
      if(bells.length>5)bells.shift();
      burst++;
    }else return false;
    age=0;
    return true;
  }
  return {
    ring,bells,
    advance(dt,knock){
      if(dt<=0)return;
      age+=dt;
      if(t<0)return;
      const old=t;
      t+=dt;
      const speed=smooth(t/.44)*(1-smooth((t-runningTime+.66)/.66));
      phase+=dt*(4.87+.41*Math.cos(3*t))*speed;
      while(bells.length&&t-bells[0].t>2.61)bells.shift();
      if(t>=runningTime){t=-1;showed=true;bells.length=0;return;}
      if(act(t)!==act(old))knock?.('changeover',.91);
      if(phase>=turn){
        turn=phase+.91;
        knock?.('sprocket',.65+.22*Math.sin(phase));
      }
    },
    get t(){return t;},get age(){return age;},get phase(){return phase;},
    get showed(){return showed;},get burst(){return burst;}
  };
}

// Offset the small cart box to cover the hand crank on the right.
export function boothContacts(field,{x,z,a,ox,oz},height){
  return [
    field.box('film projector',x+.063*Math.cos(a),0,z+.063*Math.sin(a),.884,2.015,1.272,-a),
    field.post('projectionist',ox,0,oz,.334,height)
  ];
}

function assembly(ctx,entry,point,reduced){
  const {scene,people,player}=ctx;
  const body=performer(people.locals.get('suit'),1.791,'suit',3);
  if(!body)return;
  const {x,z,a,ox,oz}=point;
  const root=frame(scene,x,0,z,-a);
  root.name='Wall Street • open-air projection';
  const props=new Group();root.add(props);
  const operatorFrame=frame(root,operator,0,0,-Math.PI/2);
  operatorFrame.add(body.rig);
  shade(props,operator,0,.376,.392);
  const spin=projector(props),beam=lightCone(props);
  const flare=reduced?null:rockets(props,ctx.env.uNight);
  const field=player.colliders.contacts;
  const contacts=boothContacts(field,point,body.height);
  let table,tick=0,look=0;
  const show=reel(),sound=(kind,level)=>{
    const p=player.pos,dist=(p.x-x)**2+(p.z-z)**2;
    ctx.audio?.streetSound?.(kind,level/(1+dist*.014));
  };
  return {
    root,body,show,contacts,
    pose:{x:ox,y:0,z:oz,h:a+Math.PI/2,scale:1},
    avoid:[ox,oz,.631,x,z,.863],
    hear(){
      const start=show.t<0;
      if(!show.ring())return;
      sound(start?'changeover':'flashbulb',1);
      table??=lightTable(entry,reduced);
    },
    update(dt,p){
      tick+=dt;
      show.advance(dt,sound);
      const {age,t,phase,bells}=show;
      const r=Math.atan2(p.x-ox,p.z-oz)+a+Math.PI/2;
      look=MathUtils.damp(look,clamp(wrap(r),-.96,1.04),4.6,dt);
      body.pose(tick,winding(tick,phase,age,t>=0,look));
      spin(phase);
      const strength=curtain(t);
      beam(strength);
      flare?.(t,bells);
      table?.update(t,strength,bells);
    },
    dispose(){
      table?.dispose();
      for(const shape of contacts)field.remove(shape);
      root.removeFromParent();
      freeProps(props);body.release();
    }
  };
}

// A seated rider may glance up. A manual turn, pedalling, dismounting,
// navigating or starting a job releases the view immediately.
export function houseLights(ctx){
  const entry=ctx.icons?.entries?.find(v=>v.site.id==='federal');
  if(!entry||!ctx.people?.locals?.get('suit'))return;
  const point=booth(entry.site);
  const {player,cycle,useTouch}=ctx;
  const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let cart,glance;
  function sync(p,high){
    const d=(point.x-p.x)**2+(point.z-p.z)**2;
    if(cart&&(high||d>78**2)){
      cancel();cart.dispose();cart=null;return true;
    }
    if(!cart&&!high&&d<64**2){
      cart=assembly(ctx,entry,point,reduced);
      return !!cart;
    }
    return false;
  }
  const seated=()=>player.cycling&&!player.thirdPerson&&Math.abs(cycle.speed)<.065;
  function frameView(instant){
    if(!seated()||(!instant&&reduced))return;
    const {tx,tz}=point,{camera,yaw}=player;
    const {x,z,y}=camera.position,d=Math.hypot(tx-x,tz-z);
    const angle=wrap(Math.atan2(tx-x,z-tz)-yaw);
    if(Math.abs(angle)>1.44||d<7)return;
    const tan=Math.tan(camera.fov*Math.PI/360);
    const zoom=clamp(Math.min(2*tan*d/21,2*tan*d*camera.aspect/34),.46,1.26);
    const {orbit,pitch}=cycle;
    glance={age:instant?1:0,angle,goal:Math.atan2(y-8.67,d)-.039+cycle.slope,yaw,
      x:orbit,y:pitch,prev:orbit,head:pitch,zoom,original:camera.zoom};
    focus(0,true);
  }
  function cancel(){
    if(!glance)return;
    player.camera.zoom=glance.original;
    player.camera.updateProjectionMatrix();
    glance=null;
  }
  function focus(dt,free){
    const q=glance;
    if(!q)return;
    if(!free||!seated()||player.yaw!==q.yaw||
       Math.abs(cycle.orbit-q.prev)>.0001||Math.abs(cycle.pitch-q.head)>.0001)return cancel();
    q.age+=dt;
    const f=smooth(q.age/.72);
    cycle.orbit=q.prev=q.x+(q.angle-q.x)*f;
    cycle.pitch=q.head=q.y+(q.goal-q.y)*f;
    const z=q.original+(q.zoom-q.original)*f;
    if(player.camera.zoom!==z){
      player.camera.zoom=z;
      player.camera.updateProjectionMatrix();
    }
  }
  function hear(){
    if(!cart||!inSquare(player.pos,point))return false;
    if(cart.show.t<0&&!glance)frameView(false);
    cart.hear();
    return true;
  }
  return {
    sync,point,cancel,hear,
    get cart(){return cart;},
    get visible(){return !!cart&&player.cycling&&inSquare(player.pos,point);},
    open(){cancel();frameView(true);player.update(0);},
    update(dt,p,free){
      focus(dt,free);
      if(cart)cart.update(dt,p);
    },
    hud(L){
      const {showed,t}=cart.show;
      const name=[L('钟楼','The clock'),L('渡轮','Ferry crossing'),L('桥上的单车','Across the bridge')][act(t)];
      return {
        label:t<0?L('华尔街露天影院','Wall Street Cinema'):name,
        badge:t<0?'✧':(act(t)+1)+'/3',
        hint:t<0?(showed?L('再响铃看一次','Ring to replay'):
          useTouch?L('点「响铃」放映','Tap the bell to start'):L('按 L，让放映师开场','L  Start the projector')):
          useTouch?L('再响铃，点亮烟花','Ring again for fireworks'):L('再按 L 放烟花','L  Light up the sky')
      };
    }
  };
}
