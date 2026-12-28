import {Group,Vector3} from 'three';
import {performer} from '../neighbours/actor.js';
import {freeProps,loose,hoop,shade,tau,smooth} from '../neighbours/props.js';
import {water} from './spray-water.js';
import {valve,spot,hold} from './spray-path.js';

const brass=0xc39049,chrome=0xebcd89,copper=0x8c5335,ink=0x2a3032,enamel=0xd93c23;
const knob=.112,shaft=-.306,axis=1.088;
function manifold(root){
  loose(root,'Summer streets • spray cap',b=>{
    b.tube(0,.431,.06,0,.431,.24,.084,copper,0,.56,18);
    for(const z of [.108,.156,.22])b.tube(0,.431,z,0,.431,z+.018,.093,brass,0,.51,18);
    for(let j=0;j<8;j++){
      const x=Math.cos(j*tau/8)*.068,y=.431+Math.sin(j*tau/8)*.068;
      b.tube(x,y,.238,x,y,.257,.008,chrome,0,.47,6);
    }
    b.box(0,.449,.253,.152,.063,.048,brass,0,.5);
    for(let i=-6;i<=6;i++){
      const x=i*.00966;
      b.tube(x,.447,.269,x,.465,.296,.00468,chrome,0,.64,7);
    }
    b.tube(-.048,.432,.14,shaft,.432,.14,.037,brass,0,.42,12);
    b.tube(shaft,.432,.14,shaft,axis,.14,.028,brass,0,.55,12);
    for(const y of [.432,.745,axis]){
      b.tube(shaft,y-.041,.14,shaft,y+.041,.14,.042,copper,0,.51,10);
      b.tube(shaft,y-.003,.14,shaft,y+.008,.14,.044,chrome,0,.43,10);
    }
    b.tube(shaft,axis,.081,shaft,axis,.213,.027,ink,0,.36,12);
  });
  const wheel=loose(root,'Summer streets • handwheel',b=>{
    hoop(b,0,0,0,knob,.012,enamel,30);
    for(let j=0;j<5;j++){
      const x=-Math.sin(j*tau/5)*knob,y=Math.cos(j*tau/5)*knob;
      b.tube(0,0,0,x,y,0,.008,enamel,0,.38,7);
    }
    b.tube(0,0,-.017,0,0,.03,.023,chrome,0,.48,6);
    b.tube(0,knob,.008,0,knob,-.104,.015,brass,0,.47,12);
    b.tube(0,knob,-.117,0,knob,-.032,.022,ink,0,.23,12);
  });
  wheel.position.set(shaft,axis,.194);
  return wheel;
}

const turn=.567,up=new Vector3(0,1,0);
const shifts=['hoodie','elder','jogger','coat'];
export function volunteer(ctx,site,index){
  const kit=shifts[index%shifts.length],source=ctx.people?.locals?.get(kit);
  if(!source)return;
  const body=performer(source,kit==='elder'?1.744:1.765,kit,1+(index*5)%7,{grip:.398,pool:true});
  if(!body)return;
  const root=new Group(),worker=new Group();
  root.name='Summer streets • '+site.name;
  root.position.set(site.x,0,site.z);
  root.rotation.y=Math.atan2(site.s,site.c);
  worker.position.set(-.703,0,-.117);
  worker.rotation.y=turn;
  root.add(worker);
  worker.add(body.rig);
  shade(root,-.703,-.117,.398,.229);
  const wheel=manifold(root);
  const film=water(root);
  const {contacts}=ctx.player.colliders;
  const post=spot(site,-.292,.147);
  const solids=[
    contacts.post('Spray keeper',site.keeper.x,0,site.keeper.z,.339,1.774),
    contacts.post('Spray valve',post.x,0,post.z,.173,1.211)
  ];
  const anchor=new Vector3(),palm=new Vector3();
  let eye=0,wave=0,clock=0,wet=0;
  ctx.scene.add(root);
  function update(dt,age,asking,local,won,limit=12){
    clock+=dt;
    const spin=valve(age);
    const greet=asking&&age<0;
    // Meet the rider's look as the arch rises. Lift the free hand just
    // before they pass, so the photograph catches the exchange.
    const passing=age>0&&won<0&&local.lead>0&&age<hold+.7?
      smooth((10-Math.abs(local.u))/6)*smooth((age-.5)/.63):0;
    const waveGoal=greet||age>=0&&age<1.27?1:won<0?passing:1-smooth((won-1.27)/.4);
    const view=Math.atan2(local.u+.703,local.v+.117)-turn;
    const target=Math.min(.91,Math.max(-1.05,view))*(1-.72*spin*(1-waveGoal));
    eye+=(target-eye)*(1-Math.exp(-4.38*dt));
    wave+=(waveGoal-wave)*(1-Math.exp(-6.7*dt));
    const angle=wheel.rotation.z=.18+spin*1.35;
    anchor.set(-Math.sin(angle)*knob,Math.cos(angle)*knob,-.076)
      .add(wheel.position).sub(worker.position).applyAxisAngle(up,-turn);
    const bend=.042*spin,beat=Math.sin(clock*6.62);
    body.pose(clock,{
      gaze:eye*.76,turn:eye*.21,tilt:.095+.116*spin,bend,
      lean:.025-.042*wave,nod:.175*spin*(1-wave)+.058*wave*beat,
      right:[-.351-.142*wave*beat,.912+.777*wave,.21+.121*wave,
        -.056-.324*beat*wave,-.87+1.88*wave,.27,-.56],
      left:[anchor.x,anchor.y,anchor.z,.262,-.544,.91,-.735]
    });
    palm.copy(body.hands[1]);
    wet=Math.max(wet-.07*dt,smooth((age-1.05)/1.4)*(1-smooth((age-hold-1.74)/1.1)));
    film.set(clock,age,wet,limit);
  }
  function dispose(){
    for(const shape of solids)contacts.remove(shape);
    root.removeFromParent();
    body.rig.removeFromParent();body.release();
    freeProps(root);
  }
  return {root,wheel,film,body,anchor,palm,update,dispose,solids};
}
