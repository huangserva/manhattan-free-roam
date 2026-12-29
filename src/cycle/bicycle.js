import * as T from 'three';
import { Batch, Bulbs, frame } from '../midtown/batch.js';
import { carMaterial } from '../shaders.js';
import { cycleFinish } from './finish.js';
import { AXLE, RADIUS, CRANK, CHAIN_Y, CHAIN_Z } from './motion.js';
import { fitRider } from './rider.js';
import { speedometer } from './dial.js';
import {BELL_TIME} from './bell.js';
import {dispatchKit} from './dispatch.js';

// Winter messenger. Metres, +X on the chain side, -Z down the road.
// Divide at mechanical joints; everything rigid between two joints batches.
const ink=0x172337, graphite=0x323a43, rubber=0x181d25, chrome=0xa4afb8;
const paint=0x039b92, enamel=0x076d6e, buff=0xffe1a4, brass=0xe79a35;
const tan=0xa7683c, oxblood=0x60352a, red=0xe92819;
const sides=[-1,1], tau=2*Math.PI, tread=.024;
const rake=.26, offset=.053, headZ=-AXLE+offset;
const axis=new T.Vector3(0,Math.cos(rake),Math.sin(rake));
const axleAt=y=>headZ+(y-RADIUS)*Math.tan(rake);
const hub=new T.Vector3(0,RADIUS,headZ);
const ring=(b,x,y,z,r,t,tint,metal=0,light=0,n=40) =>
  b.solid(new T.TorusGeometry(r,t,6,n),x,y,z,1,1,1,tint,light,metal,Math.PI/2);
const pipe=(b,path,r,tint,metal=.1) => {
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  b.solid(new T.TubeGeometry(curve,path.length*3,r,6,false),0,0,0,1,1,1,tint,0,metal);
};
function wheel(b) {
  // A tan sidewall, two barely proud retroreflective beads and a valve.
  b.solid(new T.TorusGeometry(RADIUS-tread,tread,14,64),0,0,0,1,1,1,rubber,0,.035,Math.PI/2);
  ring(b,0,0,0,.293,.012,graphite,.48);
  for (const s of sides) {
    ring(b,s*.016,0,0,.308,.007,0xba8658,.06);
    ring(b,s*.020,0,0,.314,.004,buff,.08,.23);
  }
  b.tube(0,.264,0,0,.293,0,.0034,brass,0,.6);
  b.tube(-.065,0,0,.065,0,0,.019,chrome,0,.65,12);
  for (const s of sides) b.tube(s*.03,0,0,s*.038,0,0,.031,chrome,0,.58,14);
  // Cross-laced spokes instead of an opaque disk. Two off-centre reflectors
  // make wheel rotation readable even when the spokes are subpixel.
  for(let i=0;i<28;i++){
    const a=i*tau/28,s=i%2?1:-1,t=a+(i%4<2?.46:-.46);
    b.tube(s*.034,.027*Math.sin(t),.027*Math.cos(t),
      0,.288*Math.sin(a),.288*Math.cos(a),.00147,chrome,0,.29,4);
    if(i%14===3)b.box(0,.232*Math.sin(a),.232*Math.cos(a),.012,.069,.022,brass,.35,.35,[-a,0,0]);
  }
  // Rotor is fixed to the hub. The saddle-shaped calliper is fixed to the fork.
  ring(b,-.046,0,0,.079,.0068,chrome,.67,.0,32);
  ring(b,-.046,0,0,.067,.004,graphite,.39,.0,28);
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    b.tube(-.046,0,0,-.046,.075*Math.sin(a),.075*Math.cos(a),.004,chrome,0,.44,5);
  }
}
function calliper(b,x,y,z) {
  for(const s of sides)b.box(x+s*.013,y+.070,z+.035,.013,.039,.054,red,0,.31,[.41,0,0]);
  b.box(x,y+.088,z+.046,.038,.011,.050,ink,0,.3,[.41,0,0]);
  b.tube(x-.027,y+.075,z+.04,x-.017,y+.075,z+.04,.006,chrome,0,.79);
}
function fender(b,y,z,from,to) {
  const curve=[];
  for(let i=0;i<=10;i++){
    const a=from+(to-from)*i/10;
    curve.push(new T.Vector3(0,y+.36*Math.cos(a),z+.36*Math.sin(a)));
  }
  const stripe=new T.TubeGeometry(new T.CatmullRomCurve3(curve),32,.006,8,false);
  b.solid(stripe,0,0,0,5.1,1,1,enamel,0,.38);
}
function chassis(b) {
  const bottom=[0,CHAIN_Y,CHAIN_Z], seat=[0,.754,.21], fork=[0,.752,axleAt(.752)];
  b.tube(...bottom,0,.854,.231,.0145,chrome,0,.64,12);
  b.tube(...bottom,...seat,.022,paint,0,.32,12,.84);
  b.tube(...seat,0,.85,axleAt(.85),.021,paint,0,.32,12);
  b.tube(...bottom,...fork,.035,paint,0,.35,14,.82);
  for(const [u,v,tint] of [[.11,.13,brass],[.66,.71,buff],[.735,.83,buff],[.84,.87,brass]]) {
    const point=k=>[0,CHAIN_Y+(.752-CHAIN_Y)*k,CHAIN_Z+(axleAt(.752)-CHAIN_Z)*k];
    b.tube(...point(u),...point(v),.0357-.0058*v,tint,.06,.35,14);
  }
  for (const [y0,y1,r,tint] of [[.729,.928,.029,paint],[.717,.74,.031,brass],[.91,.93,.032,brass]])
    b.tube(0,y0,axleAt(y0),0,y1,axleAt(y1),r,tint,0,.46,14);
  b.tube(0,.722,.203,0,.763,.213,.025,ink,0,.38);
  b.tube(-.079,CHAIN_Y,CHAIN_Z,.079,CHAIN_Y,CHAIN_Z,.034,enamel,0,.41);
  b.orb(0,.856,.254,.084,.026,.076,oxblood,0,.1,12);
  b.orb(0,.856,.173,.043,.022,.089,tan,0,.1,12);
  for(const s of sides) {
    b.tube(s*.019,.834,.157,s*.019,.834,.283,.004,chrome,0,.62);
    b.tube(s*.068,RADIUS,AXLE,s*.039,CHAIN_Y,CHAIN_Z,.0145,enamel,0,.31,9);
    b.tube(s*.068,RADIUS,AXLE,s*.012,.744,.205,.011,paint,0,.36,9);
    b.orb(s*.068,RADIUS,AXLE,.018,.025,.027,graphite,0,.54,8);
    b.tube(s*.064,RADIUS,AXLE,s*.104,.738,.701,.006,ink,0,.39);
    b.tube(s*.064,RADIUS,AXLE,s*.104,.738,.439,.006,ink,0,.39);
    b.tube(s*.023,.748,.21,s*.104,.738,.439,.006,ink,0,.43);
    b.tube(s*.104,.738,.409,s*.104,.738,.739,.009,graphite,0,.5);
    b.tube(s*.034,.551,.85,s*.061,RADIUS,AXLE,.004,chrome,0,.4);
  }
  fender(b,RADIUS,AXLE,-1.54,1.09);
  calliper(b,-.046,RADIUS,AXLE);
  b.tube(-.064,RADIUS,AXLE,-.067,RADIUS+.08,AXLE+.039,.009,ink,0,.48);
  b.tube(-.069,RADIUS,AXLE,.083,RADIUS,AXLE,.009,chrome,0,.58,10);
  for(let i=0;i<5;i++)
    b.tube(.066+i*.004,RADIUS,AXLE,.070+i*.004,RADIUS,AXLE,.042-i*.002,graphite,0,.57,13);
  for(const s of sides)b.tube(.074,CHAIN_Y+s*.091,CHAIN_Z,.074,RADIUS+s*.04,AXLE,.0048,chrome,0,.57);
  // Rack, rear lamp and steel retaining hoop.
  for(let z=.414;z<=.74;z+=.064)b.tube(-.107,.738,z,.107,.738,z,.006,chrome,0,.47);
  b.box(0,.722,.744,.118,.052,.029,graphite,0,.32);
  b.box(0,.724,.761,.101,.034,.011,red,-2);
  for (const s of sides)
    b.tube(s*.127,.756,.729,s*.127,.802,.729,.006,graphite,0,.46);
  b.tube(-.127,.802,.729,.127,.802,.729,.006,graphite,0,.46);
  b.tube(-.127,.756,.729,.127,.756,.729,.006,graphite,0,.46);
}
function controls(b) {
  // Coordinates are relative to the head bearing, including the two grips
  // used by the rider's arm IK. Wires follow the bars around the stem.
  const y=1.01-RADIUS,z=axleAt(1.01)-headZ;
  b.tube(0,.589,.589*Math.tan(rake),0,y,z,.018,graphite,0,.61,12);
  const stemZ=z-.092;
  // Split clamp, stem cap, recessed hex bolts and two torque bands. All
  // belong to the existing steering batch, including the animated controls.
  const bolt=(x,h,z,r)=>{
    b.tube(x,h,z,x,h+.002,z,r,chrome,0,.56,10);
    b.tube(x,h+.002,z,x,h+.0024,z,r*.57,0x101827,0,.13,6);
  };
  b.tube(0,y,z,0,y,stemZ,.019,graphite,0,.32,14);
  b.tube(0,y-.023,z,0,y+.011,z,.023,ink,0,.23,20);
  b.tube(0,y+.011,z,0,y+.014,z,.02,enamel,0,.14,20);
  bolt(0,y+.014,z,.007);
  b.tube(-.03,y,stemZ,.03,y,stemZ,.022,ink,0,.29,20);
  b.box(0,y+.012,stemZ,.052,.015,.033,0x192527,0,.17);
  for(const s of sides)for(const end of sides)
    bolt(s*.019,y+.020,stemZ+end*.010,.0036);
  b.box(0,y+.020,stemZ,.013,.001,.013,0xdaa958,.05,.12,Math.PI/4);
  b.box(0,y+.021,stemZ,.008,.001,.008,enamel,.12,.17,Math.PI/4);
  for(const s of sides) {
    b.tube(s*.055,.28,.042,s*.039,.365,.098,.015,chrome,0,.68,12);
    b.tube(s*.039,.365,.098,0,.365,.098,.017,graphite,0,.34,9);
    pipe(b,[[0,y,stemZ],[s*.094,y,stemZ],[s*.18,y+.016,.114],[s*.303,y+.016,.139]],.013,0x293d44,.47);
    for(const x of [.036,.045,.097]){
      const radius=x>.09?.0138:.0145;
      b.tube(s*x,y,stemZ,s*(x+.004),y,stemZ,radius,x>.09?enamel:0xc69347,0,.37,14);
    }
    b.tube(s*.19,y+.016,.115,s*.311,y+.016,.14,.018,oxblood,0,-.8,20);
    // Leather bands meet at the brass bar end. Tiny twin expansion rings
    // remain exposed between each glove and its brake clamp.
    for (const u of [.201,.206,.298,.302]) {
      const v=.115+(u-.19)*.207;
      b.tube(s*u,y+.016,v,s*(u+.002),y+.016,v+.0004,.0186,0x341e1a,0,-.8,16);
    }
    b.tube(s*.312,y+.016,.14,s*.316,y+.016,.141,.016,0x402821,0,.11,20);
    b.tube(s*.316,y+.016,.141,s*.318,y+.016,.1415,.009,brass,0,.43,12);
    b.tube(s*.318,y+.016,.1415,s*.319,y+.016,.142,.004,ink,0,.12,6);
    for(const x of [.192,.306])
      b.tube(s*x,y+.016,.114+(x-.19)*.21,s*(x+.008),y+.016,.116+(x-.19)*.21,.019,brass,0,.48,10);
    b.tube(s*.176,y+.016,.113,s*.191,y+.016,.116,.0188,ink,0,.22,14);
    b.tube(s*.183,y+.015,.116,s*.19,y+.014,.065,.01,graphite,0,.27,12);
    bolt(s*.19,y+.023,.065,.0058);
    b.tube(s*.19,y+.014,.065,s*.216,y+.011,.059,.0074,graphite,3,.29,8);
    b.tube(s*.216,y+.011,.059,s*.29,y+.009,.069,.0055,chrome,3,.49,8);
    b.orb(s*.29,y+.009,.069,.007,.007,.007,graphite,3,.32);
    // Threaded adjuster, ferrule and soft return into the fork crown.
    // The outer housings cross in front of the lamp at different depths.
    for (const [a,r,tint] of [[0,.008,ink],[.006,.007,brass],[.012,.0054,chrome]]) {
      b.tube(s*(.186-a),y+.014+a*.52,.065-a,
        s*(.18-a),y+.017+a*.52,.059-a,r,tint,0,.44,10);
    }
    pipe(b,[[s*.168,y+.023,.047],[s*.145,y+.038,.013],[s*.094,y+.049+s*.009,-.033],
      [s*.041,y+.046+s*.007,-.062],[-s*.013,y+.019,-.076+s*.01],
      [-s*.053,.583,-.054+s*.013],[-s*.059,.457,.028],[-s*.027,.41,.101]],.00315,0x111821,.19);
    b.tube(s*.175,y+.02,.108,s*.179,y+.021,.109,.019,0xd38c48,0,.36,12);
  }
  // The striker on the left is linked to the ringing envelope. The
  // ratcheting thumb lever on the right shows a row of enamel indices.
  b.tube(-.155,y+.011,.105,-.155,y+.039,.105,.012,graphite,0,.21);
  b.tube(-.155,y+.031,.105,-.155,y+.037,.105,.031,0x4b301d,0,.36,22);
  b.tube(-.155,y+.038,.105,-.155,y+.041,.105,.031,0xcd8738,0,.42,22);
  b.orb(-.155,y+.042,.105,.029,.017,.029,0x916025,0,.57,20);
  bolt(-.155,y+.058,.105,.0054);
  b.tube(-.173,y+.031,.108,-.196,y+.033,.149,.0038,graphite,2,.23);
  b.orb(-.196,y+.033,.149,.008,.006,.009,0x232632,2,.17,10);
  b.tube(.152,y+.005,.109,.152,y+.026,.109,.023,0x242d36,0,.23,16);
  b.tube(.152,y+.026,.109,.152,y+.029,.109,.019,enamel,0,.15,16);
  bolt(.152,y+.029,.109,.0053);
  for(let i=-3;i<=3;i++){
    const a=i*.411;
    b.box(.152+Math.sin(a)*.014,y+.029,.109-Math.cos(a)*.014,.0018,.0013,.006,
      i===-1?brass:0xb8ceca,.041,.22,-a);
  }
  b.tube(.148,y+.013,.127,.161,y+.014,.158,.0051,graphite,0,.18);
  b.orb(.163,y+.014,.159,.012,.006,.009,rubber,0,.17,10);
  b.tube(0,.50,.12,0,.50,.052,.014,ink,0,.5);
  b.tube(0,.511,.074,0,.511,-.03,.033,graphite,0,.42,14,1.12);
  b.tube(0,.511,-.024,0,.511,-.037,.039,brass,0,.51,14);
  b.orb(0,.511,-.037,.032,.032,.009,0xffefc8,-1,0,14);
}
function fork(b) {
  for(const s of sides){
    b.tube(s*.063,0,0,s*.055,.283,.095,.019,paint,0,.38,11);
    b.tube(s*.055,.275,.092,s*.055,.298,.101,.022,ink,0,.35,10);
    b.tube(s*.037,.196,.30,s*.063,0,0,.004,chrome,0,.53);
    b.orb(s*.064,0,0,.014,.025,.022,graphite,0,.46,8);
  }
  b.tube(-.068,0,0,.068,0,0,.009,chrome,0,.6);
  calliper(b,-.046,0,0);
  fender(b,0,0,-.47,1.12);
}
function crankset(b) {
  ring(b,.074,0,0,.091,.007,chrome,.72);
  ring(b,.074,0,0,.074,.006,graphite,.48);
  for(let i=0;i<5;i++) {
    const a=i*tau/5;
    b.tube(.074,0,0,.074,.088*Math.cos(a),.088*Math.sin(a),.008,graphite,0,.5,6);
  }
  for(const s of sides){
    b.tube(s*.093,0,0,s*.093,-s*CRANK,0,.014,graphite,0,.51,9,.67);
    b.tube(s*.077,0,0,s*.101,0,0,.016,chrome,0,.7,12);
    b.tube(s*.092,-s*CRANK,0,s*.181,-s*CRANK,0,.007,chrome,0,.46);
  }
}
function parcel(finish,bank,data) {
  if(data) {
    const gift=new T.Mesh(data.geo,carMaterial(data.map,.21,.49,0,data.bump));
    gift.name='Meshy parcel on courier rack';
    gift.scale.setScalar(.335/data.size.y);
    gift.position.set(0,.748,.558);
    gift.layers.enable(6);
    bank.add(gift);
    return gift;
  } else {
    const b=new Batch();
    b.box(0,.858,.558,.25,.218,.244,red,0,.24);
    b.box(0,.858,.558,.259,.226,.037,buff,.1,.26);
    b.box(0,.858,.558,.037,.226,.252,buff,.1,.26);
    return finish.mount(b,bank,'Winter parcel');
  }
}

// The park rider has reflective canvas panniers instead of a gift.
function panniers(b) {
  for(const s of sides){
    const x=.155*s;
    b.box(x,.589,.607,.132,.302,.338,0xb45d23,.06,-.26);
    b.box(x,.712,.602,.143,.105,.349,0xe2842e,.03,-.14);
    b.box(x,.527,.778,.133,.034,.01,buff,.35,.4);
    for(const d of [-1,1]){
      b.box(x,.761,.612+.091*d,.153,.009,.027,ink,0,.55);
      b.box(x+.073*s,.623,.612+.091*d,.014,.273,.027,ink,0,.58);
      b.box(x+.081*s,.625,.612+.091*d,.01,.023,.034,brass,.1,.45);
    }
  }
}

export function buildCycle(scene, people, props,guest=false) {
  const finish=cycleFinish(),root=frame(scene,0,0,0),deck=frame(root,0,0,0),bank=frame(deck,0,0,0);
  root.name='West 50 • Winter courier';root.visible=false;
  const heading=finish.road(deck);
  const main=new Batch();chassis(main);
  if(guest)panniers(main);
  let dispatch;
  const cargo=guest?null:parcel(finish,bank,props?.get('xmas_gift_box_hd.glb'));
  finish.mount(main,bank,'Brazed diamond • seat • rack • fixed rear brake');
  const stem=frame(bank,...hub.toArray()),lower=frame(stem,0,0,-offset);
  const bars=new Batch();controls(bars);
  const meter=guest?null:speedometer(bars,stem,finish);
  finish.mount(bars,stem,'Raked headset • grips • lamp • bell');
  const forkParts=new Batch();fork(forkParts);finish.mount(forkParts,lower,'Sliding fork • fixed front brake');
  const wheelParts=new Batch();wheel(wheelParts);
  const rear=finish.mount(wheelParts,bank,'Rear wheel • rotor');
  rear.position.set(0,RADIUS,AXLE);
  const front=rear.clone();front.position.set(0,0,0);front.name='Front wheel • rotor';lower.add(front);
  const drive=new Batch();crankset(drive);
  const crank=finish.mount(drive,bank,'Crankset • chainring');crank.position.set(0,CHAIN_Y,CHAIN_Z);
  const pedals=sides.map(s=>{
    const pedal=new Batch();
    pedal.box(0,0,0,.10,.017,.082,graphite,0,.41);
    for(const z of [-.04,.04])pedal.box(0,0,z,.078,.012,.006,brass,.5,.35);
    const platform=finish.mount(pedal,crank,'Platform pedal');
    platform.position.set(.173*s,-s*CRANK,0);
    return platform;
  });
  const backLight=new Bulbs(),lamp=new Bulbs();
  lamp.dot(0,.511,-.053,.12,.94,0xffe5ac);lamp.build(stem);
  backLight.dot(0,.724,.774,.124,.72,0xff1408);backLight.build(bank);
  const tail=bank.children.at(-1).material.uniforms.emission;
  const rider=fitRider(people?.rider,bank,finish,guest);
  const grips=sides.map(()=>new T.Vector3()),feet=sides.map(()=>new T.Vector3());
  const v=new T.Vector3(),hubAxis=new T.Vector3();
  return {
    root,deck,bank,stem,lower,front,rear,crank,pedals,grips,feet,rider,meter,
    firstOnly:!rider,
    issuePapers(press){
      if(!guest)return dispatch??=dispatchKit(stem,bank,finish,cargo,press);
    },
    hide(){root.visible=false;},
    pose(state,p,wet) {
      root.visible=true;
      root.position.set(p.pos.x,state.height,p.pos.z);
      root.rotation.y=-p.yaw;
      deck.rotation.x=state.slope;
      bank.rotation.z=-state.lean;
      bank.position.y=tread*(1-Math.cos(state.lean));
      stem.quaternion.setFromAxisAngle(axis,-state.steer);
      // Match the tyre / ground tangent for the steered, banked wheel.
      // The short-travel city fork slides along its rake, never with the rotor.
      const dir=hubAxis.set(1,0,0).applyQuaternion(stem.quaternion).applyQuaternion(bank.quaternion);
      const hubY=tread+(RADIUS-tread)*Math.sqrt(1-dir.y*dir.y);
      const axle=v.set(0,0,-offset).applyQuaternion(stem.quaternion).add(hub).applyQuaternion(bank.quaternion);
      const travel=(hubY-axle.y-bank.position.y)/(axis.y*Math.cos(state.lean));
      lower.position.set(0,0,-offset).addScaledVector(axis,travel);
      front.rotation.x=state.frontRoll;rear.rotation.x=state.roll;
      crank.rotation.x=state.phase;
      for(let i=0;i<2;i++){
        pedals[i].rotation.x=-state.phase;
        feet[i].copy(pedals[i].position).applyQuaternion(crank.quaternion).add(crank.position);
        grips[i].set(sides[i]*.251,1.026-RADIUS,.128).applyQuaternion(stem.quaternion).add(hub);
      }
      meter?.update(state.speed,state.distance);
      finish.wet.value=wet;
      finish.brake.value=state.brake?1:0;
      const bell=state.ring||0;
      finish.strike.value=bell*Math.sin((BELL_TIME-bell)*72)*.021;
      tail.value=state.brake?2.12:.68;
      heading.value=state.steer;
      rider?.pose(state,feet,grips);
    }
  };
}
