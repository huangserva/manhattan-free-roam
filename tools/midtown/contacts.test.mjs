// Run with node --test tools/midtown/contacts.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Mesh, InstancedMesh, Matrix4, Object3D, PerspectiveCamera} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {SolidField} from '../../src/contacts.js';
import {Colliders} from '../../src/collide.js';
import {Player} from '../../src/player.js';
import {Vehicle} from '../../src/drive.js';
import {RoadGraph,Traffic} from '../../src/traffic.js';
import {wireCrossing,phase} from '../../src/midtown/crossing.js';

const bounds={x0:-1200,x1:1200,z0:-1200,z1:1200};
const arch=()=>mergeGeometries([
  new BoxGeometry(.57,4,.82).translate( 2,2,0),
  new BoxGeometry(.57,4,.82).translate(-2,2,0),
  new BoxGeometry(4.5,.52,.82).translate(0,4,0)]);
const state=()=>{
  const c=new Colliders([]);c.contacts=new SolidField();
  const p=new Player(new PerspectiveCamera(64,16/9,.1,3000),c,{x:0,y:1.7,z:6},bounds);
  p.active=true;p.mode='walk';p.onGround=true;
  return [p,c,c.contacts];
};

test('Occupancy follows the actual shape of a rotated, scaled arch including a second instance',()=>{
  const f=new SolidField(),geo=arch(),node=new InstancedMesh(geo,undefined,2);
  node.setMatrixAt(0,new Matrix4().makeRotationY(Math.PI/2).scale({x:1.7,y:1.7,z:1.7}).setPosition(12.3,1.2,-11.96));
  node.setMatrixAt(1,new Matrix4().makeTranslation(-12,0,11.8));
  f.install([{node,model:{geo,file:'arch'}}],[]);
  assert.equal(f.models.length,2);
  assert.equal(f.hit(12.3,-11.96,1.3,3.8),false);
  assert.equal(f.hit(12.3,-11.96+3.4,1.3,3.8),true);
  assert.equal(f.hit(12.3,-11.96-3.4,1.3,3.8),true);
  assert.equal(f.hit(-12,11.8,0,3.1),false);
  assert.equal(f.hit(-10,11.8,0,1.8),true);
  assert.equal(f.hit(-12,11.8,3.9,4.5),true);
  assert.ok(f.head(-12,11.8,2.85,5,.34)>3.58);
  assert.ok(f.head(-12,11.8,2.85,5,.34)<3.85);
  assert.ok(Math.abs(f.floor(-12,11.8,4.37,.01,.34)-4.26)<1e-5);
  assert.equal(f.floor(-12,11.8,1,.01,.34),-Infinity);
  node.visible=false;
  assert.equal(f.hit(-10,11.8,0,1.8),false);
});

test('Large-radius queries, oriented boxes, steps, underpasses and camera clearance',()=>{
  const f=new SolidField();
  const wall=f.box('wall',11.8,0,0,6,4,.12,Math.PI/2);
  assert.equal(f.query(11.8,-2.2,0,1.7,.23),wall);
  assert.equal(f.query(12.9,0,0,1.7,.23),null);
  assert.equal(f.query(25.01,0,0,1.7,14),wall);
  assert.equal(f.query(11.8,0,4,5,.3),null);
  assert.equal(f.hit(11.8,0,3.95,4.2),true);
  assert.ok(f.camera(10,1.3,0,13.5,1.3,0,.12)<.49);
  assert.equal(f.camera(10,4.3,0,13.5,4.3,0,.12),1);
  f.box('low',0,0,0,4,.245,4);
  assert.equal(f.query(0,0,.001,1.85,.34,0,.255),null);
  assert.equal(f.floor(0,0,0,.255,.34),.245);
  assert.equal(f.floor(0,0,0,.11,.34),-Infinity);
  f.box('canopy',0,2.7,0,3,.124,3);
  assert.equal(f.head(0,0,2.55,2.98,.34),2.7);
  assert.equal(f.hit(0,0,.246,2.68,.34),false);
});

test('Moving balloons, repositioned targets and hidden chimneys never leave phantom blockers',()=>{
  const f=new SolidField(),geo=new BoxGeometry(1.75,1.55,2.2);
  const node=new Mesh(geo),body=new Mesh(geo),group=new Object3D();
  node.position.y=34;group.add(body);group.position.set(18,80,-46);
  f.install([{node,role:'balloon',model:{geo,file:'balloon'}}],[{group,body}]);
  assert.equal(f.hit(0,0,33,35),true);
  node.position.x=60;f.move();
  assert.equal(f.hit(0,0,33,35),false);assert.equal(f.hit(60,0,33,35),true);
  assert.equal(f.hit(18,-46,79,81),true);
  group.position.set(50,90,20);f.reseat();
  assert.equal(f.hit(18,-46,79,81),false);
  assert.equal(f.hit(50,20,89,91),true);
  group.visible=false;assert.equal(f.hit(50,20,89,91),false);
  node.position.y=2;f.move();
  assert.equal(f.hit(60,0,1,3),true);
  group.visible=true;group.position.y=1;f.reseat();
  assert.equal(f.hit(50,20,.2,1.92),true);
});

test('Running, jumping, flying, riding and driving do not tunnel through a thin wall',()=>{
  for(const dt of [1/20,1/30,1/60]){
    const [p,c,f]=state();
    f.box('screen',0,0,0,64,12,.073);
    p.keys.add('KeyW');p.keys.add('ShiftLeft');
    for(let i=0;i<2/dt;i++){if(i===4)p.keys.add('Space');p.update(dt);}
    assert.ok(p.pos.z>.346&&p.pos.z<.68);
    assert.equal(f.hit(p.pos.x,p.pos.z,p.pos.y-1.69,p.pos.y+.1,.333),false);
    p.keys.delete('Space');p.mode='fly';p.pos.set(0,3.5,6);p.vel.set(0,0,-245);p.pitch=0;p.update(dt);
    for(let i=0;i<8;i++)p.update(dt);
    assert.ok(p.pos.z>.42&&p.pos.z<.64);
    const sleigh={reach:16.57},blocked=p._sleighBlocked(sleigh,0);
    p.pos.set(0,8,21);p._sweep(0,0,-70,blocked);
    assert.ok(p.pos.z>=17.61&&p.pos.z<18.1);
    p.pos.set(0,16,21);p._sweep(0,0,-70,blocked);
    assert.ok(p.pos.z< -48.9);
    const v=new Vehicle('sedan',[1,1,1],0,6,0);
    v.vz=-62;
    for(let i=0;i<.32/dt;i++)v.update(dt,{f:1,r:0,boost:true},c,[],bounds);
    assert.equal(v._blocked(c,v.x,v.z),false);
    assert.ok(v.z>=2.07);
  }
});

test('An open interior exempts just that one building and keeps the original roof',()=>{
  const c=new Colliders([{s:83,h:53,p:[-3,-6,3,-6,3,0,-3,0]}]);
  c.doors.push({seed:83,open:(x,z)=>Math.abs(x)<1.8&&z> -4});
  assert.equal(c.hitPoint(0,-2,0,1.95),false);
  assert.equal(c.hitPoint(0,-2,5,8),true);
  assert.equal(c.hitPoint(2,-2,0,1.95),true);
  assert.equal(c.hitPoint(0,-5,0,1.95),true);
  assert.equal(c.floor(0,-2,200),53);
  c.doors[0].seed=77;
  assert.equal(c.hitPoint(0,-2,0,1.95),true);
});


test('Getting in or out cannot cross a thin divider, even if the far side is clear',()=>{
  const [p,c,f]=state();
  const car=new Vehicle('sedan',[1,1,1],0,0,0);
  p.enter(car);
  assert.equal(p.clearBoardingPath(-2.1,0,0,0,0,0),true);
  f.box('glass',-1.29,0,0,.048,2.4,6);
  assert.equal(p.clearBoardingPath(-2.1,0,0,0,0,0),false);
  assert.equal(p.exit(),true);
  assert.ok(p.pos.x>2);
  p.enter(car);
  f.box('right',1.29,0,0,.046,2,6);
  f.box('rear',0,0,2.67,4,2,.05);
  assert.equal(p.exit(),false);
  assert.equal(p.mode,'drive');
  assert.equal(p.vehicle,car);
});

test('A glancing pass along a diagonal newsstand slides clear at several tick rates',()=>{
  const yaw=-.506, c=Math.cos(yaw), s=Math.sin(yaw);
  for(const rate of [20,30,60,90])for(const offset of [-.045,-.01,.0,.023]){
    const [p,,f]=state();
    f.box('newspaper',0,0,0,2.21,1.35,.61,yaw);
    p.pos.set(-5*c+s*(.65+offset),1.7,5*s+c*(.65+offset));
    p.yaw=Math.atan2(c,s);
    p.keys.add('KeyW');p.keys.add('ShiftLeft');
    for(let i=0;i<1.44*rate;i++){
      p.update(1/rate);
      assert.equal(f.hit(p.pos.x,p.pos.z,.05,1.65,.3399),false);
    }
    assert.ok(p.pos.x*c-p.pos.z*s>5.2);
  }
  const [p,,f]=state();
  f.box('newspaper',0,0,0,2.21,1.35,.61,yaw);
  p.pos.set(s*4,1.7,c*4);p.yaw=-yaw;
  p.keys.add('KeyW');
  for(let i=0;i<90;i++)p.update(1/30);
  assert.ok(Math.abs(p.pos.x*c-p.pos.z*s)<1e-6);
  assert.ok(p.pos.x*s+p.pos.z*c>.643);
});

test('A retracted third-person camera stays beneath wall lanterns and keeps its usual open view',()=>{
  for(const pitch of [-.105,-.65,0,.3])for(const dt of [1/20,1/30,1/60]){
    const [p,,f]=state();
    p.thirdPerson=true;p.pitch=pitch;p.yaw=0;
    p.pos.set(0,1.7,0);
    p.update(dt);
    assert.ok(Math.abs(p.camera.position.y-(2.35-Math.sin(pitch)*4.6))<1e-5);
    assert.ok(Math.abs(p.camera.position.z-Math.cos(pitch)*4.6)<1e-5);
    f.box('lantern',0,1.949,0,.231,.545,.244);
    f.box('facade',0,0,.52,2.8,5,.18);
    for(let n=0;n<4;n++){
      p.update(dt);
      const {x,y,z}=p.camera.position;
      assert.ok(f.hit(x,z,y-.1,y+.1,.1)===false,'chase lens clips the wall light');
      assert.ok(p.hideNear);
    }
    p.keys.add('KeyW');
    for(let n=0;n<1.55/dt;n++){
      p.update(dt);
      const {x,y,z}=p.camera.position;
      assert.ok(!f.hit(x,z,y-.1,y+.1,.1));
    }
    assert.ok(!p.hideNear);
  }
});

test('A vehicle beside the shopfront clips the entire chase path, including corners and distant bus ends',()=>{
  const [p]=state();
  const car={type:'van',x:1.25,y:0,z:4,h:0};
  p.carTypes={van:{w:2,len:5.3,h:2.1},bus:{w:2.55,len:12,h:3.1}};
  p.nearVehicles=(x,z,y,r=8)=>Math.hypot(car.x-x,car.z-z)<r?[car]:[];
  const dist=4.6;
  const t=p._cameraCars(0,1.7,0,0,1.83,dist,1);
  assert.ok(t*dist<=4-2.65-.34&&t>.1);
  assert.ok(!p._carTest(0,t*dist,1.66,1.9));
  assert.equal(p._cameraCars(0,1.7,0,0,1.83,dist,1,car),1);
  assert.equal(p._cameraCars(0,3,0,0,3,dist,1),1);
  car.type='bus';car.x=0;car.z=19;
  const k=p._cameraCars(0,1,0,0,2,14,1);
  assert.ok(k*14<=19-6-.34&&k>.85);
  for(const h of [-1.4,-.5,0,.45,1.1]){
    car.h=h;car.x=-19*Math.sin(h);car.z=19*Math.cos(h);
    const hit=p._cameraCars(0,1,0,-14*Math.sin(h),2,14*Math.cos(h),1);
    assert.ok(Math.abs(hit-k)<1e-7);
  }
});

test('A spawn beside two readers is resolved onto the pavement and the exit stays open',()=>{
  for(const rate of [20,30,60]){
    const [p,,f]=state();
    const point=(e,n)=>({x:465+.8746*e+.4848*n,z:-239.5+.4848*e-.8746*n,y:.044});
    p.visitors=[point(-136.38,48.045),point(-135.46,47.993)];
    const w=point(-135.8,48.96);
    f.box('window',w.x,0,w.z,6,3,.36,-Math.atan2(.4848,.8746));
    p.pos.set(369.5631,1.7,-347.0521);
    const initial=p.pos.clone();
    assert.ok(p._crowdHit(p.pos.x,0,p.pos.z));
    p.yaw=-.3199188518905605;
    p.update(0);
    assert.ok(p.pos.distanceTo(initial)<.6);
    assert.equal(p._crowdHit(p.pos.x,0,p.pos.z),false);
    const move=(key,time)=>{
      p.keys.clear();p.keys.add(key);
      for(let i=0;i<time*rate;i++){
        p.update(1/rate);
        assert.equal(p._crowdHit(p.pos.x,0,p.pos.z),false);
        assert.equal(f.hit(p.pos.x,p.pos.z,.004,1.82,.335),false);
        assert.equal(p.pos.y,1.7);
      }
    };
    move('KeyW',.46);
    const end=p.pos.clone();
    move('KeyS',.68);
    assert.ok(p.pos.distanceTo(end)>1);
  }
});

// Synthetic roads use the real geographic anchor. Add one other junction
// and check its normal routing rules are not affected.
test('Only two Fifth approaches get signals, including amber on the last partial step',()=>{
  const xy=(e,n)=>[465+e*.8746+n*.4848,-239.5+e*.4848-n*.8746];
  const road=(a,b,c)=>({k:0,c:1,o:true,l:2,w:12,p:[...a,...b,...c]});
  const o=xy(100.91,40.50);
  const graph=new RoadGraph([road(xy(100.91,118),o,xy(100.91,-25)),road(xy(-26,40.5),o,xy(180,40.5)),
    road(xy(180,40.5),xy(220,40.5),xy(250,40.5))]);
  wireCrossing(graph);
  const list=graph.edges.map(e=>e.fwd).filter(d=>d.light);
  assert.deepEqual(list.map(d=>d.light.axis).sort(),[0,1]);
  const flow=new Traffic(graph);
  for(const de of list)for(const rate of [20,30,60]){
    const bar=de.edge.len-de.light.bar-2.3;
    const c={de,s:bar-.13,v:16,lat:0,lane:0,half:2.3,pace:1,stuck:0,hit:0,
      next:de.to.out.find(e=>Math.abs(e.to.x-e.from.x)>60===!!de.light.axis)};
    graph.pose(de,c.s,0,c);de.cars.push(c);
    const t=de.light.axis?47:22;
    assert.equal(phase(t-.01,de.light.axis)<22,true);
    for(let i=0;i<28*rate;i++){
      flow.clock=t+i/rate;flow._drive(c,1/rate,[]);
      assert.ok(c.s<=bar+.000001);
    }
    assert.equal(c.v,0);
    flow.clock=t+28;flow._drive(c,1/rate,[]);
    assert.ok(c.v>0);flow._leave(c);
  }
});

test('A player car at speed cannot pass through a shopper or a crosswalk pedestrian',()=>{
  const [,c]=state();
  for(const rate of [20,30,60])for(const h of [0,.81,Math.PI,5.48]){
    const x=Math.sin(h),z=-Math.cos(h);
    const v=new Vehicle('sedan',[.2,.3,.4],-9*x,-9*z,h);
    v.vx=x*61;v.vz=z*61;
    c.visitors=[{x:0,z:0,y:.004,crossing:true}];
    for(let i=0;i<.25*rate;i++)v.update(1/rate,{f:1,r:0,boost:true},c,[],bounds);
    assert.ok(v.x*x+v.z*z<=-v.len*.5);
    assert.ok(v.x*x+v.z*z>-5);
    assert.equal(v._blocked(c,v.x,v.z),false);
    assert.equal(v._blocked(c,0,0),true);
    assert.equal(v._blocked(c,-z*2,x*2),false);
  }
});

test('Glancing past a round lamp follows its tangent at any heading, a centred approach stops',()=>{
  // One run on West 50th approached the lamp with 37 cm of lateral offset.
  // Sweep both sides of the pole, across axes as well as the diagonal grid.
  for(const rate of [20,30,60])for(let i=0;i<16;i++)for(const offset of [.371,-.371,.17,-.17,0]){
    const [p,,f]=state(),yaw=i*Math.PI/8+Math.atan2(.8746,-.4848);
    const x=Math.sin(yaw),z=-Math.cos(yaw);
    f.post('lamp',0,0,0,.165,6);
    p.pos.set(-x*3+z*offset,1.7,-z*3-x*offset);
    p.yaw=yaw;p.keys.add('KeyW');p.keys.add('ShiftLeft');
    for(let j=0;j<rate*1.5;j++){
      p._walk(1/rate);
      assert.ok(Math.hypot(p.pos.x,p.pos.z)>=.505-1e-8,'penetrated the pole');
      assert.equal(p.pos.y,1.7);
    }
    const end=p.pos.x*x+p.pos.z*z;
    if(offset===0)assert.ok(end<=-.505&&end>-.68,'head-on '+JSON.stringify({end,rate,i}));
    else assert.ok(end>6,'glance '+JSON.stringify({end,rate,i,offset}));
  }
});

test('evicting a street clears every tile while keeping neighbours intact', () => {
  const field = new SolidField();
  const lamp = field.post('sidewalk', -11.96, 0, -.13, .1, 3);
  const originalCells = field.grid.size;
  for (let visit = 0; visit < 32; visit++) {
    const rail = field.box('sidewalk', -12, 0, 0, 35, 1.45, .11, .18);
    assert.equal(field.counts.sidewalk, 2);
    assert.ok(field.grid.size > originalCells);
    assert.ok(field.hit(2, -2.55, .01, 1.75));
    assert.ok(field.remove(rail));
    assert.equal(field.remove(rail), false);
    assert.equal(field.grid.size, originalCells);
    for (const bucket of field.grid.values()) assert.deepEqual(bucket, [lamp]);
    assert.equal(field.counts.sidewalk, 1);
    assert.equal(field.hit(2, -2.55, .01, 1.75), false);
    assert.ok(field.hit(-12, 0, 0, 1.75));
  }
  assert.ok(field.remove(lamp));
  assert.equal(field.grid.size, 0);
  assert.deepEqual(Object.keys(field.counts), []);
});

test('moving and static scenery can be removed separately', () => {
  const geo = new BoxGeometry(2, 2, 2), field = new SolidField();
  const a = new Mesh(geo), b = new Mesh(geo);
  b.position.x = -24;
  field.install([{node:a, model:{geo,file:'box'}}, {node:b, model:{geo,file:'float'},role:'balloon'}], []);
  const [one, two] = field.models;
  assert.ok(field.hit(-24, 0, -.25, .5));
  assert.ok(field.remove(two));
  assert.ok(field.hit(0, 0, -.25, .5));
  assert.equal(field.hit(-24, 0, -.25, .5), false);
  assert.ok(field.remove(one));
  assert.equal(field.remove(two), false);
  assert.deepEqual([field.models.length,field.floating.length,field.grid.size], [0,0,0]);
});

test('shorter pavement lists keep exact exceptions, supports and moving doors on both sides of tile edges',()=>{
  const a=new SolidField(),b=new SolidField();
  // Same narrow phase, with and without the short list. Compare identity,
  // not just hit/miss, when a number of solids occupy the same point.
  b.grid=a.grid;
  b._pavement=list=>list;
  const slide={visible:true};
  const bars=[];
  for(let step=0;step<81;step++){
    const x=(step%9-4)*3,z=(Math.floor(step/9)-4)*3;
    bars.push(a.box('rail',x,step%3*.077,z,step%3===2?4.54:.34,2.46,.177,.17*step));
    bars.push(a.post('tree',x-.5,.14,z-.5,.24,2.18));
  }
  const door=a.box('sliding leaf',-12,.01,-3,.991,2.24,.104,.28,slide);
  let checks=0;
  for(let t=-3;t<=3;t++){
    slide.visible=t%2===0;
    a.moveShape(door,t*3+.043,3*(t-1));
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      for(const delta of [-.00001,0,.00001,.25,.493]){
        for(const size of [.14,.34,.5,.500001,4.238]){
          const x=i*3+delta,z=j*3-delta;
          for(const mode of [0,1,-1]){
            const q=[x,z,.048,2.978,size,mode,t===1?.08:0];
            assert.equal(a.query(...q),b.query(...q));checks++;
          }
        }
      }
    }
    const x=t*3;
    const bollard=a.post('temporary',x,11,0,.1,1.83);
    assert.equal(a.query(x,0,11,13,.08),bollard);
    a.remove(bollard);
    assert.equal(a.query(x,0,11,13,.08),null);
  }
  assert.equal(checks,88725);
  for(const s of [...bars,door])assert.ok(a.remove(s));
  assert.equal(a.grid.size,0);
});
