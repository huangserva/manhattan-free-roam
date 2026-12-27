import {Group,Vector3} from 'three';
import {doorstep} from './broadsheet.js';
import {Batch} from '../midtown/batch.js';

// Bolt a detachable newspaper satchel to the rack. The straps bear on
// its two rails, above the tail light. Keep all of it clear of the tyre.
export function deliveryKit(model,press,ctx){
  const bag=new Group(),b=new Batch();
  const cream=0xe5dcc7,ink=0x142b35,thread=0xcd9841,leather=0x713522;
  bag.name='Newsstand • clamped rack';
  model.bank.add(bag);
  b.box(0,.766,.581,.45,.042,.314,ink,.04,.46);
  for(const side of [-1,1]){
    b.tube(side*.098,.728,.442,side*.098,.754,.513,.009,thread,0,.42,12);
    b.tube(side*.171,.783,.472,side*.171,1.066,.641,.012,ink,.01,.45,12);
    b.tube(side*.171,.777,.714,side*.171,1.075,.656,.012,ink,.01,.45,12);
  }
  for(let i=0;i<3;i++){
    const z=.445+.093*i,y=.835+i*.009;
    b.tube(-.205,y,z,.205,y,z,.046,cream,.048,.12,18);
    for(const side of [-1,1]){
      b.tube(.204*side,y,z,.207*side,y,z,.029,0x9e9183,0,0,18);
      b.tube(.207*side,y,z,.208*side,y,z,.014,0x5b4d3f,0,0,14);
      b.tube(.116*side,y,z,.136*side,y,z,.0474,leather,.046,0,18);
    }
  }
  b.box(0,.949,.698,.333,.344,.065,leather,.061,-.18);
  for(const side of [-1,1]){
    b.box(side*.15,.955,.732,.038,.351,.015,ink,.075,-.36);
    b.box(side*.15,.998,.742,.042,.05,.011,thread,.018,.57);
    b.box(side*.15,1,.749,.025,.03,.006,leather,.018,.04);
  }
  b.box(0,.797,.746,.307,.051,.017,ink,.088,-.19);
  b.box(0,.797,.757,.155,.009,.013,thread,.05,.27);
  const mesh=b.build(bag,'Waxed canvas • bundles');
  mesh.material=model.rear.material;
  const page=press.print(bag,true);
  page.position.set(0,.962,.735);
  // A single roll belongs to this run. It moves with a finger until
  // release and stays on the nominated step, not on the retreating bike.
  const copy=new Batch();
  copy.tube(-.17,0,0,.17,0,0,.049,0xf6efdc,.105,.02,18);
  for(const side of [-1,1]){
    copy.tube(.17*side,0,0,.171*side,0,0,.032,0x958778,0,0,18);
    copy.tube(.171*side,0,0,.172*side,0,0,.022,ink,0,0,14);
    copy.tube(.11*side,0,0,.132*side,0,0,.0508,0xb83221,.05,0,18);
  }
  copy.tube(-.016,0,0,.016,0,0,.051,ink,0,0,18);
  const roll=copy.build(ctx.scene,'A copy for the steps');
  roll.material=model.rear.material;
  const knuckle=model.rider.bones.LeftHandMiddle1.bone;
  const hand=new Vector3();
  let arc=null,t=0,recheck=0;
  function update(rig,body,dt){
    if(arc){
      if(!arc.step.owner.visible){roll.visible=false;return;}
      if(t>=arc.settle)return;
      const before=t;t+=dt;
      if(before<arc.duration&&t>=arc.duration){
        const p=ctx.player.pos,f=arc.step;
        const level=1-Math.hypot(p.x-f.x,p.z-f.z)/36;
        if(level>0)ctx.audio?.streetSound?.('bundle',level);
      }
      const q=arc.sample(t);
      roll.position.set(q.x,q.y,q.z);
      roll.rotation.set(q.spin,q.angle,0,'YXZ');
      if(t>=arc.settle){
        arc.landing.delivered=true;
        if(ctx.subscribers?.accept(arc,roll)){arc.collected=true;roll.visible=false;}
      }
      return;
    }
    knuckle.getWorldPosition(hand);
    hand.y-=.017;
    roll.position.copy(hand);
    roll.rotation.set(0,Math.PI*.5-body.yaw,0,'YXZ');
    recheck=rig.greet<.075?0:Math.max(0,recheck-dt);
    if(rig.greet>.75&&rig.salute<1.21&&!recheck){
      // A pedestrian can clear the line while the hand is still raised.
      recheck=.181;
      arc=doorstep(ctx,hand.clone(),body.yaw);
    }
  }
  return {bag,page,roll,update,get delivery(){return arc;},get elapsed(){return t;},
    show(){bag.visible=true;if(!arc)roll.visible=true;},
    hide(){
      // The rider can cycle out of range while the stoop remains in
      // view. Its tile owns this print until the block streams out.
      if(arc?.landing.delivered&&!arc.collected&&arc.step.owner.visible){
        for(const slot of ctx.blocks.tiles.values()){
          if(slot.owner===arc.step.owner&&slot.mesh){
            slot.mesh.attach(roll.clone(false));break;
          }
        }
      }
      bag.visible=roll.visible=false;arc=null;t=0;recheck=0;
    }};
}
