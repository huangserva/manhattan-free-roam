// A neighbour and one folded paper boat. The keel follows the solved
// palm until release. Height above the water is independent of frame rate.
import {Vector3,MathUtils} from 'three';
import {frame} from '../midtown/batch.js';
import {performer} from '../neighbours/actor.js';
import {shade,smooth} from '../neighbours/props.js';
import {Kit} from './icons-kit.js';
import {radial} from './circle-plan.js';
import {launchPoint} from './circle-path.js';

const [x,z]=radial(3.098,7.67),{x:X,z:Z}=launchPoint();
export const station={x,z,angle:Math.atan2(X-x,Z-z)+.342};
export const castOff=1.516,drift=1.64;
const sea=.236;
const up=new Vector3(0,1,0);
const clamp=MathUtils.clamp;
function paper(material){
  const k=new Kit({id:'sail',x:0,z:0,angle:0,n:'A little wind'},null,material,null);
  const cream=0xf7d597,yellow=0xf2a726,red=0xe33612,white=0xffecbe;
  for(const s of [-1,1]){
    const rim=[0,.139,.168*s],keel=[0,.006,.089*s];
    for(const j of [-1,1]){
      const top=[.427*j,.22,0],heel=[j*.229,0,0];
      k.panel([keel,rim,top,heel],s===j?red:0xbe2210,.286,.06);
      k.panel([rim,[0,.206,0],top],s===-j?white:cream,.246);
      k.panel([keel,heel,[0,0,0]],red,.879,.1);
      k.pipe(rim,top,.007,cream,.226,.17,4);
      k.pipe(keel,heel,.008,yellow,.41,.16,4);
      k.panel([[0,.136,.101*s],[j*.203,.13,0],[.018,.425,0]],s===j?cream:yellow,.287,.14);
    }
    k.pipe([.018,.425,0],[0,.136,.101*s],.004,white,.489,0,3);
  }
  k.round(.018,.416,0,.006,.145,0x85572c,.396,.08,6);
  k.panel([[.021,.557,0],[.021,.477,0],[.174,.515,.017]],red,.755,.08);
  return k.build().root;
}

export function boatTrip(start,age,target){
  const u=clamp(age/drift,0,1);
  const idle=Math.max(0,age-drift);
  const [x,z]=radial(2.886-.228*smooth(idle/5.4),17.52+.076*Math.sin(idle*2));
  target.set(x,sea+.027+.018*Math.sin(idle*3.4),z).lerp(start,1-u);
  // h = g T² u (1-u) / 2 above the chord, a 1.64s toss.
  target.y+=4.905*drift*drift*u*(1-u);
  return target;
}
export function dockworker(ctx){
  const kit=ctx.people?.locals?.get('elder');
  if(!kit)return;
  const {x,z,angle}=station;
  const body=performer(kit,1.747,'elder',4,{grip:.286,pool:true});
  if(!body)return;
  const root=frame(ctx.scene,x,0,z,angle);
  root.name='Theo • the paper boat';
  root.add(body.rig);
  shade(root,0,0,.418,.249);
  const boat=paper(ctx.circle.root.getObjectByName('deutschebank').material);
  ctx.scene.add(boat);
  const hand=new Vector3(),release=new Vector3(),eye=new Vector3();
  let crossed=false,looking=0;
  root.updateWorldMatrix(true,false);
  function update(dt,t,camera,age,wave){
    root.visible=boat.visible=true;
    const gaze=eye.copy(camera).sub(root.position).applyAxisAngle(up,-angle);
    const active=age>=0;
    const keel=ctx.circle.keel;
    const greet=wave&&!active?.746+.23*Math.cos(4.56*t):0;
    const toss=active?smooth((age-.47)/1.102):0;
    const dip=active?smooth(age/.58)*(1-toss):0;
    const lift=toss*(1-smooth((age-1.768)/.826));
    const see=toss*(1-smooth((age-3.696)/.9));
    const cheer=active?smooth((age-3.01)/.57)*(1-smooth((age-4.26)/.637)):0;
    const wait=1-smooth((age-castOff)/1.19);
    const f=clamp(Math.atan2(gaze.x,gaze.z),-.844,.884)*(1-smooth((gaze.length()-3)/11));
    looking=MathUtils.damp(looking,f*(1-see)+.77*see,5,dt);
    body.pose(t,{
      gaze:looking*.746,turn:looking*.214+.179*lift,
      tilt:.082+.263*dip+.117*lift,nod:.146*dip-.32*lift+.107*cheer*Math.sin(7*t),
      bend:.078*dip,lean:.028*Math.sin(t*1.39),
      right:[-.35-.135*Math.cos(5.54*t)*greet,.896+.766*greet+.73*cheer,
        .178+.228*greet+.143*cheer,-.043,-.866+1.77*Math.max(greet,cheer),.24,-.39],
      left:[.292-.119*wait+.244*lift,.879+.175*wait-.13*dip+.447*lift+.013*Math.sin(t*2.21),
        .133+.259*wait+.139*lift,.099,-.92+.99*wait+.29*lift,.27+.659*wait,-.937]
    });
    hand.copy(body.hands[1]).applyMatrix4(root.matrixWorld);
    if(age<castOff){
      keel.z=0;
      crossed=false;
      boat.position.copy(hand);
      boat.position.y+=.045;
      boat.rotation.set(.023*Math.sin(3*t),angle,-.051*dip);
    }else{
      if(!crossed){
        crossed=true;release.copy(hand);release.y+=.045;
      }
      const u=age-castOff;
      boatTrip(release,u,boat.position);
      const landing=u-drift;
      const contact=smooth((landing+.711)/.645);
      keel.set(boat.position.x,boat.position.z,contact,landing);
      // Pitch the prow down and settle on the displacement wave.
      const strike=landing<0?0:Math.sin(landing*12.13)*Math.exp(-3.1*landing);
      boat.position.y-=.091*strike;
      boat.rotation.set(.055*Math.sin(5*u),angle+.691*smooth(u/drift)+.177*Math.sin(u*1.86),
        .214*Math.sin(6.28*clamp(u/drift,0,1))+.058*Math.sin(4*u)-.34*strike);
    }
  }
  return {root,body,boat,hand,release,update,hide(){ctx.circle.keel.z=0;root.visible=boat.visible=false;}};
}
