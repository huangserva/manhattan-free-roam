import {Group,MathUtils,Vector3} from 'three';
import {pressStands} from './press-stand.js';
import {frontSteps} from './stoop.js';
import {glances,riderGlance} from './glance.js';
import {performer} from './actor.js';
import {freeProps,smooth} from './props.js';
import {callSheet} from './places.js';
import {portraits} from './album.js';
import {bubbleShow} from './bubbles.js';
import {cascade,court} from './court.js';
import {diabolo,cue} from './diabolo.js';
import {balloons,instant} from './press.js';
import {airMail,painter} from './studio.js';
import {sweeper} from './sweep.js';
import {houseLights} from './lantern.js';
import {groupLayout,players,answer} from './ensemble.js';
import {passing} from './pass.js';
import {chess} from './chess.js';
import {kick} from './kick.js';
import {wind} from './wind.js';
import {dutch} from './dutch.js';

const troupes={dutch,pass:passing,chess,kick,wind};

// The same six Tripo rigs as the crowd. Each performance has a different
// silhouette, reach and contact footprint. The last tuple is the carried
// equipment placed beside the performer, in local metres.
const cast={
  foam:['hoodie',1.728,bubbleShow,[.374,.154,.157,.59]],
  court:['jogger',1.816,court,[-.286,-.32,.285,.31]],
  lens:['coat',1.718,instant,[-.366,-.193,.196,.31]],
  wash:['suit',1.741,painter,[-.674,.064,.37,1.6]],
  bunch:['hoodie',1.718,balloons],
  paper:['elder',1.673,airMail,[.319,-.169,.199,.43]],
  sweep:['worker',1.785,sweeper,[.443,-.163,.205,.46]],
  diabolo:['hoodie',1.774,diabolo,[.323,-.264,.235,.17]],
  toss:['suit',1.774,cascade,[.323,-.264,.235,.17]]
};
// Vary the cast without creating a second character library. Keep the
// same measured body height and contact radius for every part.
const residents={
  'perry-east':'hoodie',tribeca:'coat',chelsea:'elder',lincoln:'hoodie',mile:'jogger',
  fort:'jogger',times:'coat',
  east:'hoodie',flatiron:'coat',inwood:'jogger',
  spanish:'elder',greenwich:'jogger',ues:'coat',
  park:'hoodie',sugar:'elder',seaport:'suit',
  les:'hoodie',harlem:'hoodie',washington:'suit',chinatown:'worker',
  columbia:'suit',fifty:'elder'
};
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
const closure=new Vector3();

export function sight(site,player){
  const x=site.x-player.pos.x,z=site.z-player.pos.z;
  const d=Math.hypot(x,z);
  if(d>21||d<.69)return false;
  const camera=player.camera;
  if(!camera)return false;
  closure.set(site.x,1.17,site.z).project(camera);
  if(closure.z>1||closure.z< -1||Math.abs(closure.x)>.934||Math.abs(closure.y)>.922)return false;
  const w=player.colliders;
  // No portrait by ringing through the side of an apartment or shop.
  for(let i=.48;i<d-.54;i+=.537){
    const t=i/d,X=player.pos.x+x*t,Z=player.pos.z+z*t;
    if(w.hitPoint(X,Z,1.243,1.625))return false;
  }
  return true;
}
export function posture(site){
  const look=Math.atan2(site.lead.x-site.tx,site.lead.z-site.tz);
  const show=troupes[site.kind];
  if(show)return groupLayout(show,site,site.normal);
  const angle=site.normal+MathUtils.clamp(turn(look-site.normal),-.65,.65);
  const s=Math.sin(angle),c=Math.cos(angle);
  const [,height,,item]=cast[site.kind];
  const bounds=[[site.tx,site.tz,.327,height]];
  if(item){
    const [x,z,r,h]=item;
    bounds.push([site.tx+x*c+z*s,site.tz-x*s+z*c,r,h]);
  }
  return {angle,bounds};
}
function build(ctx,site,album){
  const {player,people,scene}=ctx;
  const {bounds,angle}=posture(site);
  const w=player.colliders,field=w.contacts;
  const group=new Group(),props=new Group(),show=troupes[site.kind];
  const members=show&&players(group,people,show.roles);
  let actor,play;
  if(show){
    if(!members)return;
    actor=members[0].body;
    play=show.show(props,site,members);
  }else{
    const [outfit,height,action]=cast[site.kind];
    const kit=residents[site.key]||outfit;
    actor=performer(people.locals.get(kit)||people.locals.get(outfit),height,kit,
      site.key==='village'||site.key==='perry-west'?0:1+(site.seed%5));
    if(!actor)return;
    group.add(actor.rig);
    play=action(props,site,actor,album);
  }
  group.name='Portrait • '+site.key;group.position.set(site.tx,.039,site.tz);
  group.rotation.y=angle;
  group.add(props);
  const visible={...site,x:site.tx,z:site.tz,poseHeight:site.kind==='diabolo'?2.71:site.kind==='bunch'?3.18:site.kind==='foam'?2.56:2.04};
  // Picking, eye-line checks and the crop need the actor, not the bicycle
  // waypoint; the latter always stays on the routable side of the kerb.
  if(show)Object.assign(visible,{poseHeight:show.height,poseWidth:show.width,
    centre:show.centre,hold:show.duration});
  const visitor=new Vector3();
  const owner={visible:true};
  const contacts=bounds.map(([x,z,r,h],i)=>field.post(i>=(members?.length||1)?'street equipment':'street performer',x,0,z,r,h,owner));
  const poses=members?members.map((m,i)=>({x:bounds[i][0],y:0,z:bounds[i][1],h:-angle-m.yaw,scale:1})):
    [{x:site.tx,y:0,z:site.tz,h:-angle,scale:1}];
  scene.add(group);
  const state={
    t:(site.seed%231)/71,dt:0,age:-1,visitor,gaze:0,pace:0,
    sound(kind,volume){
      // Keep the response to this rider's bell audible at the far
      // end of its reach. Passing noises stay local and fall off faster.
      const d=visitor.lengthSq(),reply=state.age>=0&&state.age<(show?.duration||3.2);
      if(d<(reply?22*22:196))ctx.audio?.streetSound?.(kind,volume/(1+d*(reply?.012:.095)));
    }
  };
  const a={
    group,actor,site:visible,bounds,poses,state,members,
    animate(dt,p,speed){
      visitor.set(p.x-group.position.x,p.y-group.position.y,p.z-group.position.z);
      visitor.applyAxisAngle(up,-angle);
      state.pace=smooth((speed-1.4)/6.52);
      const toward=MathUtils.clamp(Math.atan2(visitor.x,visitor.z),-1.02,1.02);
      const weight=.86-.55*smooth((visitor.length()-5)/13);
      state.gaze=MathUtils.damp(state.gaze,toward*weight,4.8,dt);
      state.t+=dt;state.dt=dt;
      if(state.age>=0)state.age+=dt;
      a.pose=play(state);
    },
    dispose(){
      owner.visible=false;
      for(const shape of contacts)field.remove(shape);
      scene.remove(group);
      freeProps(props);
      if(members)for(const p of members)p.body.release();
      else actor.release();
    }
  };
  a.animate(0,player.pos,0);
  return a;
}
const up=new Vector3(0,1,0);
export function neighbourhood(ctx,storage,show){
  const {city,player,peds,people,rooms}=ctx;
  const list=city?.island&&people?.locals?.size?callSheet():[];
  const live=new Map(),extras=[];
  const album=portraits(list,storage,show),crowd=glances(peds,player);
  const lantern=houseLights(ctx);
  const stoops=frontSteps(ctx);
  const stands=pressStands(ctx,stoops.press);
  let time=0,x=Infinity,z=0,close=null,high=false,playing=false,focus=null,reader=null;
  function sync(p){
    x=p.x;z=p.z;
    let changed=lantern?.sync(p,high)||false;
    for(const [site,a] of live){
      if(high||(site.tx-x)**2+(site.tz-z)**2>67**2){
        if(focus===a){album.finish();focus=null;}
        a.dispose();live.delete(site);changed=true;
      }
    }
    if(!high)for(const site of list){
      const d=(site.tx-x)**2+(site.tz-z)**2;
      if(d>53**2||d<(troupes[site.kind]?3.8:1.4)**2||live.has(site))continue;
      const a=build(ctx,site,album);
      if(a){live.set(site,a);changed=true;}
    }
    if(changed){
      extras.length=0;
      const circles=[];
      if(lantern?.cart){extras.push(lantern.cart.pose);circles.push(...lantern.cart.avoid);}
      for(const a of live.values()){
        extras.push(...a.poses);
        for(const [x,z,r] of a.bounds)circles.push(x,z,r+.262);
      }
      peds?.setPerformers?.(circles);
    }
  }
  function update(dt,active){
    if(stands.near.length||list.length)stoops.press.update(album.cover,ctx.env.uNight.value);
    stands.update(ctx.env.uNight.value,dt);
    if(!list.length)return;
    time+=dt;
    const p=player.vehicle||player.pos,h=(p.y||0)>14;
    if(high!==h||Math.abs(p.x-x)>3||Math.abs(p.z-z)>3){high=h;sync(p);}
    playing=!!(active&&!rooms?.inside&&player.cycling&&player.pos.y<3.68);
    riderGlance(ctx.cycle,player,playing&&focus?.site,focus?.state.age,dt);
    crowd.update(dt,playing,lantern);
    stoops.update(dt);
    lantern?.update(active?dt:0,p,!rooms?.inside);
    close=null;
    let reach=21;
    for(const a of live.values()){
      const d=Math.hypot(p.x-a.site.x,p.z-a.site.z);
      a.group.visible=d<48;
      if(a.group.visible)a.animate(dt,player.pos,Math.abs(player.speed));
      if(playing&&d<reach&&sight(a.site,player)){
        close=a;reach=d;
      }
    }
  }
  function ring(visitor){
    if(playing){crowd.hear();stoops.hear();}
    streetPrint=false;
    if(playing&&visitor){
      focus=null;reader=visitor.home;
      album.recordReader(visitor,time);
      return true;
    }
    if(!close||!playing||!sight(close.site,player))return false;
    focus=close;reader=null;
    const show=troupes[focus.site.kind];
    if(show){
      if(!answer(focus.state,focus.pose,show))return true;
    }else if(focus.site.kind==='diabolo'){
      if(!cue(focus.state))return true;
    }else if(focus.state.age<0||focus.state.age>1.88)focus.state.age=0;
    album.record(focus.site,time);
    return true;
  }
  let streetPrint=false;
  function shutter(site){
    reader=null;focus=null;streetPrint=true;
    album.record(site,time);
  }
  function afterFrame(canvas,camera,capture){
    if(!album.active){reader=null;streetPrint=false;return;}
    if(streetPrint){
      album.frame(time,canvas,camera,playing,capture,ctx);
      return;
    }
    if(reader){
      album.frame(time,canvas,camera,playing&&!!reader.parent&&reader.visible,capture,ctx);
      return;
    }
    // An accepted bell keeps the second lens on that actor for the brief
    // response, even if a fast rider has already turned past the kerb.
    album.frame(time,canvas,camera,playing&&!!focus?.group.visible,capture,ctx,focus?.pose);
  }
  return {list,live,update,ring,shutter,album,afterFrame,extras,crowd,stoops,stands,lantern,
    get subject(){return close?.site;},
    get performance(){return close?.pose?.stage;},
    get study(){return close?.site.kind==='chess'?close.pose:null;},
    dispose(){high=true;sync(player.pos);stands.dispose();stoops.clear();list.length=0;close=null;}};
}
