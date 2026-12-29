import {L} from '../lang.js';
import {crossing} from './spray-game.js';
import {regatta} from './circle-game.js';
import {makeRoom} from './park-arch-plan.js';
import {watchmaker} from './iron-hour.js';
import {matinee} from '../matinee/run.js';
import {theatreRow} from '../matinee/theatres.js';
import {createTrades} from '../trades/index.js';
import {parkRider} from '../cycle/company.js';
import {buildCycle} from '../cycle/bicycle.js';
import {streetView} from '../cycle/street-view.js';
import {STREET_PITCH} from '../cycle/motion.js';
import {paperRun} from '../cycle/delivery-run.js';
import {morning} from '../cycle/morning.js';
import {streetCarrier} from '../cycle/paper-rider.js';
import {subscribers} from '../neighbours/subscriber.js';
import {viaduct} from '../valley/index.js';
import {trainView} from '../valley/alignment.js';
import {neighbourhood,sight} from '../neighbours/index.js';
import {streetNews} from './gazette.js';
import {atPaperBox} from './paper-boxes.js';
import {nearestLab,streetLab,windowView} from '../neighbours/lab.js';
import {streetStories} from '../passing/index.js';
import {albumPlaces} from '../midtown/album-places.js';
import {iconSites} from './icons-sites.js';
import {districtAt,districtHere,distance} from './boroughs.js';
import {fieldBook,spotOf} from './passport.js';
import {perry,courses,layout,onRoad,timeTrial,timeLabel} from './courses.js';
import {markers} from './guidance.js';
import {makeCoach} from './pace.js';
import {streetInk} from './ink.js';
import {nextPrint,runIn} from './approach.js';
import {rideJournal} from './journal.js';
import {createAtlas} from './atlas.js';
import {streetPanel} from './panel.js';

const title=p=>L(p.zh||p.n,p.n);
const num=n=>String(n).padStart(2,'0');
export {perry};
export function islandGame(ctx){
  const {player,city,study,rooms,nav,cycle,leaveCar,toast,pause,start,nightNow,xmas,winter,useTouch}=ctx;
  const shops=city.island?.shops||[];
  const railway=city.island&&viaduct(ctx);
  const stages=city.island&&theatreRow(ctx);
  const west=()=>study.shops||study.avenue.mesh?.userData.sites||[];
  let storage;
  try{storage=localStorage;}catch{/* Some private sessions block storage entirely. */}
  const book=fieldBook(shops,winter?west():[],storage,city.island?.prints);
  const {wins,locations,found}=book;
  const landmarks=albumPlaces(city.landmarks,city.island?iconSites:[]).filter(m=>m.altitude==null);
  const plans=new Map();
  const doc=document.body;
  let atlas=null,trial=null,hunt=null,pending='',lastStamp=-1,wasTrial=0;
  cycle.coach=(pos,yaw,speed)=>trial?.coach?.(pos,yaw,speed,trial.index);
  const stories=streetStories({...ctx,found,onFind(entry){
    if(book.find(entry)){
      panel.reveal(entry);
      book.save();
    }
  }});
  const journal=rideJournal(book.prints,book.ink,s=>{
    const first=!book.printed.has(s.district.id);
    if(book.stamp(s)){
      book.save();panel.collect(s,first);
      if(hunt&&hunt.district.id===s.district.id)nextStop();
    }
  });
  let guest;
  const borrow=()=>ctx.people?.buddy?
    (guest??=buildCycle(ctx.scene,{rider:ctx.people.buddy},null,true)):null;
  const partner=parkRider(ctx,borrow);
  const locals=neighbourhood(ctx,storage,(...args)=>{
    if(args[0].kind!=='rail'&&args[0].kind!=='clock')lab?.select(args[0]);
    panel.portrait(...args);
  });
  const subscriber=subscribers(ctx,locals.stoops.press);
  const messenger=streetCarrier({...ctx,subscribers:subscriber},borrow,locals.stoops.press);
  const lab=rooms&&locals.list.length?streetLab(locals,storage):null;
  if(lab)rooms.setLab(lab);
  const paperView=morning(ctx,messenger,subscriber);
  const route=paperRun(ctx,subscriber,locals,(at,bike)=>{
    if(!go(at,bike))return false;
    // A map errand keeps its paid leg while the rider is on this street.
    nav.setDestination(null);
    return true;
  });
  const news=streetNews(ctx,locals,sight,go,lookAtResident);
  const coffee=city.island&&matinee(ctx,storage,stages,go);
  cycle.paperCoach=(pos,yaw)=>route.coach(pos,yaw)||news.coach(pos,yaw)||coffee?.coach(pos,yaw)||sail?.coach(pos,yaw);
  const buskerView=streetView(ctx);
  const {lantern}=locals;
  function cinema(){
    if(!lantern||!go(lantern.point.spawn,true))return false;
    nightNow(1);weather(false,true);
    lantern.open();
    return true;
  }
  // Never take the bell from a passing rider or an encounter. The
  // printed headline doubles as a reading shortcut when stopped.
  const asking=()=>!!atlas&&!sail?.active&&!coffee?.active&&!route.active&&!trial&&!hunt&&!book.task&&!nav.dest&&!rooms?.inside&&
    !locals.subject&&!paperView.stage&&!locals.album.active;
  const sail=regatta(ctx,storage,go,asking);
  if(ctx.parkArch){
    const roundabout=cycle.yieldStep;
    cycle.yieldStep=(person,step,x,z)=>roundabout?.(person,step,x,z)??makeRoom(player,person,step,x,z);
  }
  const spray=crossing(ctx,storage,go,asking);
  const clock=ctx.prow&&watchmaker(ctx,locals,asking);
  const byRack=()=>asking()&&!!locals.album.cover&&atPaperBox(player,cycle,locals.stands.near,sight);
  const bySeller=()=>asking()&&!!locals.list.length&&!lantern?.visible&&news.at();
  const trainCount=()=>railway&&asking()?railway.count():-1;
  const panel=streetPanel(ctx,book,stories,journal,locals,paperView,byRack,buskerView,route,bySeller,news,trainCount,railway,coffee,clock,sail,spray);
  const printMarks=streetInk(ctx.scene,journal,book.ink);
  const lines=markers(ctx.scene);
  const active=()=>ctx.player.active&&!ctx.player.flying&&player.mode!=='sleigh';
  const getPoint=place=>place?.spawn?spotOf(place):place;
  nav.places.push(...locations.filter(s=>!s.mission).map(spotOf),
    ...stories.entries.map(place=>({...place,reach:10,placeType:'story'})));
  if(city.island){
    nav.places.push(...book.prints,...book.districts.map(({x,z,zh,n})=>({x,z,zh,n,placeType:'district',reach:28})));
  }
  nav.wall=(x,z)=>player.colliders.hit(x,z,.4,1.85,.17)||player.colliders.water?.(x,z);
  nav.drawSites=panel.pins;
  function win(s){
    const mark=book.win(s);
    if(mark?.next){
      nav.setDestination(spotOf(mark.next));
      pending=L('第一站完成。出门后前往 ','First stop complete. Head for ')+mark.next.name;
    }else if(mark?.finish){
      nav.setDestination(null);
      pending=title(mark.finish)+'  ·  '+L('委托完成','Delivered')+'  '+num(book.done.size)+' / '+book.jobs.length;
    }else if(!pending) pending=s.name+L('  ·  已盖章','  ·  Stamped');
  }
  let lastNotice='';
  const trades=createTrades({onClose(){
    start();
    if(pending){ctx.audio?.door();toast(pending,3.2);lastNotice=pending;pending='';}
  },onWin:win});
  function ride(first=false){
    if(!player.startCycle()){
      const reasons={
        ground:L('回到平坦的街道再骑车。','Find level ground to ride.'),
        water:L('岸边太近，先远离河水。','Move away from the water.'),
        door:L('走到门外，再骑车。','Step outside before riding.'),
        car:L('离车太近，挪到空地再骑。','Move clear of the car.'),
        pedestrian:L('等行人走过再骑。','Give the pedestrian a moment.')
      };
      toast(reasons[cycle.reason]||L('车把两侧需要空间，挪两步再试。','Give the handlebars a little more room.'));
      return false;
    }
    if(first){player.thirdPerson=false;cycle.pitch=STREET_PITCH;player.update(0);}
    nav.routeAge=9;
    return true;
  }
  // Travelling, making a detour or trying a course never forfeits a stamp.
  // A paid-off leg remains active until the player leaves or switches jobs.
  function resetRoute(){
    partner.stop();route.cancel();news.clear();coffee?.clear();sail?.clear();spray?.clear();
    trial=null;hunt=null;nav.setDestination(null);
  }
  function cancel(){resetRoute();}
  function abandon(){book.start(null);resetRoute();}
  function guide(dest){
    if(trial||hunt||route.active||coffee?.active||sail?.active)resetRoute();
    nav.setDestination(getPoint(dest));return true;
  }
  function weather(v,fall=false){
    ctx.env.uAutumn.value=fall&&!v?1:0;
    xmas.setSnow(v?1:0);
    for(const n of ['near','mid','far'])xmas.snow[n].visible=!!v;
  }
  function go(dest,bike=false){
    locals.album.finish();clock?.cancel();
    if(!dest||!Number.isFinite(dest.x)||!Number.isFinite(dest.z))return false;
    if(player.mode==='drive'&&!leaveCar())return false;
    if(player.mode==='sleigh')player.dismount();
    lantern?.cancel();buskerView.cancel();paperView.cancel();messenger.reset();
    player.stopCycle();
    ctx.releaseControls();resetRoute();journal.reset();
    player.mode='walk';player.vel.set(0,0,0);player.speed=0;
    ctx.peds?.arrive(dest);ctx.traffic?.arrive(dest,bike?(dest.opening||108):0);
    if(lastNotice){toast.dismiss?.(lastNotice);lastNotice='';}
    player.pos.set(dest.x,1.7,dest.z);
    player.yaw=player.figure.h=dest.yaw??0;
    player.pitch=dest.pitch??-.085;
    player._follow=null;player.hideNear=false;player.onGround=true;player.figure.air=0;
    study.update(player.pos);rooms?.update(0,player.pos,true);
    player.thirdPerson=false;player.update(0);
    study.update(player.camera.position);
    if(bike&&!ride(true))return false;
    if(book.target&&distance(book.target.spawn,dest)>4)guide(book.target);
    return true;
  }
  const isFree=(x,z,r,dx,dz)=>{
    if(!onRoad(x,z,r))return false;
    const a=Math.atan2(dx,-dz);
    // The wheel, bar and body checks already use each car's actual
    // oriented footprint. A second, spherical car test used to forbid
    // perfectly clear streets beside parallel parking bays.
    return !cycle.obstacle(x,z,0,a);
  };
  function point(p){
    const r=nav.streets.closest(p,{ground:true,prefer:'ride',filter:isFree});
    if(!r||r.gap>260)return null;
    return {...r,n:r.road.n||districtAt(r.x,r.z).n,placeType:'road',reach:9};
  }
  function spawnAt(p,bike){
    const r=point(p);
    if(!r)return false;
    const d=distance(r,p);
    if(p.yaw!=null&&d<12&&(!bike||p.placeType==='gate'||p===perry))r.yaw=p.yaw;
    else if(d>4&&p.placeType==='photo')r.yaw=Math.atan2(p.x-r.x,r.z-p.z);
    if(p.opening)r.opening=p.opening;
    return go(r,bike);
  }
  function travel(p,bike){
    if(!spawnAt(p,bike))return false;
    if(p.placeType==='photo'&&distance(player.pos,p)>p.reach)guide(p);
    return true;
  }
  function visit(site){
    if(!go(site.spawn))return false;
    if(site.mission){weather(true);nightNow(1);}
    return true;
  }
  function exhibit(entry,riding=false){
    if(!lab||!locals.list.includes(entry)||!locals.album.saved(entry.id,riding))return false;
    const site=nearestLab(shops,entry);
    if(!site)return false;
    const c=player.colliders;
    const spot=windowView(site,player.camera.aspect<.86,({x,z})=>
      !c.hit(x,z,.02,1.97,.41)&&!c.contacts?.hit(x,z,.04,1.97,.41)&&
      !player.nearVehicles?.(x,z,0,3.4)?.length);
    if(!go(spot))return false;
    lab.select(entry,riding);
    toast(site.name+(riding&&entry.kind==='wash'?
      L('  ·  版画在左边橱窗，右边可以进店','  ·  Your print is on the left. Entrance to the right.'):
      L('  ·  照片已挂进橱窗，右边可以进店','  ·  Your photo is on display. Entrance to the right.')),3.8);
    return true;
  }
  function begin(job,atDoor){
    if(atDoor&&!visit(job.from))return false;
    resetRoute();
    book.start(job);
    if(!atDoor)guide(job.from);
    return true;
  }
  const blocked=(x,z,h)=>cycle.obstacle(x,z,0,h);
  const opening=entry=>runIn(entry,point,blocked,nav.streets);
  // A parked vehicle may make the bike mount with a slightly different
  // heading. Frame the actual person from that heading, never steer the
  // bike for the player. A vertical display sees a much narrower street.
  function lookAtResident(entry){
    const {pos,camera}=player;
    const a=Math.atan2(entry.tx-pos.x,pos.z-entry.tz)-player.yaw;
    const delta=Math.atan2(Math.sin(a),Math.cos(a));
    const width=Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect);
    const room=Math.min(.304*Math.abs(delta),width*.33);
    cycle.orbit=delta-Math.sign(delta)*room;
    cycle.lookAge=0;
    player.update(0);
  }
  function meet(entry){
    if(!locals.list.includes(entry)||!go(entry.lead,true))return false;
    lookAtResident(entry);
    return true;
  }
  function approach(entry){
    if(entry.placeType==='neighbour')return meet(entry);
    const p=opening(entry);
    if(!p||!go(p,true))return false;
    return guide(entry.placeType==='print'?entry:{...entry,reach:11,placeType:'story'});
  }
  function beginHunt(district,first){
    const left=book.prints.filter(o=>o.district.id===district.id&&!book.ink.has(o.id));
    if(!left.length)return false;
    const p=player.vehicle||player.pos;
    const target=first||nextPrint(book,nav.streets,distance(p,district)<950?p:district,player.yaw,district);
    if(!target||!left.includes(target)||!approach(target))return false;
    // Going past on foot must not finish a cycling objective.
    hunt={district,target:{...target,reach:0},count:0,goal:Math.min(left.length,5)};
    nav.setDestination(hunt.target);
    toast(L('骑过紫色印章，下一站会自动出现。','Ride through each violet stamp. The next one appears as you go.'),3.4);
    return true;
  }
  function nextStop(){
    hunt.count++;
    const {district,count,goal}=hunt;
    const stop=count<goal&&nextPrint(book,nav.streets,player.pos,player.yaw,district);
    if(stop){hunt.target={...stop,reach:0};nav.setDestination(hunt.target);}
    else{
      resetRoute();
      toast(title(district)+L('  ·  漫骑完成  ','  ·  Trail complete  ')+count+'/'+goal,5);
    }
    ctx.audio?.bikeBell?.();
  }
  function planFor(course){
    if(!plans.has(course.id))plans.set(course.id,layout(course,nav.streets));
    return plans.get(course.id);
  }
  function race(course,relaxed=false){
    const plan=planFor(course);if(!plan)return false;
    const first=plan.gates[0];
    if(!spawnAt(first,true))return false;
    trial=timeTrial(plan,player.pos,cycle.distance);wasTrial=0;
    if(relaxed)trial.coach=makeCoach(plan);
    nav.setDestination(trial.gate);
    return true;
  }
  function stopTime(){
    if(!trial)return;
    if(nav.dest===trial.gate)nav.setDestination(null);
    trial=null;toast(L('骑行结束。可以在全岛地图重新出发。','Ride ended. Restart it on the city map.'),2.25);
  }
  function timed(dt){
    if(!trial)return;
    if(nav.dest&&nav.dest!==trial.gate||nav.searching||!player.cycling)return stopTime();
    const t=performance.now()/1000;
    const state=trial.advance(player.pos,cycle.distance,wasTrial?t-wasTrial:dt,player.cycling);
    wasTrial=t;
    if(state==='cancel')stopTime();
    if(state==='next'){
      nav.setDestination(trial.gate);ctx.audio?.bikeBell?.();
    }
    if(state==='done'){
      const {time,plan:{course},coach}=trial;
      trial=null;nav.setDestination(null);
      if(coach)toast(title(course)+L('  ·  全程骑完','  ·  Tour finished'),5);
      else{
        const best=book.logRun(course.id,time);
        toast(title(course)+'  ·  '+timeLabel(time)+'   '+(best?L('个人最佳','Personal best'):L('全程完成','Finish')),5);
      }
      ctx.audio?.bikeBell?.();
    }
  }
  function command(code){
    if(code==='KeyI'&&atlas){
      if(spray?.fresh){atlas.open('spray');return true;}
      if(sail?.fresh){atlas.open('boat');return true;}
      if(coffee?.fresh){atlas.open('ticket');return true;}
      const rail=railway?.fresh&&locals.album.cover?.site.kind==='rail';
      atlas.open(rail||clock?.fresh||route.issued||news.read()||paperView.issued(locals.album.cover)?'morning':undefined);
      return true;
    }
    if(code==='KeyB'&&player.mode==='walk'){
      if(player.cycling){coffee?.clear();sail?.clear();player.stopCycle();stopTime();}else ride(true);
      return true;
    }
    if(player.cycling&&code==='KeyL'){
      if(route.ring()||coffee?.ring())return true;
      if(byRack()){
        ctx.audio?.streetSound?.('newsprint',.85);
        atlas.open('morning');
        return true;
      }
      const kiosk=bySeller();
      if(kiosk&&news.ask(kiosk))return true;
      if(player.ringBell()){
        // The light installation can answer alongside the volunteer and
        // never takes the bell away from a job or street encounter.
        ctx.shed?.strike(player.pos);
        ctx.parkArch?.ring(player.pos);
        ctx.concourse?.ring(player.pos);
        if(!trial&&!hunt&&!route.active&&!locals.subject&&lantern?.hear())return true;
        if(railway&&asking()&&railway.ring(locals))return true;
        if(sail?.ring()||sail?.active)return true;
        if(clock?.ring()||spray?.ring())return true;
        const wave=subscriber.ring();
        const visit=wave&&paperView.stage==='hello'&&!trial&&!hunt&&!book.task;
        if(visit)paperView.greeting(locals.album.cover);
        stories.ring();
        const answered=locals.ring(visit&&wave);
        partner.reply();
        const free=!trial&&!hunt&&!book.task;
        if(messenger.reply()&&free&&!buskerView.busy)paperView.invite();
        if(free&&answered&&!visit&&!paperView.busy)buskerView.watch(locals.subject);
      }
      return true;
    }
    if(code==='KeyQ'&&rooms?.desk&&!rooms.desk.mission){
      const t=rooms.desk;
      pause();if(!trades.open(t))start();
      return true;
    }
    if(/^Digit[1-6]$/.test(code)&&winter){
      resetRoute();
      if(code==='Digit1'||code==='Digit6'){nightNow(1);weather(true);}
    }
    return false;
  }
  function update(dt,hidden){
    nav.riding=player.cycling;
    const p=player.vehicle||player.pos;
    const valid=active()&&!hidden;
    // Aerial viewers can see the train too, even though street
    // encounters deliberately pause when the rider takes flight.
    stages?.update();
    railway?.update(player.active&&!hidden?dt:0);
    stories.update(dt,!valid);
    locals.update(dt,valid);
    news.update(valid,dt);
    if(hunt&&nav.dest!==hunt.target)hunt=null;
    if(valid&&player.cycling)journal.advance(player.pos,cycle.distance);
    else if(!player.cycling)journal.reset();
    if(valid){
      const district=districtHere(p.x,p.z);
      if((player.vehicle||player.pos.y<5)&&(district.id==='park'||distance(p,district)<1680)&&!player.colliders.water?.(p.x,p.z))book.mark(district);
      if(rooms?.inside)book.visit(rooms.inside);
      if(winter&&lastStamp!==winter.count){
        for(const id of winter.stamps)book.win(book.sites.get('w'+id));
        lastStamp=winter.count;
      }
      book.tick(dt,cycle.distance);
    }
    timed(dt);
    coffee?.update(dt,valid,asking()&&!lantern?.visible);
    sail?.update(dt,valid);
    spray?.update(dt,valid,asking()&&!lantern?.visible&&!paperView.busy&&!buskerView.busy);
    if(trial||route.active||coffee?.active||sail?.active)messenger.stop();
    partner.update(dt,trial,valid);
    if(!trial&&!route.active&&!coffee?.active&&!sail?.active)messenger.update(dt,valid);
    subscriber.update(valid?dt:0);
    const delivering=route.active;
    route.update(dt,valid);
    if(delivering&&!route.active&&book.target&&!nav.dest&&!nav.searching)guide(book.target);
    paperView.update(dt,valid&&!trial&&!hunt&&!route.active);
    clock?.update(dt,valid);
    buskerView.update(dt,valid&&!trial&&!route.active&&!hunt&&!book.task&&!paperView.busy);
    printMarks(player.pos,valid&&!sail?.active&&player.cycling&&!trial&&!route.active&&!doc.classList.contains('no-hud'));
    panel.update(dt,hidden,trial,hunt);
    lines(ctx,valid&&player.mode==='walk'&&!rooms?.inside&&!doc.classList.contains('no-hud'),trial);
  }
  function pauseClock(){wasTrial=0;}
  const api={command,update,locals,messenger,subscriber,meet,lab,exhibit,journal,go,ride,trades,shops,courses,wins,book,stories,locations,landmarks,visit,begin,guide,cancel,abandon,planFor,race,
    daylight:nightNow,weather,travel,approach,point,opening,beginHunt,pauseClock,
    get hunt(){return hunt;},
    get atTrade(){return !!rooms?.desk&&!rooms.desk.mission;},get atlas(){return atlas;},get trial(){return trial;},get modal(){return trades.active||atlas?.active;},
    park(){
      if(!city.island)return false;
      nightNow(0);weather(false,true);
      return race(courses.find(c=>c.id==='park'),true);
    },
    route,cinema,news,railway,stages,coffee,clock,sail,spray,
    arcade(){
      if(!ctx.concourse||book.task||route.active||trial||hunt)return false;
      for(let i=0;i<3;i++){
        const spot=ctx.concourse.view(i);
        if(!go(spot,true))continue;
        cycle.orbit=spot.orbit;cycle.pitch=spot.pitch;cycle.lookAge=0;
        nightNow(1);weather(false,true);
        player.update(0);
        return true;
      }
      return false;
    },
    underpass(){
      if(!ctx.parkArch||book.task||route.active||trial||hunt)return false;
      let spot;
      for(let i=0;i<3;i++){
        const candidate=ctx.parkArch.view(i);
        if(go(candidate,true)){spot=candidate;break;}
      }
      if(!spot)return false;
      cycle.orbit=spot.orbit;cycle.pitch=spot.pitch;cycle.lookAge=0;
      nightNow(0);weather(false,true);
      player.update(0);
      return true;
    },
    gallery(){
      if(!ctx.shed||book.task||route.active||trial||hunt)return false;
      const spot=ctx.shed.view();
      if(!go(spot,true))return false;
      cycle.orbit=spot.orbit;cycle.pitch=spot.pitch;cycle.lookAge=0;
      nightNow(1);weather(false,true);
      player.update(0);
      return true;
    },
    splash(id){
      if(!spray||book.task||route.active||trial||hunt||!spray.start(id))return false;
      nightNow(0);weather(false,true);
      return true;
    },
    regatta(){
      if(!sail||book.task||route.active||trial||hunt||!sail.start())return false;
      nightNow(1);weather(false,true);
      return true;
    },
    atrium(){
      return !book.task&&!route.active&&!trial&&!hunt&&sail?.atrium();
    },
    matinee(){
      if(!coffee||book.task||route.active||trial||hunt||!coffee.start())return false;
      nightNow(0);weather(false,true);
      return true;
    },
    hour(){
      if(!clock||book.task||route.active||trial||hunt||!go(clock.origin(),true))return false;
      cycle.pitch=clock.origin().pitch;cycle.lookAge=0;
      nightNow(locals.album.hours[1]&&!locals.album.hours[0]?0:1);
      weather(false,true);
      return true;
    },
    express(){
      if(!railway||book.task||route.active||trial||hunt||!go(trainView(),true))return false;
      cycle.pitch=-.034;cycle.lookAge=0;
      nightNow(0);weather(false,true);
      railway.update(0);
      return true;
    },
    kiosk(){
      if(!city.island||!news.available||book.task||route.active||trial||hunt)return false;
      if(!news.visit())return false;
      nightNow(0);weather(false,true);
      return true;
    },
    post(){
      if(!city.island||!cycle||!ctx.blocks?.enabled)return false;
      nightNow(0);weather(false,true);
      return route.start();
    },
    perry(){
      if(!city.island)return false;
      nightNow(0);weather(false,true);
      // Let the two nearest tree guards and the whole stoop frame the
      // first block. The independent race still starts at its old gate.
      const {x,z,yaw}=perry,dx=Math.sin(yaw),dz=-Math.cos(yaw);
      const start={...perry,x:x-4.94*dx+.61*dz,z:z-4.94*dz-.61*dx};
      if(!go(start,true)&&!go(perry,true)&&!spawnAt(perry,true))return false;
      messenger.opening();paperView.arm();
      const first=locals.list.find(s=>s.key==='village');
      if(first&&player.camera.aspect<.892)lookAtResident(first);
      return true;
    }};
  if(city.island){
    if(book.target&&!nav.dest)guide(book.target);
    atlas=createAtlas(ctx,api);
    doc.classList.add('has-island');
  }
  window.addEventListener('pagehide',()=>{locals.album.finish();spray?.develop();book.flush();});
  return api;
}
