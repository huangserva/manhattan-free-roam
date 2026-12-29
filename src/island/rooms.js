import {createVenue} from '../venues/index.js';
import {distance} from './boroughs.js';

// A storefront is physically cut into its host. Reversible six-index swap,
// not a portal, double wall or a copy of the scene on another map.
function cut(site,visible){
  const {index,vertex:v,start}=site.face, a=index.array;
  a.set(visible?[v,v,v,v,v,v]:[v,v+2,v+1,v,v+3,v+2],start);
  if(index.updateRanges.length<72)index.addUpdateRange(start,6);
  else {index.clearUpdateRanges();index.addUpdateRange(0,a.length);}
  index.needsUpdate=true;
}
export function roomStream({scene,city,contacts,player,xmas,study,grid=city.island.grid}){
  const loaded=new Set();
  let lab;
  let near=null,inside=null,shelter=null,first=false,wasThird=false;
  let lastX=Infinity,lastZ=Infinity,pending=false;
  const road=()=>study.avenue.on&&study.avenue.mesh?.userData;
  function load(site){
    if(!site.face)site.loadHost?.();
    if(site.room||!site.face)return;
    const room=createVenue(site,lab);
    room.position.set(site.x,0,site.z);
    room.rotation.y=site.yaw;
    room.updateMatrixWorld(true);
    room.userData.portraitShop=true;
    room.userData.blocks=[];
    function box(name,u,y,d,w,h,depth){
      const v=site.along(u,d);
      const part=contacts.box(name,v.x,y,v.z,w,h,depth,site.yaw,room);
      room.userData.blocks.push(part);
      return part;
    }
    for(const q of room.userData.boxes)box('shop fixture',q.x,0,q.z,q.w,1.67,q.d);
    box('shop ceiling',0,3.877,-3,7.2,.34,6.1);
    box('shop lintel',0,2.66,0,2.32,1.5,.18);
    for(const i of [-1,1])box('shop window',i*2.36,0,.02,2.47,3.92,.16);
    room.userData.sliders=[-1,1].map(i=>box('shop door',i*.571,0,.073,1.146,2.65,.078));
    site.room=room;loaded.add(site);scene.add(room);cut(site,true);
  }
  function evict(site){
    const {room}=site;if(!room)return;
    cut(site,false);
    for(const block of room.userData.blocks)contacts.remove(block);
    loaded.delete(site);room.removeFromParent();room.userData.dispose();site.room=null;
  }
  function stream(eye,force=false){
    if(!pending&&!force&&Math.hypot(eye.x-lastX,eye.z-lastZ)<5&&
       (eye.y>39)===!loaded.size)return;
    lastX=eye.x;lastZ=eye.z;pending=false;
    for(const site of loaded){
      if(eye.y>46||distance(eye,site)>82)evict(site);
    }
    if(eye.y>38)return;
    const list=[];
    grid.around(eye.x,eye.z,62,s=>{if(!s.room&&(s.face||s.loadHost))list.push(s);});
    list.sort((a,b)=>distance(a,eye)-distance(b,eye));
    for(const [n,s] of list.entries()){
      if(!force&&n>0&&distance(eye,s)>24){pending=true;break;}
      load(s);
    }
  }
  function update(dt,eye,force=false){
    const p=player.pos,walking=player.mode==='walk'&&!player.cycling;
    stream(player.mode==='walk'?p:eye,force);
    const west=road();
    inside=walking&&west?west.inside(p):null;near=null;
    if(west&&p.y<4.2)for(const s of west.sites)if(s.enterable&&distance(p,s.door)<7&&
      (!near||distance(p,s.door)<distance(p,near.door)))near=s;
    for(const s of loaded){
      const {userData:t}=s.room;
      const d=s.d(p.x,p.z),u=s.u(p.x,p.z);
      const a=walking&&p.y<3.85&&d> -5.98&&d<2.95&&Math.abs(u)<2.03;
      const old=t.openAmount;
      t.step(a,dt);
      if(t.openAmount!==old)for(let i=0;i<2;i++){
        const slot=(i?1:-1)*(.571+t.openAmount*1.15);
        const at=s.along(slot,.073),part=t.sliders[i];
        contacts.moveShape(part,at.x,at.z);
      }
      if(walking&&s.contains(p))inside=s;
      if(p.y<4.2&&Math.abs(u)<6&&d> -6&&d<8.75)near=s;
    }
    const target=inside||near;
    if(target!==shelter){
      shelter=target;
      xmas.snow.shelter?.(target?.host!=null?target.door:target?{
        x:target.x,y:0,z:target.z,yaw:target.heading,width:target.width??6.5,height:4.3,depth:target.depth,
      }:null);
    }
    // Keep the viewer on the same character instead of pushing the camera
    // through the lintel. Honour their previous view when stepping back out.
    const indoors=walking&&!!inside;
    if(indoors&&!first){first=true;wasThird=player.thirdPerson;player.thirdPerson=false;}
    else if(!indoors&&first){first=false;if(walking)player.thirdPerson=wasThird;}
  }
  function atDoor(x,y,z){
    if(y>2.5)return false;
    for(const s of loaded)if(Math.abs(s.u(x,z))<3.56&&s.d(x,z)<.32&&s.d(x,z)>-6.05)return true;
    return !!road()?.sites?.some?.(s=>s.enterable&&distance({x,z},s.door)<.74);
  }
  return {load,evict,loaded,stream,update,atDoor,
    setLab(next){lab=next;},
    get desk(){return inside&&player.onGround&&inside.atCounter(player.pos)?inside:null;},
    get near(){return near;},get inside(){return inside;},
    dispose(){for(const s of loaded)evict(s);xmas.snow.shelter?.(null);},
  };
}
