import { L } from '../lang.js';
import { parcelWeights,flowerLimit } from './game.js';
import { flatName } from './goods.js';
import { clockTime } from './craft.js';

export const menu = {
  cafe: [
    L('倒一杯拿铁', 'Pour a latte'),
    L('点一下开始倒，液面到金线时再点一下。先倒咖啡，再倒牛奶。', 'Tap to pour and tap again at the gold line. Espresso first, then milk.'),
    L('两层刚刚好，客人要的拿铁做好了。', 'Two clean layers. One latte to go!')],
  florist: [
    L('扎一束冬花', 'A winter bouquet'),
    L('照着花单选六朵花。左边的数字是已选数量，右边是客人要的数量。', 'Pick six flowers. Each line shows how many you have and how many you need.'),
    L('红丝带打好了。这束花要送到剧院后台。', 'Tied with red ribbon for the stage door.')],
  bakery: [
    L('等面包出炉', 'The morning bake'),
    L('三炉面包熟得有早有晚。哪一炉亮起金星，就点哪一炉。', 'Each loaf bakes at a different pace. Take it out when its gold star appears.'),
    L('三炉都烤出了金黄的脆皮。', 'Three crisp, golden loaves for the window.')],
  toys: [
    L('拼好火车轨道', 'The toy express'),
    L('点一下转动一块弯轨，把红色火车和右边的星星连起来。', 'Turn each bend to connect the red train to the star on the right.'),
    L('小火车开到了终点站。', 'The toy express made it to the last stop.')],
  records: [
    L('配对旧唱片', 'Sleeve for sleeve'),
    L('每次翻两张，记住封面的位置，找出三对相同的唱片。', 'Flip two records at a time. Remember the covers and find all three pairs.'),
    L('三对唱片都找齐了，可以装箱了。', 'All three pairs are ready to ship.')],
  pharmacy: [
    L('称好邮包', 'Pack the parcel'),
    L('把小袋放上秤，凑够标签上的重量。多放了可以撤回。', 'Match the parcel weight to the label on the right. Undo removes the last packet.'),
    L('重量和标签吻合，包裹可以寄出了。', 'A perfect match. Ready for the post.')],
  books: [
    L('整理旧书架', 'Oldest to newest'),
    L('先选一本，再点另一本交换位置。让出版年份从左到右由早到晚排列。', 'Choose two books to swap them. Sort the years from earliest on the left to latest on the right.'),
    L('四本旧书按出版年份排好了。', 'Four first editions back in order.')],
  photo: [
    L('给天际线取景', 'Frame the skyline'),
    L('左右滑动白框，切换焦距。白框和金框四角重合时按快门。', 'Slide the white frame and change lenses. Take the shot when all four corners line up with gold.'),
    L('尖顶的红灯映在了夜空里。', 'The red beacon stands out against the sky.')],
  garage: [
    L('修好一排车灯', 'Light up the grille'),
    L('每个开关会让这盏灯和紧挨着的灯一起切换。想办法点亮四盏灯。', 'Each switch flips its lamp and its neighbours. Get all four lights on together.'),
    L('四盏灯都亮了。可以开夜路了。', 'All four lights are ready for the night.')],
  bikes: [
    L('试试新踏板', 'Test the pedals'),
    L('跟着金色箭头，交替踩下左右踏板，骑到终点。', 'Follow the gold arrows. Alternate between the pedals to reach the star.'),
    L('链条运转顺畅，试车完成。', 'A smooth chain and a clean finish.')],
  gallery: [
    L('修复小幅海景', 'Restore the seascape'),
    L('点左边原画上的景物，给右边的画补上缺少的三样。', 'Tap details in the painting on the left. Restore the three missing from the one on the right.'),
    L('小幅海景可以重新挂上展墙了。', 'The harbour scene is ready to hang.')],
  theatre: [
    L('记下谢幕顺序', 'The curtain call'),
    L('记住追光灯依次照亮的演员。灯灭后，按相同的顺序请他们谢幕。', 'Watch who the spotlight falls on. When it stops, call the actors in the same order.'),
    L('最后一位演员鞠躬，台下响起掌声。', 'The cast takes a bow to a full house.')],
  diner: [
    L('帮忙送汉堡', 'Table service'),
    L('滑动或按方向键移动汉堡，绕开红色卡座，送到金星所在的桌子。', 'Swipe or use arrows to move the burger around the red booths. Serve the table with a star.'),
    L('客人及时吃到了热乎的汉堡。', 'One hot burger, right on time.')],
  music: [
    L('接通调音台', 'Patch the mixer'),
    L('看上排金圈里的图案，依次选择下排图案相同的插孔。', 'Check the shape in the gold ring above. Plug it into the matching socket below.'),
    L('四根线各就各位，乐手可以登台了。', 'All four cables are in place for the show.')],
  clock: [
    L('拨准老挂钟', 'Set the wall clock'),
    L('把挂钟拨到右边的时间。两个指针可以分开调，每次调五分钟或一小时。', 'Match the time on the right. The hands move separately by five minutes or one hour.'),
    L('这座老挂钟又准时了。', 'Back on New York time.')],
  hotel: [
    L('行李装车', 'Luggage check'),
    L('先装左边的箱子。下方数字表示后续箱子占几格。每辆车有四格，装满三辆车。', 'Load the case on the left. The numbers below show upcoming sizes. Fill all four spaces on each cart.'),
    L('三辆行李车刚好装满，门童出发了。', 'Three full carts. The bellhop takes it from here.')],
  stoop: [
    L('给邻居送信', 'Letters for the block'),
    L('看清信封上的门牌，把四封信依次投进右边对应的信箱。', 'Read each envelope. Put all four letters in the matching mailboxes.'),
    L('四封信都送到邻居的信箱里了。', 'Four neighbours have mail.')],
  patisserie: [
    L('叠一座奶油蛋糕', 'Stack the cake'),
    L('蛋糕上方的小三角对准金色竖条时点一下，稳稳叠好三层。', 'When the triangle is over the gold stripe, drop a layer. Stack all three.'),
    L('三层蛋糕叠好了，蜡烛也点亮了。', 'Three neat layers, candles aglow.')],
  cinema: [
    L('校准老放映机', 'Focus the projector'),
    L('滑动或按方向键移动红色影像，让它和青色影像完全重合。', 'Swipe or use arrows to line up the red and blue-green images.'),
    L('电影开场前，重影消失了。', 'The picture is clear in time for the show.')]
};

const errors = {
  over:L('倒多了，重新试试这一层。','Too much. Try this layer again.'),
  early:L('停得早了，再倒一次。','Too soon. Pour that layer again.'),
  extra:L('这种花够了，看看还缺哪一种。','That flower is covered. Pick another.'),
  burnt:L('这炉换了新面团，等金星亮起。','Fresh dough. Wait for the gold star.'),
  raw:L('还差一点火候，等金星亮起。','Still baking. Wait for the star.'),
  pair:L('封面不同，记住它们的位置。','Different covers. Remember those spots.'),
  heavy:L('超重了。换轻一点的或撤回一袋。','Too heavy. Try a smaller packet or undo.'),
  change:L('剩下的重量凑不齐，撤回一袋试试。','Nothing fits. Undo a packet.'),
  centre:L('白框还要左右移动。','Move the frame left or right.'),
  zoom:L('位置对了，换个焦距试试。','Centred. Try another lens.'),
  pedal:L('轮到另一边的踏板了。','Try the other pedal.'),
  twice:L('这处景物已经画好了。','That detail is already there.'),
  wrong:L('原画里没有这个，再看看左边。','Not in the original. Look on the left.'),
  watch:L('先看完这一轮追光。','Watch until the lights stop.'),
  cue:L('顺序不对，留意金色灯光。','Wrong cue. Follow the gold light.'),
  edge:L('已经到餐厅边上了。','At the edge of the diner.'),
  booth:L('前面是卡座，换个方向。','A booth is in the way. Turn.'),
  socket:L('图案不一样，再试试。','Different shape. Try again.'),
  fit:L('这辆车的空位不够。','Not enough room on that cart.'),
  unpack:L('需要腾空位。先撤回一个箱子。','Make room. Undo a case first.'),
  mail:L('再核对一下门牌和信箱。','Check the apartment number.'),
  stack:L('差一点。对准金色竖条再放。','Almost. Aim for the gold stripe.')
};
const back=L('撤回','Undo');
const move=L(['左','右','上','下'],['Left','Right','Up','Down']);
const go=L('现在点','Tap now');
const rowLabels=n=>Array.from({ length:n },(_,i)=>String(i+1));
const progress=(i,n)=>i+' / '+n;

export function lineFor(g) {
  const {s,kind,won}=g;
  if (won) return menu[kind][2];
  if (g.notice) return errors[g.notice];
  switch (kind) {
    case 'cafe': return s.inBand() ? go : s.phase?L('第二层 · 牛奶','Layer 2 · Milk'):L('第一层 · 咖啡','Layer 1 · Espresso');
    case 'florist': return L('手里的花','Bouquet')+'　'+progress(s.bouquet.length,flowerLimit);
    case 'bakery': return L('已经出炉','Out of the oven')+'　'+progress(s.buns.filter(b=>b.out).length,3);
    case 'toys': return L('接好的弯轨','Connected bends')+'　'+progress(s.tiles.filter((v,i)=>v===s.route[i]).length,4);
    case 'records': return L('配对成功','Pairs found')+'　'+progress(s.done.length/2,3);
    case 'pharmacy': return L('还差 ','To add ')+(s.goal-s.grams)+' g';
    case 'books': return s.first<0?L('从较早出版的那本开始吧。','Start with the oldest book.'):
      s.years[s.shelf[s.first]]+L(' 年 · 再选一本交换',' · Choose a second book');
    case 'photo': return s.frame===s.landmark && s.zoom===s.lens ? L('可以按快门了。','Take the shot!'):
      L('让白框对准塔尖上的红灯。','Centre the tower with the red beacon.');
    case 'garage': return g.moves>=4 ? L('试试金色编号的开关。','Try the switch marked in gold.'):
      L('已点亮','Lights on')+'　'+progress(s.lamps.filter(Boolean).length,4);
    case 'bikes': return L('已踩次数','Pedal strokes')+'　'+progress(s.pedals,s.limit);
    case 'gallery': return L('已修复','Details restored')+'　'+progress(s.restored.length-1,3);
    case 'theatre': return s.watching ? L('先看追光灯','Watch the spotlights') :
      (s.rehearsals>=2?L('跟着金色按钮','Follow the gold cue'):L('轮到你了','Your turn'))+'　'+progress(s.cursor,4);
    case 'diner': return L('送餐步数 ','Steps ')+g.moves;
    case 'music': return L('已接线','Cables connected')+'　'+progress(s.jacks,4);
    case 'clock': return L('当前时间 ','Clock reads ')+clockTime(s);
    case 'hotel': return L('已装行李','Cases loaded')+'　'+progress(s.history.length,s.bags.length);
    case 'stoop': return L('已投递','Delivered')+'　'+progress(s.delivered,s.envelopes.length);
    case 'patisserie': return s.inBand()?go:L('已叠好','Layers')+'　'+progress(s.layers.length,3);
    case 'cinema': return !s.x ? L('左右对齐了，调整上下位置。','Centred. Move up or down.'):
      !s.y ? L('上下对齐了，调整左右位置。','Level. Move left or right.'):
      L('移动红色影像','Move the red image');
  }
}

export function choices(g) {
  const {kind,s,count}=g;
  switch (kind) {
    case 'cafe': return [s.pouring ? L('停下','Stop') : s.phase ? L('倒入牛奶','Pour milk') : L('倒入咖啡','Pour espresso')];
    case 'florist': return L(['玫瑰','雏菊','郁金香'],['Rose','Daisy','Tulip']);
    case 'pharmacy': return [...parcelWeights.map(v=>v+' g'),back];
    case 'photo': return ['←','→',L('焦距','Lens'),L('快门','Snap')];
    case 'bikes': return L(['左踏板','右踏板'],['Left pedal','Right pedal']);
    case 'gallery': return L(['太阳','帆船','飞鸟','气球','云朵'],['Sun','Boat','Bird','Balloon','Cloud']);
    case 'theatre': return ['1','2','3',L('重看','Replay')];
    case 'diner': case 'cinema': return ['←','→','↑','↓'];
    case 'clock': return L(['−1 时','+1 时','−5 分','+5 分'],['−1 h','+1 h','−5 m','+5 m']);
    case 'hotel': return ['1','2','3',back];
    case 'stoop': return rowLabels(count).map((_,i)=>flatName(i));
    case 'patisserie': return [L('放下一层','Drop layer')];
    default: return rowLabels(count);
  }
}

export function emphasis({kind,s},i) {
  switch(kind) {
    case 'cafe': return s.inBand();
    case 'bakery': return s.buns[i].ready && !s.buns[i].out;
    case 'books': return s.first===i;
    case 'bikes': return i===s.stroke;
    case 'photo': return i===3 && s.frame===s.landmark && s.lens===s.zoom;
    case 'theatre': return s.watching ? i===s.flash : s.rehearsals>=2 && s.script[s.cursor]===i;
    case 'patisserie': return s.inBand();
  }
  return false;
}
export function axis(kind,i){
  return kind==='diner'||kind==='cinema'||(kind==='photo'||kind==='bikes') && i<2 ? move[i] : '';
}
export function keyboardGuide(g){
  if (g.count===1) return keyHelp;
  if (g.kind==='bikes') return L('按 ← → 交替踩踏 · Esc 退出','Use ← → to pedal · Esc to leave');
  if (g.kind==='photo') return L('左右键取景 · 3 换焦距 · 4 快门 · Esc 退出','← → to move · 3 for lens · 4 for shutter · Esc to leave');
  return axis(g.kind,2) ? arrowHelp : keyboardHelp;
}
const keyboardHelp = L('数字键操作 · Esc 退出','Number keys to play · Esc to leave');
const arrowHelp = L('方向键移动 · Esc 退出','Arrow keys to move · Esc to leave');
const keyHelp = L('按 Q 操作 · Esc 退出','Press Q to play · Esc to leave');
