import {Group} from 'three';
import {loose,hoop} from './props.js';

// Private entrance. A small room lit from the rear allows a real walk
// through the threshold without opening the building to the player.
export function hallway(parent,entry){
  const {n,w}=entry,y=n*.171;
  const root=new Group();
  parent.add(root);root.position.y=y;
  const oak=0x74492e,brass=0xc29158,cream=0xf5dda9,paper=0xc99060,green=0x3b5c50;
  const W=w/2,H=2.346,D=2.58;
  loose(root,'Early light • front hall',b=>{
    b.box(0,-.018,-D/2,2.21,.045,D+.19,oak,.397);
    b.box(0,.011,.047,w-.033,.016,.257,brass,.335,.1);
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
      b.box(q*.419,.012,-D/2,.012,.006,D-.17,brass,.33);
      b.box(q*.367,.014,-1.235,.024,.009,2.22,0xdfb07c,.43);
      b.box(q*1.053,.436,-D/2,.047,.872,D,green,.59);
      b.box(q*1.011,.87,-D/2,.085,.047,D,oak,.35);
    }
    b.box(0,2.198,-.064,2.166,.07,.282,oak,.24);
    b.box(0,.009,-1.235,.764,.005,2.256,0x7e2724,.523);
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
    b.box(W,1.11,-.035,w-.006,2.216,.061,entry.paint,.296);
    for(const x of [W*.51,W*1.49]){
      b.box(x,1.515,-.076,W*.83,1.17,.034,entry.paint,.6);
      b.box(x,.482,-.076,W*.83,.67,.034,entry.paint,.6);
    }
    b.box(w-.093,1.02,-.128,.06,.21,.096,brass,.42,.34);
    hoop(b,w-.122,1.047,-.188,.041,.009,brass,10);
  });
  return {root,leaf};
}
