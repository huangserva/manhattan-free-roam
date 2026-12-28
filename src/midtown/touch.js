import {L} from '../lang.js';
import './touch.css';

// The pad, the look surface and held actions have independent pointer IDs.
// All actions go through the same game functions as the keyboard.
export function touchInput({player, winter, encounters, canvas, down, up, island}) {
  const pad = document.createElement('aside');
  pad.id = 'pad';
  pad.hidden = true;
  document.body.appendChild(pad);
  const menu = document.createElement('div');
  menu.id = 'pad-menu';
  menu.hidden = true;
  const control = (parent, code, label, hint = label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.code = code;
    b.setAttribute('aria-label', hint);
    b.textContent = label;
    parent.appendChild(b);
    return b;
  };
  const row = (name) => {
    const strip = document.createElement('div');
    strip.id = 'pad-' + name;
    pad.appendChild(strip);
    return strip;
  };
  const head = row('head');
  // Switch on click. Revealing the overlay on pointerdown can make the
  // same touch land on Resume when the browser synthesises a click.
  const pause = control(head,'Escape','Ⅱ',L('暂停','Pause'));
  pause.addEventListener('click',()=>{ if (player.active) down('Escape'); });
  const guide=island?.atlas?control(head,'KeyI',L('全岛','Guide')):null;
  const book = control(head,'KeyJ',L('手册','Notes'));
  const more = control(head,'menu','•••',L('操作和地点','Controls and places'));
  more.setAttribute('aria-expanded','false');
  const joy = row('stick');
  joy.innerHTML = '<i></i>';
  const knob = joy.firstElementChild;
  const actions = row('actions');
  const context = control(actions,'KeyQ','Q');
  const cycle = control(actions,'KeyB',L('骑车','Bike'));
  const find = control(actions,'KeyK','K');
  const jump = control(actions,'Space',L('跳','Jump'));
  const enter = control(actions,'KeyE',L('上车','Drive'));
  const descend = control(actions,'KeyQ','↓',L('下降','Descend'));
  const flip = row('arrows');
  const back = control(flip,'ArrowLeft','←',L('上一项','Previous'));
  const next = control(flip,'ArrowRight','→',L('下一项','Next'));
  if (winter) {
    const labels = document.querySelectorAll('#winter-travel span');
    labels.forEach((item,i) => control(menu,'Digit'+(i+1),item.lastChild.textContent));
    menu.appendChild(document.createElement('hr'));
  }
  const fly = control(menu,'KeyV',L('切换飞行','Fly / walk'));
  const view = control(menu,'NextSky',L('下一个观景点','Next viewpoint'));
  const cruise=control(menu,'KeyO',L('空中环游 / 停留','Flyover / stop'));
  view.hidden=cruise.hidden=true;
  const sleigh = control(menu,'KeyR',L('乘坐雪橇','Ride sleigh'));
  const camera = control(menu,'KeyC',L('切换视角','Camera'));
  control(menu,'KeyT',L('切换昼夜','Day / night'));
  control(menu,'KeyM',L('切换声音','Sound'));
  control(menu,'KeyP',L('拍明信片','Photo album'));
  control(menu,'KeyF',L('搜索地点','Find a place'));
  control(menu,'KeyN',L('小地图','Map'));
  control(menu,'KeyG',L('灯光秀','Lights'));
  pad.appendChild(menu);

  const held = new Map();
  let walking = null, looking = null, x = 0, y = 0;
  const motion = new Set();
  const key = (code, on) => {
    if (on === motion.has(code)) return;
    if (on) {
      motion.add(code);
      down(code);
    } else {
      motion.delete(code);
      up(code);
    }
  };
  function move(e) {
    const bounds = joy.getBoundingClientRect(), r = bounds.width/2;
    const dx = e.clientX - (bounds.x+r), dy = e.clientY - (bounds.y+r);
    const len = Math.hypot(dx,dy), f = Math.min(1,.62*r/Math.max(1,len));
    knob.style.transform = 'translate('+dx*f+'px,'+dy*f+'px)';
    const threshold = Math.max(.21*r,.38*len);
    key('KeyA',dx < -threshold);
    key('KeyD',dx > threshold);
    key('KeyW',dy < -threshold);
    key('KeyS',dy > threshold);
    key('ShiftLeft',len>r*1.12);
  }
  function show(open) {
    menu.hidden = !open;
    more.setAttribute('aria-expanded',String(open));
  }
  function stop() {
    for (const code of motion) up(code);
    motion.clear();
    walking = null;
    knob.style.transform = '';
  }
  function release() {
    looking = null;
    stop();
    for (const {code,button} of held.values()) {
      button.classList.remove('held');
      up(code);
    }
    held.clear();
    show(false);
  }
  menu.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!player.active || !button) return;
    show(false);
    down(button.dataset.code);
    up(button.dataset.code);
  });
  // Modal sheets open on the completed tap. Moving the controls out
  // from under the finger on pointerdown may send a second, synthetic
  // click to the puzzle. Preserve holds (flight, delivery, and timers).
  const opensTrade=()=>player.mode==='walk'&&!player.cycling&&context.dataset.code==='KeyQ'&&island?.atTrade;
  function tap(code){if(player.active){down(code);up(code);}}
  guide?.addEventListener('click',()=>tap('KeyI'));
  let pendingTrade=false;
  context.addEventListener('click',()=>{
    const shouldOpen=pendingTrade&&opensTrade();pendingTrade=false;
    if(shouldOpen)tap('KeyQ');
  });
  context.addEventListener('pointercancel',()=>{pendingTrade=false;});
  pad.addEventListener('pointerdown', e => {
    if (!player.active || e.target === pause || e.target===guide || menu.contains(e.target)) return;
    if(e.target===context){
      pendingTrade=!!opensTrade();
      if(pendingTrade)return;
    }
    e.preventDefault();
    if (joy.contains(e.target)) {
      if (walking !== null) return;
      show(false);
      walking = e.pointerId;
      joy.setPointerCapture(e.pointerId);
      move(e);
      return;
    }
    const button = e.target.closest('button');
    if (!button) return;
    const code = button.dataset.code;
    if (code === 'menu') { show(menu.hidden); return; }
    if ([...held.values()].some(k=>k.code===code)) return;
    button.setPointerCapture(e.pointerId);
    button.classList.add('held');
    held.set(e.pointerId,{code,button});
    down(code);
  });
  canvas.addEventListener('pointerdown', e => {
    if (looking !== null || !player.active || e.pointerType==='mouse') return;
    e.preventDefault();
    show(false);
    looking = e.pointerId;
    x = e.clientX;
    y = e.clientY;
    canvas.setPointerCapture(looking);
  });
  window.addEventListener('pointermove',e=>{
    if (!player.active) return;
    if (e.pointerId === walking) move(e);
    if (e.pointerId === looking) {
      player.look((e.clientX-x)*2.3,(e.clientY-y)*1.78);
      x=e.clientX;
      y=e.clientY;
    }
  });
  function end(e) {
    if (e.pointerId === walking) stop();
    if (e.pointerId === looking) looking = null;
    const action = held.get(e.pointerId);
    if (!action) return;
    held.delete(e.pointerId);
    action.button.classList.remove('held');
    if (e.type === 'pointercancel') winter?.cancel();
    up(action.code);
  }
  window.addEventListener('pointerup',end);
  window.addEventListener('pointercancel',end);
  window.addEventListener('lostpointercapture',end);
  const counter = document.getElementById('winter-action');
  const label = (node, value) => {
    if (node.textContent !== value) {
      node.textContent = value;
      node.setAttribute('aria-label',value);
    }
  };
  let previous = '';
  function update() {
    const showPad = player.active && !document.body.classList.contains('no-hud');
    if (pad.hidden === showPad) pad.hidden = !showPad;
    if (!showPad) return;
    const ride = player.mode === 'sleigh', car = player.mode === 'drive', walk = player.mode === 'walk';
    const select = !counter?.hidden && counter?.dataset.shop==='1';
    const journal = encounters.journal && !ride;
    const unpin = journal && encounters.selected === encounters.tracked;
    const riding=player.cycling;
    const shop=!!document.querySelector('.mh-street:not([hidden])')&&!!island?.shops?.length;
    const canEnter = !riding&&(car && player.speed<3 || walk && document.getElementById('prompt').classList.contains('show'));
    const tag = [player.mode,riding,shop,island?.modal,island?.atTrade,journal,unpin,select,canEnter,encounters.active,winter?.inShop].join('/');
    if (previous === tag) return;
    previous = tag;
    flip.hidden = !journal && !select;
    back.dataset.code = journal?'BracketLeft':'ArrowLeft';
    next.dataset.code = journal?'BracketRight':'ArrowRight';
    book.hidden = ride;
    descend.hidden = !ride;
    jump.hidden = false;
    enter.hidden = !canEnter;
    fly.hidden = ride || car;
    view.hidden=cruise.hidden=player.mode!=='fly'||!player.colliders.water;
    sleigh.hidden = car;
    camera.hidden = !walk;
    cycle.hidden=!walk||journal||select||!!winter?.inShop;
    label(cycle,riding?L('下车','Off'):L('骑车','Bike'));
    context.hidden = car || journal;
    find.hidden = ride || (!journal && (!encounters.active || !!winter?.inShop));
    context.dataset.code = riding?'KeyL':ride ? 'KeyX' : 'KeyQ';
    label(book,journal?L('收起','Close'):L('手册','Notes'));
    label(enter,car?L('下车','Exit'):L('上车','Drive'));
    label(sleigh,ride?L('离开雪橇','Leave sleigh'):L('乘坐雪橇','Ride sleigh'));
    label(jump,car||riding?L('刹车','Brake'):walk?L('跳','Jump'):'↑');
    label(context,riding?L('响铃','Bell'):ride?L('投递','Drop'):island?.atTrade?L('挑战','Play'):walk?'Q':'↓');
    label(find,journal?'K · '+(unpin?L('取消','Unpin'):L('追踪','Pin')):'K');
  }
  return {enabled:true, update, release};
}
