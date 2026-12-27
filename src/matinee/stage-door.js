import {MathUtils} from 'three';
import {frame} from '../midtown/batch.js';
import {performer} from '../neighbours/actor.js';
import {shade,v,loose,smooth} from '../neighbours/props.js';
import {ropeLine,streetCart} from './cart.js';
import {fan} from './stubs.js';
import {wisp} from './cup.js';
import {interval,RECESS,west,yaw42} from './path.js';

const mix=MathUtils.lerp,handTime=[.759,1.374],rackTime=[1.627,.586];
export {handTime,rackTime};
const direction=-yaw42-Math.PI/2;
const axis=v(0,1,0);
export const station=i=>({...west(interval[i]+.489,RECESS*i+1.086),yaw:direction});

// Keep public space at the front doors and the crosswalk. All the metalwork
// and both people stand on the sidewalk side of the kerb.
export function frontage(field,i){
  const {x,z,yaw}=station(i),point=(u,d)=>v(u,0,d).applyAxisAngle(axis,yaw);
  const objects=[];
  function post(name,u,d,r,h){
    const q=point(u,d);
    objects.push(field.post(name,x+q.x,0,z+q.z,r,h));
  }
  function box(name,u,y,d,w,h,l){
    const q=point(u,d);
    objects.push(field.box(name,x+q.x,y,z+q.z,w,h,l,yaw));
  }
  post(i?'usher':'barista',0,0,.275,i?1.801:1.72);
  if(i){
    for(const z of [-2.84,-.36])post('stage door post',-.775,z,.165,1.04);
    box('stage door velvet',-.775,.543,-1.6,.078,.372,2.44);
  }else{
    box('coffee trolley',-1.685,0,-.264,1.88,1.026,1.021);
    box('coffee display',-1.685,1,-.264,1.68,.716,.6);
    box('coffee handle',-2.743,.835,-.264,.357,.165,.73);
    post('parasol shaft',-1.729,-.477,.033,2.871);
    // Approximate the overhead canopy with narrow strips, leaving the
    // curved edges over the pavement clear at eye level.
    for(let j=-5;j<=5;j++){
      const width=Math.sqrt(1.256**2-(j*.228)**2);
      box('parasol',-1.729+j*.228,2.046,-.477,.228,.703,width*2);
    }
  }
  return objects;
}

function cap(head){
  loose(head,'Elm • usher cap',b=>{
    const scarlet=0x992627,gold=0xffbb56;
    b.tube(0,.101,-.066,0,.191,-.066,.114,scarlet,.28,.12,22,.949);
    b.tube(0,.114,-.066,0,.124,-.066,.116,gold,.38,.37,22);
    b.tube(0,.177,-.066,0,.182,-.066,.111,gold,.38,.47,22);
    b.orb(0,.104,.029,.114,.009,.085,0x1e1d24,.16,.36,14);
    b.tube(0,.149,.046,0,.149,.052,.015,gold,.51,.56,8);
  });
}

// Each actor owns a clone of an existing Tripo skeleton. The contact point
// comes back from the solved palm, including torso lean and arm reach limits.
export function cast(ctx,i){
  const {people,scene}=ctx;
  const kit=i?'suit':'coat';
  const body=performer(people.locals.get(kit),i?1.796:1.706,kit,i?2:1,{grip:.56});
  if(!body)return;
  const {x,z,yaw}=station(i);
  const root=frame(scene,x,0,z,yaw);
  root.name=i?'Dani • Elm Theatre':'Lou • River Parlour';
  root.add(body.rig);
  const hat=i?frame(root,0,0,0):null;
  const trolley=i?null:streetCart(root);
  const tickets=i?fan(root):null;
  let vapour;
  if(i){
    ropeLine(root);
    cap(hat);
  }else vapour=wisp(trolley,.381,1.732,0,1.32);
  shade(root,0,0,.444,.256);
  const palms=[v(),v()],target=v(),eye=v();
  root.updateWorldMatrix(true,false);
  let facing=0,wave=0;
  function update(t,dt,camera,age,near,serial){
    const local=eye.copy(camera).sub(root.position).applyAxisAngle(axis,-yaw);
    const by=1-smooth((local.length()-2.3)/9);
    const f=MathUtils.clamp(Math.atan2(local.x,local.z),-.96,.96)*by;
    facing=mix(facing,f,1-Math.exp(-6*dt));
    const thread=age>=0,contact=handTime[i];
    const offer=thread?smooth((age-contact+.687)/.582):0;
    const pass=offer*(1-smooth((age-contact-.073)/.706));
    const take=i&&thread?smooth((age-contact-.015)/.693):0;
    const gift=i&&thread?smooth((age-2.05)/.79)*(1-smooth((age-3.83)/.428)):0;
    const pocket=i&&thread?smooth((age-1.77)/.453)*(1-smooth((age-4.01)/.557)):0;
    wave=mix(wave,!thread&&near?1:0,1-Math.exp(-7.31*dt));
    const breath=Math.sin(t*2.12);
    const call=wave*(.826+.149*Math.sin(t*5));
    const xhand=i?mix(mix(.271,.145,pass),.189,take):mix(.162,.145,pass);
    const yhand=i?mix(mix(.926,1.242,pass),1.183,take):mix(1.158,1.235,pass);
    const zhand=i?mix(mix(.099,.692,pass),.302,take):mix(.296,.67,pass);
    const hold=i?Math.max(pass,take):1;
    // Keep the coffee in one hand. The other hand goes to the jacket,
    // then presents two tickets. No second reaching arm through the cup.
    const right=[-.304+.036*call+.205*pocket-.061*gift,
      .934+.648*call+.31*pocket+.092*gift+.015*breath,
      .107+.182*call+.113*pocket+.316*gift,.116+.358*gift,-.868+1.73*call+.94*pocket,
      .211+.172*call+.543*pocket,-.443-1.804*gift];
    const nod=i&&thread?.101*Math.sin(8.4*(age-2.48))*gift:0;
    body.pose(t,{
      turn:facing*(.185-.123*pass)-.04*gift,gaze:facing*.737,
      tilt:.038+.236*pass+.136*gift,nod:.089*pass+.087*pocket+nod-.059*by,
      bend:.027*pass+.02*gift,
      right,left:[xhand,yhand+.01*breath*(1-pass),zhand,
        -.034-.371*hold,-.821+.916*hold,.22+.611*hold,.523]
    });
    tickets?.(body.hands[0],gift,serial);
    if(hat){hat.position.copy(body.face);hat.quaternion.copy(body.look);}
    for(let j=0;j<2;j++)palms[j].copy(body.hands[j]).applyMatrix4(root.matrixWorld);
    // Centre of the paper sleeve sits just inside the thumb.
    const p=body.hands[1];
    target.set(p.x-.035,p.y+.012,p.z+.03).applyMatrix4(root.matrixWorld);
    vapour?.(t,0,.56);
  }
  return {root,update,body,palms,target,hat,eye};
}
