// Map anchors use the same rotated street grid as the holiday props. Y is
// the object to illuminate or look at, not necessarily where the player stands.
import {grid, toGrid} from '../xmas-circuit.js';

export const snowmen = [[8, 905, 20], [-6, 889, 12.4], [20, 893, 9]].map(([e,n,y]) => grid(e,n,y));
export const boxes = [grid(89,11,4.2), grid(89,-11,4.2)];
const mast = grid(17,-1281,420);

export function itinerary(L) {
  const spot = (id, [x,y,z], r, district, title, hint, story, air = false) =>
    ({id, x,y,z, r, district, title, hint, story, air});
  const west = L('西 50 街','West 50th');
  const plaza = L('洛克菲勒中心','Rockefeller Plaza');
  return [
    spot('page', grid(-140.35,47.1,2.65), 7, west + ' · Hart & Hill',
      L('风里的书签','A loose bookmark'),
      L('按空格跳起，接住金书签。','Jump with Space to catch the gold bookmark.'),
      L('背面写着「今晚八点，水星剧院见」。','On the back, “Meet me at the Mercury at eight.”')),
    spot('clock', grid(-59.13,47,2.5), 8, west + ' · Edison',
      L('慢了一秒的表','The missing second'),
      L('指针进入金色区间时按 K 校表。','Press K as the hand enters the gold band.'),
      L('秒针走准了。剧场还有一分钟开演。','Back on time. One minute until curtain.')),
    spot('show', grid(-78.53,47,3.3), 9, west + ' · Mercury',
      L('最后一张票','The last ticket'),
      L('每次指针进入金色区间按一次 K，点亮三盏灯。','Tap K once per gold sweep to light all three bulbs.'),
      L('三盏灯都亮了。今晚第一排留给你。','Three lights on. A seat in the front row is yours.')),
    spot('cross', grid(100.9,48.4,.25), 14, L('第五大道与西 50 街','Fifth & West 50th'),
      L('斑马线上的琴键','Ivory stripes'),
      L('等车辆让行，沿斑马线从一侧走到另一侧。','Wait for traffic to clear. Walk from one curb to the other.'),
      L('一路的金色琴键，延伸到了街对面。','A gold keyboard stretches from curb to curb.')),
    spot('post', grid(89,11,4.2), 8, L('第五大道 · 双邮筒','Fifth · twin mailboxes'),
      L('邮差跑错了街口','Wrong mailbox'),
      L('在一只邮筒旁按 K，20 秒内到另一只旁按 K。','Tap K beside one box, then K by the other within 20s.'),
      L('北极来的回信，赶上了末班邮车。','The reply from the North Pole made the last pickup.')),
    spot('run', grid(53.5,0,1.4), 40, L('天使长廊','Channel Gardens'),
      L('风追着你跑','Race the wind'),
      L('按住 Shift + W，沿长廊跑出 15 米。','Hold Shift + W and sprint 15 m along the walk.'),
      L('号角次第亮起，最后一声传到了树顶。','The heralds pass a glimmer up to the treetop.')),
    spot('tree', grid(0,0,8), 20, plaza,
      L('树下的愿望','A wish in lights'),
      L('在圣诞树下按住 K，让星光升起。','Hold K by the tree to lift a wish into the branches.'),
      L('一颗小星星，找到了今晚的位置。','One more star has found a home for the night.')),
    spot('train', grid(1,-17,3), 11, plaza,
      L('玩具火车末班车','All aboard'),
      L('三秒内连按三次 K，给小火车上发条。','Tap K three times in 3s to wind up the train.'),
      L('车头冒出了白气。下一站，中央车站。','A puff of steam. Next stop, Grand Central.')),
    spot('cocoa', grid(4,22,2.75), 10, L('广场北侧 · 冬季市集','North plaza · winter market'),
      L('等一杯热可可','Cocoa break'),
      L('按 K 点单，原地停留三秒等热可可。','Order with K, then stand still for 3s.'),
      L('第一口全是奶泡，袖口沾满了糖霜。','All foam on the first sip. Sugar on your sleeve.')),
    spot('roof', [655.74,192,-289.43], 13, L('东中城 · 屋顶','Midtown East · rooftop'),
      L('烟囱上的星图','Chimney stars'),
      L('站在屋顶，抬头望向夜空两秒。','Stand on the roof and look up at the sky for 2s.'),
      L('刚好七颗。北斗的勺柄指向了家。','Seven lights. The Dipper points the way home.')),
    spot('mile', grid(-60,-118.5,1.2), 155, L('西 48 街 · 第五至第六大道','West 48th · Fifth to Sixth'),
      L('一街之隔','Green streak'),
      L('沿街连续慢跑或驾车 42 米，中途不要折返。','Jog or drive 42 m along the street without turning back.'),
      L('身后的一串路灯，还在为你闪烁。','A line of lights is still twinkling in your wake.')),
    spot('echo', [-69.1,2,-399.5], 22, L('西 48 街与百老汇','West 48th & Broadway'),
      L('街角的回声','Broadway echo'),
      L('在路口按空格跳起，落地后再跳一次。','Jump with Space, land, then jump again.'),
      L('脚步响了两次。街对面也回了两声。','Two footsteps. Two answers across Broadway.')),
    spot('tower', grid(-503,-250,21), 55, L('达菲广场','Duffy Square'),
      L('最上面那一盒','Top of the stack'),
      L('退后几步，盯住礼物塔顶一秒。','Step back and keep the top of the gift tower in view for 1s.'),
      L('塔顶的丝带，像一颗小小的彗星。','The top ribbon catches a comet’s tail.')),
    spot('balloon', grid(100,236,43), 65, L('第五大道 · 姜饼人气球','Fifth · gingerbread balloon'),
      L('姜饼人挥手','Hello, gingerbread'),
      L('抬头对准姜饼人气球，按 K 向它挥手。','Look at the gingerbread balloon and wave with K.'),
      L('气球下方洒下来一把金色糖屑。','Golden sugar drifts down from the balloon.')),
    spot('snow', grid(8,897,3), 45, L('中央公园 · 池塘东侧','Central Park · east of the Pond'),
      L('雪人合影','Family portrait'),
      L('走到三个雪人身边，分别按 K 逐个点亮。','Visit each of the three snowmen and press K beside each.'),
      L('合影刚拍好，最小的雪人眨了眨眼。','Just after the shutter clicks, the little one blinks.')),
    spot('express', [535,2.75,477], 27, L('中央车站 · 东 42 街','Grand Central · East 42nd'),
      L('赶上末班车','Midnight express'),
      L('指针进入窄金带时按 K，打上出发时间。','Hit K inside the narrow gold band to stamp your ticket.'),
      L('上车铃响了。口袋里有一张回程票。','Last call. There’s a return ticket in your pocket.')),
    spot('spire', mast, 168, L('帝国大厦 · 塔冠','Empire State · spire'),
      L('给高楼绕一条围巾','Wrap the tower'),
      L('按 V 飞行，距塔 30 至 168 米，高度 380 至 490 米，绕行四分之一圈。','Use V. Fly a quarter turn at 380–490 m, 30–168 m from the spire.'),
      L('一条金色围巾，正好配上了红帽子。','A gold scarf to go with the red hat.'), true),
    spot('sky', [-463.8,260,1548], 160, L('熨斗区 · 空中','Flatiron · in flight'),
      L('天际线的问候','Skyline greeting'),
      L('飞到约 260 米高，对准帝国大厦的红帽子，按 K 问好。','Fly to about 260 m, aim at the red hat on the Empire State Building and tap K.'),
      L('帝国大厦从街区那头回了一个闪光。','A wink from the spire across town.'), true)
  ];
}

const distance = (pos, [x,,z]) => Math.hypot(pos.x-x, pos.z-z);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Only a nearby object gets an activity. No changes to the active route,
// locomotion, camera, or collision shapes. The timer uses simulation time.
export function within(spot, p, mode, carrying = false) {
  if (spot.air) {
    if (mode !== 'fly' || Math.abs(p.y-spot.y) > (spot.id === 'spire' ? 95 : 130)) return false;
  } else {
    if (mode !== 'walk' && !(mode === 'drive' && spot.id === 'mile')) return false;
    if (spot.id === 'roof' ? Math.abs(p.y-192) > 4 : p.y > 5 || p.y < -1) return false;
  }
  if (spot.id === 'post') {
    return boxes.some(box => distance(p,box) < (carrying ? 24 : spot.r));
  }
  if (Math.hypot(p.x-spot.x,p.z-spot.z) > spot.r) return false;
  if (spot.id === 'mile' || spot.id === 'run' || spot.id === 'cross') {
    const [e,n] = toGrid(p.x,p.z);
    if (spot.id === 'mile') return Math.abs(n+118.5) < 11;
    if (spot.id === 'run') return Math.abs(n) < 8 && e > 21;
    return Math.abs(n-48.4) < 5;
  }
  return true;
}

export function inSight(spot, player) {
  const [x,y,z] = spot.id === 'sky' ? mast : [spot.x,spot.y,spot.z];
  const dx = x-player.pos.x, dz = z-player.pos.z, h = Math.hypot(dx,dz);
  const yaw = Math.atan2(dx,-dz), pitch = Math.atan2(y-player.pos.y,h);
  return Math.abs(wrap(yaw-player.yaw)) < .27 && Math.abs(pitch-player.pitch) < .2;
}

// The three paired stories can be played out of order. Returning with the
// keepsake changes the challenge without locking anyone out of a location.
export function attempt(spot,seen) {
  const stub = spot?.id === 'show' && seen?.has('page');
  const spare = spot?.id === 'express' && seen?.has('train');
  const sweet = spot?.id === 'snow' && seen?.has('cocoa');
  return {elapsed:0, part:stub ? 1 : 0, value:stub ? 1/3 : 0, note:'', timer:0,
    target:-1, stamps:0, wasUp:false, stub, spare, sweet};
}

export function advance(spot, a, player, dt, tapped, held) {
  const p = player.mode === 'drive' ? player.vehicle : player.pos;
  const [e,n] = toGrid(p.x,p.z);
  const shift = a.x === undefined ? Infinity : Math.hypot(a.x-p.x, a.z-p.z);
  const travel = shift <= 1 + dt*(player.mode === 'drive' ? 95 : player.mode === 'fly' ? 265 : 10);
  const delta = travel ? e-a.e : 0;
  a.elapsed += dt;
  a.note = '';
  a.x = p.x; a.z = p.z; a.e = e;
  switch (spot.id) {
    case 'page':
    case 'echo': {
      const jumping = player.vel.y > 1 && player.key('Space');
      if (jumping && !a.wasUp) a.part++;
      a.wasUp = !player.onGround && (a.wasUp || jumping);
      a.value = a.part/(spot.id === 'echo' ? 2 : 1);
      break;
    }
    case 'clock':
    case 'show':
    case 'express': {
      const cycle = spot.id === 'express' ? 1.6 : 2;
      const pass = Math.floor(a.elapsed/cycle);
      a.needle = a.elapsed/cycle - pass;
      a.window = spot.id === 'express' ? (a.spare ? .17 : .09) : .15;
      a.lit = Math.abs(a.needle-.5) < a.window;
      if (tapped && a.lit && a.lastPass !== pass) {
        a.part++;
        a.lastPass = pass;
      } else if (tapped && !a.lit) a.tryUntil = a.elapsed + .64;
      if (a.tryUntil > a.elapsed && !a.lit) a.note = 'miss';
      a.value = a.part/(spot.id === 'show' ? 3 : 1);
      break;
    }
    case 'run':
    case 'mile': {
      const fast = spot.id === 'run';
      if (!travel || delta*a.direction < -.01) a.metres = 0;
      if (Math.abs(delta) > dt*(fast ? 5.1 : 2.5)) {
        a.direction = Math.sign(delta);
        a.metres = (a.metres || 0) + Math.abs(delta);
        a.slow = 0;
      } else if ((a.slow = (a.slow || 0) + dt) > .42) a.metres = 0;
      a.value = (a.metres || 0)/(fast ? 15 : 42);
      break;
    }
    case 'cross':
      if (!travel || Math.abs(n-48.4) > 3.2) a.side = 0;
      if (!a.side && Math.abs(n-48.4) <= 3.2) a.side = e < 92.8 ? 1 : e > 109 ? -1 : 0;
      a.value = a.side ? Math.max(0,(e-100.9)*a.side+8.1)/16.2 : 0;
      if (!a.side) a.note = 'curb';
      break;
    case 'post': {
      const nearest = distance(p,boxes[0]) < distance(p,boxes[1]) ? 0 : 1;
      if (a.part && (a.timer -= dt) <= 0) { a.part = 0; a.value = 0; a.target = -1; }
      if (tapped && distance(p,boxes[nearest]) < 8) {
        if (!a.part) {
          a.part = 1;
          a.timer = 20;
          a.target = 1-nearest;
          a.value = .5;
        } else if (a.target === nearest) a.value = 1;
      }
      if (a.part) a.note = 'hurry';
      break;
    }
    case 'tree':
      a.value = held ? a.value + dt/1.8 : 0;
      break;
    case 'train':
      if (a.part && (a.timer -= dt) <= 0) a.part = 0;
      if (tapped) {
        if (!a.part) a.timer = 3;
        a.part++;
      }
      a.value = a.part/3;
      break;
    case 'cocoa':
      if (tapped) { a.part = 1; a.value = 0; a.order = [p.x,0,p.z]; }
      if (a.part) {
        if (distance(p,a.order) > .85) { a.value = 0; a.part = 0; }
        else { a.note = 'brew'; a.value += dt/3; }
      }
      break;
    case 'roof':
      a.value = player.pitch > .33 && player.onGround ? a.value + dt/2 : 0;
      break;
    case 'tower':
      a.value = inSight(spot,player) ? a.value + dt : 0;
      break;
    case 'balloon':
    case 'sky':
      a.lit = inSight(spot,player);
      if (a.lit) a.note = 'wave';
      if (a.lit && tapped) a.value = 1;
      break;
    case 'snow': {
      const d = snowmen.map(s => distance(p,s));
      a.target = d.indexOf(Math.min(...d));
      const reach = a.sweet ? 17 : 13;
      if (tapped && d[a.target] < reach) a.stamps |= 1 << a.target;
      a.part = (a.stamps&1) + ((a.stamps>>1)&1) + ((a.stamps>>2)&1);
      a.value = a.part/3;
      if (d[a.target] >= reach || a.stamps & (1 << a.target)) a.note = 'next';
      break;
    }
    case 'spire': {
      const angle = Math.atan2(p.z-spot.z,p.x-spot.x);
      if (p.y < 380 || p.y > 490 || Math.hypot(p.x-spot.x,p.z-spot.z) < 30 || !travel) {
        a.turn = 0;
        a.note = 'altitude';
      } else a.turn = (a.turn || 0) + wrap(angle-a.angle);
      a.angle = angle;
      a.value = Math.abs(a.turn)/(Math.PI/2);
      break;
    }
  }
  return a.value >= 1;
}
