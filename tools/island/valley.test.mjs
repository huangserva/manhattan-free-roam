import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3,Matrix4} from 'three';
import {SolidField} from '../../src/contacts.js';
import {portraits} from '../../src/neighbours/album.js';
import {nextPortrait} from '../../src/neighbours/editions.js';
import {sections,viaduct} from '../../src/valley/index.js';
import {head,gauge,street,track,bores,stop,trainView,rail,chord,panels} from '../../src/valley/alignment.js';
import {axle,consists,dwell,half,period,spacing,services,pose,timetable,wheel} from '../../src/valley/timetable.js';
import {subjects,railFront,readerSpot} from '../../src/valley/shutter.js';
import {service} from '../../src/valley/rolling.js';
import {listen} from '../../src/valley/ties.js';

const almost=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,a+' != '+b);
function rider(){
  const {x,z,yaw}=trainView(),pos=new Vector3(x,1.7,z);
  const camera=new PerspectiveCamera(70,1.69,.4,20000);
  camera.position.copy(pos);
  return {camera,colliders:{contacts:new SolidField()},cycling:true,pos,yaw};
}

test('three skewed arches clear the road and rest on six shoes',()=>{
  const field=new SolidField(),pieces=sections(null,field);
  assert.equal(pieces.length,5);
  assert.equal(pieces[0].from,bores[0]);assert.equal(pieces[4].to,bores[1]);
  let faces=0;
  for(const p of pieces)p.root.traverse(m=>{
    if(!m.geometry)return;
    const g=m.geometry;
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite));
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
    faces+=g.index.count/3;
  });
  assert.ok(faces>40000&&faces<145000);
  const hit=(x,z,y0,y1)=>{
    const a=street(x,z);
    return field.hit(a.x,a.z,y0,y1,.16);
  };
  for(let x=-10;x<=10;x+=.5)for(let z=-9;z<=9;z+=.5)
    assert.equal(hit(x-.46*z,z,.02,4.65),false);
  for(const i of [-1,0,1]){
    for(const a of [-1,1]){
      const [x,y,z]=chord(i,a);
      assert.ok(hit(x,z,0,y));
    }
    for(let j=0;j<=panels;j++){
      const [x,y,z]=chord(i,2*j/panels-1);
      assert.ok(hit(x,z,y-.22,y+.22));
    }
  }
  assert.ok(hit(0,0,rail-1.23,rail));
  for(const x of [-255.86,-233.14])
    for(let z=-3;z<6;z+=.1)assert.equal(hit(x,z,.02,2.1),false);
});

test('opposing through services never share the centre track or wrap in view',()=>{
  let cars=0,dwells=0,both=0;
  for(let i=0;i<period*48;i++){
    const t=i/48;
    let middle=0,locals=0;
    for(let j=0;j<services;j++){
      const trip=timetable(t,j),prev=timetable(t-1/48,j);
      const repeated=timetable(t+period,j);
      almost(repeated.x,trip.x);
      let inView=0;
      for(let k=0;k<consists;k++){
        const f=pose(trip,k);
        if(!f)continue;
        cars++;inView++;
        assert.ok(Math.abs(trip.x-prev.x)<.431);
        assert.ok(Math.abs(f.pitch)<=.0581);
        assert.ok(f.y>7&&f.y<=rail+1e-4);
        almost(f.x,trip.x+trip.dir*((consists-1)/2-k)*spacing);
        almost((f.a.y+f.b.y)/2,f.y);
        for(const pivot of [f.a,f.b])for(const side of [-1,1])
          almost(pivot.y+side*axle*Math.tan(pivot.pitch),head(pivot.x+trip.dir*side*axle));
      }
      if(inView){
        if(j>1)middle++;
        else locals++;
      }
      if(trip.door){
        dwells++;
        almost(trip.x,-trip.dir*stop);almost(trip.z,trip.dir*track);
        assert.equal(trip.v,0);assert.equal(inView,consists);
        assert.ok(trip.t>0&&trip.t<dwell);
      }
    }
    if(middle&&locals)both++;
    assert.ok(middle<=1);
  }
  assert.ok(spacing>2*half&&cars>24000&&dwells>=500&&both>1800);
});

test('instanced axles ride the rails both ways and contact volumes leave with the train',()=>{
  const field=new SolidField(),scene=new Group(),r=service(scene,undefined,field);
  const [silver,truck,red,wheels,closed,front,rear,left,right]=r.root.children;
  const m=new Matrix4(),b=new Matrix4();
  for(const t of [0,2,11,13,19,24,30,33,41,46,52,57]){
    r.update(t,{x:0,z:0},19);
    const n=silver.count+red.count;
    assert.equal(n*2,truck.count);assert.equal(n*4,wheels.count);
    assert.equal(left.count,n);assert.equal(right.count,n);assert.equal(closed.count,n);
    assert.ok(front.count>0||rear.count>0);
    let i=0;
    for(let j=0;j<services;j++){
      const car=timetable(t,j);
      for(let k=0;k<consists;k++){
        const f=pose(car,k);
        if(!f)continue;
        left.getMatrixAt(i,m);right.getMatrixAt(i,b);
        const separation=new Vector3().setFromMatrixPosition(m).distanceTo(new Vector3().setFromMatrixPosition(b));
        almost(separation,1.392*car.door,5e-5);
        if(Math.abs(f.x)<42){
          const p=street(f.x,f.z);
          assert.equal(field.hit(p.x,p.z,f.y+1,f.y+2),true);
          assert.equal(field.hit(p.x,p.z,0,4.65),false);
        }
        for(let a=0;a<4;a++){
          wheels.getMatrixAt(4*i+a,m);
          const [x,y,z]=m.elements.slice(12,15);
          almost(head(x)+wheel,y,2e-5);
          for(const side of [-1,1])almost(z+side*gauge/2,car.z+side*.7175);
          almost(m.elements[5],Math.cos(-car.dir*f.x/wheel));
        }
        i++;
      }
    }
    assert.equal(i,n);
  }
  r.update(13,{x:0,z:0},1.7);
  assert.equal(field.counts['valley coach'],undefined);
  r.update(13,{x:0,z:0},18);
  assert.ok(field.counts['valley coach']>0);
  r.release();
  assert.equal(field.grid.size,0);
});

test('only an approaching bike can take a train print and the paper pauses time',()=>{
  const player=rider(),ctx={player,scene:new Group()},r=viaduct(ctx);
  const q=readerSpot(player);
  almost(q.x,-18);almost(q.z,45.5);
  assert.equal(readerSpot({...player,thirdPerson:true}),null);
  assert.equal(readerSpot({...player,cycling:false}),null);
  assert.equal(readerSpot({...player,yaw:player.yaw+Math.PI}),null);
  assert.equal(readerSpot({...player,pos:{...street(0,3),y:1.7}}),null);
  for(const eye of [q,{x:23.8,z:-45.5}]){
    const values=Array.from({length:1200},(_,i)=>subjects(i*.05,eye).length);
    assert.deepEqual([...new Set(values)].sort(),[0,1,2]);
    assert.ok(values.filter(x=>x===2).length>43);
    assert.equal(subjects(12.6,eye).length,2);
    assert.equal(subjects(42.6,eye).length,2);
  }
  assert.equal(r.count(),-1);
  for(let i=0;i<65;i++)r.update(.05);
  assert.equal(r.count(),2);
  const photos=[],locals={shutter:s=>photos.push(s)};
  assert.ok(r.ring(locals));assert.equal(photos[0].count,2);
  assert.equal(r.ring(locals),false);
  const when=r.time;
  r.update(0);
  assert.equal(r.time,when);assert.ok(r.fresh);
  player.camera.position.set(0,0,0);r.update(.05);
  assert.equal(r.trains.root.visible,false);assert.equal(r.count(),-1);
});

test('each local brakes and opens at the platform with axle sounds only in range',()=>{
  for(const side of [-1,1]){
    const events=[],signal=listen({streetSound:(name,level)=>events.push({name,level})});
    const eye={x:side*stop,z:side*7};
    for(let i=0;i<60*period;i++)signal(eye,i/60,1/60);
    assert.ok(events.filter(c=>c.name==='joint').length>47);
    assert.equal(events.filter(c=>c.name==='slideDoor').length,2);
    assert.equal(events.filter(c=>c.name==='airBrake').length,1);
    const count=events.length;
    for(let i=0;i<80;i++)signal({x:0,z:101},i/60,1/60);
    assert.equal(events.length,count);
    assert.ok(events.every(e=>e.level>0&&e.level<=1));
  }
});

test('retaining the meet, a second front page and an ordinary portrait are independent',t=>{
  const data=new Map();
  const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const people=[{id:'local-harlem-rope',key:'harlem-rope',kind:'dutch',x:0,z:-5,normal:0}];
  const p=rider(),previous=globalThis.document;
  p.colliders.hitPoint=()=>false;
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  let image='data:image/webp;base64,QWxh';
  globalThis.document={createElement:()=>({toDataURL:()=>image})};
  const restore=()=>portraits(people,store);
  const a=restore(),ctx={player:p,cycle:{}};
  function snap(site){
    a.record(site,0);
    let far;
    a.frame(1,{width:1180,height:640},p.camera,true,lens=>{far=lens.far;},ctx);
    assert.equal(far,p.camera.far); // A clipped sky must never develop as black.
    assert.equal(a.cover.data,image);
  }
  snap(railFront(2));const best=image;
  assert.equal(a.taken.size,0);assert.equal(a.train,a.cover);
  assert.equal(nextPortrait(people,a,a.cover.site),people[0]);
  image='data:image/webp;base64,R2F0';
  snap(railFront(1));
  assert.equal(restore().train.data,best);
  assert.equal(restore().cover.data,image);
  image='data:image/webp;base64,Ymly';
  snap(people[0]);
  const old=restore();
  assert.equal(old.cover.data,image);assert.equal(old.train.data,best);
  assert.equal(old.taken.size,1);assert.equal(old.clippings.size,0);
  data.set('manhattan/125-street/v1','invalid');
  assert.equal(restore().cover.data,image);
});

test('approaching from a riding route builds one span at a time, a map jump completes it immediately',()=>{
  const player=rider(),scene=new Group(),r=viaduct({scene,player});
  const away=d=>{
    const {x,z}=street(0,d);
    player.camera.position.set(x,1.7,z);
    r.update(.016);
  };
  away(1111);
  assert.equal(r.pieces,undefined);
  for(let i=1;i<=3;i++){
    away(600);
    assert.equal(r.pieces.length,i);
    assert.ok(r.pieces.every(p=>!p.root.visible));
  }
  player.camera.position.copy(player.pos);
  r.update(.016);
  assert.equal(r.pieces.length,5);
  assert.ok(r.trains.root.visible);
  const n=player.colliders.contacts.counts.valley;
  away(1500);away(100);
  assert.equal(player.colliders.contacts.counts.valley,n);
});
