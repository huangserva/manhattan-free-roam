import { L } from '../lang.js';
import {visorScale} from '../cycle/visor.js';
import { hourFront,faceOf } from './iron-lens.js';

export function watchmaker({prow,player,cycle,nightNow,audio,useTouch},locals,available){
  const {x,z,a,b,side}=faceOf(prow.plan);
  const ring=useTouch?L('点「响铃」','Bell'):L('按 L','L');
  const read=useTouch?L('点「全岛」','Guide'):L('按 I','I');
  const phase=useTouch?L('从 ••• 切换昼夜','••• Day/night'):L('按 T 切换昼夜','T Day/night');
  let print=null,age=Infinity,here=0,queued=false;
  const fresh=()=>age<12.5&&age>=2.036&&locals.album.cover?.site.kind==='clock';
  function near(){
    const n=side(player);
    if(!n||!available())return 0;
    const dyaw=Math.atan2(x-player.pos.x,player.pos.z-z)-player.yaw-(cycle.orbit||0);
    return Math.cos(dyaw)>-.137?n:0;
  }
  const effect=(name,v)=>audio?.streetSound?.(name,v);
  function wind(side){
    const night=!!nightNow();
    if(!prow.strike(night))return false;
    print={...hourFront(night),x,z,poseHeight:5.89,view:{x,z,a,b,side}};
    age=0;
    effect('unlatch',.68);
    return true;
  }
  return {
    origin(){
      // The plaza has room to stand back in portrait orientation.
      // Use the same field as the ride out, also on a narrow phone.
      const aspect=Math.max(.24,player.camera?.aspect||1);
      const d=Math.min(16.34,Math.max(7.53,6.96/(aspect*visorScale(aspect))));
      const X=x-d*b+1.19*a,Z=z+d*a+1.19*b;
      return {x:X,z:Z,yaw:Math.atan2(x-X,Z-z),pitch:-.039-Math.atan2(1.263,d),opening:94};
    },
    get fresh(){return fresh();},
    get time(){return age;},
    cancel(){print=null;age=Infinity;here=0;queued=false;},
    ring(){
      const side=near();
      if(!side||locals.album.active)return false;
      // Let a second ring during the return stroke start the next
      // exposure at the first possible moment. Never stack requests.
      if(!print)queued=!wind(side);
      return true;
    },
    update(dt,valid){
      here=valid?near():0;
      if(queued&&valid){
        if(!here||wind(here)){queued=false;return;}
      }
      if(!valid||!Number.isFinite(age))return;
      const last=age;age+=Math.max(0,Math.min(.1,dt));
      if(!player.cycling||Math.hypot(x-player.pos.x,z-player.pos.z)>57){
        print=null;age=Infinity;return;
      }
      if(age<2.05&&Math.floor(last*6)!==Math.floor(age*6))effect('clock',.9-age*.21);
      if(last<1.64&&age>=1.64)effect('click',.79);
      if(last<2.036&&age>=2.036&&print){
        if(!locals.album.active&&available()){
          effect('shutter',.92);
          locals.shutter(print);
        }
        print=null;
      }
      if(last<4.212&&age>=4.212)effect('sprocket',.53);
      if(last<5.222&&age>=5.222)effect('shut',.451);
    },
    hud(){
      if(!here)return null;
      const album=locals.album;
      const copies=album.hours.filter(Boolean).length;
      const badge=copies===2?'☀':copies?'½':'◷';
      const label=L('熨斗大厦的报时钟','The Flatiron clock');
      if(queued)return {badge,label,hint:L('发条复位后会自动转动','Winding for the next exposure…')};
      if(print)return {badge,label,hint:L('两根指针快要重合了…','Watch the hands meet…')};
      const night=Number(!!nightNow());
      const saved=fresh();
      const hit=album.hours[night];
      if(copies===2&&saved)return {badge,label:L('白天与午夜','Noon & midnight'),
        hint:read+L(' 读昼夜合刊',' · Read the double issue')};
      if(copies===1&&hit)return {badge,label:L(hit.site.zh,hit.site.n),
        hint:phase+L('，再响一次车铃',' · Ring again')};
      return {badge,label,hint:ring+(night?L('，看月亮升起',' · Raise the moon'):L('，给橱窗上发条',' · Wind the bicycle'))};
    }
  };
}
