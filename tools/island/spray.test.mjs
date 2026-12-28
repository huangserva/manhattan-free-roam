import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {waterLens} from '../../src/island/spray-photo.js';
import {SolidField} from '../../src/contacts.js';
import {guest} from './bind-rig.mjs';
import {boroughs,districtHere} from '../../src/island/boroughs.js';
import {sites,sprinklers} from '../../src/island/spray-sites.js';
import {local,spot,approach,facePipe,underArch,level,stream,valve,gravity,outlet,lane,hold,finish} from '../../src/island/spray-path.js';
import {volunteer} from '../../src/island/spray-keeper.js';

const saved=globalThis.location;
globalThis.location={search:'?lang=zh'};
const {limitFor,crossing}=await import('../../src/island/spray-game.js');
if(saved)globalThis.location=saved;
else delete globalThis.location;

function near(a,b,delta=.00001){assert.ok(Math.abs(a-b)<delta,[a,b].join(' != '));}
const fake=sites.map(([,name,x,z],j)=>({x,z,ux:-Math.cos(j*.913),uz:Math.sin(j*.913)}));
const stops=sprinklers(fake);
test('one attached sprinkler per district, missing or relocated castings stay dry',()=>{
  assert.deepEqual(stops.map(o=>o.id),boroughs.map(b=>b.id));
  for(const p of stops)assert.equal(districtHere(p.x,p.z).id,p.id);
  assert.deepEqual(sprinklers([]),[]);
  assert.deepEqual(sprinklers(fake.map(f=>({...f,x:f.x+2}))),[]);
  assert.equal(sprinklers(fake.map(f=>({...f,x:f.x-.007,z:f.z+.009}))).length,36);
});

test('all 36 bicycle starts agree with the one-way street data and keep both wheels in their lane',()=>{
  const roads=['city','island/island'].flatMap(name=>JSON.parse(readFileSync('public/'+name+'.json','utf8')).roads);
  let forward=0,reverse=0;
  for(const stop of stops){
    const {name,x,z,dir}=stop;
    let seen=0;
    for(const r of roads){
      if(r.k!==0||r.n!==name)continue;
      const p=r.p;
      for(let j=2;j<p.length;j+=2){
        const len=Math.hypot(p[j]-p[j-2],p[j+1]-p[j-1]);
        const dx=(p[j]-p[j-2])/len,dz=(p[j+1]-p[j-1])/len;
        const rx=x-p[j-2],rz=z-p[j-1];
        const progress=rx*dx+rz*dz,side=rz*dx-rx*dz;
        if(!(progress>=-.02&&progress<=len+.02&&Math.abs(Math.abs(side)-.95-r.w/2)<.086))continue;
        // Hydrant on the right of forward traffic => negative local X.
        if(r.o)assert.equal(dir,Math.sign(side),name);
        const axle=Math.abs(side)-lane;
        assert.ok(Math.abs(axle)+.53<r.w/2,name);
        seen++;
      }
    }
    assert.ok(seen>0,name);
    if(dir===1)forward++;else reverse++;
    const start=approach(stop);
    const a=facePipe(stop,start,start.yaw);
    near(a.lead,26);near(a.ahead,lane);
    assert.ok(a.asking);
    assert.ok(!facePipe(stop,start,start.yaw+Math.PI).asking);
    assert.ok(!facePipe(stop,start,start.yaw+.5*Math.PI).asking);
    const {u,v}=local(stop,spot(stop,-.76,2.141));
    near(u,-.76);near(v,2.141);
  }
  assert.equal(forward+reverse,36);
  assert.ok(reverse>0&&forward>0);
});

test('pressure propagates from the valve before a continuous ride can earn a stamp',()=>{
  near(valve(0),0);near(valve(.25),.5);near(valve(.55),1);
  near(valve(hold),1);near(valve(finish),0);
  for(const q of [0,.1,.25,.5,.75,1]){
    const s=stream(q);
    near(level(q,outlet.z),outlet.y);near(level(q,s.range),0);
    near(s.out*s.time+outlet.z,s.range);
    near(level(q,outlet.z+s.out*s.up/gravity),outlet.y+s.up**2/(2*gravity));
  }
  near(level(1,4.43),3.29,.15);
  const a={u:.245,v:4.32},b={u:-.132,v:4.37};
  for(const t of [-1,0,.9,finish,Infinity,NaN])assert.equal(underArch(a,b,t),false);
  assert.ok(underArch(a,b,2)&&underArch(b,a,hold+.5));
  assert.ok(!underArch(a,a,2)&&!underArch(null,b,2));
  assert.ok(!underArch({u:6,v:4.44},b,2));
  for(const v of [1,1.56,6.5,12])assert.equal(underArch({...a,v},{...b,v},2),false);
});

test('a bus interrupts the spray where the roof meets it, cars on a bridge do not',()=>{
  const s=stops[0];
  const crossing={type:'bus',x:s.x,z:s.z+4.6,y:0,h:Math.PI/2};
  const p={nearVehicles:()=>[crossing],carTypes:{bus:{w:2.6,h:3.8,len:12}}};
  const v=limitFor(p,s,4);
  assert.ok(v>3.23&&v<3.51);
  crossing.y=6;
  assert.equal(limitFor(p,s,4),12);
  crossing.y=0;
  assert.equal(limitFor(p,s,-1),12);
  crossing.z+=12;
  assert.equal(limitFor(p,s,4),12);
});

test('both approaches and four actual skeletons keep the turning handle in the left palm',async()=>{
  for(const [i,kit] of ['hoodie','elder','jogger','coat'].entries()){
    const g=await guest(kit),scene=new Scene(),contacts=new SolidField();
    const ctx={people:{locals:new Map([[kit,g.source]])},player:{colliders:{contacts}},scene};
    const s=stops[i],actor=volunteer(ctx,s,i);
    for(const side of [-1,1])for(let j=0;j<395;j++){
      const age=(j-60)/30;
      actor.update(1/30,age,age<0,{u:(4-age)*5*side,v:lane,lead:(4-age)*5},age<4?-1:age-4);
      assert.ok(actor.palm.distanceTo(actor.anchor)<.003,[kit,side,j].join(' / '));
    }
    const {x,z}=s.middle;
    assert.ok(!contacts.hit(x,z,.07,1.78,.41));
    for(const item of actor.solids)assert.ok(contacts.hit(item.x,item.z,.1,1.39));
    actor.dispose();
    assert.equal(scene.children.length,0);
    for(const item of actor.solids)assert.ok(!contacts.hit(item.x,item.z,.1,1.39));
    g.release();
  }
});

test('one live cast, protection for other tasks, extra time for traffic and no repeated stamp',async()=>{
  const g=await guest('hoodie'),scene=new Scene(),contacts=new SolidField();
  const player={mode:'walk',pos:{},cycling:true,colliders:{contacts}};
  const cycle={speed:5,wait:0,reason:''};
  const env={uSnow:{value:0}};
  const ctx={city:{island:{}},street:{hydrants:[fake[0]]},people:{locals:new Map([['hoodie',g.source]])},
    scene,player,cycle,env};
  let free=false;
  const entries=new Map();
  const db={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
  const here=crossing(ctx,db,q=>{
    Object.assign(player.pos,q,{y:1.7});
    player.yaw=q.yaw;
    return true;
  },()=>free);
  const id=stops[0].id;
  const step=()=>here.update(1/30,true,free);
  assert.equal(here.start('missing'),false);
  assert.ok(here.start(id));step();
  assert.ok(!here.asking&&!here.ring());
  free=true;step();
  const cast=here.cast;
  assert.ok(here.asking&&here.ring());
  assert.ok(!here.asking&&!here.ring());
  for(let t=0;t<65;t++)step();
  cycle.wait=1;cycle.reason='car';cycle.speed=0;
  for(let t=0;t<300;t++)step();
  assert.ok(here.age<2.24&&here.grace<2.1);
  const previous=here.age;here.update(30,false,true);
  assert.equal(here.age,previous);
  function ride(){
    cycle.wait=0;cycle.speed=6;cycle.reason='';
    for(let i=0;i<=140;i++){
      Object.assign(player.pos,spot(stops[0],stops[0].dir*(26-i*.2),lane));
      step();
    }
  }
  ride();
  assert.equal(here.cast,cast);
  assert.equal(here.shows,1);
  assert.ok(here.fresh);
  here.read();
  assert.ok(!here.fresh&&here.last.id===id);
  for(let i=0;i<246;i++)step();
  assert.ok(here.start(id));step();
  assert.ok(here.ring());ride();
  assert.ok(here.fresh);
  assert.equal(here.shows,1);
  env.uSnow.value=1;step();
  assert.equal(here.current,null);assert.equal(scene.children.length,0);
  assert.ok(!here.fresh&&!here.ring());
  assert.equal(crossing(ctx,db,null,null).last.id,id);
  assert.equal(crossing(ctx,{getItem:()=>'{bad'},null,null).shows,0);
  assert.equal(crossing(ctx,{getItem:()=>{throw Error('disabled');}},null,null).shows,0);
  g.release();
});

// Compare the head and the entire 3D arc, not the water in one plane.
// Angles are measured on the 768 by 528 card, with traffic tests separate.
test('the main crossing camera keeps the arch off the volunteer’s face in either direction',()=>{
  let closest=Infinity;
  for(const s of stops)for(const sign of [-1,1]){
    const pos=spot(s,0,lane);
    const player={pos,camera:{far:800},_cameraCars:()=>1,colliders:{hitPoint:()=>false}};
    const ctx={player,cycle:{height:0}};
    const cam=waterLens(ctx,s,sign);
    assert.ok(cam);
    const screen=(p,h)=>new Vector3(p.x,h,p.z).project(cam);
    const eye=screen(s.keeper,1.603);
    const centre=screen(pos,.92);
    assert.ok(Math.abs(eye.x)<.96&&Math.abs(eye.y)<.828);
    assert.ok(Math.abs(centre.x)<.433&&Math.abs(centre.y)<.68);
    for(let i=0;i<=300;i++){
      const z=outlet.z+(stream(1).range-outlet.z)*i/300;
      const q=screen(spot(s,0,z),level(1,z));
      closest=Math.min(closest,Math.hypot(384*(eye.x-q.x),264*(eye.y-q.y)));
    }
    player._cameraCars=()=>.36;
    assert.equal(waterLens(ctx,s,sign),undefined);
    player._cameraCars=()=>1;
    player.colliders.hitPoint=()=>true;
    assert.equal(waterLens(ctx,s,sign),undefined);
  }
  assert.ok(closest>16,'minimum separation '+closest);
});
