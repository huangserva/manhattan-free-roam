import {arc} from './court.js';
import {ink,white,gold,red,properties,shade,smooth,tau} from './props.js';
import {REPLY_AFTER} from '../cycle/bell.js';

const along=1.667,facing=1.368,z0=-.081;
export const flight=.992;
const flights=[1.334,1.136,.749,.749];
const radius=.032,seat=.414;
const mix=(a,b,r)=>a+(b-a)*r;
const heel=.449;
// Align the rubber foot with the instep on both rigs. Changing legs
// changes the height of the ankle but never redirects a mid-air toss.
function toe(sign){
  const y=sign<0?.5034:.48,d=heel+.088;
  return {x:sign*(along-d*Math.sin(facing)),z:z0+d*Math.cos(facing),y};
}

export function rally(t,age,encore){
  // Trade a high lob and its return for two faster passes. The four
  // flights add up to four ordinary beats, including on a repeat bell.
  const start=age<0?Infinity:Math.ceil((t-age+.182)/flight);
  const since=t-start*flight;
  let turn=Math.floor(t/flight),local=t-turn*flight,air=flight;
  if(since>=0&&since<4*flight){
    turn=start;local=since;
    for(const d of flights){
      air=d;
      if(local<d)break;
      local-=d;turn++;
    }
  }
  const s=turn%2?1:-1,play=turn-start,f=local/air;
  const from=toe(s),to=toe(-s);
  const x=mix(from.x,to.x,f),y=arc(from.y,to.y,f,air),z=mix(from.z,to.z,f);
  const stage=age<0||age>=5.61?'ready':since<0||age<REPLY_AFTER?'watch':
    since<.939?(encore?'again':'cue'):since<1.334?'air':encore?'switch':'carry';
  return {x,y,z,s,turn,local,air,play,f,stage,flip:!!encore,
    shot:play===0&&Math.abs(f-.5)<.078};
}

function strike(p,t,m,gaze,s){
  const active=s===m.s;
  const dt=active?m.local:m.local-m.air;
  const other=m.flip&&(active?m.play===1:m.play===0);
  const leg=other?-s:s;
  const lift=smooth((dt+.297)/.393)*(1-smooth((dt-.092)/.339));
  const reach=smooth((dt+.216)/.216)*(1-smooth((dt-.062)/.319));
  const rock=smooth((dt+.418)/.35)*(1-smooth((dt-.132)/.381));
  const stretch=other?.194:.063;
  const foot=i=>{
    const x=i*.156,z=i*.026;
    if(i!==leg)return [x,0,z];
    return [x*(1-reach),lift*(seat+stretch*smooth(dt/.136))-(other&&s<0?.0135:0)*reach,
      mix(z,heel,reach),-.16*reach+.188*Math.sin(Math.PI*lift)];
  };
  const hand=i=>[i*(.293+.286*rock),.939+.221*rock+(i===leg?.036:-.048),
    .193+(i===leg?-.272:.113)*rock,i*.413,-.667,.26];
  p.pose(t,{right:hand(-1),left:hand(1),
    turn:leg*rock*(other?.331:.141),tilt:.088-.157*lift,lean:-leg*.13*rock,
    gaze:gaze*.1+s*.124,nod:Math.min(.61,(1.344-m.y)*.437)+.12*rock,
    walk:{pelvis:[-.087*leg*rock,p.body.hipHeight-.037-.016*rock,.021*lift],
      feet:[foot(-1),foot(1)]}});
  return {lift,leg,dt};
}

function feather(b,angle,tint,index){
  const cx=Math.sin(angle),sz=Math.cos(angle);
  const n=index%2,h=n?.182:.22;
  // Flexible rachis and two tapered vanes, staggered so the four
  // feather colours can still be read edge-on.
  b.tube(0,.044,0,cx*.063,.049+h,sz*.063,.0039,white,.14,.07,6,.35);
  for(let i=0;i<8;i++){
    const f=(i+.5)/8,d=.018+.046*f;
    const w=.029*Math.pow(Math.sin(Math.PI*(f*.974+.018)),.643);
    const y=.076+f*(h-.022);
    b.box(d*cx,y,d*sz,w*1.89,h*.135,.0043,i===5?white:tint,.246,.097,[.291,angle,0]);
  }
}
function shuttle(b){
  for(let j=0;j<4;j++)b.tube(0,j*.009,0,0,j*.009+.009,0,radius,j%2?white:red,.08,.071,20);
  b.tube(0,.036,0,0,.061,0,.024,gold,.074,.116,12,.657);
  [0xff3213,0xffc329,0x009c82,0xfb245b].forEach((c,j)=>feather(b,j*tau/4,c,j));
}

function show(root,site,[a,b]){
  const prop=properties(root,'Mulberry Street • shuttlecock');
  const bird=prop(shuttle),spot=shade(root,0,0,.067,.054);
  const shoes=[a,b].map(p=>p.feet.map(()=>shade(root,p.x,p.z,.173,.08)));
  prop(q=>{
    const x=-along-.271,z=-.413;
    q.tube(x,0,z,x,.252,z,.063,0x164852,0,.267,16);
    q.tube(x,.245,z,x,.296,z,.067,gold,.091,.39,16);
    q.tube(x+.172,0,z,x+.172,.136,z,.041,red,.238,.11,14);
    q.tube(x+.172,.136,z,x+.172,.141,z,.041,white,.01,.23,14);
    q.box(x,.012,z-.179,.483,.024,.206,0xbf3425);
    for(const i of [-1,1])q.box(x+i*.185,.028,z-.179,.009,.008,.207,white);
  });
  shade(root,-along-.247,-.474,.422,.267);
  let last;
  return ({t,age,encore,gaze,sound})=>{
    const m=rally(t,age,encore);
    const left=strike(a,t,m,gaze,-1),right=strike(b,t,m,gaze,1);
    bird.position.set(m.x,m.y,m.z);
    const wing=Math.sin(Math.PI*m.f);
    bird.rotation.set(.208*Math.sin(t*17)*wing,7.274*t+.32*Math.sin(t*4.579),
      -m.s*.86*wing*(1-m.f),'ZXY');
    spot.position.x=m.x;spot.position.z=m.z;
    const d=.054+.041*m.y;spot.scale.set(d,d*.873,1);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const p=i?b:a,foot=p.feet[j],shadow=shoes[i][j];
      const y=foot.y-p.body.ankles[j];
      shadow.position.set(foot.x+(i?-1:1)*.054,.027,foot.z+.015);
      shadow.visible=y<.176;
    }
    if(last!==undefined&&last!==m.turn)sound('shuttle',m.play===1&&encore?1:.765);
    last=m.turn;
    return {...m,left,right};
  };
}

export const kick={
  duration:5.61,width:4.491,height:3.066,centre:1.403,show,
  roles:[['elder',1.736,-along,z0,facing,5,.378,{grip:.364}],
    ['hoodie',1.783,along,z0,-facing,2,.382,{grip:.28}]],
  space:[[0,0,.572,2.25],[-.801,0,.492,1.57],[.801,0,.492,1.57],
    [-along-.259,-.477,.248,.297]]
};
