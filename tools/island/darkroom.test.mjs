import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createVenue} from '../../src/venues/index.js';
import {M} from '../../src/venues/parts.js';
import {callSheet} from '../../src/neighbours/places.js';
import {edition} from '../../src/neighbours/editions.js';
import {hangingOrder,panels,strip,streetLab,windowView,nearestLab} from '../../src/neighbours/lab.js';
import {venue} from '../../src/island/world.js';

const list=callSheet();
const roll=(owned=list)=>({taken:new Set(owned.map(e=>e.id)),saved(id){return this.taken.has(id)?'print-'+id:null;}});

test('each local can lead a real set of five, with space left for any missing prints',()=>{
  assert.equal(list.length,45);
  for(const site of list){
    const album=roll();
    const all=hangingOrder(site,album);
    assert.equal(all[0].id,site.id);
    assert.deepEqual(all.map(s=>s.id).sort(),edition(site,album).keys.map(k=>'local-'+k).sort());
    assert.deepEqual(all.map(s=>s.no).sort(),[1,2,3,4,5]);
    const few=hangingOrder(site,roll([site]));
    assert.equal(few[0].photo,'print-'+site.id);
    assert.ok(few.slice(1).every(q=>q.photo===null));
    assert.deepEqual(hangingOrder(site,roll([])),[]);
  }
});

test('lab selection survives a reload but ignores invalid, missing and blocked storage',()=>{
  const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  const create=album=>streetLab({list,album},store);
  const room=create(roll());
  assert.ok(room.select({...list[2],x:list[2].tx,z:list[2].tz,poseHeight:2.04}));
  assert.deepEqual([...mem.values()],[list[2].id]);
  assert.equal(create(roll()).featured,list[2].key);
  assert.equal(create(roll([list[1]])).featured,list[1].key);
  assert.equal(create(roll([])).featured,null);
  assert.equal(room.select({...list[2],key:'malformed'}),false);
  store.getItem=store.setItem=()=>{throw Error('blocked');};
  const local=create(roll());
  assert.ok(local.select(list[5]));assert.equal(local.featured,list[5].key);
});

test('only enterable labs qualify and a blocked pavement leads to the existing shop spawn',()=>{
  const build=(x,kind)=>venue([4,x,53,0,1,kind,5,'West 50th Street']);
  const chosen=build(14,'photo');
  chosen.face={};
  const cafe=build(4,'cafe');cafe.face={};
  const behind=build(2,'photo');
  const second=build(31,'photo');second.face={};
  assert.equal(nearestLab([second,cafe,behind,chosen],{x:0,z:53}),chosen);
  assert.equal(nearestLab([cafe,behind],{x:0,z:53}),null);
  for(const tall of [true,false]){
    const p=windowView(chosen,tall,()=>true);
    const lab=chosen.along(-2.474,-.45);
    assert.ok(Math.abs(Math.atan2(lab.x-p.x,p.z-lab.z)-p.yaw)<1e-5);
    const safe=windowView(chosen,tall,()=>false);
    assert.equal(safe.x,chosen.spawn.x);assert.equal(safe.z,chosen.spawn.z);
  }
});

test('the lit window and the drying rack share the same sheet without overlap or new collisions',()=>{
  const regions=[...panels,strip];
  for(const [i,[x,y,w,h]] of regions.entries()){
    assert.ok(x>=0&&y>=0&&x+w<=1024&&y+h<=512);
    for(const [X,Y,W,H] of regions.slice(i+1))assert.ok(x+w<=X||y+h<=Y||X+W<=x||Y+H<=y);
  }
  const tex={};let owners=0;
  const lab={acquire(){owners++;return tex;},release(){owners--;}};
  for(const seed of [0,4,9,17]){
    const old=createVenue({kind:'photo',seed});
    const now=createVenue({kind:'photo',seed},lab);
    const mesh=now.children[0],{position,finish,uv}=mesh.geometry.attributes;
    assert.equal(owners,1);
    assert.deepEqual(old.userData.boxes,now.userData.boxes);
    assert.equal(old.children.length,now.children.length);
    let front=0,rack=0;
    for(let i=0;i<position.count;i++){
      if(finish.getW(i)!==M.photo)continue;
      const x=position.getX(i),z=position.getZ(i),y=position.getY(i);
      if(z< -5){
        assert.ok(Math.abs(x)<1.12&&y>1.44&&y<2.41);
        rack++;
      }else{
        assert.ok(x> -3.29&&x< -1.62&&z< -.21&&y>.648&&y<2.316);
        front++;
      }
      assert.ok(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1);
    }
    assert.equal(front,6*4);assert.equal(rack,5*4);
    mesh.onBeforeRender();assert.equal(mesh.material.uniforms.film.value,tex);
    now.userData.dispose();now.userData.dispose();
    assert.equal(owners,0);assert.equal(mesh.material.uniforms.film.value,null);
    old.userData.dispose();
  }
});

test('several nearby labs share one print and late image loads cannot replace new selections',async t=>{
  const previous={Image:globalThis.Image,document:globalThis.document};
  t.after(()=>{
    for(const [k,v] of Object.entries(previous)){
      if(v===undefined)delete globalThis[k];else globalThis[k]=v;
    }
  });
  const work=[],images=[];
  const ctx=new Proxy({drawImage(img){images.push(img.src);}},{get:(v,k)=>v[k]||(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Image=class{
    naturalWidth=768;naturalHeight=528;
    decode(){return new Promise(resolve=>work.push(resolve));}
  };
  const lab=streetLab({list,album:roll()});
  const a=lab.acquire(),b=lab.acquire();
  assert.equal(a,b);
  const stale=work.splice(0);
  lab.select(list[6]);
  const flush=async queue=>{queue.forEach(fn=>fn());await new Promise(resolve=>setImmediate(resolve));};
  await flush(work.splice(0));
  assert.equal(images.length,5);assert.equal(images[0],'print-'+list[6].id);
  await flush(stale);assert.equal(images.length,5);
  lab.release();assert.equal(lab.clients,1);
  lab.select(list[12]);lab.release();
  await flush(work);
  assert.equal(images.length,5);assert.equal(lab.clients,0);
});

test('a rider can hang their own portrait in place of its photographer and switch back',()=>{
  const site=list.find(s=>s.kind==='lens'),other=list.find(s=>s.kind!=='lens');
  const album=roll();
  const mem=new Map(),store={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  let developed=true;
  album.saved=(id,reverse)=>reverse?(developed&&id===site.id?'my ride':null):'front '+id;
  const create=()=>streetLab({list,album},store);
  const window=create();
  assert.equal(window.select(other,true),false);
  assert.ok(window.select(site,true));
  assert.equal(create().featured,site.key);
  assert.equal(create().riding,true);
  const two=hangingOrder(site,album,true);
  assert.equal(two[0].photo,'my ride');
  assert.deepEqual(two.slice(1),hangingOrder(site,album).slice(1));
  assert.equal(hangingOrder(other,album,true)[0].photo,'front '+other.id);
  developed=false;
  assert.equal(create().riding,false);
  assert.equal(create().featured,site.key);
  assert.equal(window.select(site,true),false);
  assert.equal(hangingOrder(site,album,true)[0].photo,'front '+site.id);
  developed=true;
  assert.ok(window.select(site));assert.equal(create().riding,false);
  assert.deepEqual([...mem.values()],[site.id]);
});
