// Summer Streets. A passing bicycle can ask one of the local volunteers
// to turn their ankle-high sprinkler into a short-lived arch.
import {L} from '../lang.js';
import {sprinklers} from './spray-sites.js';
import {facePipe,approach,underArch,finish,hold,valve,level,stream} from './spray-path.js';
import {volunteer} from './spray-keeper.js';
import {waterPrint} from './spray-photo.js';

const key='manhattan/splash/1',latest=key+'/photo';
const d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
// Shut off the visible jet at a moving car's windscreen or roof. Use the
// same heading and body size as the chase camera. Avoid a per-drop ray.
export function limitFor(player,site,age){
  const cars=player.nearVehicles?.(site.middle.x,site.middle.z,0,13.6);
  if(!cars?.length)return 12;
  const out=stream(1).out;
  for(let v=.63;v<7.71;v+=.159){
    const power=valve(age-(v-.296)/out);
    const y=level(power,v);
    if(!y)continue;
    const x=site.x+site.s*v,z=site.z+site.c*v;
    for(const car of cars){
      if(car.y>1.2)continue;
      const spec=player.carTypes[car.type];
      if(!spec||(car.y||0)+spec.h+.101<y)continue;
      const dx=x-car.x,dz=z-car.z,c=Math.cos(car.h),s=Math.sin(car.h);
      if(Math.abs(dx*c+dz*s)<spec.w/2+.021&&Math.abs(dz*c-dx*s)<spec.len/2+.021)return v;
    }
  }
  return 12;
}

export function crossing(ctx,storage,go,free){
  if(!ctx.street?.hydrants||!ctx.people?.locals||!ctx.city.island)return;
  const sites=sprinklers(ctx.street.hydrants);
  if(!sites.length)return;
  const stops=new Map(sites.map(o=>[o.id,o]));
  const {player:p,cycle:b,useTouch,env}=ctx;
  const stamps=new Set();
  let last=null,shot=null,lease=null,cast=null,photo=null,request=null;
  let age=-1,won=-1,grace=0,seen,open=false,fresh=false,printed=false,noise=0,show=0;
  const sound=(kind,gain=1)=>ctx.audio?.streetSound?.(kind,gain);
  try{
    const state=JSON.parse(storage?.getItem(key)||'{}');
    if(Array.isArray(state.stamps))for(const id of state.stamps)if(stops.has(id))stamps.add(id);
    if(stamps.has(state.id)){
      last=stops.get(state.id);
      const url=storage.getItem(latest);
      if(url?.startsWith('data:image/jpeg;base64,')){
        const previous=new Image();
        previous.onload=()=>{if(shot===null&&last?.id===state.id)shot=previous;};
        previous.src=url;
      }
    }
  }catch{/* Private play keeps stamps until the tab closes. */}
  function develop(){
    photo?.save?.();photo=null;
  }
  function clear(){
    develop();
    cast?.dispose();
    cast=lease=seen=request=null;
    open=fresh=printed=false;
    won=age=-1;
    show=noise=0;
    ctx.scene.userData.lensSpray=0;
  }
  function start(id='village'){
    const site=stops.get(id);
    if(!site||!go(approach(site),true))return false;
    b.pitch=.056;b.lookAge=0;
    return true;
  }
  function ring(){
    if(!lease||!open||age>=0||!p.cycling||!free()||!facePipe(lease,p.pos,p.yaw).asking)return false;
    age=0;grace=12;
    open=false;fresh=false;won=-1;
    noise=0;
    sound('spigot',.91);
    return true;
  }
  function stamp(){
    develop();
    shot=null;
    won=0;
    fresh=true;
    last=lease;
    stamps.add(lease.id);
    printed=false;
    request={site:lease,side:Math.sign(seen.u)*-1,attempts:0};
    sound('fountain',.97);
    sound('shutter',.65);
    try{
      storage?.removeItem(latest);
      storage?.setItem(key,JSON.stringify({id:lease.id,stamps:[...stamps]}));
    }catch{}
  }
  function afterFrame(capture){
    if(!request)return;
    const job=request;
    const print=waterPrint(ctx,job.site,job.side,capture,frame=>{
      shot=frame;
      printed=true;
      if(!storage)return;
      // Compression runs off the gameplay path. Don't let an earlier
      // roll overwrite the next, even if they are at the same corner.
      frame.toBlob?.(blob=>{
        if(!blob||frame!==shot)return;
        const r=new FileReader();
        r.onload=()=>{if(frame===shot)try{storage.setItem(latest,r.result);}catch{}};
        r.readAsDataURL(blob);
      },'image/jpeg',.89);
    });
    photo=print;
    if(print||++job.attempts>=5)request=null;
  }
  function near(point){
    if(lease&&d2(lease.middle,point)<61**2)return lease;
    for(const candidate of sites)if(d2(candidate.middle,point)<53**2)return candidate;
  }
  function update(dt,valid,ask){
    if(!valid){
      if(lease&&(env.uSnow.value>=.015||p.mode!=='walk'||p.flying))clear();
      return;
    }
    const site=env.uSnow.value<.015&&p.mode==='walk'&&p.pos.y<7&&near(p.pos);
    if(!site&&!lease)return;
    if(site!==lease){
      if(lease)clear();
      if(!site||d2(site.keeper,p.pos)<1.065||d2(site,p.pos)<.72)return;
      cast=volunteer(ctx,site,site.district.index);
      if(!cast)return;
      lease=site;
    }
    if(!cast)return;
    const place=facePipe(site,p.pos,p.yaw);
    const eligible=p.cycling&&free()&&ask;
    open=eligible&&place.asking&&age<0;
    // The volunteer can keep the valve open for a crossing car.
    // Don't stop individual drops, the clock driving them still runs.
    const delayed=b.wait>0&&(b.reason==='pedestrian'||b.reason==='car');
    if(age>=2&&age<hold&&won<0&&delayed&&grace>0)grace-=dt;
    else if(age>=0)age+=dt;
    if(won>=0)won+=dt;
    if(won>6.34||!p.cycling)fresh=false;
    if(age>=finish){won=age=-1;fresh=false;}
    const limit=limitFor(p,site,age);
    if(eligible&&age>0&&won<0&&place.v<limit&&underArch(seen,place,age)&&b.speed>.3)stamp();
    seen=p.cycling?place:null;
    cast.update(dt,age,open,place,won,limit);
    show=won>=0&&won<1.51&&p.cycling&&!p.thirdPerson&&!reduced()?won+.013:0;
    ctx.scene.userData.lensSpray=show;
    noise-=dt;
    if(noise<0){
      noise=.36;
      const v=age<0?2.53:2.53+valve(age-1.14)*4.32;
      const range=Math.hypot(place.u,place.v-Math.min(limit,v));
      if(range<18)sound('spray',(.48+.48*valve(age))*Math.min(1,(18-range)/12)/(1+range*.109));
    }
  }
  function hud(){
    if(!lease)return;
    const ring=useTouch?L('点车铃','Tap Bell'):L('按 L','Press L');
    const pedal=useTouch?L('按住前进','Hold forward'):L('按住 W','Hold W');
    if(open)return {badge:'◠',label:L('“要不要来点儿凉快的？”','“Fancy cooling off?”'),
      hint:ring+L(' 让水拱升起来',' to lift the spray')};
    if(fresh&&free())return {badge:stamps.size+'/'+sites.length,label:printed?L('刚好拍到你了！','Got the shot!'):L('冲过水拱！','Under the spray!'),
      hint:useTouch?L('点「全岛」收下纪念票','Tap Guide for your pass'):L('按 I 收下纪念票','Press I for your pass')};
    if(age<0||won>=0||!free())return;
    if(b.wait>0&&age>=2&&age<hold&&grace>0&&(b.reason==='pedestrian'||b.reason==='car'))
      return {badge:'◠',label:L('“我帮你开着，慢慢来。”','“Go ahead, I’ll hold it!”'),
        hint:L('等路口空出来，再向前骑','Wait for the crossing to clear')};
    if(age>hold)return {badge:'↩',label:L('水流变小了','Water’s going down'),hint:L('沿街回头，再响一次铃','Ride back and ring again')};
    return {badge:Math.ceil(hold-age)+' s',label:lease.name,
      hint:pedal+L(' 从水拱底下穿过去',' to ride underneath')};
  }
  return {sites,stops,stamps,start,clear,update,afterFrame,ring,hud,develop,
    read(){develop();fresh=false;},
    get shows(){return stamps.size;},get last(){return last;},get image(){return shot;},
    get current(){return lease;},get cast(){return cast;},get age(){return age;},get fresh(){return fresh;},
    get grace(){return grace;},get place(){return seen;},get asking(){return open;},get won(){return won;}};
}
