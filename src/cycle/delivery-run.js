import {Vector3} from 'three';
import {L} from '../lang.js';
import {frontStep,paceTo,startFor,stops,toStop} from './delivery-stops.js';
import {doorLens} from './door-lens.js';
import {rolledCopy} from './newsbag.js';
import {sendTo} from './broadsheet.js';
import {readers} from '../neighbours/readers.js';

// A voluntary paper route through the normal street simulation. The
// rider chooses when to pedal, ring and leave. Nobody gets teleported
// at a doorstep. A deliberate restart returns to the approach.
export function paperRun(ctx,subscriber,locals,go){
  const {player:p,cycle:b,blocks,useTouch}=ctx;
  const lens=doorLens(ctx),hand=new Vector3();
  let active=false,index=0,stage='',roll,arc,elapsed=0,again=0,raised=0;
  let released=false,issue=null,answer=false,blocked=false,rack;
  const target=()=>stops[index];
  const here=()=>toStop(target(),p.pos,p.yaw);
  const onward=()=>p._axes().f>0;
  const ready=()=>here().close&&Math.abs(b.speed)<.105;
  const published=()=>!!(issue&&locals.album.cover!==issue.last&&locals.album.cover?.site.kind==='reader');
  function reset(){
    stage='ride';blocked=false;arc=null;issue=null;answer=false;again=0;elapsed=0;
    b.toss=null;
    if(roll)roll.visible=false;
  }
  function cancel(){
    if(!active)return;
    lens.close();active=false;reset();rack?.stow();
  }
  function start(n=0){
    if(!go(startFor(n),true))return false;
    index=n;
    subscriber.clear();reset();active=true;
    rack=b.rig?.issuePapers?.(locals.stoops.press);
    rack?.set(index,false);
    return true;
  }
  // Brake with W held and let a deliberate, fresh press take the
  // rider to the next stop. Reverse and manual steering always work.
  function coach(pos,yaw){
    if(!active||stage==='done')return;
    return paceTo(target(),pos,yaw,stage!=='ride');
  }
  function toss(dt){
    const {rig}=b,side=target().side;
    if(!arc){
      const joint=rig?.rider?.bones[side>0?'RightHandMiddle1':'LeftHandMiddle1'];
      if(joint){
        joint.bone.getWorldPosition(hand);hand.y-=.017;
      }else{
        // First-person fallback when the skinned rider did not load.
        const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
        hand.set(p.pos.x+c*side*.56+s*.411,p.pos.y-.204,p.pos.z+s*side*.56-c*.411);
      }
      roll??=rolledCopy(ctx.scene,locals.stoops.press);
      roll.visible=true;roll.position.copy(hand);
      roll.rotation.set(0,Math.PI*.5-p.yaw,0,'YXZ');
      const gesture=b.toss;
      again=Math.max(0,again-dt);
      if(gesture.age>=.57&&!again){
        const step=frontStep(blocks,target());
        if(step)arc=sendTo(ctx,hand.clone(),p.yaw,step);
        again=.16;
      }
      gesture.age=Math.min(.59,gesture.age+dt);
      raised+=dt;
      if(!arc&&raised>3.6){reset();blocked=true;return;}
      if(arc)ctx.audio?.streetSound?.('newsprint',.4);
      return;
    }
    if(!arc.landing.owner.visible){reset();return;}
    const was=elapsed;
    elapsed=Math.min(arc.settle,elapsed+dt);
    const q=arc.sample(elapsed);
    roll.position.set(q.x,q.y,q.z);
    roll.rotation.set(q.spin,q.angle,0,'YXZ');
    if(was<arc.duration&&elapsed>=arc.duration)ctx.audio?.streetSound?.('bundle',.87);
    if(elapsed>=arc.settle){
      if(!subscriber.accept(arc,roll,target())){reset();blocked=true;return;}
      roll.visible=false;
      stage='steps';
    }
  }
  function update(dt,valid){
    if(!active)return;
    if(!p.cycling||ctx.nav.dest||ctx.nav.searching){cancel();return;}
    if(!valid||!dt)return;
    if(stage!=='ride'&&stage!=='done'&&(Math.abs(b.speed)>.42||!here().close)){
      if(stage==='toss')reset();
      else if(index+1===stops.length){stage='done';again=0;}
      else{index++;reset();}
    }
    if(b.toss&&arc&&(b.toss.age+=dt)>1.14)b.toss=null;
    if(stage==='toss')toss(dt);
    const reader=subscriber.current;
    if(stage==='steps'&&reader?.pose.read>.8){stage='hello';released=!onward();}
    if(stage==='hello'){
      if(answer&&!published()&&!locals.album.active)answer=false;
      if(!onward())released=true;
      if(released&&onward()){
        if(index+1===stops.length){stage='done';again=0;}
        else{index++;reset();}
      }
    }
    if((stage==='steps'||stage==='hello')&&!reader)reset();
    const delivered=stage==='steps'||stage==='hello'||stage==='done';
    rack?.set(index+Number(delivered),stage==='toss');
    lens.update(dt,arc,elapsed,reader,stage==='ride'||stage==='done');
    if(stage==='done'&&(again+=dt)>.54)cancel();
  }
  function ring(){
    if(!active)return false;
    if(stage==='ride'&&(here().off||here().remaining<=.16&&!here().close)){
      start(index);
      return true;
    }
    if(!p.ringBell())return true;
    if(stage==='ride'){
      if(!ready()){locals.ring();return true;}
      const step=frontStep(blocks,target());
      if(!step){blocked=true;return true;}
      lens.start(step);stage='toss';raised=0;again=0;
      b.toss={side:target().side,age:0};blocked=false;
    }else if(stage==='hello'){
      const visitor=subscriber.ring();
      if(visitor){
        issue={last:locals.album.cover};
        answer=locals.ring(visitor);
      }
    }
    return true;
  }
  function hud(){
    const {remaining,off,close}=here(),stop=target();
    const badge=(index+1)+'/'+stops.length;
    const ring=useTouch?L('点「响铃」','Bell'):'L';
    const forward=useTouch?L('前进','Pedal'):'W';
    const page=useTouch?L('全岛','Guide'):'I';
    const street=L('佩里街 '+stop.number+' 号',stop.number+' Perry St');
    const side=stop.side<0?L('左','Left'):L('右','Right');
    let label=street+'  ·  '+side,hint;
    if(stage==='ride'){
      if(off||remaining<=.16&&!close)hint=ring+L(' 回到这段街口',' Return to this stop');
      else if(ready()){
        if(blocked)hint=L('等路人走过，再'+(useTouch?ring:'按 L'),'Let people pass, then '+ring);
        else hint=ring+L(' 给 '+stop.number+' 号送报',' Deliver to No. '+stop.number);
      }else{
        label=street+'  ·  '+Math.max(0,Math.ceil(remaining))+' m';
        hint=useTouch?L('往前推住摇杆，到门前会停车','Hold the stick forward · auto brake'):
          L('按住 W 骑行，到门前会停车','Hold W to ride · auto brake');
      }
    }else if(stage==='toss'){
      label=L(readers[index].zh,readers[index].n);
      hint=raised>1&&!arc?L('等路人走过…','Waiting for a clear throw…'):L('看台阶！','Watch the steps!');
    }else if(stage==='steps'){
      hint=L('邻居来取报了','Here comes your neighbour');
    }else{
      const next=index===stops.length-1?L('自由骑行','Free ride'):L('下一户','Next');
      if(index===stops.length-1)label=L('三份早报都送到了','All three delivered');
      if(answer)label=L(...readers[index].line);
      const printed=locals.album.clippings.size===readers.length;
      hint=(!released?L('松开前进键','Release forward'):
        published()?page+(printed?L(' 看合刊',' Special'):L(' 看头版',' Paper')):answer?L('正在冲印…','Printing…'):ring+L(' 打招呼留影',' Wave & snap'))+
        '   '+forward+' '+next;
    }
    return {badge,label,hint};
  }
  return {start,cancel,coach,update,ring,hud,get active(){return active;},
    get target(){return active?target():null;},get stage(){return active?stage:'';},
    get arc(){return arc;},get elapsed(){return elapsed;},get issued(){return published();}};
}
