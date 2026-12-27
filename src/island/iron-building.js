// Rusticated limestone base, a turning stack of sashes, twin columns
// high above 23rd Street and the projecting roof. An interpretation for
// the game; the grid, carving, shop and its occupants are fictional.
import { Kit,signAtlas } from './icons-kit.js';
import { edge,move,wedge } from './iron-plan.js';
import { ironMaterial,panel } from './iron-surface.js';
import { cutGlass } from './iron-clock.js';

const clay=0xd2bda3,ash=0xb9a996,brown=0x87725c,cream=0xe8d6be,
  grit=0xc5b39a,ivory=0xf1e4cb,bronze=0x493934,oak=0x2c231f,brass=0xd9ab6e;
const path=([x,z],y)=>[x,y,z];
const line=(k,[x,z],n,fn)=>k.at(x,z,Math.atan2(n[0],n[1]),fn);
const wall=(k,A,B,y,h,c,lum=0,kind=0)=>k.panel([path(A,y),path(B,y),path(B,y+h),path(A,y+h)],c,lum,kind);
const walk=(s,d,u)=>move(move(s.a,s.u,u),s.n,d);
const course=(k,s,d,u,w,y,h,c,kind=0)=>wall(k,walk(s,d,u),walk(s,d,u+w),y,h,c,0,kind);

function profile(k,outline,rings){
  let lower;
  for(const [y,d,c,lum=0,metal=0] of rings){
    const upper=outline(d).map(p=>path(p,y));
    if(lower)for(let j=0;j<upper.length;j++){
      const next=(j+1)%upper.length;
      k.panel([lower[j],lower[next],upper[next],upper[j]],c,lum,metal);
    }
    lower=upper;
  }
}

function arch(k,x,y,z,r,rise,thickness,c,steps=15){
  for(let j=0;j<steps;j++){
    const part=(t,b)=>[x+Math.cos(Math.PI*t/steps)*(r+b),y+Math.sin(Math.PI*t/steps)*(rise+b),z];
    k.panel([part(j,0),part(j+.98,0),part(j+.98,thickness),part(j,thickness)],j%2?c:cream);
  }
  k.box(x,y+rise+thickness*.47,z+.055,thickness*1.54,thickness*1.86,.133,ivory);
}

// Real rebates: each side of the opening has an inside face, even for
// a rider looking almost parallel to a long wall. The bevel remains
// visible in the distance. Tiny scrolls and hardware only draw nearby.
function sash(k,s,x,y,w,h,d,id,store=false,arc=false){
  const reveal=store?.315:.19;
  const get=(t,v)=>walk(s,d+v,x+t*w/2);
  const a=get(-1,0),b=get(1,0),u=get(-1,-reveal),v=get(1,-reveal);
  panel(k,u,v,y,h,store?bronze:oak,id,false,store);
  wall(k,a,u,y,h,ash);wall(k,v,b,y,h,brown);
  k.panel([path(a,y),path(b,y),path(v,y),path(u,y)],cream);
  k.panel([path(u,y+h),path(v,y+h),path(b,y+h),path(a,y+h)],brown);
  if(arc)line(k,walk(s,d+.023,x),s.n,()=>{
    const height=store?.69:.47;
    const top=y+h-height;
    for(let j=0;j<10;j++){
      const corner=(t,high)=>[Math.cos(Math.PI*t*.1)*w*.5,high?y+h:top+height*Math.sin(Math.PI*t*.1),-.01];
      k.panel([corner(j,0),corner(j+1,0),corner(j+1,1),corner(j,1)],clay);
    }
    arch(k,0,top,0,w*.5,height,store?.178:.215,clay);
  });
}

const stack=(k,outline,y,w)=>profile(k,outline,[
  [y-.21,-.239],[y-.19,.096,brown],[y-.11,.147,ash],
  [y-.04,.147,cream],[y+.021,w,grit],[y+.124,w,ivory],[y+.178,-.238,ash],
]);

function longFace(k,s,side){
  const count=[14,8,16][side],width=(s.w-.94)/count;
  const start=.47;
  // Between the tall piers, alternate between paired arches and narrow
  // storefronts capped with lintels. Leave the corners with heavier stone.
  for(let i=0;i<count;i+=2){
    const u=start+i*width,mid=u+width,gap=width*2-.818;
    const seed=side*465+i;
    const arched=i%4===2||side===1;
    const xl=mid-gap/2;
    course(k,s,0,xl,gap,0,.36,bronze);
    sash(k,s,mid,.36,gap,4.85,0,seed,true,arched);
    line(k,walk(s,0,mid),s.n,()=>{
      k.box(0,.27,.011,gap,.105,.083,brown);
      k.box(0,5.56,.079,gap,.29,.185,ash);
      k.close(()=>{
        // At riding height the two long runs no longer read as a set
        // of identical doors. The broad awning shades a pair of bays.
        if((i/2+side)%3===1){
          const cloth=[0x235040,0x154056,0x62272b][(i+side)%3];
          const w=gap*.484;
          k.panel([[-w,3.46,-.016],[w,3.46,-.016],[w,2.88,1.061],[-w,2.88,1.061]],cloth,.067);
          k.box(0,2.776,1.071,w*2,.225,.037,cloth,.06);
          k.box(0,2.681,1.094,w*2,.021,.035,brass,.21);
          for(const sign of [-1,1]){
            k.panel([[sign*w,2.88,-.035],[sign*w,2.88,1.05],[sign*w,3.46,-.035]],cloth);
            k.pipe([sign*w,2.88,1.08],[sign*w,2.31,-.07],.021,bronze);
          }
        }
        for(const sign of [-1,1]){
          k.box(sign*(gap/4+.24),.321,-.037,gap/2-.6,.375,.108,bronze);
          k.box(sign*(gap/4+.24),.35,.026,gap/2-.81,.217,.021,0x66503a);
          k.box(sign*(gap/4+.24),.35,.041,gap/2-.894,.125,.016,bronze);
        }
        k.box(0,.48,-.262,gap,.118,.067,bronze);
        for(const sign of [-1,1]){
          k.box(sign*.52,1.55,-.234,.056,2.34,.148,brass,.09,.44);
          k.box(sign*.43,1.29,-.129,.03,.54,.053,brass,.12,.55);
        }
        k.box(0,2.72,-.211,1.12,.089,.19,bronze);
        k.box(0,3.72,-.228,gap,.115,.148,brass,.09,.31);
        k.box(0,3.131,-.201,gap-.16,.638,.16,0x322924);
        const name=[
          'FIFTH   •   BOOKS','THE PRESS','PALOMAR','GALLERY  •  23','HENRY & SONS','IN FOLIO','WEST  22',
          'BOOKBINDER','LOBBY   •   22','STUDIO A','TWENTY  SECOND',
          'LETTERPRESS','RADIO  ROW','BRIGHTON','THE  HOUR','BROADWAY','CYCLE WORKS','WATCHMAKER','FULLER'
        ];
        k.label(0,3.124,-.114,gap-.32,.483,name[[0,7,11][side]+i/2],'#ffe2a2','#322924','bold 68px Georgia');
        for(let j=0;j<6;j++)k.box((j-2.5)*gap/6,3.581,-.199,.045,.057,.05,0xffdf9e,1.17);
      });
    });
    if(!arched)course(k,s,.013,xl,gap,4.98,.45,grit,4);
    course(k,s,.003,xl,gap,5.21,.85,grit);
    for(let j=0;j<3;j++){
      const centre=xl+gap*(j+.5)/3,w=gap/3;
      sash(k,s,centre,6.1,w-.139,2.65,.021,seed+32+j*24);
      course(k,s,.03,centre-w*.5,.139,6.06,2.72,clay);
    }
    course(k,s,0,xl,gap,8.75,.68,clay,4);
    for(let j=0;j<2;j++){
      const centre=xl+gap*(j+.5)/2;
      sash(k,s,centre,9.48,gap*.5-.32,2.61,.042,seed+104+j);
      course(k,s,.03,centre-gap*.25+.062,.117,9.47,2.63,clay);
    }
    course(k,s,0,xl,gap,12.09,1.96,clay,4);
    k.close(()=>{
      for(let j=0;j<6;j++)panel(k,walk(s,.031,xl+j*gap/6),walk(s,.031,xl+(j+1)*gap/6),12.42,.615,cream,seed+j,true);
    });
  }
  for(let i=0;i<=count;i+=2){
    const x=i===0?.427:i===count?s.w-.427:start+i*width;
    line(k,walk(s,.021,x),s.n,()=>{
      k.box(0,6.85,-.075,i===0||i===count?.863:.81,13.7,.222,grit,0,4);
      for(const [y,w,h,d,c] of [[.36,.921,.72,.216,brown],[.792,.947,.145,.281,cream],[4.06,.9,.17,.273,ash],
        [5.7,1.02,.215,.324,cream],[5.95,1.17,.255,.364,clay],[9.03,1.06,.293,.31,ash],[12.316,.914,.342,.227,ivory]])
        k.box(0,y,0,w,h,d,c);
      k.close(()=>{
        for(let j=0;j<8;j++)k.box(0,1.026+j*.389,.045,.811,.355,.111,j%2?clay:grit);
        k.box(0,2.437,.111,.374,1.466,.081,bronze);
        k.box(0,2.447,.168,.238,1.189,.068,0xffca78,.49,.21);
        for(const y of [1.94,2.96])k.box(0,y,.221,.342,.037,.099,bronze);
      });
    });
  }
  // The shaft rises for fourteen courses. There is one recessed opening
  // per bay. Double windows make a deeper loggia in the attic.
  for(let j=0;j<14;j++){
    const base=13.71+j*3.82,head=j===13;
    const opening=width*(j<2?.563:.602),sill=base+.37,ht=2.74;
    course(k,s,-.018,0,s.w,base, .37,clay);
    course(k,s,-.018,0,s.w,sill+ht,.71,clay);
    const pier=width-opening;
    course(k,s,.022,0,start+pier*.5,sill,ht,grit,4);
    course(k,s,.022,s.w-start-pier*.5,start+pier*.5,sill,ht,grit,4);
    for(let i=0;i<count;i++){
      const x=start+width*(i+.5),seed=side*465+144+17*j+i;
      const archHead=head||j===0;
      sash(k,s,x,sill,opening,ht,.015,seed,false,archHead);
      if(i)course(k,s,.023,x-width+opening*.5,pier,sill,ht,(i%4===2?grit:clay),4);
      k.close(()=>{
        if(!head&&j!==0)k.box(...path(walk(s,.044,x),sill-.036),opening+.205,.115,.165,cream,0,0,s.angle);
        if(j===0||head||i===1||i===count-2)
          panel(k,walk(s,.014,x-.44),walk(s,.014,x+.44),sill+ht+.035,.622,ivory,seed,true);
      });
    }
  }
  for(let i=0;i<count;i+=2){
    const x=start+width*(i+1),w=width*2;
    course(k,s,.06,x-w*.5,w,67.19,1.8,clay,4);
    sash(k,s,x,68.96,w-.89,2.23,.096,side*465+391+i,true);
    course(k,s,.03,x-w*.5,w,71.19,1.03,grit);
    sash(k,s,x,72.11,w-1.16,6.77,.047,side*465+392+i,true,true);
    course(k,s,.053,x-w*.5,w,78.88,1.13,clay,4);
    sash(k,s,x,80.01,w-1.39,1.99,.087,side*465+415+i,true);
    line(k,walk(s,.025,x),s.n,()=>{
      k.box(0,75.17,-.019,.141,5.87,.242,bronze);
      k.box(0,75.44,.08,w-.82,.391,.354,cream);
      k.box(0,81.04,.015,.18,2.11,.183,ash);
      for(const j of [-1,1])k.box(w*j*.25,82.824,.37,.468,.76,.95,clay);
    });
  }
  for(let i=0;i<=count;i+=2){
    const x=i===0?.39:i===count?s.w-.39:start+i*width;
    line(k,walk(s,.05,x),s.n,()=>{
      k.box(0,74.83,-.09,.97,14.93,.347,grit,0,4);
      for(const y of [68.55,71.48,75.31,78.18,79.43,82.08])
        k.box(0,y,.101,1.27,.33,.44,cream);
      k.box(0,82.904,.51,.458,.768,1.21,clay);
      k.close(()=>{
        for(let j=0;j<6;j++)panel(k,walk(s,.137,x-.401),walk(s,.137,x+.401),72.06+j*1.021,.785,cream,j,true);
      });
    });
  }
}

// Use chords rather than overlapping square corner blocks. Three
// windows continue round the prow. A separate profile turns the sills,
// frieze, bead courses and the undersides of both projecting cornices.
function turn(k,plan){
  const {prow:{cap,radius},dir,corner}=plan;
  const at=(t,d=0)=>corner(radius+d,t);
  const delta=2*cap/3;
  for(let j=0;j<3;j++){
    const t=delta*(1-j),a=t+delta*.318,b=t-delta*.318;
    const s=edge(at(a),at(b));
    for(let i=-2;i<15;i++){
      const y=i===-2?6.11:i===-1?9.45:i===14?68.96:14.08+i*3.82;
      const ht=i===14?2.23:i<0?2.59:2.74;
      const seed=1190+(2+i)*3+j;
      sash(k,s,s.w/2,y,s.w,ht,.007,seed,false,i===0||i===13);
      for(const side of [-1,1]){
        const from=side<0?b:t+delta*.5,to=side<0?t-delta*.5:a;
        const left=at(from,.095),right=at(to,.095);
        wall(k,left,right,y-.455,ht+.56,clay,0,4);
        k.close(()=>{
          for(let q=0;q<6;q++)panel(k,at(from,.101),at(to,.101),y+q*ht/6,ht/6,ivory,seed+q,true);
        });
      }
      for(let r=0;r<7;r++){
        const u=t+delta*(.5-r/7),v=u-delta/7;
        wall(k,at(u,.063),at(v,.063),y+ht,i===-2?.665:i===-1?1.42:.959,clay,0,4);
        k.close(()=>panel(k,at(u,.072),at(v,.072),y+ht+.071,.401,cream,seed+r,true));
      }
    }
    sash(k,s,s.w*.5,71.87,s.w,7.232,.048,1317+j);
    sash(k,s,s.w*.5,79.78,s.w,2.27,.052,1324+j);
  }
  for(const t of [-1.27,-.417,.417,1.27]){
    const [x,z]=at(t,.126);
    k.round(x,71.77,z,.314,7.33,cream,.06,0,14,.841);
    for(let j=0;j<9;j++){
      const r=.371-j*.005;
      k.round(x,71.894+.804*j,z,r,.159,clay,0,0,14);
      k.round(x,72.037+.804*j,z,r+.02,.059,ivory,0,0,14);
    }
    k.round(x,78.47,z,.3,.55,cream,0,0,15,1.79);
    k.round(x,79.82,z,.316,2.18,grit,0,0,12);
  }
  for(let i=0;i<10;i++){
    const t=cap*(1-(2*i+1)/10);
    line(k,at(t,.69),dir(t),()=>{
      k.box(0,82.86,0,.266,.689,1.019,grit);
      k.box(0,83.115,.035,.36,.178,1.21,ivory);
    });
  }
}
function rooftop(k,plan){
  const {shell,prow:{centre:origin,normal}}=plan;
  // Dark equipment penthouse set back on the wider end of the roof.
  k.panel(shell(.03).map(p=>path(p,83.92)),0x666668);
  line(k,move(origin,normal,-31.84),normal,()=>{
    k.box(0,85.235,0,11.8,3.021,9.65,0xa4998c,0,4);
    k.box(0,86.853,0,12.11,.218,9.94,0xd0c5b3);
    k.box(0,86.956,0,11.736,.084,9.59,0x84796b);
    for(const s of [-1,1])for(let i=0;i<5;i++)
      k.box(s*5.92,85.22,3.61-i*1.74,.13,1.772,1.107,0x48515b,.013,.16);
    for(let i=0;i<4;i++){
      k.box(i*2.56-3.84,85.22,4.91,1.98,1.938,.16,bronze);
      k.box(i*2.56-3.84,85.22,4.97,1.78,1.746,.128,0x455767,.14,.15);
    }
  });
}

export function buildFlatiron(footprint){
  const plan=wedge(footprint);
  if(!plan)return null;
  const {shell,booth}=plan;
  const atlas=signAtlas();
  const k=new Kit({id:'flatiron',x:0,z:0,angle:0,n:'The wedge at 23rd'},null,ironMaterial(),atlas);
  // Recess the core behind both glazing and the jambs. Upper protection
  // for the sleigh is built from the ledges, not an axis-aligned box.
  profile(k,shell,[[0,-.412],[6.07,-.412,brown],[6.07,-.368,brown],[82.11,-.368,brown]]);
  for(const [i,s] of plan.sides.entries())longFace(k,s,i);
  turn(k,plan);
  for(const y of [5.92,9.144,12.33,13.69,17.48,24.976,55.84,67.03,68.843,71.66,75.42,79.43,82.17])
    stack(k,shell,y,y<8?.441:y>68?.384:.215);
  for(let j=0;j<13;j++){
    const y=17.26+j*3.82;
    if(j===2||j===10||j===0)continue;
    stack(k,d=>plan.arc(plan.prow.radius+d).concat([plan.prow.centre]),y,.104);
  }
  profile(k,shell,[
    [12.767,-.32],[12.876,.276,brown],[12.987,.279,cream],[13.02,.41,grit],[13.134,.418,ivory],
    [13.253,.267,grit],[13.41,.245,clay],[13.478,.29,cream],[13.518,-.336,ash]]);
  profile(k,shell,[
    [81.997,-.37],[82.166,.18,brown],[82.416,.396,cream],[82.995,.393,clay],
    [83.14,1.218,grit],[83.239,1.44,brown],[83.345,1.45,cream],[83.422,1.29,clay],
    [83.564,1.348,grit],[83.618,1.522,ivory],[83.749,1.539,cream],[83.966,.22,ash],
    [84.43,.22,grit],[84.46,.279,cream],[84.666,.279,ivory],[84.666,-.195,grit],[83.92,-.19,ash]]);
  rooftop(k,plan);
  const clock=cutGlass(k,plan,profile);
  const {root,near}=k.build();
  const main=root.getObjectByName('Structure');
  main.name='flatiron';
  main.geometry.computeBoundingBox();
  main.userData.portraitBounds=main.geometry.boundingBox.clone();
  const glass=clock.add(root,near);
  const centre=plan.prow.centre;
  function update(eye,dt){
    const d=(eye.x-centre[0])**2+(eye.z-centre[1])**2+Math.max(0,eye.y-87)**2;
    root.visible=d<3050**2;
    near.visible=d<265**2;
    glass(d<113**2,dt);
  }
  return {root,update,strike:glass.trigger,shape:main.geometry,foot:shell(.074).flat(),
    display:{p:booth.display(.076).flat(),h:6.12},plan};
}
