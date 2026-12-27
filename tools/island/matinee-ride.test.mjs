import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3} from 'three';
import {Player} from '../../src/player.js';
import {Surfaces} from '../../src/surfaces.js';
import {Colliders} from '../../src/collide.js';
import {SolidField} from '../../src/contacts.js';
import {Cycle} from '../../src/cycle/motion.js';
import {passCup,transfer} from '../../src/matinee/exchange.js';
import {frontage,station,rackTime,handTime} from '../../src/matinee/stage-door.js';
import {makeCup} from '../../src/matinee/cup.js';
import {RoadGraph} from '../../src/traffic.js';
import {measure,west,opening42,CURTAIN,pilot,matineeStreet,approach} from '../../src/matinee/path.js';

function rider(){
  const at=opening42(),walls=new Colliders([]);
  walls.contacts=new SolidField();
  const player=new Player(new PerspectiveCamera(),walls,{...at,y:1.7},
    {x0:-2800,x1:2800,z0:-4800,z1:4800});
  player.mode='walk';player.active=player.onGround=true;player.yaw=at.yaw;
  player.surfaces=new Surfaces([]);player.nearVehicles=()=>[];
  const cycle=player.cycle=new Cycle(player,{peds:{people:[]}});
  assert.ok(player.startCycle());
  player.thirdPerson=false;player.update(0);
  return {player,cycle};
}

test('42nd Street guides the ordinary bicycle to both hands, stops and rejoins the lane',()=>{
  for(const rate of [15,24,30,50,60,90,120,144]){
    const {player:p,cycle:b}=rider();
    p.keys.add('KeyW');
    for(const i of [0,1,2]){
      b.paperCoach=(pos,h)=>pilot(i,pos,h,b.speed);
      let stopped=false,max=0;
      for(let k=0;k<rate*(i===1?45:10);k++){
        p.update(1/rate);
        const a=measure(i===2?1:i,p.pos,p.yaw);
        max=Math.max(max,Math.abs(a.across));
        if(i===2){
          if(a.m>CURTAIN+26){
            assert.ok(Math.abs(a.angle)<.06&&Math.abs(a.across)<.12);
            stopped=true;break;
          }
        }else if(!b.speed&&k>rate){
          assert.ok(a.at,'stop '+i+' at '+rate+' Hz: '+JSON.stringify(a));
          const save=p.pos.clone();
          for(let j=0;j<rate;j++)p.update(1/rate);
          assert.ok(save.distanceTo(p.pos)<.002);
          stopped=true;break;
        }
      }
      assert.ok(stopped,'missed '+i+' at '+rate);
      assert.ok(max<.37,'offset '+max+' m, '+i+' at '+rate);
    }
  }
});
test('An opposite or unrelated trip never engages assistance',()=>{
  const p=west(44,-2.7);
  assert.equal(pilot(1,p,p.yaw+Math.PI,2),undefined);
  assert.equal(pilot(1,west(44,4),p.yaw,5),undefined);
  assert.equal(pilot(0,west(10),p.yaw,1),undefined);
});

test('One continuous westbound cycle lane, also on ways digitised eastbound',()=>{
  const way=(m,n,w=10)=>({n:'West 42nd Street',k:0,c:1,w,l:4,
    p:[m,n].flatMap(t=>{const {x,z}=west(t,-4);return [x,z];})});
  const roads=[way(105,-40),way(105,272),way(272,284,15.2),way(550,714),
    {...way(180,200),o:1},{...way(100,190),n:'West 43rd Street'}];
  matineeStreet(roads);
  assert.deepEqual(roads.map(o=>o.l),[2,2,4,4,4,4]);
  assert.deepEqual(roads.map(o=>o.bk),['left','right','right',undefined,undefined,undefined]);
  const graph=new RoadGraph(roads.slice(0,2));
  for(const e of graph.edges){
    assert.equal(graph.laneCount(e),1);
    assert.equal(graph.laneOffset(e,0),1.375);
  }
});

test('Barista, usher and cart are solid, the bike path is free at handlebar height',()=>{
  const field=new SolidField();
  for(const i of [0,1]){
    const fixtures=frontage(field,i),pos=station(i);
    assert.ok(field.query(pos.x,pos.z,.24,1.73,.08));
    assert.ok(fixtures.length>2);
  }
  for(let m=-34;m<CURTAIN+26;m+=.1){
    const p=west(m,approach(m));
    assert.ok(!field.query(p.x,p.z,0,1.82,.46),'blocked at '+m);
  }
});

test('Keep the cup upright through the clamp and interpolate between the actual grips',()=>{
  const scene=new Group(),bank=new Group(),stem=new Group();
  scene.add(bank);bank.add(stem);
  bank.position.set(826,.046,-361);bank.rotation.y=.75;stem.rotation.y=.168;
  const cup=makeCup(scene),rig={bank,stem};
  const carry={point:new Vector3()},cycle={rig};
  const base=cup.target(rig).clone();
  const actor={root:new Group(),target:base.clone().add(new Vector3(.421,.12,.256))};
  actor.root.rotation.y=-.52;
  for(const i of [0,1]){
    const at=rackTime[i],handover=handTime[i],n=480;
    let prior;
    for(let k=0;k<=n;k++){
      const t=at+(handover-at)*k/n;
      const {from,lift,reach}=transfer(i,t);
      passCup(i,t,cycle,actor,cup,carry);
      const q=cup.root.quaternion;
      if(prior)assert.ok(q.angleTo(prior)<.01);
      prior=q.clone();
      assert.equal(reach,1);
      assert.ok(bank.localToWorld(carry.point.clone()).distanceTo(cup.root.position)<1e-6);
      if(from>.005&&from<.142)assert.ok(lift>.127);
      if(!k)assert.ok(cup.root.position.distanceTo(base)<1e-6);
    }
    assert.ok(cup.root.position.distanceTo(actor.target)<1e-6);
    passCup(i,3,cycle,actor,cup,carry);
    assert.equal(cycle.cupGrip,null);
  }
});
