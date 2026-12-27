import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {boroughs} from '../../src/island/boroughs.js';
import {callSheet} from '../../src/neighbours/places.js';
import {posture,sight} from '../../src/neighbours/index.js';
import {placeLens,portraitFrame,portraits} from '../../src/neighbours/album.js';
import {edition,totals,nextPortrait} from '../../src/neighbours/editions.js';
import {glances} from '../../src/neighbours/glance.js';
import {frontSeat} from '../../src/island/front-steps.js';
import {seatedMotion} from '../../src/neighbours/stoop.js';
import {stand} from '../../src/island/cycle-stands.js';

const list=callSheet();
const clear={hitPoint:()=>false};
const clampAngle=t=>Math.atan2(Math.sin(t),Math.cos(t));

test('every district has a separate kerb and cycling target and a stable album id',()=>{
  assert.equal(list.length,45);
  assert.equal(new Set(list.map(p=>p.id)).size,list.length);
  assert.equal(new Set(list.map(p=>p.kind)).size,14);
  assert.deepEqual(new Set(list.map(p=>p.district.id)),new Set(boroughs.map(b=>b.id)));
  assert.deepEqual(callSheet(),list);
  for(const s of list){
    const {tx,tz,x,z,normal,lead}=s;
    const {bounds,angle}=posture(s);
    const leadAngle=Math.atan2(x-lead.x,lead.z-z);
    assert.ok(Math.abs(clampAngle(leadAngle-lead.yaw))<.06,s.key);
    assert.ok(Math.abs(clampAngle(angle-normal))<.65001,s.key);
    assert.ok(Math.hypot(tx-x,tz-z)>1.65,s.key);
    for(const [a,b,r,h] of bounds){
      assert.ok(Number.isFinite(h)&&h>0);
      assert.ok(Math.hypot(a-x,b-z)-r>1.16,s.key);
      assert.ok(Math.hypot(a-lead.x,b-lead.z)>6,s.key);
    }
  }
});

test('nine collectible prints use five distinct venues each, independent of sorting and retakes',()=>{
  const album={taken:new Set()};
  assert.deepEqual(totals(album),[0,9]);
  for(let i=0;i<list.length;i++){
    const r=edition(list[i],album);
    assert.equal(r.next,list[i].key);
    assert.equal(r.complete,false);
    assert.equal(r.count,i%5);
    album.taken.add(list[i].id);album.taken.add(list[i].id);
    assert.deepEqual(totals(album),[Math.floor((i+1)/5),9]);
  }
  const reverse=list.slice().reverse();
  assert.ok(reverse.every(s=>edition(s,album).complete));
  assert.equal(new Set(reverse.map(s=>edition(s,album).no)).size,9);
  assert.equal(edition({key:'none'},album),null);
});

test('a bell cannot see through a wall or behind the rider, even at close range',()=>{
  const camera=new PerspectiveCamera(58,1.52,.06,620);
  const pos=camera.position.set(0,1.66,0);
  camera.updateMatrixWorld();
  const player={pos,camera,colliders:clear};
  const sees=(x,z)=>sight({x,z},player);
  assert.ok(sees(3,-12));
  assert.ok(!sees(0,6)&&!sees(0,-24)&&!sees(12,-1));
  player.colliders={hitPoint:(_,z)=>z<-4&&z>-6};
  assert.ok(!sees(3,-12));
});

test('a passing van, a pedestrian and a wall cause the lens to find a different line of sight',()=>{
  const lens=new PerspectiveCamera(45,16/11,.07,900);
  const site={x:0,z:0,normal:0,kind:'court'};
  const player={pos:{x:0,z:12},colliders:clear};
  const at=(people=[])=>{
    placeLens(lens,site,player,{far:430},{people});
    return lens.position.clone();
  };
  const start=at();
  assert.equal(start.x,0);
  const near=at([{x:.05,z:2.4,state:'walk',y:0}]);
  assert.ok(Math.abs(near.x)>.73);
  player.nearVehicles=()=>[{x:0,z:4.94,h:0}];
  assert.ok(Math.abs(at().x)>.75);
  player.nearVehicles=()=>[];
  player.colliders={hitPoint:(x,z)=>z>1.95&&Math.abs(x)<.33};
  assert.ok(Math.abs(at().x)>.78);
  for(const s of list){
    placeLens(lens,{...s,x:s.tx,z:s.tz},{pos:s.lead,colliders:clear},{far:3100});
    const pos=new Vector3(s.tx,1.28,s.tz).project(lens);
    assert.ok(Math.abs(pos.x)<.7&&Math.abs(pos.y)<.9&&pos.z<1);
    assert.equal(lens.far,3100);
  }
});

test('fallback frames preserve aspect ratio on narrow screens and reject out-of-shot actors',()=>{
  for(const [w,h] of [[360,770],[1920,1080],[568,320]]){
    const [x,y,a,b]=portraitFrame(w,h,.45*w,.53*h,.28*h);
    assert.ok(x>=0&&y>=0&&x+a<=w+.0001&&y+b<=h+.0001);
    assert.ok(Math.abs(a/b-16/11)<1e-6);
    for(const [X,Y,H] of [[-1,h/2,19],[w/2,h+3,19],[w/2,h/2,0]]){
      assert.equal(portraitFrame(w,h,X,Y,H),null);
    }
  }
});

test('retakes replace a photo, closed storage still works and failed captures restore the rig',t=>{
  const data=new Map(),reports=[];
  const db={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const store=()=>portraits(list,db,(...args)=>reports.push(args));
  const previous=globalThis.document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  let value='data:image/webp;base64,MTIz';
  globalThis.document={createElement:tag=>{
    assert.equal(tag,'canvas');
    return {toDataURL:()=>value,getContext:()=>({drawImage(){}})};
  }};
  const camera=new PerspectiveCamera(60,2,.01,200);
  const pos=camera.position.set(0,1.71,0);
  camera.updateMatrixWorld();
  const ctx={cycle:{rig:{root:{visible:true}}},player:{pos,colliders:clear}};
  const album=store(),p={...list[0],x:0,z:-7},canvas={width:1200,height:600};
  const shot=(site,time,fail=false)=>{
    album.record(site,time);
    album.frame(time+.76,canvas,camera,true,()=>{
      assert.equal(ctx.cycle.rig.root.visible,false);
      if(fail)throw new Error('device failure');
    },ctx);
    assert.ok(ctx.cycle.rig.root.visible);
    album.finish();assert.equal(album.active,false);
  };
  assert.equal(album.cover,null);
  shot(p,0);
  assert.equal(album.cover.site.id,p.id);
  assert.equal(album.cover.data,value);
  assert.equal(data.size,1);
  assert.equal(store().saved(p.id),value);
  value='data:image/jpeg;base64,MTI0';
  shot(p,2,true);
  assert.equal(album.cover.site.id,p.id);
  assert.equal(album.cover.data,value);
  assert.equal(data.size,1);assert.equal(store().saved(p.id),value);
  db.setItem=()=>{throw new Error('quota');};
  value='data:image/webp;base64,YQ==';
  shot({...p,id:list[1].id},4);
  assert.equal(reports.at(-1)[2],false);
  assert.equal(album.saved(list[1].id),value);
  assert.equal(album.cover.site.id,list[1].id);
  assert.equal(album.cover.data,value);
  assert.equal(album.taken.size,2);assert.equal(store().taken.size,1);
  assert.equal(album.saved('fake'),undefined);
  album.record(p,8);album.frame(8.22,canvas,camera,false);
  assert.equal(reports.length,3);
  data.set([...data.keys()][0],'javascript:void(0)');
  assert.equal(store().taken.size,0);
});

test('a paper keeps a single bonus photo without changing the forty stamps',t=>{
  const data=new Map(),db={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const restore=()=>portraits(list,db);
  const previous=globalThis.document;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  let value='data:image/webp;base64,MTIz';
  globalThis.document={createElement:()=>({toDataURL:()=>value,getContext:()=>({drawImage(){}})})};
  const n=restore(),who={entry:{x:0,z:-8,c:1,s:0,street:'Perry Street'},pose:{seat:1.6}};
  const camera=new PerspectiveCamera(60,2,.01,200),pos=camera.position.set(0,1.71,0);
  camera.updateMatrixWorld();
  const ctx={cycle:{},player:{pos,colliders:clear}};
  function develop(t){
    n.frame(t+.85,{width:1200,height:600},camera,true,()=>{},ctx);
    n.finish();assert.ok(!n.active);
  }
  n.recordReader(who,0);develop(0);
  assert.equal(n.cover.site.kind,'reader');assert.equal(n.taken.size,0);
  assert.equal(restore().cover.site.street,'Perry Street');
  assert.equal(restore().cover.data,value);
  assert.equal(restore().taken.size,0);
  value='data:image/webp;base64,YQ==';
  n.recordReader(who,1);develop(1);
  assert.equal(data.size,2);assert.equal(restore().cover.data,value);
  n.record({...list[0],x:0,z:-8},2);develop(2);
  assert.equal(restore().cover.site.key,'village');assert.equal(restore().taken.size,1);
  // An optional morning round has three numbered doors. Store the
  // current cover only once and ignore unrelated or corrupt records.
  const shots=['Mg==','NA==','NjY='].map(a=>'data:image/webp;base64,'+a);
  for(const [i,no] of [38,53,83].entries()){
    value=shots[i];
    n.recordReader({...who,no},2+i*.25);develop(2+i*.25);
    assert.equal(n.cover.site.no,no);
    assert.equal(restore().clippings.size,i+1);
    const raw=data.get('manhattan/stoop-portrait/v1');
    for(const v of shots.slice(0,i+1))assert.equal(raw.split(v).length,2);
    assert.equal(restore().taken.size,1);
  }
  const special=JSON.parse(data.get('manhattan/stoop-portrait/v1'));
  special.earlier[53]='not a photo';
  special.earlier[52]=shots[0];
  data.set('manhattan/stoop-portrait/v1',JSON.stringify(special));
  assert.deepEqual([...restore().clippings.keys()],[38,83]);
  assert.equal(restore().cover.site.no,83);
  n.recordReader(who,3);develop(3);
  assert.equal(n.cover.site.no,undefined);
  data.set('manhattan/stoop-portrait/v1','{');
  assert.equal(restore().cover.site.key,'village');
  db.setItem=()=>{throw new Error('quota');};
  n.recordReader(who,4);develop(4);
  assert.equal(n.cover.session,true);assert.equal(n.taken.size,1);
  assert.equal(restore().cover.site.key,'village');
});

test('the next lead follows the issue, skips finished sheets, then offers a bike portrait',()=>{
  const album={taken:new Set()},reader={kind:'reader'};
  const next=s=>nextPortrait(list,album,s);
  assert.equal(next(reader).key,'village');
  const south=list.find(s=>s.key==='battery');
  album.taken.add(south.id);
  assert.equal(next(south).key,'wall');
  album.taken.add('local-village');
  assert.equal(next(reader).key,'perry-west');
  for(const s of list)if(s.key!=='inwood')album.taken.add(s.id);
  assert.equal(next(reader).key,'inwood');
  album.taken.add('local-inwood');
  assert.equal(next(reader).key,'perry-snap');
  album.negative='portrait';
  assert.equal(next(reader).key,'perry-ink');
  assert.notEqual(next(next(reader)).key,'perry-ink');
});

test('only nearby walkers acknowledge a bell, then resume without changing their route',()=>{
  const person=(z,other={})=>({x:1,z,h:0,y:0,state:'walk',...other});
  const people=[person(4),person(6),person(8),person(10),person(2,{crossing:true}),
    person(3,{state:'down'}),person(-4),person(15)];
  const player={pos:{x:0,z:0,y:1.7},colliders:clear};
  const crowd=glances({people},player);
  crowd.hear();crowd.hear();assert.equal(crowd.count,3);
  crowd.update(.66,true);
  for(const p of people.slice(0,3))assert.ok(p.headNod>0&&p.headTurn<0);
  for(const p of people.slice(3))assert.equal(p.headNod,undefined);
  crowd.update(1.9,true);
  assert.equal(crowd.count,0);
  for(const p of people.slice(0,3))assert.equal(p.headTurn+p.headNod+p.h,0);
  player.colliders={hitPoint:()=>true};
  crowd.hear();assert.equal(crowd.count,0);
  player.colliders=clear;crowd.hear();crowd.update(.36,false);
  assert.equal(crowd.count,0);
});

test('single and double stands reserve one finite sidewalk collider, never the lane',()=>{
  for(const pair of [true,false])for(const dir of [-1,1]){
    const frames=[],solids=[],stats={};
    let beams=0;
    const check=(...args)=>assert.ok(args.flat(3).every(x=>Number.isFinite(+x)));
    const g={lathe:check,box:check,beam(...args){check(...args);beams++;},frame(...a){check(...a);frames.push(a);}};
    stand({g,stats,solid(...a){solids.push(a);}}, {x:0,z:0,ux:1,uz:0,half:4}, 12,dir,1139,pair);
    assert.ok(beams>90*(pair?2:1));
    assert.equal(stats.locked,pair?2:1);
    assert.equal(stats.stands,1);
    assert.equal(solids.length,1);
    const [tag,,,,width,height,depth]=solids[0];
    assert.equal(tag,'locked cycles');
    assert.ok(width>1.86&&width<2.18&&height>1);
    assert.ok(frames.at(-1)[1]*dir-depth*.5>4);
  }
});

test('readers are seated on wide, raised stoops in the actual local door basis',()=>{
  const g={x:4,z:10,a:0,b:1};
  const place=(steps,width,seed=3)=>frontSeat(g,2,1.2,steps,width,seed,'Perry');
  assert.equal(place(2,3),undefined);
  assert.equal(place(3,1.90),undefined);
  assert.equal(place(4,2.6,4),undefined);
  const site=place(3,2);
  assert.ok(site.free>=.737);
  assert.equal(site.street,'Perry');
  assert.ok(Math.abs(site.x-3.43)<1e-7);
  assert.ok(Math.abs(site.z-11.605)<1e-7);
  assert.equal(site.angle,-Math.PI/2);
});

test('a reader lowers their paper and a coffee drinker pauses a sip to wave',()=>{
  const before=seatedMotion(1,9,.5,true),hello=seatedMotion(1,1,.5,true);
  assert.equal(before.answer,0);assert.equal(before.sip,0);
  assert.equal(hello.answer,1);
  assert.ok(hello.y<before.y-.1&&hello.tilt<before.tilt&&hello.sit);
  assert.ok(seatedMotion(1,8,.5,false).sip>.98);
  assert.equal(seatedMotion(1,1,.5,false).sip,0);
  assert.equal(seatedMotion(1,4,.5,false).answer,0);
});
