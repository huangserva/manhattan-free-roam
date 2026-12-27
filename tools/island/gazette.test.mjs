import {test} from 'node:test';
import assert from 'node:assert/strict';
import {callSheet} from '../../src/neighbours/places.js';
const saved=globalThis.location;
globalThis.location={search:'?lang=zh'};
const {byCounter,kioskStart,newsPace,tipFor,streetNews,counterLine}=await import('../../src/island/gazette.js');
if(saved)globalThis.location=saved;
else delete globalThis.location;

const row={x:703.5873626817379,z:1109.4871519070482,ux:.8735679762838181,uz:.4867021582152625};

test('the introductory block is keyed by position, including when props have been re-ordered',()=>{
  const a=kioskStart([{...row,x:row.x+30},row]);
  assert.equal(a.o,row);
  assert.equal(kioskStart([{...row,z:row.z+1}]),null);
  const m=callSheet().find(n=>n.key==='murray');
  const line=(m.lead.z-a.z)*Math.sin(a.yaw)+(m.lead.x-a.x)*Math.cos(a.yaw);
  assert.ok(Math.abs(line)<1);
  assert.ok(Math.abs(a.orbit)<1.45);
  assert.equal(byCounter({pos:{...a,y:1.7},yaw:a.yaw,cycling:true},
    {speed:0,orbit:a.orbit},[row],()=>true),row);
});

test('look at the visible side of the kiosk, never through a van, in motion or from the roof',()=>{
  const s={x:0,z:0,ux:1,uz:0},p={pos:{x:0,y:1.7,z:5},yaw:0,cycling:true};
  const cycle={speed:0,orbit:0};
  const ask=(answer=true)=>byCounter(p,cycle,[s],o=>{
    assert.ok(Math.abs(o.x)<=1.751&&o.z>=-1.062&&o.z<=1.451);
    assert.ok(Math.abs(o.x)>1.74||o.z<-1||o.z>1.44);
    return answer;
  });
  assert.equal(ask(),s);
  assert.equal(ask(false),null);
  p.cycling=false;assert.equal(ask(),null);
  p.cycling=true;cycle.speed=-.33;assert.equal(ask(),null);
  cycle.speed=0;p.pos.y=4;assert.equal(ask(),null);
  p.pos.y=1.7;p.pos.z=-4.3;assert.equal(ask(),null);
  cycle.orbit=Math.PI;assert.equal(ask(),s);
  p.pos.z=0;p.pos.x=4;p.yaw=Math.PI/2;assert.equal(ask(),s);
  p.pos.x=7;assert.equal(ask(),null);
});

test('a seller first suggests an unseen portrait by riding distance, then a reachable repeat',()=>{
  const list=[6,400,430,459].map((x,id)=>({id,lead:{x,z:0}}));
  const locals={list,album:{taken:new Set([0])}};
  const roads={route:(p,e,ride)=>{
    assert.equal(ride,true);
    if(e.x===430)return null;
    return {legs:[{}],length:e.x===400?810:e.x};
  }};
  const here={x:0,z:0};
  assert.equal(tipFor(here,locals,roads).person.id,3);
  locals.album.taken.add(3);
  assert.equal(tipFor(here,locals,roads).person.id,1);
  locals.album.taken.add(1);
  assert.equal(tipFor(here,locals,roads).person.id,0);
  assert.equal(tipFor(here,locals,{route:()=>null}),null);
});

test('a stop applies only along the East 36th run, leaving reverse and departures available',()=>{
  const goal={x:0,z:-30,yaw:0};
  assert.equal(newsPace({x:0,z:0},0,goal).pace,8.9);
  assert.equal(newsPace({x:0,z:-12},Math.PI,goal),undefined);
  assert.equal(newsPace({x:-4,z:-29},0,goal),undefined);
  assert.equal(newsPace({x:0,z:-32},0,goal),undefined);
  assert.equal(newsPace({x:0,z:-29.93},0,goal).hold,true);
  const left=newsPace({x:.4,z:-28},0,goal);
  assert.ok(left.steer<0&&left.pace>0&&left.pace<4);
});

test('a question does not teleport, and only a fresh answer can activate a one-use front page',()=>{
  let trips=0,waves=0,turns=0,forward=1;
  const ctx={
    player:{pos:{},update(){},cycling:true,ringBell:()=>true,_axes:()=>({f:forward})},
    nav:{setDestination(o){this.dest=o;}},
    cycle:{speed:0},street:{kiosks:[row]},toast(){}
  };
  const list=callSheet(),locals={list,album:{cover:{site:{id:'local-murray'}}},
    stands:{vendors:new Map([[row,{greet(){waves++;}}]]),counters:[row]}};
  const news=streetNews(ctx,locals,()=>true,o=>{
    ctx.player.pos={x:o.x,z:o.z,y:1.7};ctx.player.yaw=o.yaw;trips++;return true;
  },()=>turns++);
  assert.ok(news.visit());
  const start={...ctx.player.pos};
  assert.ok(news.ask(row));
  assert.deepEqual(ctx.player.pos,start);
  assert.equal(waves,1);assert.equal(trips,1);
  assert.ok(!news.issued&&news.target.stop);
  const dest=ctx.nav.dest;
  assert.ok(Math.abs(Math.hypot(dest.x-start.x,dest.z-start.z)-38.2)<.35);
  const path=counterLine(start,dest);
  assert.equal(path.legs.length,1);
  assert.equal(path.legs[0].road.n,'East 36th Street');
  assert.equal(path.length,Math.hypot(start.x-dest.x,start.z-dest.z));
  assert.equal(counterLine(start,{...dest,stop:false}),undefined);
  ctx.player.pos={x:dest.x,z:dest.z,y:1.7};
  news.update(true,.2);
  assert.equal(ctx.nav.dest,null);assert.equal(turns,1);
  assert.ok(news.coach(ctx.player.pos,ctx.player.yaw).hold);
  forward=0;news.update(true,1);
  assert.equal(news.coach(ctx.player.pos,ctx.player.yaw),undefined);
  assert.ok(!news.issued);
  locals.album.cover={site:{id:'local-murray'}};
  news.update(true,.3);news.update(true,.511);
  assert.ok(news.issued&&news.read()&&!news.read());
});
