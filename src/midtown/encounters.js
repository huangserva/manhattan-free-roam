import {L} from '../lang.js';
import {advance, attempt, boxes, itinerary, snowmen, within} from './encounters-route.js';
import {discoveryLights} from './encounters-lights.js';
import './encounters.css';

import {fieldNotes} from './progress.js';
const pad = n => String(n).padStart(2,'0');
const shortcut = n => '<kbd>'+n+'</kbd>';
const hints = {
  miss: L('错过了，等下一次金光。','Missed it. Try the next sweep.'),
  curb: L('从斑马线任意一端的人行道出发。','Start at either end of the crosswalk.'),
  hurry: L('去另一只邮筒旁按 K','Press K at the other mailbox'),
  brew: L('可可正在加热，请稍等。','Stay still while the cocoa warms.'),
  next: L('走近下一个雪人，再按 K。','Move to the next snowman and press K.'),
  wave: L('已对准，按 K 挥手。','In sight! Press K to wave.'),
  altitude: L('飞到 380 至 490 米高，离塔顶至少 30 米。','Fly at 380–490 m and stay 30 m clear of the spire.')
};

function panel(spots) {
  const el = document.createElement('aside');
  el.className = 'finds';
  el.hidden = true;
  el.setAttribute('aria-label',L('街头发现手册','Street journal'));
  el.innerHTML =
    '<div class="finds-line"><span>'+shortcut('J')+' <span class="finds-label"></span></span><b class="finds-total"></b></div>'+
    '<div class="finds-body">'+
      '<div class="finds-index"></div>'+
      '<div class="finds-line"><small class="finds-place"></small><span class="finds-distance"></span></div>'+
      '<strong></strong><p></p><small class="finds-caption"></small>'+
      '<div class="finds-meter"><div></div><i></i><b></b></div>'+
      '<div class="finds-route"></div>'+
      '<div class="finds-line finds-controls"><span>'+shortcut('[')+' '+shortcut(']')+' '+L('翻页','Browse')+'</span>'+
        '<span>'+shortcut('K')+' <span class="finds-track"></span></span></div>'+
    '</div>';
  document.getElementById('hud').append(el);
  const q = name => el.querySelector(name);
  const label = q('.finds-label'), count = q('.finds-total'), page = q('.finds-index');
  const place = q('.finds-place'), distance = q('.finds-distance'), title = q('strong'), text = q('p');
  const caption = q('.finds-caption'), target = q('.finds-route'), track = q('.finds-track');
  const meter = q('.finds-meter'), fill = q('.finds-meter div'), band = q('.finds-meter i'), hand = q('.finds-meter b');
  const pages = spots.map(() => page.appendChild(document.createElement('i')));
  const put = (node,str) => { if (node.textContent !== str) node.textContent = str; };
  return {el, draw({seen,open,spot,pinned,a,success,replay,guide,route}) {
    el.hidden = false;
    el.classList.toggle('finds-open',open);
    el.classList.toggle('finds-small',!spot);
    el.classList.toggle('finds-award',!!success && !open);
    put(label,open ? L('收起手册','Close journal') : L('发现手册','Street journal'));
    put(count,pad(seen.size)+' / '+spots.length);
    if (!spot) return;
    const recorded = seen.has(spot.id);
    if (open) {
      pages.forEach((node,i) => {
        node.classList.toggle('found',seen.has(spots[i].id));
        node.classList.toggle('chosen',spots[i] === spot);
      });
      put(track,pinned === spot ? L('取消追踪','Unpin') : L('追踪','Pin'));
    }
    put(place,(open ? pad(spots.indexOf(spot)+1)+'  ·  ' : '')+spot.district);
    put(distance,guide);
    put(title,(recorded ? '✦  ' : '')+spot.title);
    const message = success && !open ? spot.story : replay && !open ? L('按 K 再玩一次。','Press K to play again.') :
      (!open && hints[a?.note] || spot.hint);
    put(text,message);
    let sub = '';
    if (open && recorded) sub = spot.story;
    else if (!open && success) sub = success.newFind ?
      (seen.size === spots.length ? L('所有发现已集齐！','Collection complete!') : L('已收进发现手册','Added to your journal')) : L('再次完成','Played again');
    else if (a && !open && !replay) {
      if (['show','snow','train'].includes(spot.id)) sub = a.part+' / 3';
      if (spot.id === 'echo') sub = a.part+' / 2';
      if (spot.id === 'mile' || spot.id === 'run') sub = Math.floor(a.metres||0)+' / '+(spot.id==='mile'?42:15)+' m';
      if (a.note === 'hurry') sub = Math.ceil(a.timer)+' s';
    }
    if (!open && a && !success && !replay) {
      const extra = a.stub ? L('书签已点亮第一盏灯','Bookmark lit the first bulb') :
        a.spare ? L('玩具火车票让金带加宽','Train ticket widens the band') :
        a.sweet ? L('可可的香气能飘到 17 米外','Cocoa reaches 17 m') : '';
      if (extra) sub += (sub ? ' · ' : '')+extra;
    }
    put(caption,sub);
    put(target,route);
    meter.hidden = !a || open || !!success || replay;
    if (!meter.hidden) {
      fill.style.transform = 'scaleX('+Math.min(1,a.value)+')';
      band.hidden = hand.hidden = a.needle === undefined;
      if (!hand.hidden) {
        band.style.left = (50-a.window*100)+'%';
        band.style.width = a.window*200+'%';
        hand.style.left = a.needle*100+'%';
        meter.classList.toggle('on-beat',a.lit);
      }
    }
  }};
}

// The journal never owns player input: movement, the F route, Q stamps and
// cinematic controls always keep their normal bindings. Only K, J and [ ] are read.
export function streetEncounters({scene,player,winter,nav,audio,lightShow}) {
  const spots = itinerary(L);
  const notes=fieldNotes(spots), {seen}=notes;
  const touch = document.body.classList.contains('touch');
  if (touch) {
    const instructions = {
      page:L('轻点「跳」，接住金书签。','Tap Jump to catch the bookmark.'),
      run:L('把摇杆推到圆圈外，沿长廊跑出 15 米。','Pull beyond the stick rim and sprint 15 m.'),
      echo:L('在路口跳起，落地后再跳一次。','Tap Jump, land, then jump again.'),
      spire:L('从 ••• 选择飞行，距塔 30 至 168 米，高度 380 至 490 米，绕行四分之一圈。','Fly via •••. Circle a quarter turn at 380–490 m, 30–168 m from the spire.')
    };
    for (const s of spots) if (instructions[s.id]) s.hint = instructions[s.id];
  }
  const ui = panel(spots), lights = discoveryLights(scene);
  let current = null, pinned = null, selected = 0, open = false, suppressed = false;
  let a = null, success = null, tapped = false, waitRelease = false, replay = false, elapsed = 0;
  const mark = [{x:0,z:0}];
  const director = document.querySelector('.director-panel');
  const pos = () => player.mode === 'drive' ? player.vehicle : player.pos;
  const distance = (spot,p) => Math.hypot(spot.x-p.x,spot.z-p.z);
  const disabled = () => !player.active || player.mode === 'sleigh' || nav?.searching || (director && !director.hidden) ||
    document.body.classList.contains('winter-finale') || document.body.classList.contains('no-hud');
  function nearest(p) {
    if (!replay && current?.id === 'post' && a.part && within(current,p,player.mode,true)) return current;
    if (pinned && within(pinned,p,player.mode)) return pinned;
    let best = null, d = Infinity;
    for (const spot of spots) {
      if (!within(spot,p,player.mode)) continue;
      const r = distance(spot,p);
      if (r < d) { d = r; best = spot; }
    }
    return best;
  }
  function reset(spot) {
    current = spot;
    a = spot ? attempt(spot,seen) : null;
    replay = false;
    tapped = false;
  }
  function key(code) {
    if (disabled() || suppressed && !winter?.inShop) return false;
    if (code === 'KeyJ') {
      open = !open;
      if (open) {
        const p = pos();
        const suggested = pinned || current || spots.filter(s=>!seen.has(s.id)).sort((s,t)=>distance(s,p)-distance(t,p))[0];
        selected = Math.max(0,spots.indexOf(suggested));
      }
      tapped = false;
      waitRelease = true;
      return true;
    }
    if (open && (code === 'BracketLeft' || code === 'BracketRight')) {
      selected = (selected + spots.length + (code==='BracketLeft' ? -1 : 1)) % spots.length;
      return true;
    }
    if (code !== 'KeyK') return false;
    if (open) {
      pinned = spots[selected] === pinned ? null : spots[selected];
      open = false;
      waitRelease = true;
      tapped = false;
      if (nav?.marks === mark) nav.marks = null;
      return true;
    }
    if (winter?.inShop || !current || success) return false;
    if (replay) reset(current);
    tapped = true;
    waitRelease = false;
    return true;
  }
  function finish(p) {
    const newFind = notes.add(current.id);
    if (newFind) {
      if (seen.size%6===0) lightShow?.burst(p.x,p.z);
    }
    if (current === pinned) pinned = null;
    audio?.chime(newFind);
    const far = current.air ? 44 : 4;
    success = {age:0,newFind,x:p.x+Math.sin(player.yaw)*far,z:p.z-Math.cos(player.yaw)*far,
      y:p.y+1+(current.id==='roof' ? 3 : 0)};
  }
  function guide(p,spot) {
    const heading = player.mode === 'drive' ? player.camH+player.orbit : player.yaw;
    const angle = Math.atan2(spot.x-p.x,p.z-spot.z)-heading;
    const arrow = '↑↗→↘↓↙←↖'[(Math.round(angle*4/Math.PI)%8+8)%8];
    const d = Math.round(distance(spot,p));
    const text=d<2 ? L('附近','Here') : arrow+' '+d+' m';
    return spot.air || spot.id==='roof' ? text+' · '+Math.round(p.y ?? 0)+'/'+spot.y+' m' : text;
  }
  function update(dt,suppress=false) {
    suppressed = suppress;
    if (nav?.marks === mark) nav.marks = null;
    const readingInShop = open && winter?.inShop;
    if (disabled() || ((suppress || winter?.inShop) && !readingInShop)) {
      tapped = false;
      waitRelease = true;
      ui.el.hidden = true;
      lights.hide();
      return;
    }
    const p = pos(), held = player.key('KeyK');
    if (success && !within(current,p,player.mode,true) && distance(success,p) > (current.air ? 160 : 17)) {
      success = null;
      reset(null);
    }
    if (!held) waitRelease = false;
    let destination = pinned, localGuide;
    if (!open) {
      elapsed += dt;
      if (success && (success.age += dt) >= 3.25) {
        success = null;
        replay = true;
      }
      if (!success) {
        const nearby = nearest(p);
        if (nearby !== current) reset(nearby);
        if (current && !replay) {
          const part = a.part;
          if (advance(current,a,player,dt,tapped,!waitRelease && held)) finish(p);
          else if (a.part > part) audio?.tick(false);
        }
      }
      tapped = false;
      destination = pinned;
      if (current && !replay && !success) {
        let goal;
        if (current.id === 'post') goal = boxes[a.part ? a.target :
          (Math.hypot(p.x-boxes[0][0],p.z-boxes[0][2]) < Math.hypot(p.x-boxes[1][0],p.z-boxes[1][2]) ? 0 : 1)];
        if (current.id === 'snow') {
          goal = snowmen.filter((_,i) => !(a.stamps & (1<<i)))
            .sort(([x,,z],[u,,w]) => Math.hypot(x-p.x,z-p.z)-Math.hypot(u-p.x,w-p.z))[0];
        }
        if (goal) {
          localGuide = {x:goal[0],z:goal[2]};
          if (!pinned || pinned === current) destination = localGuide;
        }
      }
      if (current && !replay) lights.update(current,a,p,player,elapsed,success);
      else lights.hide();
    } else lights.hide();
    // Two activities use these boxes. Let the outbound postcard go first
    // unless the player has specifically tracked or started the relay.
    if (!open && !pinned && !success && current?.id==='post' && !a.part && !a.note &&
        nav?.dest?.spot?.id!=='post' && winter?.count===3 && !winter.posted) {
      lights.hide();
      ui.draw({seen,open:false,spot:null});
      return;
    }
    if (destination && nav && !nav.dest && !nav.marks && !winter?.inShop) {
      mark[0].x = destination.x;
      mark[0].z = destination.z;
      nav.marks = mark;
    }
    const spot = open ? spots[selected] : current || pinned;
    const separate = !open && pinned && pinned !== spot;
    let route = separate ? '◆ '+destination.title+'  '+guide(p,destination) : '';
    if (!open && pinned && pinned === spot && current !== spot && !success) {
      if (pinned.air && player.mode !== 'fly') route = touch ? L('从 ••• 选择飞行。','Choose flight in •••.') : L('按 V 切换到飞行。','Press V to switch to flight.');
      else if (pinned.id === 'roof') route = winter ? (touch ? L('从 ••• 前往屋顶。','Use ••• for the roof.') : L('按 5 上屋顶。','Press 5 for the roof.')) : L('飞到 192 米高的屋顶。','Land on the 192 m rooftop.');
      else if (!pinned.air && player.mode === 'fly') route = touch ? L('降至地面后从 ••• 切换到步行。','Descend, then walk via •••.') : L('靠近地面后按 V 步行。','Descend, then press V to walk.');
      else if (player.mode === 'drive' && pinned.id !== 'mile') route = touch ? L('停车后轻点「下车」。','Stop and tap Exit.') : L('停车后按 E 下车。','Stop and exit with E.');
      else route = touch ? L('打开手册，轻点 K 取消追踪。','Open Notes and tap K to unpin.') : L('J 打开手册，K 取消追踪。','J to open, K to unpin.');
    }
    ui.draw({seen,open,spot,pinned,a,success,replay,guide:spot ? guide(p,localGuide || spot):'',route});
  }
  return {key,update,spots,
    get count() { return seen.size; },
    get active() { return current?.id; },
    get tracked() { return pinned?.id; },
    get journal() { return open; },
    get selected() { return spots[selected]?.id; },
    dispose() {
      if (nav?.marks === mark) nav.marks = null;
      notes.dispose();
      ui.el.remove();
      lights.dispose();
    }
  };
}
