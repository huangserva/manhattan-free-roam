// Follow short runs of parked cars with a break left for loading.
// Crossing strips, cycle lanes and the last few metres of a house call
// still take priority. A block's variations live outside the fleet RNG.
import {loadingBays} from '../matinee/path.js';
import {stops} from '../cycle/delivery-stops.js';
import {perry} from './courses.js';
import {callSheet} from '../neighbours/places.js';

export function clearViews(){
  const lanes=[];
  for(const {x,z,tx,tz,lead,kind} of callSheet()){
    const radius=['dutch','pass','wind','kick'].includes(kind)?1.83:1.13;
    lanes.push({p:[lead.x,lead.z,tx,tz,x,z],radius});
  }
  const a=Math.sin(perry.yaw),b=-Math.cos(perry.yaw);
  for(const {u,lead,side} of stops){
    const x=perry.x+a*u,z=perry.z+b*u;
    lanes.push({p:[x-lead*a,z-lead*b,x-side*6*b,z+side*6*a],radius:1.18});
  }
  return lanes.concat(loadingBays());
}

function hash(q){
  q=Math.imul(q^q>>>16,0x21f0aaad);
  q=Math.imul(q^q>>>15,0x735a2d97);
  return ((q^q>>>15)>>>0)/4294967296;
}

// Only single-lane, one-way side streets with a full-width parking strip.
// Don't increase curb traffic on streets where a passing van needs both sides.
export function residentialRow(e){
  if(!e.oneway||e.cls!==2||e.lanes!==1||e.w<8.15||e.w>=9.3||e.bikeway==='both')return;
  const seed=Math.imul(Math.round(e.pts[0]*19),184351)^Math.imul(Math.round(e.pts[1]*21),556813);
  const side=e.bikeway==='right'?-1:e.bikeway==='left'||hash(seed)>.247?1:-1;
  const rhythm=4+Math.floor(hash(seed^3882)*4);
  const short=hash(seed^534179)<.28;
  return {side,seed,rhythm,short};
}
export function slotLimit(row,side,i,original){
  if(!row)return original;
  if(side!==row.side)return row.short?.195:.076;
  const k=i%row.rhythm;
  if(k===row.rhythm-1||row.short&&k===row.rhythm-2)return .08;
  return row.short?.754:.918;
}
export function fillGap(row,i){
  const t=row.seed^Math.imul(i+1,322447);
  return [hash(t),hash(t^197797),hash(t^394713)];
}

const finishes=[
  [.55,.139,.125], [.21,.298,.414], [.125,.243,.223], [.719,.718,.675],
  [.264,.223,.191], [.408,.49,.567], [.15,.159,.166], [.432,.221,.139],
];
const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;

// Break up repeated white/grey bodies after the last sedan/SUV swap.
// A commercial livery or a delivery van always keeps its fleet paint.
export function finishesFor(row,seed){
  for(let i=1;i<row.length;i++){
    const {car,s}=row[i],a=row[i-1],b=row[i-2];
    if(s-a.s>11||(car.type!=='suv'&&car.type!=='sedan'&&car.type!=='pickup'))continue;
    if(distance(a.car.tint,car.tint)>.192)continue;
    const start=Math.floor(hash(seed^Math.imul(i,92717))*finishes.length);
    for(let j=0;j<finishes.length;j++){
      const ink=finishes[(j+start)%finishes.length];
      if(distance(ink,a.car.tint)<.226||b&&s-b.s<18&&distance(ink,b.car.tint)<.126)continue;
      car.tint=ink;
      break;
    }
  }
}
