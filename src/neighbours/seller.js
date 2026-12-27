import {Group,MathUtils} from 'three';
import {performer} from './actor.js';

const wardrobe=['elder','coat','hoodie','coat','suit'];
const ease=t=>MathUtils.smoothstep(t,0,1);

// The full rig, including both feet, fits inside the counter collision.
// The wrist passes over the tray on the right, never through the jamb.
export function newsSeller(scene,people,{x,z,ux,uz}){
  const seed=(Math.round(x*277)^Math.round(z*383))>>>0;
  const kit=wardrobe[seed%wardrobe.length];
  const body=performer(people.locals.get(kit),kit==='elder'?1.724:1.797,kit,1+(seed>>>6)%5);
  if(!body)return;
  const group=new Group();
  group.position.set(x-uz*.292,.15,z+ux*.292);
  group.rotation.y=-Math.atan2(uz,ux);
  group.name='The morning shift';
  group.add(body.rig);
  scene.add(group);
  let t=(seed%128)/11,eye=0,face=0,age=10;
  return {
    group,body,
    greet(){age=0;},
    get age(){return age;},
    update(dt,p,active){
      const X=p.x-x,Z=p.z-z,side=ux*X+uz*Z,ahead=ux*Z-uz*X,d=Math.hypot(X,Z);
      group.visible=active&&d<39&&ahead>-.95;
      age+=dt;t+=dt;
      if(!group.visible)return;
      eye=MathUtils.damp(eye,MathUtils.clamp(Math.atan2(side,ahead),-.8,.8),4,dt);
      face=MathUtils.damp(face,(1-ease((d-3.5)/6.6))*ease(ahead),5,dt);
      const gesture=ease(age/.37)*(1-ease((age-1.59)/.661)),wave=Math.sin(11*age)*gesture;
      const breath=Math.sin(1.31*t);
      const rest=.963+.025*breath;
      body.pose(t,{
        gaze:eye*face*.64,turn:eye*face*.25,tilt:.094-.081*gesture,
        nod:.258*(1-face)-.07*face+.083*Math.sin(8*age)*gesture,
        right:[-.209+.088*wave,rest+.545*gesture,.354+.027*gesture],
        left:[.178+.043*Math.sin(t),.961-.013*breath,.355]
      });
    },
    dispose(){group.removeFromParent();body.release();}
  };
}
