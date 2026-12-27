import {arc,leather} from './court.js';
import {properties,shade,smooth,white,ink} from './props.js';
import {REPLY_AFTER} from '../cycle/bell.js';

const along=1.878,bodyYaw=Math.PI/2-.16;
const stint=1.313,drop=.264,contact=.12,bounceEnd=.703,highEnd=.851;
const mix=(a,b,t)=>a+(b-a)*t;
const reach=.46,chest=1.223,ordinary=1.048;
const readyZ=.312,upZ=.278;
const arcHeight=s=>s>0?1.963:1.94;
const xAt=(s,d)=>s*(along-Math.sin(bodyYaw)*d);
const zAt=d=>-0.047+Math.cos(bodyYaw)*d;

// The same basketball covers a shorter distance in a chest pass
// than on the lob. Keep lateral velocity continuous across a single
// impact; the normal component loses speed against the pavement.
export function playbook(t,age,encore){
  const turn=Math.floor(t/stint),local=t-turn*stint;
  const cue=age<0?Infinity:Math.ceil((t-age+.183)/stint);
  const plays=turn-cue;
  const toss=plays===0||!!(encore&&plays===1);
  const start=turn%2?1:-1,end=-start;
  const air=toss?highEnd:bounceEnd;
  const ballEnd=toss?arcHeight(end):ordinary;
  const finish=toss?upZ:readyZ;
  const hand=smooth((local-air)/(stint-air));
  const transfer=local<air;
  const f=Math.min(1,local/air);
  const pull=Math.sin(Math.PI*hand);
  // Clear the hood when bringing the lob back past the forehead.
  const grip=mix(finish,reach,hand)+(toss?.046:-.032)*pull;
  const height=mix(ballEnd,chest,hand)-.193*pull;
  const x=transfer?mix(xAt(start,reach),xAt(end,finish),f):xAt(end,grip);
  const z=transfer?mix(zAt(reach),zAt(finish),f):zAt(grip);
  const y=!transfer?height:toss?arc(chest,ballEnd,f,air):
    local<drop?arc(chest,contact,local/drop,drop):
      arc(contact,ordinary,(local-drop)/(air-drop),air-drop);
  const cueTime=t-cue*stint;
  const stage=age<0||age>4.38?'ready':cueTime<0||age<REPLY_AFTER?'aim':
    cueTime<highEnd?(encore?'again':'cue'):encore?'return':'land';
  return {x,y,z,turn,local,plays,start,end,toss,air,grip,height,stage,
    shot:toss&&local>=highEnd-.012&&local<highEnd+.15&&plays===0};
}

function pose(p,m,t,gaze,s){
  const receive=m.end===s;
  const dt=m.local-m.air;
  const flight=receive&&m.toss?Math.max(0,1-(dt/.199)**2):0;
  const reachUp=receive&&m.toss?smooth((dt+.37)/.36)*(1-smooth(dt/.347)):0;
  const prepare=receive?smooth((dt+.283)/.252):1-smooth(m.local/.286);
  const take=receive&&dt>=0;
  const elbow=.228+.04*Math.cos(t*3);
  const y=take?m.height:receive?mix(1.099,ordinary,prepare)+(arcHeight(s)-ordinary)*reachUp:
    mix(1.087,chest,prepare);
  const depth=take?m.grip:mix(elbow,receive?mix(readyZ,upZ,reachUp):reach,prepare);
  const wind=receive&&m.toss?.074*(1-smooth(Math.abs(dt+.208)/.156)):
    receive&&s>0?.035*smooth((dt+.188)/.255)*(1-smooth((dt-.27)/.217)):0;
  const span=s<0?.166:.153;
  const release=receive?-dt:m.local;
  // Spread on the way in. On release, move the fingertips clear of
  // the upward lob before the ball has travelled one radius.
  const follow=take?0:.041*smooth(release/.011)*(1-smooth((release-.074)/.151));
  const side=(take?span:.224-(.224-span)*prepare)+follow;
  const hand=i=>[i*side,y,depth-.029,i*.13,0,1,-i*1.482];
  const hover=4.905*.199**2*flight;
  p.pose(t,{right:hand(-1),left:hand(1),turn:.026*s,
    gaze:receive?.052*gaze:.177*gaze,tilt:.073+.094*wind+.061*(1-reachUp),
    nod:-.38*reachUp-.154*(m.y-1.2),lean:s*.022,
    walk:{pelvis:[0,p.body.hipHeight-.043+hover-wind,.033],
      feet:[[-.156,hover+.024*flight,.048,.17*flight],[.147,hover+.057*flight,-.081,.19*flight]]}});
}

function show(root,site,[a,b]){
  const prop=properties(root,'Avenue A • catch');
  const ball=prop(leather),spot=shade(root,0,0,.202,.152);
  const shadows=[a,b].map(p=>shade(root,p.x,p.z,.413,.31));
  prop(b=>{
    const x=along-.828,z=-.552;
    b.orb(x,.167,z,.26,.163,.131,0x3b5892,0,.04,12);
    b.box(x,.055,z,.49,.106,.245,ink);
    for(const i of [-1,1]){
      b.tube(x+i*.122,.058,z+.116,x+i*.122,.286,z+.076,.019,white);
      b.tube(x+i*.122,.286,z+.076,x,.376,z+.076,.013,ink);
    }
  });
  shade(root,along-.828,-.552,.39,.23);
  let last;
  return ({t,age,encore,gaze,sound})=>{
    const m=playbook(t,age,encore);
    pose(a,m,t,gaze,-1);pose(b,m,t,gaze,1);
    ball.position.set(m.x,m.y,m.z);
    const squash=(1-smooth((m.y-.12)/.104))*.117;
    ball.position.y-=.119*squash;
    ball.scale.set(1+squash*.54,1-squash,1+squash*.54);
    ball.rotation.set(.83*t,1.67*t,4.78*t);
    spot.position.x=m.x;spot.position.z=m.z;
    const soft=.147+.066*m.y;
    spot.scale.set(soft,soft*.82,1);
    shadows.forEach((v,i)=>{
      const lift=(i?b:a).feet[0].y;
      v.scale.set(.33+lift*.426,.22+lift*.37,1);
    });
    if(last&&last.turn===m.turn){
      if(!m.toss&&last.local<drop&&m.local>=drop)sound('ball',.96);
      if(last.local<m.air&&m.local>=m.air)sound('leather',m.toss?.91:.52);
      if(m.toss&&last.local<highEnd+.199&&m.local>=highEnd+.199)sound('landing',.96);
    }
    last=m;
    return m;
  };
}
export const passing={
  duration:4.38,width:4.97,centre:1.31,height:2.79,show,
  roles:[['hoodie',1.792,-along,-.047,bodyYaw,7,.384,{grip:.186}],
    ['jogger',1.795,along,-.047,-bodyYaw,1,.384,{grip:.186,track:true}]],
  space:[[0,0,.685,2],[-.887,0,.462,2],[.887,0,.462,2],[along-.828,-.552,.259,.36]]
};
