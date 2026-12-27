import {Vector3} from 'three';
import {L} from '../lang.js';
import {CURTAIN,measure,opening42,pilot} from './path.js';
import {cast,frontage,station,handTime,rackTime} from './stage-door.js';
import {makeCup} from './cup.js';
import {atTheKerb,passCup} from './exchange.js';

const entry='manhattan/matinee/ticket1';
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);

// A westbound bicycle can join in passing or from the guide. Everything
// after the initial optional fast travel uses the ordinary rider controls.
export function matinee(ctx,storage,lights,go){
  const {cycle:b,player:p,audio,useTouch,people}=ctx;
  if(!people?.locals?.get('coat')||!people.locals.get('suit')||!lights?.list.some(q=>q.style===0))return;
  const spots=[station(0),station(1)],castAt=[],lens=atTheKerb(ctx);
  const carry={point:new Vector3()};
  let t=0,age=0,i=0,phase='',cup,invite=false,warm=0,shows=0,fresh=false;
  const field=p.colliders.contacts;
  const objects=[0,1].flatMap(k=>frontage(field,k));
  try{shows=Math.min(9999,Math.max(0,parseInt(storage?.getItem(entry),10)||0));}catch{}
  const heard=(a,level=1)=>audio?.streetSound?.(a,level);
  function clear(){
    age=0;b.cupGrip=null;cup?.clear();lens.clear();
    i=0;phase='';invite=false;fresh=false;
  }
  function start(){
    if(!go(opening42(),true))return false;
    clear();
    phase='ride';warm=0;
    b.orbit=0;b.pitch=.109;b.lookAge=0;
    return true;
  }
  function coach(pos,h){
    if(!phase)return;
    return pilot(phase==='lights'?2:i,pos,h,b.speed,phase==='wait'||phase==='handover');
  }
  function ring(){
    if(phase==='lights'||!phase&&!invite)return false;
    if(!p.ringBell())return true;
    if(!phase){phase='ride';invite=false;}
    if(phase==='ride'&&measure(i,p.pos,p.yaw).at&&Math.abs(b.speed)<.18)phase='wait';
    if(phase==='wait'&&castAt[i]){
      phase='handover';age=0;
      if(!i)heard('boiler',.86);
    }
    return true;
  }

  function award(){
    fresh=true;shows=Math.min(9999,shows+1);warm=16;
    heard('stageDoor');
    try{storage?.setItem(entry,''+shows);}catch{}
  }
  function actors(dt){
    const current=p.camera.position;
    for(let k=0;k<2;k++){
      const inView=distance(current,spots[k])<87&&Math.abs(current.y)<56;
      if(!inView){
        if(castAt[k])castAt[k].root.visible=false;
        continue;
      }
      const actor=castAt[k]??=cast(ctx,k);
      if(!actor)continue;
      actor.root.visible=true;
      if(k===0||phase)cup??=makeCup(ctx.scene);
      const waiting=k===i&&(phase==='wait'||phase==='ride'&&distance(current,spots[k])<12);
      let clock=k===i&&phase==='handover'?age:-1;
      if(k&&warm>0)clock=20.26-warm;
      actor.update(t,dt,current,clock,waiting||!k&&invite,Math.min(9999,shows+(phase==='handover'?1:0)));
    }
  }
  function visual(){
    if(!cup)return;
    const rig=b.rig;
    const target=warm>0&&castAt[1]?.root.visible?1:0;
    cup.root.visible=false;
    if(phase&&rig&&phase!=='lights')cup.attach(rig);
    if(phase==='handover'&&castAt[i]&&rig){
      cup.root.visible=true;
      passCup(i,age,b,castAt[i],cup,carry);
    }else if(i&&(phase==='ride'||phase==='wait')){
      cup.root.visible=true;
      cup.seat(rig);
    }else if(castAt[target]?.root.visible){
      cup.root.visible=true;
      cup.root.position.copy(castAt[target].target);
      cup.root.rotation.set(-.045,spots[target].yaw,-.029);
    }
    cup.breathe(t,phase==='ride'?b.speed:0,1);
  }
  function update(dt,valid,free){
    const tick=valid?dt:0;
    t+=tick;
    if(warm>0)warm=Math.max(0,warm-tick);
    lights.applause.value=warm>0?16-warm+.301:
      phase==='handover'&&i?Math.max(0,age-3.96):0;
    if(!p.cycling&&phase)clear();
    const loc=measure(i,p.pos,p.yaw);
    invite=!!(free&&valid&&p.cycling&&!phase&&loc.remaining<22&&loc.remaining>-.24&&
      Math.abs(loc.across)<2.2&&Math.abs(loc.angle)<.58);
    if(valid&&phase){
      age+=dt;
      if(phase==='lights'){
        if(age>12||loc.m>CURTAIN+26||loc.m<CURTAIN-1)clear();
        else lens.frame(i,castAt[i],dt,true,age,cup);
      }else if(loc.off||phase!=='ride'&&(!loc.at||Math.abs(b.speed)>.68)){
        clear();
      }else if(phase==='ride'&&loc.at&&Math.abs(b.speed)<.09){
        phase='wait';age=0;
      }else if(phase==='handover'){
        const at=i?handTime[i]:rackTime[i];
        if(age>=at&&age-dt<at)heard(i?'lid':'cupCatch',.848);
        if(i&&age>=2.16&&age-dt<2.16)heard('boiler',.422);
        if(age>=(i?4.26:2.39)){
          if(i){phase='lights';award();}
          else{phase='ride';i=1;lens.clear();}
          age=0;b.cupGrip=null;
        }
      }
    }
    actors(tick);visual();
    if(valid&&castAt[i]&&(phase==='wait'||phase==='handover')){
      const done=phase==='handover';
      lens.frame(i,castAt[i],dt,done&&!i&&age>1.85,done?age:-1,cup);
    }
  }

  const ringKey=useTouch?L('点「响铃」','Tap Bell'):L('按 L','L');
  const pedal=useTouch?L('向前推住摇杆','Hold the stick forward'):L('按住 W','Hold W');
  function hud(){
    if(!phase&&!invite)return;
    const a=measure(i,p.pos,p.yaw);
    const badge=phase==='lights'?'✦':i?'2/2':'1/2';
    let label=L('最后一杯  ·  西 42 街','The Last Cup  ·  W 42nd'),hint;
    if(!phase){
      label=L('条纹伞下有人打招呼','A wave from the coffee cart');
      hint=ringKey+L('，帮忙送杯咖啡',' to deliver a coffee');
    }else if(phase==='lights'){
      label=L('「留了两张票，今晚别迟到！」','“Two tickets for you. See you tonight!”');
      hint=(useTouch?L('点「全岛」','Guide'):'I')+L(' 看戏票  ·  ',' Tickets  ·  ')+pedal+L(' 继续骑',' to ride on');
    }else if(phase==='handover'){
      label=i?L('「还是热的！谢谢你。」','“Still hot! Thank you.”'):L('「给剧院门口的丹尼，麻烦了。」','“For Dani at the Elm, please.”');
      if(i&&age>2.11)label=L('「等一下，你的票！」','“Wait! Your tickets!”');
      hint=i?L('看看剧院的灯','Watch the marquee'):L('杯子放进车把上的杯架','The cup clips onto your bars');
    }else if(phase==='wait'){
      label=i?L('「我的咖啡？」','“Is that for me?”'):L('「顺路去榆树剧院吗？」','“Going past the Elm?”');
      hint=ringKey+(i?L('，把咖啡递给丹尼',' to hand over the coffee'):L('，接过咖啡',' to take the coffee'));
    }else{
      const place=i?L('榆树剧院','Elm Theatre'):L('条纹伞下的咖啡车','Striped coffee cart');
      label=place+'  ·  '+Math.max(0,Math.round(a.remaining))+' m';
      hint=pedal+(i?L('，沿西 42 街骑到剧院',' to the theatre'):L('，到咖啡车旁停下',' to pull up at the cart'));
    }
    return {badge,label,hint};
  }
  return {clear,start,ring,coach,update,hud,objects,castAt,
    get active(){return !!phase;},get phase(){return phase;},get age(){return age;},
    get index(){return i;},get cup(){return cup;},get invite(){return invite;},
    get shows(){return shows;},get fresh(){return fresh;},read(){fresh=false;}
  };
}
