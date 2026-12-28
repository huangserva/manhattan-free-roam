// The keeper folds a boat for his last shift. Passing the three banks
// in order winds up the fountain. The rider supplies all of the power.
import {Vector3,MathUtils} from 'three';
import {L} from '../lang.js';
import {smooth} from '../neighbours/props.js';
import {castOff,drift,dockworker,station} from './circle-boat.js';
import {courtesy,pierCoach,launchPoint,lap,locate,mayJoin,islandPoint} from './circle-path.js';
const entry='manhattan/columbus/boat1';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const landed=castOff+drift;

// Track from the normal bicycle camera. The player can turn away or
// switch perspective at any point; never reset their manual look.
function followBoat(b,p){
  const aim=new Vector3();
  let head,tilt,free=true,original=1;
  function focus(zoom){
    if(Math.abs(zoom-p.camera.zoom)<.00002&&zoom!==original)return;
    p.camera.zoom=zoom;
    p.camera.updateProjectionMatrix();
  }
  function look(){
    original=p.camera.zoom;
    head=b.orbit;tilt=b.pitch;free=reduced()||p.thirdPerson;
  }
  function clear(){
    if(!free){focus(original);b.orbit=0;b.pitch=.12;}
    free=true;
  }
  function tick(dt,at,keeper,home=false){
    if(free)return;
    if(p.thirdPerson||Math.abs(head-b.orbit)>.013||Math.abs(tilt-b.pitch)>.013){
      focus(original);free=true;return;
    }
    const zoom=1+.386*smooth(at/.848)+.302*smooth((at-2.35)/.863);
    focus(home?MathUtils.damp(p.camera.zoom,original,5.17,dt):original*zoom);
    b.lookAge=0;
    const cam=p.camera.position;
    aim.copy(keeper.root.position);aim.y+=1.26;
    aim.lerp(keeper.boat.position,.25+.75*smooth((at-1.08)/.57));
    aim.y+=.035+Math.max(0,Math.sin((at-castOff)*Math.PI/drift))*.17;
    const x=aim.x-cam.x,z=aim.z-cam.z;
    const yaw=MathUtils.clamp(wrap(Math.atan2(x,-z)-p.yaw),-1.45,1.45);
    const pitch=Math.atan2(cam.y-aim.y,Math.hypot(x,z))-.039+b.slope;
    const k=1-Math.exp(-(home?4.1:at<1?4.86:12.47)*dt);
    head=b.orbit=MathUtils.lerp(head,home?0:yaw,k);
    tilt=b.pitch=MathUtils.lerp(tilt,home?.096:pitch,k);
  }
  return {look,tick,clear};
}

export function regatta(ctx,storage,go,available){
  const {circle,player:p,cycle:b,people,useTouch,audio}=ctx;
  if(!circle||!people?.locals?.get('elder'))return;
  const lens=followBoat(b,p);
  const solid=p.colliders.contacts.post('Fountain keeper',station.x,0,station.z,.335,1.77);
  const sound=(kind,gain=1)=>audio?.streetSound?.(kind,gain);
  let keeper,t=0,phase='',track,last=0,age=-1,shows=0,fresh=false,invite=false,ready=false;
  try{shows=Math.min(9999,Math.max(0,parseInt(storage?.getItem(entry),10)||0));}catch{}
  b.yieldStep=(person,step,x,z)=>{
    if((phase==='ride'||phase==='hall')&&(b.rolling||b.speed>.51||b.wait))
      return courtesy(circle.plan.span,phase,p.pos,person,step,x,z);
  };
  function clear(){
    lens.clear();
    phase='';track=null;fresh=ready=invite=false;
    age=-1;
  }
  function begin(){
    track=lap(locate(p.pos,p.yaw),circle.plan.pools);
    invite=false;phase='ride';last=b.distance;age=-1;
  }
  function start(){
    if(!go(launchPoint(),true))return false;
    begin();
    b.orbit=reduced()?0:-.418;b.pitch=.041;b.lookAge=0;
    return true;
  }
  function atrium(){
    if(!go(islandPoint(circle.plan.span,12),true))return false;
    phase='hall';last=b.distance;
    b.pitch=-.106;b.lookAge=0;
    return true;
  }
  function ring(){
    if(phase==='moored'){
      phase='farewell';
      circle.display.salute();sound('ferry',.876);
      return true;
    }
    if(!invite||!available()||!p.cycling||!mayJoin(locate(p.pos,p.yaw)))return false;
    begin();
    return true;
  }
  function coach(pos,yaw){
    if(phase==='hall'||phase==='moored'||phase==='farewell')return pierCoach(circle.plan.span,pos,yaw);
    if(!track||ready)return;
    return track.coach(pos,yaw,b.speed,phase!=='ride');
  }
  function give(){
    fresh=true;shows=Math.min(shows+1,9999);
    circle.court.flourish();
    sound('fountain',1);
    try{storage?.setItem(entry,''+shows);}catch{}
  }
  function update(dt,valid){
    const eye=p.camera.position;
    const dist=Math.hypot(eye.x-station.x,eye.z-station.z);
    const visible=dist<82&&Math.abs(eye.y)<48;
    if(phase&&!p.cycling)clear();
    if(phase==='hall'||phase==='moored'||phase==='farewell'){
      const approach=pierCoach(circle.plan.span,p.pos,p.yaw);
      if(!approach||b.speed<-.12)clear();
      else if(phase==='hall'&&approach.hold&&Math.abs(b.speed)<.116){
        phase='moored';
        if(!reduced()&&!p.thirdPerson&&Math.abs(b.orbit)<.05)b.lookAge=0;
      }
    }
    if(!visible&&!track){keeper?.hide();invite=false;return;}
    if(!keeper){
      keeper=dockworker(ctx);
      if(!keeper)return;
    }
    if(!valid)dt=0;
    t+=dt;
    if(valid){
      invite=!phase&&dist<12&&p.cycling&&available()&&mayJoin(locate(p.pos,p.yaw));
      if(phase==='ride'){
        const mark=track.stamp;
        const done=track.tick(p.pos,p.yaw,b.distance-last);
        last=b.distance;
        if(track.lost||b.speed<-.1||Math.abs(locate(p.pos,p.yaw).aim)>1.31){
          clear();
        }else if(done&&Math.abs(b.speed)<.143){
          phase='launch';age=0;lens.look();
        }else if(track.stamp>mark){
          sound('fountain',.65);
          circle.court.flourish();
        }
      }else if(phase==='launch'||phase==='card'){
        const old=age;
        age+=dt;
        if(old<castOff&&age>=castOff)sound('newsprint',.75);
        if(old<landed&&age>=landed){phase='card';give();}
        if(age>=4.02&&!p.key('KeyW')&&!p.key('ArrowUp'))ready=true;
        if(b.speed<-.13||Math.abs(b.distance-last)>2.64||Math.abs(locate(p.pos,p.yaw).aim)>.88)clear();
      }
    }
    keeper.update(dt,t,eye,age,invite||phase==='ride'&&dist<9);
    if(age>=0)lens.tick(dt,age,keeper,ready&&(!fresh||b.speed>.25));
  }
  function hud(){
    const pedal=useTouch?L('推住左摇杆向前','Hold forward'):L('按住 W','Hold W');
    const read=useTouch?L('点「全岛」','Tap Guide'):L('按 I','Press I');
    if(invite)return {badge:'✧',label:L('能借我一圈风吗？','Can I borrow a little wind?'),
      hint:useTouch?L('点车铃答应他，再往前骑','Ring to help, then pedal'):L('按 L 答应他，再按住 W','Press L to help, then hold W')};
    if(phase==='hall')return {badge:'✧',label:L('喷泉大厅','Fountain Hall'),
      hint:pedal+L(' 往里骑，看看小轮船',' · Find the little ferry')};
    if(phase==='moored')return {badge:'✧',label:L('最后一班船','The last sailing'),
      hint:useTouch?L('点车铃，送西奥一程','Ring to see Theo off'):L('按 L 响铃，送西奥一程','Ring with L to see Theo off')};
    if(phase==='farewell')return {badge:'✓',label:L('一路顺风，西奥','Fair winds, Theo'),
      hint:useTouch?L('松开踏板，左右转向离开','Stop and steer to turn around'):L('松开 W，按住 A 或 D 掉头','Release W · Hold A or D to turn')};
    if(phase==='ride'){
      const stamp=track.stamp;
      return {badge:stamp+'/3',label:stamp?L('借一圈风','A Little Wind')+'  ·  '+Math.max(0,Math.ceil(track.left()))+' m':L('能借我一圈风吗？','Can I borrow a little wind?'),
        hint:pedal+L(' 绕喷泉一圈，自动转弯',' · Follow the curve')};
    }
    if(phase==='launch')return {badge:'✧',label:L('“起风了！”','“Here comes the wind!”'),
      hint:L('松开踏板，看他放船','Ease off and watch the boat')};
    if(phase==='card'&&!fresh&&ready)return;
    if(phase==='card')return {badge:'✓',label:L('纸船出发了','The boat sets sail'),
      hint:read+L(' 收下明信片',' for your postcard')};
  }
  return {start,atrium,ring,clear,update,coach,hud,solid,read(){fresh=false;ready=true;},
    get active(){return !!phase;},get phase(){return phase;},get fresh(){return fresh;},get shows(){return shows;},
    get keeper(){return keeper;},get age(){return age;},get track(){return track;}};
}
