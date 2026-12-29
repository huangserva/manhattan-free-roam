import {L} from '../lang.js';
import {site as parkTower} from './park-arch-plan.js';
import {districtHere,distance,metres,shopKinds} from './boroughs.js';
import {keyOf} from './passport.js';
import {timeLabel} from './courses.js';
import {nextTurn} from './turns.js';
import {inkBadge,inkCaption} from './ink.js';
import {voice} from '../neighbours/voices.js';
import {scoreSlip} from '../neighbours/diagram.js';
import {edition} from '../neighbours/editions.js';
import './panel.css';

const pad=i=>String(i).padStart(2,'0');
const title=o=>L(o.zh||o.n,o.n);
const put=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
function create(parent,tag,cl=''){
  const el=document.createElement(tag);el.className=cl;parent.append(el);return el;
}
const arrows={back:'↶',left:'↰',right:'↱',end:'◎',forward:'↑'};
export function streetPanel(ctx,book,stories,journal,locals,paperView,byRack,buskerView,route,bySeller,news,trainCount,railway,coffee,timepiece,sail,spray){
  const {city,nav,player,rooms,winter,encounters,cycle,useTouch}=ctx;
  const hud=document.querySelector('#hud'),body=document.body;
  const tag=create(hud,'section','mh-street'),circle=create(tag,'span','mh-roundel'),box=create(tag,'div');
  const where=create(box,'small','mh-address'),main=create(box,'strong'),sub=create(box,'small','mh-action');
  const chessDiagram=scoreSlip(tag);
  const bar=create(hud,'div','mh-ride-hint');
  const passing=create(hud,'div','mh-found'),badgeInk=create(passing,'canvas'),b=create(passing,'b'),art=create(passing,'div');
  const instant=create(passing,'img','mh-instant');
  instant.alt=L('街头摄影师拍下的骑行照','Your ride, seen from the street');instant.hidden=true;
  const stack=[];badgeInk.hidden=true;
  const work=create(art,'strong'),story=create(art,'small');
  const path=create(hud,'div','mh-turn'),sign=create(path,'b'),directions=create(path,'div');
  const turn=create(directions,'span'),remaining=create(directions,'small');
  const clock=create(hud,'div','mh-race');
  const owned=s=>book.wins.has(keyOf(s));
  let until=0,last=-1,road='',x=Infinity,z=Infinity,step=0,entry=0,mounted=false,waypoint=null,waiting=0,framed=false;
  const roadCache=p=>{
    if(Math.hypot(p.x-x,p.z-z)<6)return road;
    x=p.x;z=p.z;
    road=nav.streets.snap(p,{prefer:'street',r:65,any:true})?.road?.n||'';
    return road;
  };
  function collect(s,first){
    if(stack.length<3)stack.push({s,first});
  }
  function showPrint({s,first}){
    instant.hidden=true;
    inkBadge(badgeInk,s);badgeInk.hidden=false;
    put(b,'');b.hidden=true;
    const note=first?title(s.district)+L('  ·  首张图鉴 ','  ·  First print ')+book.printed.size+'/36':inkCaption(s);
    put(work,title(s));put(story,note);until=3.8;
    passing.classList.remove('ink');
    void passing.offsetWidth;
    passing.classList.add('ink');
  }
  function portrait(site,data,durable,total,ride){
    if(site.kind==='rail'||site.kind==='clock'){
      instant.hidden=false;instant.src=data;instant.alt=title(site);
      b.hidden=true;badgeInk.hidden=true;
      put(work,title(site));
      const read=useTouch?L('点「全岛」','Guide · '):L('按 I ','I  ');
      const caption=site.kind==='rail'?L('读高架桥特刊','Read the special edition'):
        locals.album.hours.every(Boolean)?L('读昼夜合刊','Read the double issue'):L('读钟表特刊','Read the clock edition');
      put(story,durable?read+caption:L('这张照片只在本次游戏中保留。','Photo available during this visit.'));
      until=3.97;
      passing.classList.remove('ink');
      void passing.offsetWidth;
      passing.classList.add('ink');
      return;
    }
    instant.hidden=!ride;
    const painting=site.kind==='wash';
    if(ride){
      instant.src=ride;
      instant.alt=painting?L('画家送你的骑行版画','A print of your ride'):L('街头摄影师拍下的骑行照','Your ride, seen from the street');
    }
    b.hidden=!!ride;badgeInk.hidden=true;
    put(b,'◇ '+pad(total)+' / '+locals.list.length);
    put(work,ride&&painting?L('画好了，这张送给你。','Here. This print is yours.'):voice(site));
    const location=(useTouch?'':'I  ')+L('街坊相册 → 去照相馆看展','Street album → Show in photo lab');
    const run=edition(site,locals.album);
    const reward=run.complete?title(run)+L('纪念卡已收齐',' print ready'):
      title(run)+L('纪念卡 ',' print ')+run.count+'/5';
    const next=site.key==='perry-snap'&&Math.sin(player.yaw-0.19)>.45;
    const albumHint=(useTouch?'':'I  ')+(painting?L('街坊相册 · 看画作','Street album · My print'):
      L('街坊相册 · 看骑行照','Street album · My ride'));
    const note=ride?(next?L('前方约 70 米，向画家响铃','Ring by the easel in about 70 m'):albumHint):reward+'  ·  '+location;
    put(story,durable?note:L('这张照片仅保留到关闭页面。','Photo available during this visit.'));
    until=4.28;
    passing.classList.remove('ink');
    void passing.offsetWidth;
    passing.classList.add('ink');
  }
  function reveal(a){
    instant.hidden=true;
    b.hidden=false;badgeInk.hidden=true;
    put(b,'✦ '+pad(book.found.size)+' / '+stories.entries.length);
    put(work,title(a));put(story,L(a.detail,a.description));until=4.5;
    passing.classList.remove('ink');
    void passing.offsetWidth;
    passing.classList.add('ink');
  }
  function update(dt,hidden,trial,hunt){
    const p=player.vehicle||player.pos,ride=player.cycling;
    const walk=player.mode==='walk',site=rooms?.inside,near=rooms?.near;
    const street=walk&&!site?.mission&&!winter?.onRoof()&&(ride||!!site||near&&!near.mission||
      distance(p,{x:465,z:-239.5})>232||!!book.task||!!trial);
    const show=!!city.island&&!hidden&&player.active&&!body.classList.contains('winter-finale');
    const active=show&&street;
    waiting=ride&&cycle.wait&&active?waiting+dt:0;
    if(mounted!==ride){entry=6.4;mounted=ride;}
    entry=Math.max(0,entry-dt);until=Math.max(0,until-dt);
    body.classList.toggle('mh-away',!!street);
    body.classList.toggle('riding',ride);
    tag.hidden=!active;
    if(!ride)stack.length=0;
    if(active&&ride&&until<=0&&stack.length)showPrint(stack.shift());
    passing.hidden=!active||until<=0||!!encounters.journal||!!coffee?.active||!!sail?.active;
    const firstTip=nav.dest?.placeType==='gazette'&&nav.dest.stop;
    path.hidden=!active||!!site||!nav.dest||firstTip||!nav.route?.legs?.length;
    bar.hidden=!active||framed||useTouch||!ride||!!locals?.lantern?.visible||entry<=0||route?.active||coffee?.active||sail?.active||buskerView?.busy||!!paperView?.stage&&paperView.stage!=='offer'||!!encounters.journal||!!nav.dest||!!trial&&trial.started;
    clock.hidden=!trial||!active;
    chessDiagram(active&&ride&&!trial&&!hunt&&!site&&!book.task&&Math.abs(cycle.speed)<.18&&
      !encounters.journal&&path.hidden?locals?.study:null);
    if(!active)return;
    if(!clock.hidden)put(clock,trial.coach?L('轻松跟骑','Guided ride'):trial.started?timeLabel(trial.time):L('起步后计时','Pedal to start'));
    step-=dt;
    if(step>0&&last===site&&waypoint===nav.dest)return;
    step=.14;last=site;waypoint=nav.dest;
    const guide=path.hidden?null:nextTurn(p,player.yaw,nav.route);
    const d=districtHere(p.x,p.z),district=site?.district||d;
    const streetName=site?.street||roadCache(p)||'Manhattan';
    const avenue=!site&&ctx.parkArch?.approach(p);
    const arcade=!site&&ctx.concourse?.approach(p);
    const address=arcade?L('公园大道 200 号 · 柱廊','200 Park Avenue · Arcade'):avenue?L('公园大道 230 号 · 钟楼','230 Park Avenue · Clock tower'):
      title(district)+'  /  '+streetName;
    put(where,address);
    let label=ride?L('自由骑行','Free ride'):title(district);
    let hint=useTouch?L('全岛地图 · 选择一家店','Map · Find a shop'):L('I 全岛地图　B 骑车','I Map    B Ride');
    let badge=pad(district.index+1);
    if(ride){
      hint=useTouch?L('在全岛地图发起计时','Start a time trial on the map'):L('I 全岛地图  ·  L 响铃','I Map    L Bell');
      label=metres(book.total)+L('  ·  骑行里程','  ·  Ridden');
      if(arcade&&!nav.dest&&Math.abs(cycle.speed)<.5){
        const {x}=ctx.concourse.arrival;
        hint=x<0?(useTouch?L('点「响铃」，看橱窗里的天际线','Tap Bell for the skyline'):
          L('按 L 响铃，看橱窗里的天际线','L · Ring for the skyline')):
          L('看看玻璃后面的天际线','Watch the skyline behind the glass');
      }
      if(avenue==='clock'&&!nav.dest&&Math.abs(cycle.speed)<.5&&Math.cos(player.yaw-parkTower.angle)<-.4){
        const {x,z}=ctx.parkArch.dispatch;
        hint=x<0?(useTouch?L('点「响铃」，看钟下的小火车','Tap Bell to see the train'):
          L('按 L 响铃，看钟下的小火车','L · Ring for the train')):
          z?L('小火车停在钟下','The train is under the clock'):
          L('抬头看钟下的列车','Look just below the clock');
      }
      put(bar,trial?.coach?L('按住 W 跟骑　A D 接管转向　空格 刹车　B 下车','Hold W to follow   A D Steer   Space Brake   B Dismount'):L('W 踩踏　A D 转弯　Shift 冲刺　空格 刹车　C 换视角　B 下车',
        'W Pedal    A D Turn    Shift Sprint    Space Brake    C View    B Dismount'));
    }
    if(book.task){
      const t=book.task;
      label=title(t)+'   '+(1+book.stage)+'/2';
      hint='→  '+book.target.name+'  ·  '+metres(distance(p,book.target.spawn));
      badge='↗';
    }
    if(trial){
      label=title(trial.plan.course)+'   '+(trial.index-1)+' / '+trial.total;
      const goal=guide?.remaining??distance(p,trial.gate);
      hint=(trial.coach?(useTouch?L('按住前进跟骑  ','Hold forward  '):L('按住 W 跟骑  ','Hold W to follow  ')):L('下一站  ','Next checkpoint  '))+metres(goal);
      badge='R'+pad(trial.plan.course.index+1);
      const rider=trial.partner;
      if(rider){
        if(rider.arrived)hint=L('结伴骑完了 200 米！','200 m together!');
        else if(rider.joined&&rider.metres<200)hint=L('结伴骑行  ','Ride together  ')+rider.metres+' / 200 m';
        else if(!rider.joined)hint=useTouch?L('点车铃邀请骑友，再按住前进','Tap bell, hold forward'):
          L('L 邀请骑友，按住 W 前进','L invite rider · hold W');
      }
    }else if(hunt&&!site){
      label=title(hunt.district)+L('漫骑  ',' trail  ')+hunt.count+' / '+hunt.goal;
      hint=ride?'→  '+title(hunt.target)+'  ·  '+metres(distance(p,hunt.target)):
        (useTouch?L('上车，骑过紫色印章','Mount up and ride through the stamp'):L('按 B 骑车，收集图鉴','Press B to collect this print by bike'));
      badge='✦';
    }else if(site||near&&!near.mission&&(!ride||!book.task&&Math.abs(cycle.speed)<4)){
      const s=site||near;
      label=s.name+' · '+L(...(shopKinds[s.kind]||['商店','Shop']));
      badge=owned(s)?'✓':'+';
      if(!site)hint=ride?
        (useTouch?L('下车后步行进店','Dismount to enter'):L('B 下车  ·  步行进店','B Dismount  ·  Walk inside')):
        (useTouch?L('走近玻璃门，自动开门','Step up to the door'):L('沿门口走进去','Walk in through the door'));
      else if(useTouch&&!s.mission)hint=rooms.desk?
        (owned(s)?L('点按「挑战」重玩，后退离店','Tap Play to retry or back out to leave'):
          L('点按「挑战」收集印章','Tap Play for a stamp')):
          L('走近柜台参加挑战','Walk up to the counter');
      else if(rooms.desk)hint=owned(s)?L('Q 再玩一次  ·  往后走离开','Q Replay  ·  Back out to leave'):
        L('Q 参加挑战，收集印章','Q Play for a stamp');
      else hint=L('走近柜台，按 Q 互动','Walk up to the counter and press Q');
    }
    const artist=locals?.subject;
    if(artist&&!trial&&!hunt&&!site&&!book.task){
      label=title(artist);
      hint=useTouch?L('点车铃，和街坊打招呼留影','Tap the bell for a portrait'):
        L('L 响铃，和街坊打招呼留影','L Ring to greet & photograph');
      if(artist.kind==='wind'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='cue')hint=L('再','')+press+L('，提醒右边的人',' again to warn the neighbour');
        else if(stage==='gust')hint=L('当心那阵风！','Watch the wind!');
        else if(stage==='again'||stage==='air')hint=L('看那顶红帽子','Follow the red hat');
        else if(stage==='caught')hint=L('正好接住了！','A perfect catch!');
        else if(stage==='late')hint=L('差一点就掉在地上了','Just before it hit the ground');
        else if(stage==='home'||stage==='reach')hint=L('物归原主','Back where it belongs');
        else hint=press+L('，和他们打个招呼',' to say hello');
      }
      if(artist.kind==='kick'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='cue')hint=L('再','')+press+L('，请对面换脚踢',' again for a switch kick');
        else if(stage==='again'||stage==='air')hint=L('注意接毽子的人','Watch the receiver');
        else if(stage==='switch')hint=L('换脚接住了！接下来是快传','Switched feet! Two quick returns');
        else if(stage==='watch')hint=L('等毽子飞起来','Wait for the high kick');
        else if(stage==='carry')hint=L('下次趁毽子飞起再响一次铃','Ring again on the way up next time');
        else hint=press+L('，请他们把毽子踢高',' for a high kick');
      }
      if(artist.kind==='chess'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='cue')hint=L('再','')+press+L('，提醒他看黑后',' again to hint at the queen');
        else if(stage==='again')hint=L('他注意到了这条斜线','He sees the open diagonal');
        else if(stage==='open')hint=L('白兵走到 g4，露出了空当','White pushes g4 and opens a line');
        else if(stage==='think')hint=L('看黑棋怎么走','Watch Black’s reply');
        else if(stage==='mate')hint=L('黑后走到 h4，将死！','Queen to h4. Checkmate!');
        else if(stage==='miss')hint=L('黑马走到 f6，错过了将死的机会','Knight to f6. A missed mate!');
        else if(stage==='reset')hint=L('棋手正在复盘，稍后可以再试','Setting up for another try');
        else hint=press+L('，看看这盘快棋',' to watch a game of blitz');
      }
      if(artist.kind==='pass'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='cue')hint=L('再','')+press+L('，请他传回来',' again for a return pass');
        else if(stage==='again')hint=L('马上回传！看另一边','Watch the other player');
        else if(stage==='return')hint=L('这次两个人都跳起来接球','A pair of leaping catches');
        else if(stage==='aim')hint=L('等球飞起来再响铃','Wait for the lob');
        else if(stage==='land')hint=L('接住了！下次试试空中响铃','Caught! Ring in mid-air next time');
        else hint=press+L('，请他们高抛传球',' for a lob');
      }
      if(artist.kind==='dutch'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='cue')hint=L('再','')+press+L('，请他转身跳',' again for a spin');
        else if(stage==='again')hint=L('听到车铃了，准备转身','Watch the next jump');
        else if(stage==='turn')hint=L('转身一周，双脚落地','Full turn and a clean landing');
        else if(stage==='signal')hint=L('看中间，他要跳高了','Watch the jumper');
        else if(stage==='bow')hint=L('下次跳起来时再响一次铃','Ring twice next time');
        else hint=press+L('，请他们表演双绳跳',' for a Double Dutch trick');
      }
      if(artist.kind==='diabolo'){
        const stage=locals.performance;
        const press=useTouch?L('点车铃','Tap bell'):L('按 L','Press L');
        if(stage==='air')hint=L('现在再','Now! ')+press+L('，再抛高一点',' for a higher throw');
        else if(stage==='again'||stage==='bonus')hint=L('听见了！再来一次高抛','He heard you! One more, higher');
        else if(stage==='catch')hint=L('空竹飞起来时再响铃试试','Try another bell in mid-air');
        else if(stage==='lift')hint=L('看准空竹飞起来的那一刻','Wait for the toss');
        else hint=press+L(' 开始，空中再响一次',' to start, again in mid-air');
      }
      badge=locals.album.taken.has(artist.id)?'✓':'◇';
    }
    const morning=!trial&&!hunt&&!site&&!book.task&&ride&&paperView?.stage;
    if(morning){
      badge='✉';
      label=L('佩里街的早报','The morning paper');
      if(paperView.issued(locals.album.cover)){
        label=L('这张照片上了头版','You made the front page');
        hint=useTouch?L('点「全岛」读早报','Tap Guide to read the paper'):
          L('I 看早报　W 出发','I Read the paper    W Ride');
      }else hint=morning==='offer'?
        (useTouch?L('点车铃看送报，前进就能出发','Bell for delivery · pedal to go'):
          L('L 响铃看送报　W 出发','L Watch the delivery    W Ride')):
        morning==='hello'?(useTouch?L('再点车铃，拍下邻居挥手的一刻','Ring again for a photo of the wave'):
          L('再按 L，拍下邻居挥手的一刻','L Photograph the wave')):
          (useTouch?L('随时可以滑动视角或出发','Look around or ride anytime'):
            L('移动鼠标看四周　W 出发','Mouse to look    W Ride'));
    }
    const rack=ride&&byRack?.();
    const kiosk=!rack&&ride&&bySeller?.();
    if(kiosk){
      badge='?';
      label=L('街角报亭','The newsstand');
      hint=useTouch?L('点「响铃」，问问附近有什么趣事','Tap Bell for a tip'):
        L('L 向摊主打听街坊的消息','L Ask for a local tip');
    }else if(ride&&nav.dest?.placeType==='gazette'&&(!artist||nav.dest.stop)){
      badge='↗';
      label=title(nav.dest);
      hint=nav.dest.stop?(useTouch?L('推住摇杆前进，到气球旁会停车','Ride forward to stop by the balloons'):
        L('按住 W，骑到气球旁会自动停车','Hold W to stop by the balloons')):
        L('沿地图路线骑过去，见到街坊再响铃','Follow the route, then ring to say hello');
    }
    if(news?.issued&&ride&&!site&&!trial&&!route?.active&&!book.task&&(!artist||artist.id===locals.album.cover?.site.id)){
      label=L('你的照片上了头版','You made the front page');
      badge='✉';
      hint=useTouch?L('点「全岛」读早报','Tap Guide to see the paper'):
        L('按 I 读早报，保存这张照片','I Read and save the paper');
    }
    if(rack){
      badge='✉';
      label=L('街角报箱 · 你的头版','News box · Your front page');
      hint=useTouch?L('点车铃取一份早报','Tap the bell to grab a paper'):
        L('L 取一份早报　I 地图','L Take a paper    I Map');
    }
    if(locals?.lantern?.visible&&!site&&!trial&&!hunt&&!artist&&!rack&&!morning){
      ({badge,label,hint}=locals.lantern.hud(L));
    }
    const trains=ride&&!artist&&!rack&&!kiosk?trainCount?.():-1;
    framed=trains>=0;
    if(trains>=0){
      badge='1';
      label=trains===2?L('双车同框','Two trains in view'):trains?L('列车过桥','Train on the bridge'):L('西 125 街高架站','125 Street Station');
      const ringing=useTouch?L('点「响铃」拍照','Tap Bell for a photo'):L('按 L 拍照','L Take a photo');
      const paper=railway.fresh&&locals.album.cover?.site;
      if(paper?.kind==='rail'&&(paper.count===2||trains!==2)){
        label=title(paper);badge='✉';
        hint=useTouch?L('点「全岛」读特刊　响铃重拍','Guide to read · Bell to retake'):
          L('按 I 读特刊　按 L 重拍','I Read it    L Retake');
      }else if(trains===2)hint=ringing+L('，就是现在！',' now!');
      else if(railway.approaching)hint=L('两车即将交会，','Trains approaching · ')+ringing;
      else hint=ringing+L('，试试让两列车同框',' · Try for two trains');
      bar.hidden=true;
    }
    const hour=ride&&!artist&&!rack&&!kiosk&&timepiece?.hud();
    if(hour){({badge,label,hint}=hour);bar.hidden=framed=true;}
    const visit=ride&&coffee?.hud();
    if(visit)({badge,label,hint}=visit);
    const arch=ride&&spray?.hud();
    if(arch){({badge,label,hint}=arch);bar.hidden=passing.hidden=framed=true;}
    const boat=ride&&sail?.hud();
    if(boat){({badge,label,hint}=boat);bar.hidden=framed=true;}
    if(route?.active&&ride){
      ({badge,label,hint}=route.hud());
    }
    if(waiting>1.08&&!artist&&!rack&&!kiosk&&!arch){
      if(cycle.reason==='pedestrian'||cycle.reason==='car'){
        hint=cycle.reason==='pedestrian'?L('等行人走过，就能继续骑','Give pedestrians a moment to cross'):
          coffee?.active?L('等车通过后，按住前进就能继续骑','Let traffic clear, then pedal ahead'):
          L('等车通过，或松开前进键转向','Let traffic clear or release forward to turn');
      }else if(cycle.reason==='door'){
        hint=useTouch?L('请下车后步行进店','Dismount to enter'):L('B 下车，步行进店','B Dismount to enter');
      }else hint=useTouch?L('后退一点，再转向','Back up a little to turn'):
        L('S 后退，松开后按 A 或 D 转向','S Back up, then A or D to turn');
    }
    put(main,label);put(circle,badge);put(sub,hint);
    tag.classList.toggle('busy',!!trial||!!site||!!book.task);
    tag.classList.toggle('trail',!!hunt);
    if(!path.hidden){
      if(guide){
        const {road,in:gap,turn:t}=guide;
        put(sign,guide.rejoin?(t==='left'?'↖':'↗'):arrows[t]);
        const after=gap>3&&gap+1<guide.remaining&&t!=='back';
        const action=t==='back'?L('掉头','Turn around'):t==='left'?L('左转','Left'):t==='right'?L('右转','Right'):L('直行','Straight');
        const instruction=guide.rejoin?
          (t==='left'?L('向左回到路线','Bear left to rejoin'):L('向右回到路线','Bear right to rejoin')):
          after?L(metres(gap)+' 后'+action,action+' in '+metres(gap)):action;
        if(nav.route.door){
          const side=t==='end'?L('前方','Ahead'):t==='left'?L('左侧','Left'):t==='right'?L('右侧','Right'):L('身后','Behind');
          put(turn,ride?side+' · '+(useTouch?L('下车进店','Dismount'):L('B 下车进店','B Dismount')):side+' · '+title(nav.dest));
        }else put(turn,t==='end'?title(nav.dest):instruction+(road?' · '+road:''));
        const left=trial?trial.plan.legs.slice(trial.index).reduce((sum,r)=>sum+r.length,guide.remaining):guide.remaining;
        put(remaining,L('距终点 ','To destination  ')+metres(left));
        path.classList.toggle('race',!!trial);
      }
    }
  }
  function pins({ctx:g,focus:p,cos,sin,k,rim,c,size}){
    if(!city.island||player.mode==='sleigh'||player.mode==='fly'||player.mode==='drive')return;
    const r=size/110;
    const draw=(point,type)=>{
      const dx=point.x-p.x,dz=point.z-p.z,x=(dx*cos-dz*sin)*k,y=(dx*sin+dz*cos)*k;
      if(x*x+y*y>(rim-4)**2)return;
      g.beginPath();g.fillStyle=type===4?'#bfafff':type===3?'#ffd863':type===1?'#5bfac5':type===2?'#ffa588':'#fffced';
      g.strokeStyle='#102632';g.lineWidth=.9*r;
      g.arc(c+x,c+y,type>1?1.85*r:r,0,Math.PI*2);g.stroke();g.fill();
    };
    const site=s=>{draw(s.spawn,book.target===s?3:owned(s)?1:0);};
    city.island.grid.around(p.x,p.z,245,site);
    for(const s of ctx.study.shops||ctx.study.avenue.mesh?.userData?.sites||[])if(s.enterable)site(s);
    if(player.cycling)journal.grid.around(p.x,p.z,245,s=>{if(!book.ink.has(s.id))draw(s,4);});
    for(const e of stories.entries)if(!book.found.has(e.id))draw(e,2);
  }
  return {update,reveal,collect,portrait,pins};
}
