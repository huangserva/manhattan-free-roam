// A bell on West 32nd cues the first throw. A second one, in the air,
// earns a higher encore without interrupting the catch or saving two cards.
import {Vector3} from 'three';
import {properties,shade,white,ink,glass,gold,smooth,tau} from './props.js';

const release=.465,first=.84,again=1.72,high=1.03;
const radius=.521,shaft=.31,top=1.429;
const gravity=9.81;
const axis=new Vector3(0,1,0);

export function stage(age,encore){
  if(age<0||age>(encore?again+high:first+release)+.53)return 'ready';
  if(encore)return age<again?'again':'bonus';
  if(age<release)return 'lift';
  return age<release+first?'air':'catch';
}

export function cue(state){
  const action=stage(state.age,state.encore);
  if(action==='air')state.encore=true;
  if(action!=='ready')return false;
  state.age=0;state.encore=false;
  return true;
}

// Local metres. A taut cord of length 2r has an ellipse of possible
// contact points, with a focus at each stick tip. The spindle travels
// along its lower half. At release both tips pull the line horizontal.
export function pattern(t,age,encore){
  const second=encore&&age>(release+first+again)*.5;
  const interval=second?high:first,flight=age-(second?again:release);
  const airborne=flight>=0&&flight<=interval;
  const phase=Math.min(1,Math.max(0,flight/interval));
  const row=Math.max(-flight,flight-interval,0);
  const beat=t*5.02,drive=1-smooth(row/.33);
  // Keep a non-zero vertical speed right up to launch. The slope at
  // contact is gT/2 for both throws, even though the apexes differ.
  const angle=.81;
  const pull=Math.PI*radius*angle/(gravity*interval);
  const flat=1-smooth(row/pull);
  const lift=airborne?Math.sin(phase*Math.PI):0;
  const bow=airborne?.68*lift:Math.sin(Math.min(1,row/pull)*Math.PI*.5)*
    (angle+.084*Math.sin(beat*2)*(1-drive));
  const flick=.356*Math.sin(beat)*(1-drive);
  const slide=.049*Math.sin(beat*.5)*(1-drive);
  const pivot=top-.291*(1-drive)-.215*lift*lift;
  const tilt=.102*Math.cos(beat)*(1-drive);
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const half=radius*Math.cos(bow),u=radius*Math.sin(flick),v=-radius*Math.sin(bow)*Math.cos(flick);
  const middle=[slide+c*u-s*v,pivot+s*u+c*v,.542];
  const centre=airborne?[0,top+.5*gravity*flight*(interval-flight),.542]:middle;
  const arms=[-1,1].map(side=>{
    const tip=[slide+side*c*half,pivot+side*s*half,.542];
    const a=side*(.081+.088*flat),b=.101+.071*flat;
    const f=Math.sqrt(shaft*shaft-a*a-b*b);
    return {tip,hand:[tip[0]-a,tip[1]-b,tip[2]-f,a,b,f]};
  });
  return {arms,middle,centre,airborne,phase,second,drive};
}
function spool(b){
  b.tube(0,0,-.09,0,0,.09,.009,white,.11,.62,14);
  for(const s of [-1,1]){
    const enamel=s>0?0x0594ac:0xd94624;
    const band=(from,to,r,R,color,glow=.09)=>b.tube(0,0,s*from,0,0,s*to,r,color,glow,.22,28,R/r);
    band(.013,.032,.024,.04,ink);
    band(.032,.078,.04,.099,enamel);
    band(.078,.083,.099,.102,white,.34);
    band(.083,.096,.102,.102,enamel,.21);
    band(.096,.098,.086,.084,glass);
    band(.098,.102,.026,.023,gold,.23);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      const at=r=>[Math.cos(a)*r,Math.sin(a)*r,.1*s];
      b.tube(...at(.048),...at(.075),.006,i===0?gold:white,.74,.05,6);
    }
  }
}
function wand(b){
  b.tube(0,-.055,0,0,.055,0,.016,ink,0,.16,9);
  b.tube(0,.055,0,0,shaft,0,.008,white,.22,.29,9);
  for(const y of [-.054,.05,shaft-.01])
    b.tube(0,y,0,0,y+.012,0,.014,0xf04c1a,.4,.22,10);
}
function point(mesh,start,tip,stretch){
  mesh.position.copy(start);
  const diff=new Vector3().subVectors(tip,start);
  if(stretch)mesh.scale.y=diff.length();
  mesh.quaternion.setFromUnitVectors(axis,diff.normalize());
}
export function diabolo(root,site,body){
  const prop=properties(root,'West 32nd • diabolo');
  const cups=prop(spool),sticks=[prop(wand),prop(wand)];
  const strings=sticks.map(()=>prop(b=>b.tube(0,0,0,0,1,0,.0035,0xffdf74,.76,0,5)));
  const join=new Vector3(),ends=[new Vector3(),new Vector3()];
  // Cloth-lined instrument case, inside the existing kerb contact.
  const box=prop(b=>{
    b.box(0,.074,0,.397,.147,.219,glass);
    b.box(0,.136,0,.41,.018,.228,white);
    b.box(0,.154,0,.4,.021,.222,ink);
    for(const x of [-.125,.125])b.box(x,.119,.114,.05,.053,.01,gold,.11,.21);
  });
  box.position.set(.323,.002,-.264);shade(root,.322,-.26,.33,.22);
  let last=false;
  return function play({age,t,encore,sound,gaze}){
    const m=pattern(t,age,encore);
    const lift=m.airborne?Math.sin(Math.PI*m.phase):0;
    body.pose(t,{right:m.arms[0].hand,left:m.arms[1].hand,
      nod:.37*(1-m.drive)-.65*lift,gaze:gaze*.33*(1-m.drive),lean:m.middle[0]*.145,
      bend:.044*(1-m.drive),tilt:.066*(1-m.drive)});
    join.fromArray(m.middle);
    for(let i=0;i<2;i++){
      const hand=body.hands[i],goal=m.arms[i].hand;
      ends[i].fromArray(goal,3).add(hand);
      point(sticks[i],hand,ends[i],false);
      point(strings[i],ends[i],join,true);
    }
    cups.position.fromArray(m.centre);cups.position.y+=.01;
    cups.rotation.z=-t*19.6;
    if(!last&&m.airborne)sound('whirl',m.second?1:.84);
    if(last&&!m.airborne)sound('snare',.89);
    last=m.airborne;
    return {stage:stage(age,encore),height:cups.position.y,air:m.airborne};
  };
}
