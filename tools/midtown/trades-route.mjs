// Reconstruct a valid move list for a given shop order without mutating
// the live browser. Tests enter these choices through physical UI events.
import { createRound, parcelWeights, trades } from '../../src/trades/game.js';

function pack(weights, remain, index=weights.length-1){
  if (!remain) return [];
  if (remain<0 || index<0) return null;
  const used=pack(weights,remain-weights[index],index);
  return used ? [index,...used] : pack(weights,remain,index-1);
}
function carts(bags, free=[4,4,4], next=0){
  if (next===bags.length) return [];
  for(let i=0;i<free.length;i++){
    if (free[i]<bags[next]) continue;
    const spaces=free.slice();
    spaces[i]-=bags[next];
    const rest=carts(bags,spaces,next+1);
    if (rest) return [i,...rest];
  }
  return null;
}
function shift(n,low,high) {
  return Array.from({length:Math.abs(n)},()=>n>0 ? high : low);
}
function hand(from,target,base) {
  return shift((target-from+18)%12-6,base,base+1);
}
export function route(game) {
  const {s,kind}=game;
  switch (kind) {
    case 'cafe': return [0,'tap',0,0,'tap',0];
    case 'florist': return s.order.flatMap((n,i)=>Array(n).fill(i));
    case 'bakery': return [0,1,2].sort((a,b)=>s.buns[a].duration-s.buns[b].duration)
      .flatMap(i=>['oven'+i,i]);
    case 'toys': return s.tiles.flatMap((v,i)=>Array((s.route[i]-v+4)%4).fill(i));
    case 'records': return [0,1,2].flatMap(i=>[s.covers.indexOf(i),s.covers.lastIndexOf(i)]);
    case 'pharmacy': return pack(parcelWeights,s.goal);
    case 'books': {
      const copy=s.shelf.slice(), result=[];
      for (let i=0;i<copy.length;i++) {
        const j=copy.indexOf(i);
        if (i===j) continue;
        [copy[i],copy[j]]=[copy[j],copy[i]];
        result.push(i,j);
      }
      return result;
    }
    case 'photo': return [...shift(s.landmark-s.frame,0,1),...shift(s.lens,2,2),3];
    case 'garage': {
      // Try the sixteen physically distinct switch combinations.
      for (let bits=1;bits<16;bits++){
        const possible=s.lamps.slice(), seq=[];
        for (let i=0;i<4;i++) if (bits&(1<<i)) {
          seq.push(i);
          possible.forEach((on,j)=>{if (Math.abs(i-j)<=1) possible[j]=!on;});
        }
        if (possible.every(Boolean)) return seq;
      }
      return null;
    }
    case 'bikes': return Array.from({length:s.limit},(_,i)=>(i+s.stroke)%2);
    case 'gallery': return s.original.filter(i=>!s.restored.includes(i));
    case 'theatre': return ['appear',...s.script];
    case 'diner': {
      const out=[];
      let row=s.y;
      for (let x=s.x;x!==s.end;x+=s.facing) {
        const next=x+s.facing;
        const target=next===1?s.pass[0]:next===4?s.pass[1]:row;
        out.push(...shift(target-row,2,3),s.facing>0?1:0);
        row=target;
      }
      return [...out,...shift(s.row-row,2,3)];
    }
    case 'music': return s.sources.map(v=>s.sockets.indexOf(v));
    case 'clock': return [...hand(s.h,s.hour,0),...hand(s.m,s.minute,2)];
    case 'hotel': return carts(s.bags);
    case 'stoop': return s.envelopes.slice();
    case 'patisserie': return ['tap',0,'tap',0,'tap',0];
    case 'cinema': return [...shift(-s.x,0,1),...shift(-s.y,2,3)];
  }
}

export function play(g, step, hz=60) {
  if (typeof step==='number') return g.press(step);
  for (let i=0;i<hz*14;i++) {
    if (step==='appear' && !g.s.watching ||
      step==='tap' && g.s.inBand() ||
      step.startsWith('oven') && g.s.buns[Number(step.slice(4))].ready) return true;
    g.tick(1/hz);
  }
  throw Error(g.kind+' never reached '+step);
}

if (process.argv[1]?.endsWith('trades-route.mjs')) {
  const seed=Number(process.argv[2] || 1227);
  console.log(JSON.stringify(Object.fromEntries(Object.keys(trades).map(kind=>[
    kind, route(createRound({kind,id:'test.'+kind,seed}))
  ]))));
}
