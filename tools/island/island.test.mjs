import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expandCity,waterfront} from '../../src/island/world.js';
import {boroughs,distance,districtHere} from '../../src/island/boroughs.js';
import {Colliders} from '../../src/collide.js';
import {Cycle} from '../../src/cycle/motion.js';
import {Surfaces} from '../../src/surfaces.js';
import {makeCoach} from '../../src/island/pace.js';
import {Streets} from '../../src/island/streets.js';
import {fieldBook,keyOf,spotOf} from '../../src/island/passport.js';
import {runIn,nextPrint} from '../../src/island/approach.js';
import {rideJournal,themes} from '../../src/island/journal.js';
import {perry,courses,layout,onRoad,timeTrial,timeLabel} from '../../src/island/courses.js';
import {sample,nextTurn,toDoor} from '../../src/island/turns.js';
import {directory} from '../../src/midtown/addresses.js';
import {shareDoor,resolveDoor} from '../../src/island/shop-link.js';
import {crossingTest} from '../../src/island/crosswalks.js';
const read=n=>JSON.parse(readFileSync(new URL('../../public/'+n+'.json',import.meta.url),'utf8'));
const city=expandCity(read('city'),read('island/island'),read('island/shops'),read('island/banks'),read('island/prints'));
const {shops,prints}=city.island;
const water=waterfront(city);
const streets=new Streets(city.roads);
const points=opt=>p=>streets.closest(p,{...opt,ground:true});
const street=points({prefer:'ride',filter:onRoad});
const book=(store=null)=>fieldBook(shops,[],store,prints);

test('A shop invitation keeps only the official entrance, its own door and language',()=>{
  const b=book();
  const west=directory.map(([name],id)=>({id,name}));
  for(const s of west)b.sites.set(keyOf(s),s);
  const all=[...shops,...west],seen=new Set();
  for(const s of all) {
    const target=new URL(shareDoor('https://game.example/manhattan/?touch=0&start=park&x=200#old',s,false));
    assert.equal(target.pathname,'/manhattan/');
    assert.equal(target.hash,'');
    assert.equal(target.search,'?start=shop&door='+keyOf(s)+'&lang=zh');
    assert.equal(resolveDoor(b,target.searchParams.get('door')),s);
    seen.add(target.href);
  }
  assert.equal(seen.size,2987);
  assert.equal(resolveDoor(b,null).name,'Fountain Dock');
  assert.equal(resolveDoor(b,'iikr3y2'),resolveDoor(b,null));
  assert.equal(shareDoor('https://game.example/',west[1],true),'https://game.example/?start=shop&door=w1&lang=en');
  for(const id of ['','west','w33','__proto__','1','400,100','https://game.example/'])assert.equal(resolveDoor(b,id),null);
  assert.equal(b.wins.size,0);
  assert.equal(b.task,null);
});

test('underground station concourses leave the roads above them open at rider height',()=>{
  const paths=[
    ['Broadway',3682.059,-9289.705,-2.614233,59],
    ['Saint Nicholas Avenue',3730.367,-9228.784,.222484,24],
    ['Essex Street',-389.732,4285.615,.374442,46],
    ['Park Place',-2003.495,4855.379,-1.039827,83],
    ['Church Street',-2308.347,5111.841,.467729,79],
    ['Christopher Street',-1301.037,2475.048,-1.752795,71]
  ];
  const solids=new Colliders(city.buildings);
  for(const [name,x,z,a,length] of paths){
    for(let t=0;t<=length;t+=.25){
      assert.ok(!solids.hit(x+t*Math.sin(a),z-t*Math.cos(a),.17,2.03,.51),name+' at '+t);
    }
  }
  // Test nearby real buildings, not just an empty map.
  assert.ok(solids.hitPoint(-2264,4831,1,2));
  assert.ok(solids.hitPoint(-2381,4846,1,2));
  assert.equal(city.buildings.filter(b=>b.gameShop).length,shops.length);
});

test('Every open address uses a separate host, a stable ID and a street-level doorway',()=>{
  assert.equal(shops.length,2955);
  assert.equal(directory.length,32);
  assert.equal(new Set(shops.map(s=>s.host)).size,shops.length);
  assert.equal(new Set(shops.map(s=>s.name)).size,shops.length);
  assert.equal(new Set(shops.map(keyOf)).size,shops.length);
  assert.equal(new Set(shops.map(s=>s.kind)).size,14);
  const owners=new Set(city.buildings.map(b=>b.gameShop).filter(Boolean));
  for(const s of shops){
    assert.ok(owners.has(s));
    assert(!water(s.spawn.x,s.spawn.z),s.name);
    assert.equal(s.contains({...s.spawn,y:1.7}),false);
    assert.equal(s.contains({...s.counter,y:1.7}),true);
    assert.equal(s.atCounter({...s.counter,y:1.7}),true);
    assert.equal(s.atCounter({...s.counter,y:8}),false);
    assert.equal(spotOf(s).key,s.id);
    assert(city.island.grid.reserved(s.spawn.x,s.spawn.z));
    assert(streets.snap(s.spawn,{r:21,ground:true}),s.name);
    assert(Math.abs(Math.hypot(s.nx,s.nz)-1)<.001);
  }
});

test('All neighbourhoods, from The Battery to Inwood, have both connected walking and driving routes',()=>{
  const motor=new Streets(city.roads,true);
  assert.equal(boroughs.length,36);
  assert.equal(book().jobs.length,36);
  assert.equal(water(perry.x,perry.z),false);
  assert.equal(water(-3100,3500),true);
  for(const area of boroughs){
    for(const graph of [streets,motor]){
      const route=graph.route(perry,area,graph===streets);
      assert(route?.length>0,area.id);
      assert(route.length<Math.max(850,distance(perry,area)*2),area.id);
      assert(route.legs.every((l,i)=>i===0?l.at===0:l.at>route.legs[i-1].at));
      assert.equal(route.pts.length,2*(route.legs.length+1));
    }
  }
  for(const {from,to,district} of book().jobs){
    assert.equal(from.district.id,district.id);
    assert.equal(to.district.id,district.id);
    assert(distance(from.spawn,to.spawn)>100);
    assert.notEqual(to.kind,from.kind);
    for(const riding of [false,true]){
      const r=streets.route(from.spawn,to.spawn,riding);
      assert(r.length>0);
      assert(distance(sample(r,r.length),to.spawn)<.025);
    }
  }
});

test('One-way streets and vertical separation survive short route queries',()=>{
  const roads=[
    {p:[0,0,100,0,100,100,0,100,0,0],o:true,k:0,c:1},
    {p:[100,0,100,-42,100,-107],k:0,c:2,y:[0,5,0]},
    {p:[0,0,0,-42,100,-42],k:0,c:2},
  ];
  const motor=new Streets(roads,true);
  assert.equal(motor.route({x:20,z:0},{x:30,z:0}).length,10);
  assert.equal(motor.route({x:30,z:0},{x:20,z:0}).length,390);
  const foot=new Streets(roads);
  const h=foot.route({x:100,z:0},{x:100,z:-107});
  assert.equal(h.length,107);
  assert.equal(sample(h,42).y,5);
  assert.equal(sample(h,21).y,2.5);
  assert(foot.route({x:100,z:-107},{x:99,z:-42}).length>160);
});

test('A clear final stretch does not direct the cyclist back to Madison Ave',()=>{
  const goal=spotOf(shops.find(s=>s.id==='i15qulfl'));
  for(const [x,z,yaw] of [[2063.915,-2606.494,-2.637],[2061.221,-2601.433,-2.651]]){
    const p={x,z,y:1.7};
    const leg=toDoor(p,goal,()=>false);
    assert(leg.length<13);
    assert.equal(nextTurn(p,yaw,leg).turn,'end');
    assert.equal(nextTurn(p,yaw+Math.PI,leg).turn,'back');
    assert.equal(toDoor(p,goal,()=>true),null);
    assert.equal(toDoor({...p,y:23},goal),null);
  }
  assert.equal(toDoor(perry,goal),null);
});

test('Kerb offsets are not turns. Steer away from the East Drive bridge railing',()=>{
  const p={x:1050.913585,z:-1471.366062,y:3.260374};
  const gate=layout(courses.find(c=>c.id==='park'),streets).gates[1];
  const route=streets.route(p,gate,true);
  const hint=nextTurn(p,1.0698012,route);
  assert.equal(hint.turn,'left');
  assert.equal(hint.in,0);
  assert.equal(hint.rejoin,true);
  assert.equal(hint.road,'East Drive');
  const road={n:'Avenue'};
  for(const side of [-1,1]){
    const s={x:side*4,z:0},r={pts:[s.x,s.z,0,0,0,-200],
      legs:[{at:0,road:null},{at:4,road}],length:204};
    assert.equal(nextTurn(s,0,r).turn,'forward');
    assert.equal(nextTurn(s,side*.35,r).turn,side===1?'left':'right');
    assert.equal(nextTurn(s,Math.PI,r).turn,'back');
    r.pts.push(25,-200);
    r.legs.push({at:204,road:{n:'Cross street'}});r.length+=25;
    const crossing=nextTurn({x:0,z:-129},0,r);
    assert.equal(crossing.turn,'right');
    assert.equal(crossing.in,71);
  }
});

test('A completed first counter survives a reload, a detour and a second play',()=>{
  let json;
  const store={setItem:(k,t)=>{json=t;},getItem:()=>json};
  let b=book(store);
  for(const job of b.jobs){
    b.start(job);
    assert.equal(b.win(job.to),null);
    assert.equal(b.target,job.from);
    assert.equal(b.win(job.from).next,job.to);
    assert.equal(b.win(job.from),null);
    b=book(store);
    assert.equal(b.task.id,job.id);
    assert.equal(b.stage,1);
    assert.equal(b.target,job.to);
    assert.equal(b.win(job.to).finish.id,job.id);
    assert.equal(b.task,null);
    assert.equal(b.win(job.to),null);
  }
  assert.equal(book(store).done.size,36);
  assert.equal(book(store).wins.size,72);
  assert(b.logRun('perry',30));
  assert(!b.logRun('perry',31));
  assert(b.logRun('perry',29));
  assert.equal(book(store).record.get('perry'),29);
  json='invalid';
  assert.equal(book(store).done.size,0);
  json=JSON.stringify({current:'village',leg:1,visits:['fake'],done:['future'],ink:['unknown']});
  b=book(store);
  assert.equal(b.stage,0);
  assert.equal(b.visits.size+b.done.size+b.ink.size,0);
  b.start(null);assert.equal(book(store).task,null);
  b=book({getItem(){throw Error();},setItem(){throw Error();}});
  b.win(b.jobs[0].from);
  assert.equal(b.saved,false);
  assert.equal(b.wins.size,1);
});

test('Distinct public field notes require cycling, survive a reload and cover all 36 areas',()=>{
  assert(prints.length>500);
  assert.equal(new Set(prints.map(s=>s.id)).size,prints.length);
  assert.equal(new Set(prints.map(s=>s.n)).size,prints.length);
  assert.equal(new Set(prints.map(s=>s.district)).size,36);
  let json,dist=0;
  const store={setItem:(k,t)=>{json=t;},getItem:()=>json};
  const b=book(store);
  const notes=rideJournal(prints,b.ink,s=>b.stamp(s));
  for(const s of prints){
    assert(themes[s.kind]);
    assert(street(s)?.gap<.2,s.n);
    assert(!water(s.x,s.z),s.n);
    const pos=n=>({x:s.x+n,z:s.z,y:1.7});
    notes.reset();
    notes.advance(pos(0),dist);notes.advance(pos(0),dist);
    assert(!b.ink.has(s.id));
    notes.advance(pos(55),++dist);
    notes.advance(pos(0),++dist);
    assert(!b.ink.has(s.id));
    for(let i=12;i>=0;i-=2)notes.advance(pos(i),dist+=2);
    assert(b.ink.has(s.id),s.n);
  }
  b.tick(13,dist);
  assert.equal(book(store).printed.size,36);
  assert.equal(book(store).ink.size,prints.length);
  assert.equal(book(store).total,dist);
});

test('Eight time trials have unique starts, reachable gates and no credit for map jumps',()=>{
  assert.equal(courses.length,8);
  assert.equal(new Set(courses.map(s=>s.id)).size,8);
  for(const c of courses){
    const plan=layout(c,streets);
    const start=plan.gates[0];
    assert(plan.length>400);
    assert.equal(plan.legs.length,plan.gates.length-1);
    const tr=timeTrial(plan,start,0);
    assert.equal(tr.advance(start,0,12,true),'');
    assert.equal(tr.time,0);
    let d=0;
    for(const leg of plan.legs){
      let result='';
      for(let s=0;s<=leg.length;s+=.75){
        const p=sample(leg,s);
        const q=tr.advance({...p,y:1.7},d+=.75,.05,true);
        if(q)result=q;
        if(result==='done')break;
      }
      assert.equal(result,leg===plan.legs.at(-1)?'done':'next',c.id);
    }
    assert.equal(tr.index,plan.gates.length);
    assert.equal(timeTrial(plan,start,0).advance({...plan.gates[1],y:1.7},0,.02,true),'cancel');
    assert.equal(timeTrial(plan,start,0).advance(start,1,.01,false),'cancel');
  }
  assert.equal(timeLabel(61.19),'1:01.1');
});

test('Keep parked cars out of zebra crossings and protected cycle paths',()=>{
  const blocked=crossingTest([{k:2,w:3,p:[0,0,13,0]},{k:1,w:2.3,p:[100,0,100,20],bk:'path'}]);
  const body={w:1.9,len:5};
  assert(blocked({x:4,z:1.7,h:.2},body));
  assert(blocked({x:102,z:4,h:.4},body));
  assert(!blocked({x:108,z:4,h:.4},body));
});

test('Every district offers a five-stop trail using connected, uncollected locations',()=>{
  const b=book();
  for(const d of b.districts){
    let p=d,yaw=0;
    for(let i=0;i<5;i++){
      const stop=nextPrint(b,streets,p,yaw,d);
      assert(stop,d.n);
      assert.equal(stop.district.id,d.id);
      assert(!b.ink.has(stop.id));
      const leg=streets.route(p,stop,true);
      assert(leg?.length>0,d.n);
      const start=runIn(stop,street,()=>false,streets);
      assert(start&&distance(stop,start)>=23,stop.n);
      assert(!water(start.x,start.z)||start.y>0,stop.n);
      b.stamp(stop);
      yaw=Math.atan2(stop.x-p.x,p.z-stop.z);p=stop;
    }
  }
  assert.equal(b.ink.size,180);
  for(const s of prints)b.stamp(s);
  assert.equal(nextPrint(b,streets,perry,0),null);
  assert.equal(runIn(prints[0],street,()=>true,streets),null);
});

test('Central Park loop starts northbound and links the full drive without a crossing under the arch',()=>{
  const plan=layout(courses.find(c=>c.id==='park'),streets);
  assert.equal(plan.legs.length,12);
  assert(plan.gates[0].yaw>0&&plan.gates[0].yaw<Math.PI/2);
  assert(plan.length>9500&&plan.length<9800);
  let h=0,peak=0;
  for(const {legs,pts} of plan.legs)for(const [i,{road,y,dy}] of legs.entries()){
    assert(road.parkDrive&&road.k===1&&road.bk);
    const len=Math.hypot(pts[i*2+2]-pts[i*2],pts[i*2+3]-pts[i*2+1]);
    assert(Math.abs(h-y)<.02);
    assert(Math.abs(dy)<=.106*len+.001);
    h=y+dy;peak=Math.max(peak,h);
  }
  for(const gate of plan.gates)assert.equal(districtHere(gate.x,gate.z).id,'park');
  assert.equal(peak,Math.fround(3.45));
  assert(Math.abs(h)<.01);
  const from=sample(plan.legs[0],80);
  const next=streets.route({...from,y:from.y+1.7},plan.gates[1],true);
  assert(next.legs.length&&next.length<plan.legs[0].length-75);
  assert(Math.abs(next.legs[0].y-from.y)<.01);
});

test('A deck cap cannot add a wheel-high step to a descent, and an underpass stays separate',()=>{
  const surfaces=new Surfaces([
    {w:10,p:[0,0,0,-15,0,-45],y:[3,3,0]},
    {w:6,p:[-8,-5,8,-5],y:[.5,.5]}
  ]);
  for(const s of [15.5,16,17,19,20]){
    assert(Math.abs(surfaces.heightAt(0,-s,3,.19)-(3-(s-15)*.1))<.001);
  }
  assert.equal(surfaces.heightAt(0,-5,.5,.19),.5);
  assert.equal(surfaces.heightAt(0,-5,3,.19),3);
  assert.equal(surfaces.heightAt(4.9,-10,3,.19,.73),-Infinity);
});

function testBike(plan,surfaces,axis){
  const vec=(x=0,y=0,z=0)=>({x,y,z,set(x,y,z){Object.assign(this,{x,y,z});}});
  const {x,z,yaw}=plan.gates[0];
  const player={pos:vec(x,1.7,z),vel:vec(),yaw,active:true,mode:'walk',onGround:true,figure:{},
    _axes:()=>axis,key:code=>axis.brake&&code==='Space',_carTest:()=>false,
    colliders:{floor:()=>0,hit:()=>false},surfaces};
  const bike=new Cycle(player);
  bike.camera=()=>{};
  assert(bike.start());
  return bike;
}

test('All eight untimed tours clear the real elevations using only forward input at 20 Hz',()=>{
  const decks=new Surfaces(city.roads),dt=.05;
  for(const course of courses){
    const plan=layout(course,streets),coach=makeCoach(plan);
    const bike=testBike(plan,decks,{f:1,r:0});
    const tr=timeTrial(plan,bike.player.pos,0);
    bike.coach=(...args)=>coach(...args,tr.index);
    let result;
    for(let i=0;i<plan.length*4;i++){
      bike.update(dt);
      result=tr.advance(bike.player.pos,bike.distance,dt,true);
      assert.equal(bike.reason,'',course.id);
      if(result==='done'||result==='cancel')break;
    }
    assert.equal(result,'done',course.id);
    assert(bike.distance>plan.length*.96);
  }
});

test('Assist cannot pedal, brake, reverse or steer against the rider',()=>{
  const axis={f:0,r:0};
  const plan=layout(courses.find(c=>c.id==='park'),streets);
  const bike=testBike(plan,new Surfaces(city.roads),axis);
  let calls=0;
  bike.coach=()=>{calls++;return {pace:6,steer:.2};};
  bike.update(.05);
  assert.equal(bike.distance,0);
  axis.f=1;axis.r=-1;
  bike.update(.05);
  assert(bike.steer<0);
  axis.r=0;axis.brake=true;
  bike.update(.05);
  assert.equal(bike.speed,0);
  axis.f=-1;axis.brake=false;
  bike.update(.05);
  assert(bike.speed<0);
  assert.equal(calls,0);
  axis.f=1;
  for(let i=0;i<10;i++)bike.update(.05);
  assert(calls>0&&bike.steer>0);
});
