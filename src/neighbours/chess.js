import {properties,shade,smooth,gold,white,ink,hoop} from './props.js';

// The two players analyse a miniature, and put the pieces back in
// their original squares after the reply. White sits at negative X.
// A1 is the dark square at the far left from the rider's point of view.
const file=.053,top=.753,slab=.714,offset=.596;
const xOf=s=>(Number(s[1])-4.5)*file,zOf=s=>(s.charCodeAt(0)-100.5)*file;
const grain=0x7c472c,brass=0xbc884d,lacquer=0x263039,linen=0xf5d7a0;
const clockZ=-.302,keyX=.075,tickY=slab+.165;
const blend=(a,b,k)=>a+(b-a)*k;
const heights={p:.05,n:.066,b:.077,r:.057,q:.089,k:.104};
const turns={
  pawn:['g2','g4','p'],queen:['d8','h4','q'],knight:['g8','f6','n']
};

function piece(b,kind,x,z,s){
  const h=heights[kind],r=kind==='p'?.015:.019,c=s>0?lacquer:linen;
  const ring=(y,a,v,d,col=c,n=10)=>b.tube(x,top+y*h,z,x,top+v*h,z,r*a,col,.013,.28,n,d/a);
  ring(0,1,.104,1);
  ring(.104,1,.236,.711);ring(.236,.655,.593,.406);
  if(kind==='n'){
    const neck=x+s*.005;
    b.tube(x,top+.013,z,neck,top+.051,z,.012,c,0,.24,8,.82);
    b.tube(neck,top+.051,z,x-s*.017,top+.042,z,.011,c,0,.24,8,.63);
    for(const i of [-1,1])b.box(neck,top+.058,z+i*.005,.006,.016,.004,c,0,.19);
  }else if(kind==='r'){
    ring(.54,.63,.71,.913);ring(.71,.91,.864,.91);
    for(const i of [-1,1])for(const j of [-1,1])
      b.box(x+i*.009,top+.916*h,z+j*.009,.009,.165*h,.009,c);
  }else if(kind==='k'){
    ring(.585,.86,.641,.86);
    ring(.641,.57,.792,.734);
    b.box(x,top+.89*h,z,.006,h*.22,.006,c);
    b.box(x,top+.933*h,z,.022,.006,.006,c);
  }else{
    ring(.552,.777,.621,.777);
    if(kind==='q'){
      ring(.621,.4,.88,.867);ring(.874,.86,.917,.862,brass);
      b.orb(x,top+.945*h,z,.005,.005,.005,c);
    }else b.orb(x,top+h*.807,z,r*.702,h*.193,r*.702,c,.013,.24,10);
  }
}

function furniture(b){
  // The chair cantilevers are separate from the four table legs.
  b.box(0,slab-.028,0,.682,.056,.798,0x356251,0,.13);
  b.box(0,slab-.062,0,.654,.024,.769,0x193a33,0,.15);
  for(const s of [-1,1]){
    const x=s*offset,pan=s<0?.409:.394;
    for(const i of [-1,1]){
      b.tube(s*.288,0,i*.342,s*.288,slab-.071,i*.342,.022,lacquer,0,.3);
      b.tube(x-s*.161,.042,i*.199,x+s*.113,pan-.01,i*.199,.017,lacquer,0,.29);
      b.tube(x+s*.191,.042,i*.199,x-s*.157,pan-.01,i*.199,.018,lacquer,0,.29);
      b.tube(x-s*.033,.243,i*.198,x+s*.151,.243,i*.198,.014,lacquer,0,.28);
      b.tube(x+s*.143,.243,i*.198,x+s*.282,.899,i*.198,.015,lacquer,0,.29);
      for(const j of [-1,1])
        b.tube(x+s*(j*.184+.014),0,i*.198,x+s*(j*.174+.012),.067,i*.198,.021,ink);
    }
    for(let j=-2;j<=2;j++)b.box(x+j*.075,pan,0,.065,.029,.452,grain);
    for(let j=0;j<3;j++)b.box(x+s*(.24+j*.012),.729+j*.071,0,.032,.062,.422,grain,0,0,[0,0,-s*.209]);
    b.tube(x-s*.161,.052,-.201,x-s*.161,.052,.201,.013,lacquer,0,.3);
  }
  b.box(0,top-.021,0,.467,.035,.467,grain,0,.11);
  b.box(0,top-.007,0,.443,.009,.443,brass,0,.3);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    b.box((i-3.5)*file,top-.002, (j-3.5)*file,file,.004,file,(i+j)%2?0xf2d8a1:0x534030,.013,.058);
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const z=(i-3.5)*file,back='rnbqkbnr'[i];
      if(!(s===1&&(i===3||i===6)))piece(b,back,s*3.5*file,z,s);
      if(s===-1&&i===6)continue;
      const row=s===-1&&i===5?1.5:s===1&&i===4?.5:2.5;
      piece(b,'p',s*row*file,z,s);
    }
  }
  // Red two-dial chess clock. A depressed button starts the other dial.
  b.box(0,slab+.067,clockZ,.293,.134,.096,0x9d3222,0,.091);
  b.box(0,slab+.008,clockZ,.309,.016,.108,lacquer);
  for(const s of [-1,1]){
    const x=keyX*s,y=slab+.069,z=clockZ+.048;
    b.tube(x,y,z,x,y,z+.004,.056,white,.128,0,22);
    hoop(b,x,y,z+.004,.057,.004,brass);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      b.tube(x+.049*Math.cos(a),y+.049*Math.sin(a),z+.005,
        x+.043*Math.cos(a),y+.043*Math.sin(a),z+.005,.0017,ink);
    }
    b.tube(x,y,z+.005,x-.022,y+.021,z+.005,.0025,ink);
    b.tube(x,y,z+.005,x+s*.013,y+.037,z+.005,.0017,ink);
  }
}

const first=.423,done=1.001,black=2.55,finish=3.182;
const signal=2.069,returnB=4.836,returnW=5.741;
const reset=.512,margin=.38,consider=1.032;
const scoreTime=age=>age-Math.min(consider,Math.max(0,age-1.69));
const tiltAt=(x,a,b)=>(smooth((x-a+margin)/margin)*(1-smooth((x-b)/margin)));
function action(a,start,stop,back){
  const f=smooth((a-start)/(stop-start));
  const rewind=smooth((a-back)/reset);
  return {f:f-rewind,arc:Math.sin(Math.PI*(f+rewind)),
    reach:Math.max(tiltAt(a,start,stop),tiltAt(a,back,back+reset))};
}
function travel(id,{f,arc,reach}){
  const [a,b,kind]=turns[id];
  const x=blend(xOf(a),xOf(b),f),z=blend(zOf(a),zOf(b),f);
  return {id,x,z,file:3.5+z/file,rank:3.5+x/file,
    y:top+.124*Math.abs(arc),reach,h:heights[kind],square:f>.999?b:f<.001?a:null};
}
export function position(elapsed,encore){
  const age=scoreTime(elapsed);
  // 1.f3 e5 2.g4. Left to his own devices, Black develops a knight.
  // The second ring points out a free diagonal all the way to h4.
  const move=encore?'queen':'knight';
  const stage=age<0||age>6.81?'ready':age<done?'open':age<signal?(encore?'again':'cue'):
    age<finish?'think':age<4.55?(encore?'mate':'miss'):'reset';
  return {stage,shot:age>3.43&&age<3.81,
    pawn:travel('pawn',action(age,first,done,returnW)),
    reply:travel(move,action(age,black,finish,returnB)),
    white:smooth((age-1.17)/.065)*(1-smooth((age-3.234)/.083)),
    black:smooth((age-3.402)/.055)*(1-smooth((age-6.255)/.18))};
}

function think(p,s,t,m,age,gaze){
  const side=s>0?'black':'white',piece=s>0?m.reply:m.pawn;
  const tap=tiltAt(age,s>0?3.413:1.179,s>0?3.481:1.241);
  const reach=piece.reach;
  const lost=m.reply.id==='queen'&&s<0?tiltAt(age,3.93,4.46):0;
  const heard=s>0?tiltAt(age,1.446,1.735):0;
  const rest=[s*(.332-.18*lost),(s<0?.787:.784)+.454*lost,.354-.099*lost],
    h=piece.y+piece.h+(s>0?.047:.052);
  const hand=(u,goal)=>{
    const high=.133*Math.sin(u*Math.PI);
    return [blend(rest[0],goal[0],u),blend(rest[1],goal[1],u)+high,
      blend(rest[2],goal[2],u),blend(-s*.086,0,u),
      blend(.37+.48*lost,-1,u),blend(1-.993*lost,.178,u),-s*(.347*u+.213*lost)];
  };
  const move=hand(reach,[s*piece.z,h,offset-s*piece.x-(s<0?.012:.003)]);
  // Idle hands brace on the felt. Lift above the rim of the clock,
  // and only depress the brass plunger once the palm is over it.
  const other=[s*blend(-.326,clockZ-.027,tap),blend(s<0?.767:.786,tickY-.014*m[side]+(s>0?.084:.074),tap)+
    .116*Math.sin(tap*Math.PI),blend(.306,offset-keyX-.005,tap),s*.181*(1-tap),
    .267-1.267*tap,1-.9*tap,s*.322*tap];
  const sole=s<0?.0011:0;
  const feet=[[-.168,sole,.306,0],[.154,sole,.301,0]];
  p.pose(t,{
    right:s<0?move:other,left:s<0?other:move,
    walk:{pelvis:[0,.553,.004],feet},turn:s*(-.162*reach+.098*tap),
    tilt:.151+.424*reach+.155*tap+.136*lost-.117*heard,
    lean:.049*s*tap-.115*s*lost,nod:.303-.268*reach+.237*lost-.461*heard,
    gaze:s*(.11-.928*heard-.247*tap)+.12*gaze
  });
}

function show(root,site,[white,black]){
  const prop=properties(root,'Washington Square • a chess lesson');
  prop(furniture);
  const parts={},marks={},clock=[];
  for(const [key,[a,,kind]] of Object.entries(turns)){
    const x=xOf(a),z=zOf(a);
    parts[key]=prop(b=>piece(b,kind,0,0,key==='pawn'?-1:1));
    parts[key].position.set(x,0,z);
    const dot=shade(root,x,z,.026,.026);dot.position.y=top+.001;
    marks[key]=dot;
  }
  for(const s of [-1,1]){
    const press=prop(b=>{
      const x=s*keyX;
      b.tube(x,slab+.114,clockZ,x,tickY-.004,clockZ,.007,ink);
      b.tube(x,tickY-.007,clockZ,x,tickY,clockZ,.029,gold,.079,.32,14);
    });
    clock.push(press);
    shade(root,s*offset,0,.321,.418);
  }
  shade(root,0,0,.669,.421);
  let last=-1;
  return ({t,age:elapsed,encore,gaze,sound})=>{
    const m=position(elapsed,encore),age=scoreTime(elapsed);
    think(white,-1,t,m,age,gaze);think(black,1,t,m,age,gaze);
    for(const p of [m.pawn,m.reply]){
      parts[p.id].position.set(p.x,p.y-top,p.z);
      marks[p.id].position.set(p.x,top+.001,p.z);
      marks[p.id].visible=p.y<top+.04;
    }
    clock[0].position.y=-.014*m.white;
    clock[1].position.y=-.014*m.black;
    for(const event of [done,finish,returnB+reset,returnW+reset])
      if(last<event&&age>=event)sound('piece',event===finish&&encore?.97:.68);
    for(const event of [1.201,3.443])
      if(last<event&&age>=event)sound('clock',.85);
    last=age;
    return m;
  };
}

export const chess={
  duration:6.81+consider,width:2.81,centre:.843,height:1.656,show,
  roles:[['suit',1.832,-offset,0,Math.PI/2,3,.419,{grip:.345}],
    ['elder',1.798,offset,0,-Math.PI/2,6,.419,{grip:.288}]],
  space:[[0,.223,.279,.79],[0,-.223,.279,.89]]
};
