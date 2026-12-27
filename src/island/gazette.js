// Each press kiosk doubles as a source of local stories. Only the
// introductory block on East 36th has an assisted stop. Elsewhere the
// Gazette leaves route choice and braking entirely to the rider.
import {L} from '../lang.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,limit)=>Math.max(-limit,Math.min(v,limit));
const murray={x:703.58736,z:1109.48715};

// Aim at the side of the case which faces the camera. A sight test to
// the centre would fail on the kiosk's own 3.5 m collision box.
export function byCounter(player,cycle,rows,sight){
  if(!player.cycling||Math.abs(cycle.speed)>.32||player.pos.y>2.65)return null;
  const {x,z}=player.pos,a=player.yaw+cycle.orbit;
  const dx=Math.sin(a),dz=-Math.cos(a);
  let best=6.84,choice=null;
  for(const row of rows){
    const X=row.x-x,Z=row.z-z,d=Math.hypot(X,Z);
    if(d>=best||X*dx+Z*dz<.73*d)continue;
    const {ux:u,uz:v}=row;
    const along=X*u+Z*v,into=Z*u-X*v;
    // Intersect the sight line with the near face. The rear wreath
    // extends out from the return wall, beneath the eave.
    const t=Math.max(Math.abs(along)/1.75,Math.abs(into)/(into<0?1.45:1.061));
    if(t<=1)continue;
    const f=1-1/t;
    if(!sight({x:x+f*X,z:z+f*Z},player))continue;
    best=d;choice=row;
  }
  return choice;
}

export function kioskStart(rows){
  const o=rows?.find(r=>dist(murray,r)<.14);
  if(!o)return null;
  const {ux:u,uz:v}=o,back=2.16,lane=4.22;
  const x=o.x-u*back-v*lane,z=o.z-v*back+u*lane;
  const yaw=Math.atan2(u,-v);
  return {o,x,z,yaw,opening:74,orbit:wrap(Math.atan2(o.x-x,z-o.z)-yaw)};
}

// Measure riding distance, not just the straight line across a park or
// railway. Prefer someone not in today's album. Limit long path searches
// to the closest candidates when the remaining stories are far away.
export function tipFor(pos,locals,streets){
  const sorted=locals.list.map(person=>({person,d:dist(pos,person.lead)}))
    .sort((a,b)=>a.d-b.d);
  const fresh=sorted.filter(a=>!locals.album.taken.has(a.person.id));
  const done=new Set();
  for(const choices of [fresh,sorted]){
    let best;
    for(const {person,d} of choices.slice(0,5)){
      if(best&&best.length<d-25)break;
      if(done.has(person))continue;
      done.add(person);
      const path=streets.route(pos,person.lead,true);
      if(path?.legs?.length&&(!best||path.length<best.length))
        best={person,length:path.length};
    }
    if(best)return best;
  }
  return null;
}

export function newsPace(pos,yaw,goal){
  const u=Math.sin(goal.yaw),v=-Math.cos(goal.yaw);
  const X=pos.x-goal.x,Z=pos.z-goal.z;
  const left=-X*u-Z*v,off=Z*u-X*v,angle=wrap(goal.yaw-yaw);
  if(left<-.85||left>42||Math.abs(off)>2.24||Math.abs(angle)>.92)return;
  const hold=left<=.153;
  return {hold,pace:hold?0:Math.min(8.9,Math.sqrt(7.4*(left-.048))),
    steer:hold?0:clamp(.584*angle-.111*off,.358)};
}

// This introduction follows the same lane for its entire length.
// Routing both ends via the OSM centreline added two unnecessary turns.
export function counterLine(from,tip){
  if(tip?.placeType!=='gazette'||!tip.stop)return;
  const length=dist(from,tip);
  if(length<.025||length>42)return;
  return {pts:[from.x,from.z,tip.x,tip.z],length,legs:[{at:0,road:{n:tip.target.street},y:0,dy:0}]};
}

export function streetNews(ctx,locals,sight,go,aim){
  const {nav,player,cycle,toast,audio,street}=ctx;
  let lesson=null,tip=null,wait=false,storyId=null,previous=null,edition=null,age=0;
  function clear(){
    lesson=tip=storyId=previous=edition=null;wait=false;
  }
  function visit(){
    const launch=kioskStart(street?.kiosks);
    if(!launch||!go(launch,true))return false;
    lesson=launch;
    cycle.pitch=.108;
    cycle.orbit=launch.orbit;
    cycle.lookAge=0;
    player.update(0);
    return true;
  }
  function at(){
    return byCounter(player,cycle,locals.stands.counters,sight);
  }
  function ask(row){
    const p=player.pos;
    const story=lesson?.o===row&&locals.list.find(s=>s.key==='murray');
    const target=story||tipFor(p,locals,nav.streets)?.person;
    if(!target)return false;
    if(!player.ringBell())return true;
    locals.stands.vendors.get(row)?.greet();
    audio?.streetSound?.('newsprint',.83);
    // This is a wayfinding interaction. Do not move either the camera
    // or the wheels to the destination when a question is asked.
    const stop=!!story&&!!newsPace(p,player.yaw,target.lead);
    tip={...target.lead,zh:target.zh,n:target.n,reach:7.5,placeType:'gazette',target,stop};
    // Keep the roadside parking sign out of the birthday balloons.
    // Use the real brake, not an adjustment of the bicycle position.
    if(stop){
      tip.x+=10.04*Math.sin(tip.yaw);tip.z-=10.04*Math.cos(tip.yaw);
      tip.reach=.016;
    }
    storyId=target.id;previous=locals.album.cover;edition=null;
    nav.setDestination(tip);
    lesson=null;
    toast(stop?L('“看见那串气球了吗？今天有人过生日！”','“See those balloons? Someone’s got a birthday!”'):
      L('“去'+target.street+'看看，兴许能拍到好照片。”','“Try '+target.street+'. Might be a good photo there.”'),3.46);
    return true;
  }
  function coach(pos,yaw){
    if(wait)return {hold:true,pace:0,steer:0};
    if(tip?.stop&&nav.dest===tip)return newsPace(pos,yaw,tip);
  }
  // One shortcut after the requested photo develops. Afterwards I is
  // the city map again, even if the player stays in the same street.
  function update(active,dt){
    const p=player.pos;
    if(!player.cycling){
      if(tip?.stop&&nav.dest===tip){tip.stop=false;tip.reach=7.5;nav.setDestination(tip);}
      clear();return;
    }
    if(lesson&&dist(lesson,p)>6)lesson=null;
    if(active&&storyId){
      const cover=locals.album.cover;
      if(edition){
        age+=dt;
        if(age>10||edition!==cover||nav.dest)storyId=edition=null;
      }else if(cover&&cover!==previous){
        if(cover.site.id===storyId){edition=cover;age=0;}
        else storyId=null;
      }
    }
    if(wait&&(!player._axes().f||Math.abs(cycle.speed)>.19||nav.dest))wait=false;
    if(!tip)return;
    if(tip!==nav.dest){tip=null;return;}
    if(!active)return;
    const d=dist(p,tip);
    if(tip.stop){
      const brake=newsPace(p,player.yaw,tip);
      if(!brake){tip.stop=false;tip.reach=7.5;nav.setDestination(tip);}
      else if(brake.hold&&Math.abs(cycle.speed)<.035){
        wait=true;aim(tip.target);
        nav.setDestination(null);tip=null;
        return;
      }
    }
    if(!tip.stop&&d<12&&locals.subject?.key===tip.target.key){
      nav.setDestination(null);tip=null;
    }
  }
  return {clear,at,ask,coach,update,visit,
    get available(){return !!locals.list.length&&!!kioskStart(street?.kiosks);},
    get target(){return tip;},
    get issued(){return !!edition&&age>.38;},
    read(){if(!this.issued)return false;storyId=edition=null;return true;}};
}
