import * as T from 'three';
import {L} from '../lang.js';
import {grid} from '../xmas-circuit.js';
import {directory} from './addresses.js';
import {seeded} from './batch.js';
import {counterGame} from './counter-game.js';
import {counterDisplay} from './counter-display.js';
import {counterHUD} from './counter-hud.js';
import './postcard.css';

const stops=[1,4,10], postal=[grid(89,11,0),grid(89,-11,0)];
const distance=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
const yaw=Math.atan2(.8746,-.4848);
const labels=[
  L('西 50 街','West 50th Street'),L('下一家店','Next shop'),L('水星剧院','Mercury Theatre'),
  L('糖果拱门','Candy arch'),L('屋顶','Rooftop'),L('邮筒','Mailbox')
];
const glyphs=[
 '<path d="M4 7q6-3 12 1 6-4 12-1v18q-6-3-12 1-6-4-12-1ZM16 8v18M8 11l5 1m-5 3 5 1m6-4 5-1m-5 5 5-1"/>',
 '<path d="M4 21h24l-2-9h-6V7h-6v10H7v-5H5m15 5v-2h4M3 25h26"/><circle cx="10" cy="23" r="2"/><circle cx="23" cy="23" r="2"/>',
 '<path d="m16 3-7 10h3l-6 7h5l-5 5h20l-5-5h5l-6-7h3ZM16 25v4M16 9v6m-3 2 3 2 3-2"/>'
];

const signs=glyphs.map(v=>'<span class="winter-seal"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+v+'</svg></span>').join('');
function playHUD(){
  const q=document.createElement('aside');
  q.id='winter-route';
  q.innerHTML='<div class="postcard-heading">WEST 50TH &nbsp; / &nbsp; NEW YORK</div><div id="qrow"><div id="seals">'+signs+'</div><div id="trip"><b></b><small></small></div></div>'+
    '<div id="winter-travel">'+labels.map((v,i)=>'<span><kbd>'+(i+1)+'</kbd>'+v+'</span>').join('')+'</div>';
  document.getElementById('hud').append(q);
  return {q,marks:[...q.querySelectorAll('.winter-seal')],lead:q.querySelector('b'),tip:q.querySelector('small')};
}

// The light is a particle in 3-D world coordinates, with drag, gravity and a
// short tail. The post office sends a single flight over the plaza per card.
function wish(scene,sign){
  const rng=seeded(127424),p=[],v=[],t=[],c=[],len=[],z0=sign*11;
  function emit(origin,velocity,time,col,size,life){
    const color=new T.Color(col);
    for(let j=0;j<10;j++){
      p.push(...origin);v.push(...velocity);t.push(time+.018*j,life);
      c.push(color.r,color.g,color.b);len.push(size*(1-j*.088));
    }
  }
  const shades=[0xff9761,0xe5bb64,0xffecb4,0xfad090,0x9edcf4,0xff5265,0xfffaf1];
  // The player faces the letterbox, so keep the rising trail and its
  // echoes visible to the sides of the lid as well as overhead.
  for(const [dx,dz,y,start,rad,col] of [[73.8,-1.8,21.6,.09,9.1,2],[70.1,-7.4,26.6,.86,8.1,5],[74.2,6.4,22.9,1.19,8.9,4],[68.6,1.5,30.1,1.89,13.6,1],[70,8,24,2.66,10.8,0],[71,-7.9,25.1,2.66,10.1,4],[65.7,.7,32,3.16,18.8,2]]){
    const end=grid(dx,sign*dz,y);
    const from=grid(88.68,z0,4.26);
    for(let j=0;j<44;j++){
      const f=j/44,pt=end.map((val,k)=>val*f+(1-f)*from[k]);pt[1]+=1.75*Math.sin(Math.PI*f);
      emit(pt,[rng()*.32-.16,-.16,rng()*.32-.16],start+f*.94,0xffda87,2+.88*rng(),.415);
    }
    for(let i=0;i<(col===2?355:258);i++){
      const u=rng()*Math.PI*2,h=2*rng()-1,r=(.82+.36*rng())*rad,l=r*Math.sqrt(1-h*h);
      emit(end,[Math.cos(u)*l,h*r+3.851,Math.sin(u)*l],start+.94+rng()*.044,shades[i%5===0?6:col],2.02+rng()*1.1,1.23+rng()*.91);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [k,d,dim] of [['position',p,3],['velocity',v,3],['start',t,2],['shade',c,3],['size',len,1]])geo.setAttribute(k,new T.Float32BufferAttribute(d,dim));
  const clock={value:0};
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock},vertexShader:`
    uniform float clock; attribute vec3 velocity,shade; attribute vec2 start; attribute float size;varying vec3 ink;
    void main(){
      float dt=clock-start.x;
      if(dt<0.||dt>start.y){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;ink=vec3(0.);return;}
      vec3 xyz=position+velocity*(1.-exp(-dt*1.216))*.822;
      xyz.y-=1.908*dt*dt;
      vec4 q=modelViewMatrix*vec4(xyz,1.);
      gl_Position=projectionMatrix*q;
      gl_PointSize=clamp(size*117./max(.5,-q.z),1.,12.);
      ink=shade*1.88*(1.-smoothstep(.26,start.y,dt))*size*.318;
    }`,fragmentShader:`
      varying vec3 ink;
      void main(){float w=max(0.,1.-length(gl_PointCoord*2.-1.));gl_FragColor=vec4(ink*w*w,1.);}
    `});
  const pixels=new T.Points(geo,mat);pixels.frustumCulled=false;pixels.name='Fifth Avenue • holiday postmark';scene.add(pixels);
  return dt=>{
    clock.value+=dt;
    if(clock.value>6.89){scene.remove(pixels);geo.dispose();mat.dispose();return false;}
    return true;
  };
}

// This entry point is optional. Starting a normal roam never adds prompts,
// changes spawn, intercepts keys, or reserves a space outside a shop.
export function winterTour({player:s,study,scene,camera,toast,xmas,audio,leaveCar,showOpening=true,placePlayer=true}){
  const touch=document.body.classList.contains('touch');
  const {q,marks,lead,tip}=playHUD();
  const nearby=study.shops??study.avenue.mesh?.userData.sites??[];
  const shops=stops.map(id=>nearby.find(o=>o.id===id)).filter(Boolean);
  const stamp=new Set(),panels=new Map(),showCounter=counterHUD(q);
  let game=null;
  const hero=grid(-124.1,37.72,2.41),focus=grid(-87,49.3,5.4);
  let cameraCut=null,first=showOpening,lastText='',lastTip='',posted=false,updateSpark=null;
  function move(pos,heading,pitch=.036,third=false){
    cameraCut=null;cancel();
    if(s.mode==='drive' && !leaveCar())return;
    if(s.mode==='sleigh')s.dismount();
    s.keys.clear();s._follow=null;s.mode='walk';s.vel.set(0,0,0);s.pos.fromArray(pos);
    s.yaw=s.figure.h=heading;s.pitch=pitch;s.thirdPerson=third;
    s.onGround=false;s.hideNear=false;s.figure.air=0;
    study.update(s.pos);s.update(0);study.update(camera.position);
  }
  function plan(key){
    if(key===1)move(grid(-144,47.26,1.7),yaw,.021,true);
    if(key===2){
      const o=shops.find(shop=>!stamp.has(shop.id));
      if(o)move([o.x+Math.sin(o.heading)*2.56,1.7,o.z+Math.cos(o.heading)*2.56],-o.heading,-.229);
      else plan(6);
    }
    if(key===3)move(grid(-90.32,46.94,1.7),yaw-.236,.122,true);
    if(key===4)move(grid(92.46,.14,1.7),yaw-Math.PI,.103,true);
    if(key===5){
      const a=.501063294474357,c=Math.cos(a),n=Math.sin(a);
      move([644.3+20.1*c-12.9*n,191.72,-310.4+20.1*n+12.9*c],a+Math.atan2(-11.1,3.9),.156);
      // Show the actual mission chimney, with the timer paused until mounted.
      if(s.mode==='walk'&&!xmas.gifts.running)xmas.gifts.begin(s.colliders,s.pos);
    }
    if(key===6)move(grid(94,11,1.7),yaw-Math.PI,.149,true);
  }
  function inside(counter=false){
    if(s.mode!=='walk'||s.pos.y>3.3||!study.avenue.on)return;
    return shops.find(o=>{
      const dx=s.pos.x-o.x,dz=s.pos.z-o.z,a=Math.sin(o.heading),b=Math.cos(o.heading);
      const d=dx*a+dz*b,x=Math.abs(dx*b-dz*a);
      if(counter)return x<1.18 && d<-1.2 && d>-2.46;
      return x<2.57 && d<-.61 && d>-3.71;
    });
  }
  function closestBox(){
    const [a,b]=postal;
    return distance(s.pos,a[0],a[2])<=distance(s.pos,b[0],b[2])?0:1;
  }
  function nearBox(){return postal.findIndex(([x,,z])=>distance(s.pos,x,z)<2.975);}
  function approachTip(){
    return touch?L('推动摇杆走近红邮筒','Use the stick to approach the red mailbox'):
      L('按住 W 走近红邮筒','Hold W to approach the red mailbox');
  }
  function cancel(){
    if(!game)return;
    const panel=panels.get(game.shop);
    if(game.won){
      game.tick(2);
      panel(game);
    }else panel(counterGame(game.shop));
    game=null;
    showCounter(null);
  }
  function result(event){
    if(!event)return;
    if(event==='stamp'){
      stamp.add(game.shop);
      marks[stops.indexOf(game.shop)].classList.add('inked');
      toast(L(directory[game.shop][0]+'  已盖章',directory[game.shop][0]+'  stamped'),1.52);
      if(game.shop===1)audio?.toss();
      if(game.shop===10)audio?.door();
      audio?.chime(false);
    }else if(event==='retry')audio?.miss();
    else audio?.tick(event==='full');
  }
  function operate(code,released){
    if(!s.active||!s.onGround||!game||game.won||inside(true)?.id!==game.shop)return false;
    const choose=game.shop===1&&(code==='ArrowLeft'||code==='ArrowRight');
    if(code!=='KeyQ'&&!choose)return false;
    // Non-shop bindings stay available. A book choice must not strafe
    // the player even in hosts that add a key before invoking this hook.
    s.keys.delete(code);
    result(released?game.release(code):game.press(code));
    panels.get(game.shop)(game);
    showCounter(game);
    return true;
  }
  function post(){
    if(!s.active||!s.onGround||s.pos.y>3.3||posted)return;
    if(nearBox()===-1){
      const [x,,z]=postal[closestBox()];
      if(stamp.size===3&&distance(s.pos,x,z)<10){
        toast(L('走近红邮筒后按 Q 寄信','Come closer, then use Q to send the card.'),1.6);
      }
      return;
    }
    if(stamp.size!==3){
      toast(L('还缺 '+(3-stamp.size)+' 枚邮戳，按 2 去下一家店。','You need all three stamps. Press 2 for the next shop.'),1.8);
      return;
    }
    posted=true;
    const side=nearBox()===0?1:-1;
    updateSpark=wish(scene,side);
    cameraCut={side,time:0,yaw:s.yaw,pitch:s.pitch};
    q.classList.add('sent');
    toast(L('平安夜快乐，最后那场烟花送给大家。','Merry Christmas. These fireworks are for you.'),5.75);
  }
  function notice(a,b){
    if(a!==lastText)lead.textContent=lastText=a;
    if(b!==lastTip)tip.textContent=lastTip=b;
  }
  const onRoof=()=>s.mode==='walk'&&s.pos.y>190&&s.pos.y<205&&distance(s.pos,659,-294)<25;
  function update(dt){
    if(updateSpark&&!updateSpark(dt))updateSpark=null;
    if(cameraCut){
      cameraCut.time+=dt;
      if(!updateSpark||s.mode!=='walk'||s.speed>1.5||Math.abs(s.yaw-cameraCut.yaw)+Math.abs(s.pitch-cameraCut.pitch)>.114)cameraCut=null;
    }
    document.body.classList.toggle('winter-finale',!!cameraCut);
    const visible=s.active&&s.mode==='walk'&&!s.cycling&&!cameraCut;
    if(q.hidden===visible)q.hidden=!visible;
    if(!visible){cancel();return;}
    // A new visit starts when close enough to use the front of the counter.
    // Losing reach, leaving the shop or pausing also releases a wound spring.
    const desk=s.onGround&&inside(true);
    if(game&&desk?.id!==game.shop)cancel();
    if(onRoof()){
      notice(L('东中城屋顶','Midtown East rooftop'),touch?L('从 ••• 乘坐雪橇或回到街口','Ride the sleigh via •••'):L('R 乘雪橇  ·  X 投礼物  ·  1 返回街口','R  Ride    ·    X  Deliver    ·    1  To West 50th'));return;
    }
    if(posted){
      notice(L('明信片已寄出','Postcard sent'),touch?L('从 ••• 切换昼夜和视角','Change time and view via •••'):L('T 切换昼夜  ·  C 切换视角  ·  H 隐藏界面','T  Day / night   ·   C  Camera   ·   H  Hide controls'));return;
    }
    const here=inside(),next=shops.find(o=>!stamp.has(o.id));
    // Fast travel can place the player in front of a reserved address
    // before its brass display is attached. Offer directions immediately,
    // but leave the controls and shop equipment alone until it is visible.
    if(!study.avenue.mesh&&shops.some(o=>s.pos.y<3.3&&distance(s.pos,o.x,o.z)<15)){
      notice(L('西 50 街','West 50th Street'),study.avenue.error
        ?L('店铺加载失败，请重新载入游戏','Shops unavailable. Reload the game to retry.')
        :L('店铺正在开门…','The shops are opening…'));
      return;
    }
    if(study.avenue.on&&panels.size<shops.length)for(const shop of shops){
      if(!panels.has(shop.id)&&distance(s.pos,shop.x,shop.z)<6&&s.pos.y<3.3){
        const panel=counterDisplay(shop);
        panel(counterGame(shop.id));
        panels.set(shop.id,panel);
      }
    }
    if(desk&&!game&&panels.has(desk.id)&&!stamp.has(desk.id))game=counterGame(desk.id);
    if(game&&(!game.won||game.age<1.1)){
      result(game.tick(dt));
      panels.get(game.shop)(game);
      const hint=showCounter(game);
      if(hint){notice(directory[game.shop][0],hint);return;}
    }
    if(!next&&shops.length<3){notice(L('西 50 街','West 50th Street'),touch?L('从 ••• 返回街口','Go back via •••'):L('按 1 返回街口','Press 1 to return'));return;}
    if(here&&!stamp.has(here.id))notice(directory[here.id][0],L('走到柜台前，完成挑战盖章','Walk up to the counter to earn a stamp'));
    else if(here&&!next)notice(L('三枚邮戳已集齐','All three stamps collected'),touch?L('从 ••• 前往第五大道邮筒','Choose Mailbox in •••'):L('到第五大道寄信，或按 6 直达邮筒','Head to Fifth Avenue or press 6 for the mailbox'));
    else if(here)notice(L('已收集 '+stamp.size+' / 3 枚邮戳',stamp.size+' of 3 stamps collected'),touch?L('向后退出，或从 ••• 前往下一家店','Back out or choose Next shop in •••'):L('按 S 退出店铺，或按 2 直达下一站','S   Back out     /     2   Next stop'));
    else if(!next&&nearBox()>=0&&s.pos.y<3.3)notice(L('第五大道邮筒','Fifth Avenue mailbox'),L('按 Q 寄出明信片','Q   Post your card'));
    else{
      const [x,,z]=next?[next.x,0,next.z]:postal[closestBox()];
      const turn=Math.atan2(x-s.pos.x,s.pos.z-z)-s.yaw;
      const dir='↑↗→↘↓↙←↖'[(Math.round(turn*4/Math.PI)%8+8)%8];
      const d=distance(s.pos,x,z),target=next?directory[next.id][0]:L('第五大道邮筒','Fifth Avenue mailbox');
      let hint;
      if(next){
        hint=d<5?L('穿过玻璃门，进店盖章','Step through the glass doors'):
          touch?L('收集三枚邮戳，••• 可直达店门','Three stamps · Next shop via •••'):
          L('收集三枚邮戳  ·  按 2 直达店门','Collect three stamps   ·   2   To the door');
      }else if(d<10 && s.pos.y<3.3){
        hint=dir==='↑'?approachTip():L('沿箭头走近红邮筒','Follow the arrow to the red mailbox');
      }else{
        hint=touch?L('从 ••• 前往邮筒寄信','Choose Mailbox in •••'):
          L('按 6 前往第五大道邮筒','Press 6 for the Fifth Avenue mailbox');
      }
      notice(target+'   '+dir+'  '+Math.round(d)+' m',hint);
    }
  }
  // A ride has its own spawn. Avoid a transient trip that streams the entire avenue.
  if(placePlayer)plan(1);
  return {
    plan,update,onRoof,cancel,
    get inShop(){return !!inside();},
    get stamps(){return stamp;},get count(){return stamp.size;},get posted(){return posted;},
    key(code){
      if(/^Digit[1-6]$/.test(code)){plan(+code.slice(-1));return true;}
      if(operate(code,false))return true;
      if(code==='KeyQ'&&s.mode==='walk'){post();return true;}
      return false;
    },
    keyUp(code){
      if(code!=='KeyQ')return;
      if(!operate(code,true)&&game?.winding)cancel();
    },
    opening(){
      // A separate shot over the kerb frames the two mailboxes and the
      // sparks. Turning the mouse or moving cancels the shot immediately.
      if(cameraCut){
        const {time,side}=cameraCut,f=T.MathUtils.smoothstep(time,0,2.2);
        camera.position.fromArray(grid(95.66+.72*f,side*(4.7-2.87*f),2.93+.727*f));
        camera.lookAt(...grid(71,-.4*side,13.72+9.62*f));
        camera.updateMatrixWorld();return;
      }
      if(s.active){first=false;return;}
      if(first){camera.position.fromArray(hero);camera.lookAt(...focus);camera.updateMatrixWorld();}
    }
  };
}
