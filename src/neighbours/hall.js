import {Group} from 'three';
import {loose,hoop} from './props.js';

// The visible wall cut still has a 9 mm lip. The original outside
// panel hangs only 1 mm above the landing. Shorten just its lower edge
// before the hinge takes its copy. Restore on close or failed entry.
// Some renderers reclaim uploaded positions. Keep their own opening
// path intact if a CPU copy is unavailable.
export function fitDoor(entry,open){
  const p=entry.slot?.mesh?.geometry?.attributes?.position;
  const first=entry.reveal+4,floor=entry.n*.171;
  if(!p?.array||!Number.isInteger(first)||first+4>p.count)return open();
  const bottom=[];
  for(let i=first;i<first+4;i++){
    const y=p.getY(i);
    if(Math.abs(y-floor-.001)<.0002)bottom.push([i,y]);
  }
  if(bottom.length!==2)return open();
  function adjust(raised){
    if(!p.array)return;
    for(const [i,y] of bottom)p.setY(i,raised?floor+.016:y);
    p.addUpdateRange(first*3,12);p.needsUpdate=true;
  }
  let seam;
  try{
    adjust(true);
    seam=open();
  }finally{if(!seam)adjust(false);}
  if(!seam)return;
  return {trimmed:true,turn:seam.turn,close(){
    if(!seam)return;
    try{seam.close();}finally{adjust(false);seam=null;}
  }};
}

// Recess the runner and its brass stripes flush into the wood. The last
// strip ends at the wall (z = 0), where the stone landing starts.
function fittedFloor(b,D,w,oak,brass,trimmed){
  const red=0x7e2724;
  const slab=(x1,x2,z1,z2,color,light)=>
    b.box((x1+x2)*.5,-.022,(z1+z2)*.5,x2-x1,.044,z2-z1,color,light);
  slab(-1.105,1.105,-D,-2.363,oak,.397);
  slab(-1.105,1.105,-.107,0,oak,.397);
  slab(-.355,.355,-2.363,-.107,red,.523);
  for(const sign of [-1,1]){
    const side=(a,c,tint,light)=>slab(sign>0?a:-c,sign>0?c:-a,-2.363,-.107,tint,light);
    side(.355,.379,0xdfb07c,.43);
    side(.379,.382,red,.523);
    side(.382,.413,oak,.397);
    side(.413,.425,brass,.33);
    side(.425,1.105,oak,.397);
  }
  // A narrow sill stays between the last indoor and first outdoor
  // footsteps. The normal swinging panel clears its top by 5 mm.
  const height=trimmed?.011:.0005;
  b.box(0,height*.5,.03,w-.054,height,.082,brass,.335,.1);
}

// Private entrance. A small room lit from the rear allows a real walk
// through the threshold without opening the building to the player.
export function hallway(parent,entry,trimmed=false){
  const {n,w}=entry,y=n*.171;
  const root=new Group();
  parent.add(root);root.position.y=y;
  const oak=0x74492e,brass=0xc29158,cream=0xf5dda9;
  const family=(entry.seed>>>4)%3;
  const paper=[0xd39c63,0xdfba92,0xcaa785][family];
  const green=[0x495c54,0x403d42,0x28494d][family];
  const W=w/2,H=2.346,D=2.58;
  loose(root,'Early light • front hall',b=>{
    fittedFloor(b,D,w,oak,brass,trimmed);
    b.box(0,H,-D/2,2.21,.08,D,cream,.413);
    b.box(0,H/2,-D,2.19,H,.067,paper,.665);
    b.box(0,.983,-D+.079,2.05,.071,.104,oak,.49);
    for(let j=-8;j<=8;j++){
      b.box(j*.119,.467,-D+.047,.115,.931,.049,j%2?0x8d5c33:0x744022,.48);
      b.box(j*.119,1.676,-D+.041,.013,1.279,.009,0xb57143,.41);
    }
    for(const q of [-1,1]){
      b.box(q*1.09,H/2,-D/2,.059,H,D,paper,.48);
      b.box(q*(1.083+W)*.5,H/2,-.053,1.12-W,H,.063,oak,.315);
      b.box(q*(W+.001),1.089,-.061,.044,2.175,.261,0x462819,.3);
      b.box(q*1.053,.436,-D/2,.047,.872,D,green,.59);
      b.box(q*1.011,.87,-D/2,.085,.047,D,oak,.35);
      b.box(q*1.005,.064,-D/2,.068,.113,D,oak,.31);
      b.box(q*1.021,2.262,-D/2,.083,.104,D,cream,.369);
      b.box(q*.997,2.302,-D/2,.079,.051,D,cream,.501);
      for(let i=0;i<7;i++){
        const j=-.23-.347*i;
        b.box(q*1.022,.46,j,.019,.693,.304,oak,.274);
        b.box(q*1.013,.46,j,.009,.647,.266,green,.421);
        b.box(q*1.007,.46,j,.008,.568,.218,green,.311);
      }
    }
    // The inward-swinging leaf sweeps the left wall. Recess the right
    // wall cabinet and keep the full centre of the passage clear.
    b.box(1.016,.441,-1.48,.21,.85,1.07,0x4d2822,.317);
    b.box(.968,.889,-1.48,.292,.056,1.104,oak,.47);
    b.box(.958,.916,-1.48,.296,.013,1.116,0x9e7149,.38);
    for(const z of [-1.729,-1.231]){
      b.box(.912,.444,z,.048,.748,.452,oak,.394);
      b.box(.884,.444,z,.012,.673,.39,0x633526,.38);
      b.tube(.883,.676,z,.831,.676,z,.019,brass,.512,.49);
    }
    for(let i=0;i<4;i++){
      const h=[.238,.204,.225,.182][i];
      b.box(.953,.923+h/2,-1.919+.064*i,.171,h,.062,[0x4f5845,0x833627,0xcb884c,0x304d5d][i],.341);
      b.box(.866,.965,-1.919+.064*i,.009,.017,.055,brass,.42);
    }
    // Opaline lamp with weighted brass foot and tapered linen shade.
    const z=-1.157;
    b.tube(.958,.921,z,.958,.951,z,.106,0x553222,.24,.23,16,.102);
    b.tube(.958,.953,z,.958,1.238,z,.017,brass,.409,.46);
    b.tube(.958,.956,z,.958,1.074,z,.046,brass,.374,.39,16,.022);
    b.tube(.958,1.15,z,.958,1.323,z,.121,0xffcb86,1.59,0,24,.079);
    b.tube(.958,1.139,z,.958,1.151,z,.122,brass,.808,.27,24,.122);
    // Frame and a small linocut seen when riding past at a shallow angle.
    const frame=-1.633;
    b.box(1.036,1.586,frame,.074,.854,.792,0x492c20,.293);
    b.box(.995,1.586,frame,.017,.795,.736,brass,.324,.257);
    b.box(.984,1.586,frame,.012,.761,.701,cream,.591);
    b.box(.978,1.586,frame,.012,.641,.593,[0x7e6b4c,0x546c75,0x6c7671][family],.44);
    b.tube(.961,1.682,frame+.082,.974,1.682,frame+.082,.124,0xffc065,.716,0,24);
    for(let i=-4;i<=4;i++){
      const h=.129+.056*Math.cos(i*1.92+family)+.073*Math.sin(i*.57-family);
      b.box(.956,1.271+h*.5,frame+i*.064,.015,h,.064,0x203639,.316);
    }
    b.box(0,2.198,-.064,2.166,.07,.282,oak,.24);
    // A framed sunrise in the hall, mouldings, pendant and brass chain.
    b.box(0,1.579,-2.45,1.034,.875,.055,0x442617,.37);
    b.box(0,1.579,-2.412,.964,.797,.026,brass,.41);
    b.box(0,1.579,-2.393,.906,.753,.027,cream,.63);
    b.box(0,1.579,-2.371,.814,.642,.022,0x577178,.49);
    b.tube(.158,1.679,-2.352,.158,1.679,-2.339,.133,0xffca72,.89,0,24);
    for(let i=-6;i<=6;i++){
      const h=.167+.085*Math.sin(i*2.944)+.079*Math.cos(i*.69);
      b.box(i*.06,1.258+h*.5,-2.328,.059,h,.017,0x283c40,.33);
    }
    b.tube(-.517,2.336,-1.528,-.517,2.063,-1.528,.009,brass,.53,.36);
    b.tube(-.517,2.025,-1.528,-.517,2.118,-1.528,.115,0x533120,.441,.23,16,.027);
    b.tube(-.517,1.864,-1.528,-.517,2.025,-1.528,.107,0xffcd80,2.36,0,16,.108);
    b.tube(-.517,1.838,-1.528,-.517,1.864,-1.528,.084,brass,.64,.19,16,.113);
  });
  const leaf=new Group();root.add(leaf);
  leaf.position.set(-W,0,.088);
  loose(leaf,'Inside panel • thumb latch',b=>{
    b.box(W,1.1175,-.035,w-.006,2.201,.061,entry.paint,.296);
    for(const x of [W*.51,W*1.49]){
      b.box(x,1.515,-.076,W*.83,1.17,.034,entry.paint,.6);
      b.box(x,.482,-.076,W*.83,.67,.034,entry.paint,.6);
    }
    b.box(w-.093,1.02,-.128,.06,.21,.096,brass,.42,.34);
    hoop(b,w-.122,1.047,-.188,.041,.009,brass,10);
  });
  return {root,leaf};
}
