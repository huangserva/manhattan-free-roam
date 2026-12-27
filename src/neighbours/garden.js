import {Group,MathUtils} from 'three';
import {balconyCast} from './wardrobe.js';
import {performer} from './actor.js';
import {loose,freeProps,pulse,shade,strip,v} from './props.js';
import {planter} from '../island/loggia.js';

// A rim, tapered body, bail and a separate sprinkler head. The nozzle
// outlet is also the origin of the water after the hand tips the can.
const nozzle=v(0,-.081,.333);
function wateringCan(root,seed){
  const enamel=seed&1?0x21746b:0xac5532;
  const copper=0xebad63;
  return loose(root,'The watering can',b=>{
    b.tube(0,-.266,0,0,-.105,0,.096,enamel,0,.27,20,.91);
    for(const y of [-.266,-.114])b.tube(0,y,0,0,y+.012,0,y<-.2?.101:.095,copper,0,.41,20);
    b.tube(0,-.212,.081,0,-.103,.299,.024,enamel,0,.24,12,.53);
    b.tube(0,-.103,.299,nozzle.x,nozzle.y,nozzle.z,.012,copper,0,.33,16,3.56);
    b.tube(-.074,0,0,.074,0,0,.014,copper,0,.26,16);
    for(const s of [-1,1])b.tube(s*.074,.006,0,s*.085,-.155,0,.009,enamel,0,.24,8);
  });
}
export function tend(t,age,angle){
  const response=pulse(age-.19,.42,1.92,.48);
  const wave=pulse(age-.26,.51,1.73,.53);
  const tip=pulse(t%7.92-.51,1.04,2.95,1.13)*(1-response);
  const x=planter.x+.063*Math.sin(1.41*t);
  const rise=.202*tip,reach=.159*tip;
  return {response,tip,tilt:.061+.098*tip-.07*response,lean:.046*tip,
    turn:-.25*tip+.19*response*angle,gaze:-.155+.69*angle*response,
    nod:.346+.205*tip+.061*response*Math.cos(age*6),
    right:[x,1.211+rise,.139+reach,0,-.55,.7],
    left:[.312+wave*(.145+.095*Math.sin(14*age)),1.017+.764*wave,
      .237+.074*wave,.176*wave,1.82*wave-.82,.365]};
}

export function gardener(ctx,site){
  const {scene,people}=ctx;
  const {kit,shade:swatch}=balconyCast(site.seed);
  const body=performer(people.locals.get(kit),kit==='elder'?1.735:1.795,kit,swatch);
  if(!body)return;
  const root=new Group(),props=new Group();
  root.position.set(site.x,site.y,site.z);
  root.rotation.y=site.angle;
  root.name='Balcony • window garden';
  root.add(props,body.rig);scene.add(root);
  shade(props,0,0,.276,.203).position.y=.007;
  const can=wateringCan(props,site.seed),flow=strip(props,20,.74,0xbde1ed);
  const sin=Math.sin(site.angle),cos=Math.cos(site.angle);
  let t=(site.seed%4991)*.008,age=24,gaze=0;
  const lip=v();
  return {site,body,root,can,lip,
    hear(p){
      const dx=p.x-site.x,dz=p.z-site.z;
      if(age>2.88&&dx*sin+dz*cos>.78&&dx*dx+dz*dz<21**2)age=0;
    },
    update(dt,p){
      const dx=p.x-site.x,dz=p.z-site.z;
      t+=dt;age+=dt;
      const look=Math.atan2(dx*cos-dz*sin,dx*sin+dz*cos);
      gaze=MathUtils.damp(gaze,MathUtils.clamp(look,-1.02,1.02),5.6,dt);
      const m=tend(t,age,gaze);
      body.pose(t,m);
      can.position.copy(body.hands[0]);
      can.rotation.x=.053+.609*m.tip;
      lip.copy(nozzle).applyQuaternion(can.quaternion).add(can.position);
      const drop=Math.max(0,lip.y-planter.y-.055);
      // Five fine jets, in four segments each. Accelerate as they fall
      // and cut them off inside the planting box, above the pavement.
      flow((line,i)=>{
        if(m.tip<.84){line(0,0,0,0,0,0);return;}
        const ray=(i%5)-2;
        const a=Math.floor(i/5)*.25,b=a+.25;
        const side=ray*.025+.012*Math.sin(t*13+ray);
        line(lip.x+side*a,lip.y-drop*a*a,lip.z+.053*a,
          lip.x+side*b,lip.y-drop*b*b,lip.z+.053*b);
      });
      this.pose=m;
    },
    drop(){
      scene.remove(root);freeProps(props);body.release();
    }
  };
}
