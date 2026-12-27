import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parkLine,parkRider} from '../../src/cycle/company.js';
import {SolidField} from '../../src/contacts.js';
import {RADIUS} from '../../src/cycle/motion.js';

const route=()=>({course:{id:'park'},legs:[{pts:[0,0,0,-212,0,-212]},{pts:[0,-212,88,-300]}]});
const close=(x,y,eps=1e-7)=>assert.ok(Math.abs(x-y)<eps,`${x} vs ${y}`);

function fixture(){
  const contacts=new SolidField(),bells=[];
  const player={cycling:true,pos:{x:0,z:0},colliders:{contacts}};
  const cycle={speed:0,distance:0,obstacle:(x,z,y)=>contacts.hit(x,z,y,y+1.7,.35),ground:()=>0};
  const people={buddy:{}},peds={people:[]};
  const trial={coach:true,plan:route()};
  let made=0,poses=0,hidden=0;
  const guest=parkRider({player,cycle,people,peds,audio:{streetSound:s=>bells.push(s)}},(_,data,props,bags)=>{
    made++;
    assert.equal(data.rider,people.buddy);
    assert.equal(bags,true);
    return {root:{},rider:{},pose(){poses++;},hide(){hidden++;}};
  });
  function advance(ms,seconds){
    for(let i=0;i<Math.round(seconds*60);i++){
      cycle.distance+=ms/60;
      cycle.speed=ms;
      const x=Math.max(0,cycle.distance-212)*Math.SQRT1_2;
      player.pos.x=x;
      player.pos.z=-Math.min(212,cycle.distance)-x;
      guest.update(1/60,trial,true);
    }
  }
  return {contacts,bells,player,cycle,peds,trial,guest,advance,stats:()=>({made,poses,hidden})};
}

test('park line skips repeated nodes and tracks bends without flipping the fork',()=>{
  const line=parkLine(route());
  close(line.length,212+88*Math.SQRT2);
  assert.equal(parkLine({legs:[{pts:[0,2,0,1]}]}),null);
  for(const s of [3,100,215,237,290]){
    const here=line.sample(s);
    const loc=line.near(here,s-2);
    close(loc.at,s);
    close(loc.offset,1.38);
    close(here.yaw,s>212?Math.PI/4:0);
  }
  close(line.sample(212).yaw,Math.PI/8);
});

test('no partner in solo races, on foot or where waiting would obstruct a pedestrian',()=>{
  const {guest,trial,contacts,stats,player,peds}=fixture();
  trial.coach=false;guest.update(.02,trial,true);
  trial.coach=true;trial.plan.course.id='river';guest.update(.02,trial,true);
  player.cycling=false;trial.plan.course.id='park';guest.update(.02,trial,true);
  assert.equal(stats().made,0);
  player.cycling=true;
  peds.people=[8.4,10.6,13.8,16.4].map(d=>({x:-1.38,y:0,z:-d}));
  guest.update(.02,trial,true);
  assert.equal(contacts.grid.size,0);
  assert.equal(guest.reply(),false);
  assert.equal(trial.partner,null);
  peds.people.length=0;
  guest.stop();guest.update(.02,trial,true);
  assert.equal(contacts.counts['park rider'],1);
  assert.ok(contacts.hit(-1.38,-8.4,0,1.7,.1));
  guest.update(.02,null,true);
  assert.equal(contacts.grid.size,0);
  assert.equal(trial.partner,null);
  guest.update(.02,trial,true);
  assert.equal(stats().made,1);
});

test('a bell gets a delayed reply, real shared metres and one finish reply',()=>{
  const {guest,trial,advance,bells,player,contacts,stats}=fixture();
  advance(0,2);
  assert.equal(trial.partner,guest);
  assert.ok(guest.reply());
  assert.ok(!guest.reply());
  advance(0,.25);
  assert.equal(bells.length,0);
  advance(0,.29);
  assert.ok(guest.motion.nod>0&&guest.motion.glance<0);
  assert.deepEqual(bells,['reply']);
  assert.equal(guest.metres,0);
  const calls=stats().poses;
  guest.update(.2,trial,false);
  assert.equal(stats().poses,calls);
  for(let i=1;i<=25;i++)advance(Math.min(i*2,9),1);
  assert.equal(guest.metres,200);
  assert.ok(guest.arrived);
  close(guest.motion.roll,-guest.motion.distance/RADIUS,1e-5);
  assert.ok(!contacts.hit(-1.38,-8.4,0,1.7,.1));
  assert.equal(contacts.counts['park rider'],1);
  advance(9,3);
  advance(0,5);
  assert.ok(!guest.arrived);
  assert.ok(guest.motion.speed<.1);
  assert.deepEqual(bells,['reply','reply']);
  player.cycling=false;guest.update(.016,trial,true);
  assert.equal(guest.body,null);
  assert.equal(contacts.grid.size,0);
});

test('the companion brakes before a barrier and cannot earn distance by waiting',()=>{
  const {guest,trial,advance,contacts,player}=fixture();
  advance(0,1);
  assert.ok(guest.reply());
  const barrier=contacts.post('tree',-1.38,0,-21,.18,2);
  advance(6,3);
  assert.ok(guest.body.z>-21+.52&&guest.body.z<-20);
  assert.equal(guest.motion.speed,0);
  const m=guest.metres;
  advance(0,2);
  assert.equal(guest.metres,m);
  assert.equal(guest.body.owner.visible,true);
  contacts.remove(barrier);
  advance(5,1);
  assert.ok(guest.motion.speed>0);
  player.pos.x=22;
  guest.update(.02,trial,true);
  assert.equal(guest.body,null);
  assert.ok(!guest.reply());
  assert.equal(contacts.grid.size,0);
});
