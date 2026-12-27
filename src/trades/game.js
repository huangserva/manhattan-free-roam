// Deterministic orders, independent of framerate, input device and language.
// Timed orders keep their own clock, since the street is paused at the counter.
export const trades = Object.freeze({
  cafe:1, florist:3, bakery:3, toys:4, records:6, pharmacy:4, books:4, photo:4,
  garage:4, bikes:2, gallery:5, theatre:4, diner:4, music:4, clock:4, hotel:4,
  stoop:6, patisserie:1, cinema:4,
});

function random(order, visit) {
  let h = 2166136261;
  for (const c of [order.kind, order.id, order.seed, visit].join('|')) {
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  }
  return n => {
    h = (Math.imul(1664525, h) + 1013904223) >>> 0;
    return Math.floor(h / 4294967296 * n);
  };
}

const sequence = n => Array.from({ length:n }, (_, i) => i);
const total = a => a.reduce((n, v) => n + v, 0);
const travel = [[-1,0],[1,0],[0,-1],[0,1]];
export const cartSizes = [3,2,2,2,1,1,1];
export const parcelWeights = [10,25,40];
export const flowerLimit = 6;

export function createRound(order, visit = 0) {
  const kind = order?.kind;
  if (typeof kind!=='string' || !Object.hasOwn(trades,kind)) return null;
  const roll = random(order,visit);
  const shuffle = values => {
    const a = values.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = roll(i+1);
      [a[i],a[j]] = [a[j],a[i]];
    }
    return a;
  };
  const sign = () => roll(2) ? 1 : -1;
  const count = trades[kind];
  const s = {};
  let won = false, moves = 0, age = 0;
  let warn = '', until = 0;
  const miss = reason => { warn=reason; until=age+1.55; };
  const win = () => { won = true; };
  let act, step;
  switch (kind) {
    case 'cafe': {
      s.marks = [28 + roll(11), 74 + roll(10)];
      s.cup = s.phase = s.misses = 0;
      s.pouring = false;
      s.inBand = () => Math.abs(s.cup-s.marks[s.phase]) <= 6;
      function spill(why){
        s.misses++;
        s.pouring=false;
        s.cup = s.phase ? s.marks[0] : 0;
        miss(why);
      }
      step = dt => {
        if (!s.pouring) return false;
        s.cup += dt * (s.misses ? 14 : 20);
        if (s.misses>=2) s.cup = Math.min(s.cup,s.marks[s.phase]);
        if (s.cup>s.marks[s.phase]+6) spill('over');
        return true;
      };
      act = () => {
        if (!s.pouring) { s.pouring=true; return; }
        if (!s.inBand()) { spill('early'); return; }
        s.pouring=false;
        s.cup=s.marks[s.phase];
        if (s.phase) win();
        else { s.phase=1; s.misses=0; }
      };
      break;
    }
    case 'florist': {
      s.order = [1,1,1];
      for(let i=3;i<flowerLimit;i++) s.order[roll(3)]++;
      s.picked = [0,0,0];
      s.bouquet = [];
      act = i => {
        if (s.picked[i] === s.order[i]) { miss('extra');return; }
        s.picked[i]++;
        s.bouquet.push(i);
        if (s.bouquet.length===flowerLimit) win();
      };
      break;
    }
    case 'bakery': {
      s.buns = shuffle([0,1,2]).map((n,i) => ({
        progress:0, duration:3.1 + n*1.6 + roll(8)*.1, misses:0, ready:false, out:false,
        shape:(n+i+roll(3))%3
      }));
      step = dt => {
        for (const bun of s.buns) {
          if (bun.out) continue;
          bun.progress+=dt;
          if (bun.misses) bun.progress=Math.min(bun.duration,bun.progress);
          if (bun.progress>bun.duration+3.2) {
            bun.misses++;
            bun.duration=1.6;
            bun.progress=0;
            miss('burnt');
          }
          bun.ready=bun.progress>=bun.duration;
        }
        return true;
      };
      act = i => {
        const bun=s.buns[i];
        if (bun.out) return;
        if (!bun.ready) { miss('raw'); return; }
        bun.out=true;
        if (s.buns.every(b=>b.out)) win();
      };
      break;
    }
    case 'toys': {
      // N-E, E-S, S-W, W-N. Mirror both elbows and the fixed rails.
      s.mirror = !!roll(2);
      s.route = s.mirror ? [2,0,3,1] : [3,1,2,0];
      s.tiles = s.route.map(v => (v + 1 + roll(3)) % 4);
      act = i => {
        s.tiles[i]=(s.tiles[i]+1)%4;
        if (s.route.every((n,j)=>s.tiles[j]===n)) win();
      };
      break;
    }
    case 'records': {
      s.covers = shuffle([0,0,1,1,2,2]);
      s.done = [];
      s.up = [];
      s.reset=0;
      step=() => {
        if (!s.reset || age<s.reset) return false;
        s.up=[];s.reset=0;
        return true;
      };
      act = i => {
        if (s.reset || s.done.includes(i) || s.up.includes(i)) return;
        s.up.push(i);
        if (s.up.length!==2) return;
        if (s.covers[s.up[0]]===s.covers[i]) {
          s.done.push(...s.up);
          s.up=[];
          if (s.done.length===6) win();
        } else {
          s.reset=age+.98;
          miss('pair');
        }
      };
      break;
    }
    case 'pharmacy': {
      s.grams=0;
      s.boxes=[];
      s.goal=115 + roll(14)*5;
      act = i => {
        if (i===3) {
          if (s.boxes.length) s.grams-=parcelWeights[s.boxes.pop()];
          return;
        }
        const next=s.grams+parcelWeights[i];
        if (next>s.goal) { miss('heavy');return; }
        s.grams=next;
        s.boxes.push(i);
        if (s.grams===s.goal) win();
        else if ([5,15].includes(s.goal-s.grams)) miss('change');
      };
      break;
    }
    case 'books': {
      s.shelf=shuffle([0,1,2,3]);
      if (s.shelf.some((n,i)=>n===i)) {
        const shift=roll(3)+1;
        s.shelf=sequence(4).map(n=>(n+shift)%4);
      }
      s.years=sequence(4).map(i=>1910+i*10+roll(10));
      s.first=-1;
      act=i=>{
        if (s.first<0) { s.first=i;return; }
        const j=s.first;
        [s.shelf[i],s.shelf[j]]=[s.shelf[j],s.shelf[i]];
        s.first=-1;
        if (s.shelf.every((v,n)=>v===n)) win();
      };
      break;
    }
    case 'photo': {
      s.landmark = roll(2) ? roll(2) : 5 + roll(2);
      s.frame=3;
      s.zoom=0;
      s.lens=1+roll(2);
      act=i=>{
        if (i<2) s.frame=Math.max(0,Math.min(6,s.frame+(i===0?-1:1)));
        if (i===2) s.zoom=(s.zoom+1)%3;
        if (i===3) {
          if (s.frame!==s.landmark) miss('centre');
          else if (s.zoom!==s.lens) miss('zoom');
          else win();
        }
      };
      break;
    }
    case 'garage': {
      // Four rocker switches in a line. A switch inverts its own light
      // and the adjacent ones. Each switch is its own inverse.
      s.lamps = [true,true,true,true];
      s.flips = [false,false,false,false];
      const flip = i => {
        s.flips[i]=!s.flips[i];
        for (let j=Math.max(0,i-1);j<=Math.min(3,i+1);j++) s.lamps[j]=!s.lamps[j];
      };
      shuffle(sequence(4)).slice(0,2+roll(3)).forEach(flip);
      act=i=>{
        flip(i);
        if (s.lamps.every(Boolean)) win();
      };
      break;
    }
    case 'bikes': {
      s.stroke = roll(2);
      s.pedals=0;
      s.limit=8+roll(5);
      act=i=>{
        if (i!==s.stroke) { miss('pedal');return; }
        s.stroke=1-s.stroke;
        if (++s.pedals===s.limit) win();
      };
      break;
    }
    case 'gallery': {
      s.original=shuffle(sequence(5)).slice(0,4);
      s.restored=[s.original[0]];
      act=i=>{
        if (s.restored.includes(i)) { miss('twice');return; }
        if (!s.original.includes(i)) { miss('wrong');return; }
        s.restored.push(i);
        if(s.restored.length===s.original.length) win();
      };
      break;
    }
    case 'theatre': {
      const a=roll(3), b=(a+1+roll(2))%3, c=(b+1+roll(2))%3;
      s.script=[a,b,c,(c+1+roll(2))%3];
      s.start=0;
      s.rehearsals=0;
      s.cursor=0;
      s.flash=-1;
      s.watching=true;
      function replay(){
        s.start=age;
        s.watching=true;
        s.flash=-1;
        s.cursor=0;
      }
      step=()=>{
        if (!s.watching) return false;
        const beat=(age-s.start-.54)/(s.rehearsals ? 1.1 : .88);
        if (beat>=s.script.length) {
          s.watching=false;
          s.flash=-1;
          return true;
        }
        const spot=beat>=0 && beat%1<.8 ? s.script[Math.floor(beat)] : -1;
        if (spot===s.flash) return false;
        s.flash=spot;
        return true;
      };
      act=i=>{
        if (i===3) { replay();return; }
        if (s.watching) { miss('watch');return; }
        if (s.script[s.cursor]!==i) {
          s.rehearsals++;
          if(s.rehearsals<2) replay();
          miss('cue');
          return;
        }
        if (++s.cursor===s.script.length) win();
      };
      break;
    }
    case 'diner': {
      // Six columns. Only a single gap in each of two dividers is
      // passable. The route is always possible, from either end.
      s.facing = sign();
      s.x = s.facing>0 ? 0 : 5;
      s.y = roll(4);
      s.end = s.facing>0 ? 5 : 0;
      s.row = roll(4);
      const low=roll(2), high=2+roll(2);
      s.pass=roll(2) ? [low,high] : [high,low];
      if (s.pass[0]===1&&s.pass[1]===2) s.pass[1]=3;
      if (s.pass[0]===2&&s.pass[1]===1) s.pass[0]=3;
      act=i=>{
        const x=s.x+travel[i][0],y=s.y+travel[i][1];
        if (x<0||x>5||y<0||y>3) { miss('edge');return; }
        if (x===1&&y!==s.pass[0] || x===4&&y!==s.pass[1]) { miss('booth');return; }
        s.x=x;s.y=y;
        if(s.x===s.end && s.y===s.row) win();
      };
      break;
    }
    case 'music': {
      s.sockets=shuffle(sequence(4));
      s.sources=shuffle(sequence(4));
      s.jacks=0;
      act=i=>{
        if(s.sockets[i]!==s.sources[s.jacks]) { miss('socket');return; }
        if(++s.jacks===4) win();
      };
      break;
    }
    case 'clock': {
      s.h=roll(12);
      s.m=roll(12);
      s.hour=(s.h+12+sign()*(2+roll(3)))%12;
      s.minute=(s.m+12+sign()*(1+roll(4)))%12;
      act=i=>{
        if (i<2) s.h=(s.h+12+(i===0?-1:1))%12;
        else s.m=(s.m+12+(i===2?-1:1))%12;
        if (s.h===s.hour&&s.m===s.minute) win();
      };
      break;
    }
    case 'hotel': {
      s.bags=shuffle(cartSizes);
      s.history=[];
      s.carts=[[],[],[]];
      act=i=>{
        if (i===3) {
          if (s.history.length) s.carts[s.history.pop()].pop();
          return;
        }
        const size=s.bags[s.history.length];
        if(total(s.carts[i])+size>4) { miss('fit'); return; }
        s.carts[i].push(size);
        s.history.push(i);
        if(s.history.length===s.bags.length) win();
        else if (s.carts.every(c=>total(c)+s.bags[s.history.length]>4)) miss('unpack');
      };
      break;
    }
    case 'stoop': {
      s.envelopes=shuffle(sequence(6)).slice(0,4);
      s.delivered=0;
      act=i=>{
        if (i!==s.envelopes[s.delivered]) { miss('mail');return; }
        if (++s.delivered===s.envelopes.length) win();
      };
      break;
    }
    case 'patisserie': {
      s.phase=roll(2)?0:1;
      s.layers=[];
      s.misses=0;
      // The final layer still gives 0.51 s to react, before assist.
      s.beat=[2.65,2.43,2.25].map(n=>n+roll(4)*.08);
      s.band=()=>s.misses?33:26;
      s.x=()=>112*(1-2*Math.abs(s.phase-1));
      s.inBand=()=>Math.abs(s.x())<=s.band();
      step=dt=>{
        const t=dt/(s.beat[s.layers.length]*(s.misses?1.24:1));
        s.phase=(s.phase+t)%2;
        if (s.misses>=2 && s.inBand()) s.phase=.5;
        return true;
      };
      act=()=>{
        if (!s.inBand()) { s.misses++;miss('stack');return; }
        s.layers.push(s.x());
        s.misses=0;
        s.phase=roll(2)?0:1;
        if (s.layers.length===3) win();
      };
      break;
    }
    case 'cinema': {
      s.x=sign()*(2+roll(3));s.y=sign()*(1+roll(3));
      act=i=>{
        s.x=Math.max(-5,Math.min(5,s.x+travel[i][0]));
        s.y=Math.max(-4,Math.min(4,s.y+travel[i][1]));
        if (!s.x&&!s.y) win();
      };
      break;
    }
  }
  return {
    kind, s, count,
    get moves(){ return moves; },
    get won(){ return won; },
    get notice(){ return won ? '' : warn; },
    press(i) {
      if (won||!Number.isInteger(i)||i<0||i>=count) return false;
      moves++;
      warn='';
      act(i);
      return true;
    },
    tick(dt) {
      if (won || dt<=0 || !Number.isFinite(dt)) return false;
      age+=Math.min(dt,.1);
      const clear=warn && age>=until;
      if (clear) warn='';
      return !!step?.(Math.min(dt,.1)) || !!clear;
    }
  };
}
