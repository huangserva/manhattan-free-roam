import {LatheGeometry,Quaternion,Vector2,Vector3} from 'three';
import {gold,ink,properties,shade,smooth} from './props.js';
import {REPLY_AFTER} from '../cycle/bell.js';

const yaw=1.372,side=1.046,depth=-.045;
const stretch=.434,exchange=4.14,stop=6.82;
const felt=0xc82721,trim=0xffc56b;
const mix=(a,b,r)=>a+(b-a)*r;
const rise=(age,a,b)=>smooth((age-a)/(b-a));
const range=(age,a,b,c,d)=>rise(age,a,b)-rise(age,c,d);
const form=pts=>new LatheGeometry(pts.map(p=>new Vector2(...p)),32);

// Open underneath, rolled edge, gathered crown, and a separate woven band.
const hat=form([[.115,0],[.166,-.004],[.188,0],[.194,.004],[.193,.011],
  [.171,.006],[.121,.01],[.12,.061],[.11,.108],[.089,.127],[.051,.134],[0,.128]]);
const ribbon=form([[.121,.014],[.121,.042],[.1218,.046]]);
function millinery(b){
  b.solid(hat,0,0,0,1,1,1.147,felt,.133,.119);
  b.solid(ribbon,0,0,0,1,1,1.147,ink,.07,.184);
  b.orb(.114,.032,.039,.016,.016,.016,gold,.171,.46,10);
  for(const s of [-1,1])b.box(.117,.031,.03+s*.027,.008,.028,.053,trim,.037,.33,[-s*.095,0,.147]);
}

function idleHead(p,anchor,facing){
  anchor.set(-.011,.087,-.046).applyQuaternion(p.body.look).add(p.body.face).applyMatrix4(p.base.matrix);
  facing.multiplyQuaternions(p.base.quaternion,p.body.look);
}

// Hold the incoming trajectory until the second bell window has closed.
// With a warning the neighbour catches the brim overhead. Otherwise she
// has to bend down for it. Both paths finish with the same hand-off.
export function gust(age,encore){
  const high=!!encore;
  const catchAt=high?2.354:2.944;
  const depart=rise(age,.235,.658),returning=rise(age,5.694,6.222);
  const sky=rise(age,.243,1.334),advance=rise(age,.578,2.343);
  const catchHeight=high?1.581:.844;
  const intercept=rise(age,1.766,catchAt),draw=rise(age,catchAt,3.513);
  const offer=rise(age,3.202,4.039),take=rise(age,4.38,5.25);
  const fold=rise(age,4.885,5.769);
  const x=mix(mix(-.861,.581,advance),0,offer)-.555*take-.408*rise(age,5.437,5.874);
  const flight=mix(2.071+.343*sky,catchHeight,intercept);
  const y=mix(flight,1.212,draw)+.087*Math.sin(Math.PI*offer)+.081*take+.583*fold;
  const z=mix(.119+.148*sky,.176,offer)-.107*fold;
  const stage=age<0||age>=stop?'ready':age<REPLY_AFTER?'gust':age<1.731?(high?'again':'cue'):
    age<catchAt?'air':age<3.761?(high?'caught':'late'):age<exchange?'reach':'home';
  return {x,y,z,stage,offer,depart,catchAt,high,fold,
    free:depart-returning,sky:range(age,.29,1,1.8,catchAt),shot:age>=catchAt&&age<catchAt+.215};
}
function walk(p,s,age){
  const foot=sign=>{
    const lead=sign===s;
    const inStep=rise(age,lead?3.019:3.437,lead?3.474:3.946);
    const outStep=rise(age,lead?4.747:4.282,lead?5.157:4.76);
    const accent=Math.sin(Math.PI*(inStep-outStep));
    return [sign*.136,.081*accent+(s<0?.0044:.001),
      (lead?.063:-.061)+stretch*(inStep-outStep),-.187*accent];
  };
  const gait=range(age,3.092,3.971,4.337,5.111);
  const low=s<0?.063:.052;
  return {pelvis:[0,p.body.hipHeight-low-.024*Math.sin(Math.PI*2*gait)**2,gait*stretch],
    feet:[foot(-1),foot(1)]};
}

function stopHat(p,s,t,age,gaze,m,grasp,wind){
  const guest=s>0;
  const pause=range(age,3.268,3.991,4.371,5.063);
  const catchIt=range(age,m.catchAt-.369,m.catchAt,exchange,4.501);
  const rescue=!m.high&&guest?range(age,2.16,2.887,2.993,3.624):0;
  const thanks=range(age,4.44,4.724,4.911,5.353);
  const heads=range(age,.27,1.213,1.909,m.catchAt);
  const hold=guest?catchIt:range(age,3.457,4.061,6.205,6.721);
  const miss=guest?0:range(age,.063,.691,1.037,1.809);
  const wave=guest?range(age,5.051,5.393,5.959,6.559):0;
  const exchangeZ=stretch*pause;
  const c=Math.cos(p.yaw),u=Math.sin(p.yaw);
  const x=grasp.x-p.x,z=grasp.z-p.z;
  const elbow=[s*(.258+.04*heads),.887+.653*miss+.722*wave,.136+.193*miss+.098*pause];
  const reach=[mix(elbow[0],x*c-z*u,hold),mix(elbow[1],grasp.y,hold),
    mix(elbow[2]+exchangeZ,x*u+z*c,hold),0,
    mix(-.791+1.53*wave,.061,hold),mix(.363,.99,hold),-s*.697*hold];
  const free=[-s*(.276+.119*wind),.885+.284*wind,.155+.048*wind+exchangeZ,.077*s,-.719,.32];
  const walking=walk(p,s,age);
  walking.pelvis[1]-=.142*rescue;
  p.pose(t,{right:guest?free:reach,left:guest?reach:free,
    tilt:.031+.227*rescue+.045*pause+.083*thanks-.071*heads,
    turn:s*(.165*wind-.176*hold),lean:s*.063*wind,
    nod:-.37*heads+.083*thanks+.162*rescue+.11*pause,
    gaze:s*(.176+.337*wave-.112*wind)+.143*gaze,walk:walking});
}

function show(root,site,[owner,friend]){
  const prop=properties(root,'Fulton Street • a nor’easter');
  const cap=prop(millinery);
  const shadow=shade(root,-side,0,.18,.104);
  const feet=[owner,friend].map(p=>p.feet.map(()=>shade(root,p.x,p.z,.166,.079)));
  const leaves=[];
  for(let i=0;i<9;i++)leaves.push(prop(b=>{
    const col=[0xda7728,0xd54728,0xfcbd32][i%3];
    for(const s of [-1,1])b.box(.012*s,0,0,.025,.003,.079,col,.127,.083,[-.023,.216*s,s*.32]);
    b.tube(0,.005,-.042,0,0,.058,.002,0x7d5122,0,0,4);
  }));
  const target=new Vector3(),anchor=new Vector3(),facing=new Quaternion();
  let last=-1;
  return ({t,age,encore,gaze,sound})=>{
    const m=gust(age,encore),wind=range(age,.02,.512,1.667,2.692);
    // The hat moves clear of the hair before it rolls into the gust.
    const place=()=>{
      cap.position.set(m.x,m.y,m.z);
      cap.rotation.set(-.048+.26*m.sky*Math.cos(age*5.1),yaw+.774*m.sky*age,
        -.296*m.depart*(1-rise(age,1,1.973))+.24*m.sky*Math.sin(7*age),'ZXY');
    };
    place();
    function pose(p,s){
      // Grip the near edge from either side of the brim.
      if(s<0){
        const angle=rise(age,5.182,5.667)*1.606;
        target.set(-.167*Math.cos(angle),-.014,.102+.077*m.fold).add(cap.position);
      }else target.set(.157,-.014,.098).add(cap.position);
      stopHat(p,s,t,age,gaze,m,target,wind);
    }
    pose(owner,-1);
    idleHead(owner,anchor,facing);
    if(m.free<1){
      cap.position.lerp(anchor,1-m.free);
      cap.quaternion.slerp(facing,1-m.free);
      if(age>5.694&&age<6.73)pose(owner,-1);
    }
    pose(friend,1);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const p=i?friend:owner,foot=p.feet[j],dot=feet[i][j];
      dot.position.x=foot.x+(i?-1:1)*.044;dot.position.z=foot.z+.019;
      dot.visible=foot.y<p.body.ankles[j]+.056;
    }
    shadow.position.x=cap.position.x;shadow.position.z=cap.position.z;
    shadow.visible=m.free>.18;
    for(let i=0;i<leaves.length;i++){
      const leaf=leaves[i],phase=rise(age,.073*i,.073*i+1.623+i*.031);
      leaf.visible=phase>0&&phase<1;
      if(!leaf.visible)continue;
      leaf.position.set(-2.143+4.318*phase,.032+(i%4+.26)*.328*Math.sin(Math.PI*phase),
        .552+.068*Math.sin(i+phase*4)-.093*(i%3));
      leaf.rotation.set(i+phase*13,i*2+phase*4,phase*22);
      leaf.scale.setScalar(Math.min(1,phase*8,8-8*phase));
    }
    for(const [mark,kind,level] of [[.102,'gust',1],[m.catchAt,'fabric',.83],[exchange,'fabric',.52],
      [3.465,'sole',.34],[3.94,'sole',.37],[4.76,'sole',.38],[5.155,'sole',.37],[6.2,'fabric',.68]])
      if(last<mark&&age>=mark)sound(kind,level);
    last=age;
    return m;
  };
}

export const wind={
  duration:stop,width:4.18,height:2.822,centre:1.302,show,
  roles:[['suit',1.819,-side,depth,yaw,6,.396,{grip:.211}],
    ['coat',1.745,side,depth,-yaw,1,.39,{grip:.191}]],
  space:[[0,.05,.59,2.32]]
};
