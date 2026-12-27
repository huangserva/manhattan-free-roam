import {P,PI,turn,pair,ease,lift} from './kit.js';
const {sin,cos}=Math;

// Silk spirals leave the cart in successive waves. These are light, non-solid
// effects, while the serving cart, stove and kettle have physical bodies.
export function curls(k,x,y,z,strength=1){
  for(let i=0;i<5;i++){
    k.joint((at,t,a,r,b)=>{
      const elapsed=a-.42-i*.14;
      const f=(Math.max(0,elapsed)*.55)%1;
      const envelope=lift(elapsed,0,.27,4.13);
      const size=sin(f*PI)*envelope;
      at(x+.42*strength*sin(i*2.4+f),y+f*1.817*strength,z+cos(i)*.173,
         0,i+t*.937,.21*sin(i+t),size*strength);
    });
    let u=0,w=0;
    for(let j=1;j<10;j++){
      const a=j*.682,X=.112*sin(a),Z=.087-.087*cos(a);
      k.rod(u,.072*(j-1),w,X,.072*j,Z,.039,j<6?P.white:P.sky,.392,.08,5,.94);
      u=X;w=Z;
    }
  }
}

export function steam(k,v){
  const {box,rod,coin,hoop,ball,solid,joint,bind}=k;
  const paint=[P.red,P.green,P.ruby][v];
  solid(1.743,1.087,.928);
  for(const h of pair)for(const x of pair){
    coin(x*.568,.242,h*.393,.243,.112,P.ink);
    coin(x*.568,.242,h*.454,.157,.037,P.bronze,.187);
    coin(x*.568,.242,h*.482,.061,.023,P.lemon,.401);
  }
  box(0,.709,0,1.691,.637,.805,paint,.244);
  for(const h of pair){
    box(0,.741,h*.416,1.401,.353,.048,P.ink);
    for(let i=-2;i<=2;i++)box(i*.241,.743,h*.444,.167,.215,.013,i%2?P.gold:P.cream,.59);
  }
  box(0,1.051,0,1.861,.153,.985,P.iron);
  if(v===0){
    solid(1.251,1.064,.935,1.094);
    for(let i=0;i<4;i++){
      rod(0,1.121+i*.115,0,0,1.224+i*.115,0,.474,P.bronze,.254,.148,20);
      rod(0,1.206+i*.115,0,0,1.237+i*.115,0,.483,P.gold,.318,.212,20);
    }
    for(let i=0;i<7;i++)ball(.28*cos(i*.898),1.59,.28*sin(i*.898),.117,.102,.117,P.cream,.374);
    // Attach the hinge to the rim. The lid lifts around its pin.
    for(const h of pair)rod(.145*h,1.518,-.41,.145*h,1.691,-.455,.044,P.iron,.17);
    rod(-.248,1.681,-.455,.248,1.681,-.455,.062,P.bronze,.29);
    joint((at,t,a,r,b)=>at(0,1.681,-.455,-1.20*lift(a,.09,.858,4.1)));
    rod(0,0,.458,0,.125,.458,.51,P.gold,.33,.23,20,.887);
    rod(0,.121,.458,0,.209,.458,.119,P.wood,.19);
    for(let i=-2;i<=2;i++)box(.125*i,-.008,.458,.045,.031,.866-Math.abs(i)*.108,P.bronze,.29);
    curls(k,0,1.592,.15);
  }else if(v===1){
    solid(1.486,.894,.893,1.114);
    box(0,1.517,-.316,1.476,.749,.274,P.ink);
    for(const h of pair)box(h*.66,1.519,0,.148,.766,.724,P.iron);
    box(0,1.928,0,1.567,.164,.835,P.iron);
    box(0,1.928,.427,.882,.045,.031,P.orange,.74);
    for(const h of pair)box(h*.511,1.188,.146,.093,.081,.641,P.gold,.18);
    solid(1.121,.33,.503,1.222,0,.634);
    joint((at,t,a,r,b)=>at(0,1.277,.524*lift(a,.079,.831,4.219)));
    box(0,0,0,1.102,.109,.728,P.bronze,.28);
    for(let i=-1;i<=1;i++){
      ball(i*.337,.178,0,.15,.12,.319,P.gold,.32);
      for(let j=-1;j<=1;j++)box(i*.337,.288,.148*j,.164,.026,.044,P.cream,.421,.13,.21);
    }
    curls(k,0,1.439,.49,.79);
  }else{
    solid(1.608,1.339,.578,1.114);
    rod(.357,1.105,0,.357,1.494,0,.212,P.cream,.34,.21,15,1.119);
    rod(.357,1.488,0,.357,1.512,0,.226,P.wood,.17,.27,15);
    rod(-.42,1.103,-.213,-.42,2.357,-.213,.067,P.iron,.113);
    // A vertical slide carries the axle of the tilting chocolate pot.
    joint((at,t,a,r,b)=>at(-.394,1.472+.588*lift(a,.15,.98,2.34),0));
    rod(0,0,-.267,0,0,.277,.068,P.gold,.31);
    bind(0);
    hoop(.59,1.326,0,.122,.038,P.cream,.383,.13,9,-PI/2,PI/2);
    joint((at,t,a,r,b)=>{
      const f=lift(a,.15,.98,2.34);
      at(-.394,1.472+.588*f,0,0,0,-.984*f);
    });
    rod(0,-.351,0,0,.33,0,.295,P.teal,.281,.38,14,.785);
    rod(0,.336,0,0,.388,0,.229,P.gold,.31,.51,14);
    rod(.156,-.109,0,.529,.28,0,.117,P.teal,.267,.438,12,.69);
    hoop(-.25,.065,0,.171,.049,P.iron,.121,.26,9,PI/2,PI*1.5);
    joint((at,t,a,r,b)=>at(.154,1.509,0,0,0,0,1,lift(a,1.09,.079,1.364),1));
    rod(0,0,0,0,.286,0,.034,P.wood,.188);
    curls(k,.408,1.52,.015,.718);
  }
}

export function kite(k,v){
  const {post,solid,rod,box,coin,tri,joint}=k;
  if(v===0){
    post(1.589);
    coin(0,1.475,0,.365,.321,P.iron);
    joint((at,t,a,r,b)=>at(0,1.47,.2,0,0,turn*3*ease(a/4.647)));
    for(let i=0;i<5;i++)coin(.213*cos(i*turn/5),.213*sin(i*turn/5),0,.088,.105,P.gold,.459);
    const fly=(t,a,b)=>{
      const u=lift(a,.055,1.432,3.612);
      const x=.413*sin(t*2.18)+.599*u*sin(t*3.5);
      return [x,1.123+2.668*u+.116*sin(t*3)+.24*b];
    };
    joint((at,t,a,r,b)=>{
      const [x,y]=fly(t,a,b);
      at(0,1.468,0,0,0,-Math.atan2(x,y),1,Math.hypot(x,y),1);
    });
    rod(0,0,0,0,1,0,.019,P.cream,.538);
    joint((at,t,a,r,b)=>{
      const [x,y]=fly(t,a,b);
      at(x,1.468+y,0,.112*cos(t),.38*sin(t),.25*x+turn*ease((a-1.58)/1.484));
    });
    for(const h of pair){
      tri([0,.711,0],[h*.651,.128,.134],[0,.127,-.06],h<0?P.gold:P.red,.48);
      tri([0,-.891,0],[h*.651,.128,.134],[0,.127,-.06],h>0?P.gold:P.red,.416);
    }
    rod(0,.73,0,0,-1.589,0,.018,P.cream,.41);
    for(let i=0;i<3;i++)for(const h of pair){
      const y=-1.029-i*.244;
      tri([0,y,0],[h*.135,y+.074,.071],[h*.118,y-.077,0],i%2?P.red:P.teal,.552);
    }
  }else if(v===1){
    post(3.179);
    solid(2.204,1,.672,2.227);
    rod(-1.183,3.068,0,1.183,3.068,0,.033,P.bronze,.248);
    for(let i=-2;i<=2;i++){
      joint((at,t,a,r,b)=>{
        const f=lift(a,.202*(i+2),.471,3.715);
        at(i*.461,3.069,0,(.53+.181*sin(t*4+i))*(2*f-1),.27*sin(i+t),0);
      });
      tri([-.214,0,0],[.214,0,0],[.077,-.779,.202*sin(i)],i%2?P.red:P.teal,.55);
      rod(-.193,0,0,.193,0,0,.041,P.lemon,.288);
    }
  }else{
    post(3.469);
    const arm=joint((at,t,a,r,b)=>at(0,3.338,0,0,1.2*sin(t*.667)*(1-r),0));
    rod(0,0,0,-.55,0,0,.03,P.bronze,.3);
    let prev=arm;
    for(let i=0;i<6;i++){
      prev=joint((at,t,a,r,b)=>{
        const f=lift(a,0,.947,3.468);
        const bend=i===0?-.953*(1-f)+.093*sin(t*4)*f:-.089*(1-f)+.102*sin(t*4-i)*f;
        at(i===0?-.55:.293,0,0,0,0,bend);
      },prev);
      rod(0,0,0,.329,0,0,.309-.029*i,i%2?P.cream:P.red,.475,.098,14,.91);
    }
  }
}
