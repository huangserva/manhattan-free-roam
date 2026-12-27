// Regression audit for the actual island. Independently match exact directed
// edges and verify that the suppressed face always has a full-height owner.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {expandCity,omitBridgeTowers} from '../../src/island/world.js';
import {isRowHome} from '../../src/island/porches.js';
import {hidesFront,shareFronts} from '../../src/island/party-walls.js';
import {address} from '../../src/midtown/sites.js';
const load=s=>JSON.parse(readFileSync('public/'+s+'.json','utf8'));
const city=expandCity(load('city'),load('island/island'),load('island/shops'),load('island/banks'));
omitBridgeTowers(city);
const list=city.buildings,occluded=shareFronts(list);
function faces(fn){
  for(const b of list){
    const p=b.p;
    let area=0;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=(p[j]-p[i])*(p[i+1]+p[j+1]);
    const step=area>0?2:-2;
    for(let i=0;i<p.length;i+=2){
      const j=(i+step+p.length)%p.length;
      fn(b,p[i],p[i+1],p[j],p[j+1]);
    }
  }
}
const keys=new Map();
const top=b=>b.o?.length?b.h:b.h-(b.r||0);
let hidden=0;
faces((b,x,z,X,Z)=>{
  if(!hidesFront(b,x,z,X,Z))return;
  assert(hidesFront(b,X,Z,x,z));
  assert(!(b.m||b.nr||b.gameShop||b.lm!=null||b.ts||b.cr||isRowHome(b)||address(b.s,x,z,X,Z)));
  const k=[x,z,X,Z].join(',');
  keys.set(k,Math.max(top(b),keys.get(k)||0));
  hidden++;
});
assert(hidden>0&&occluded===hidden);
const groups=keys.size;
faces((b,x,z,X,Z)=>{
  if(b.m||b.nr||b.gameShop||b.lm!=null||b.ts||b.cr||b.h<6.4)return;
  const k=[x,z,X,Z].join(',');
  if(keys.has(k)&&top(b)>=keys.get(k)&&!hidesFront(b,x,z,X,Z))keys.delete(k);
});
assert.equal(keys.size,0,'missing taller facade at '+keys.keys().next().value);
console.log({buildings:list.length,duplicateFaces:hidden,distinctWalls:groups,orphans:keys.size});
