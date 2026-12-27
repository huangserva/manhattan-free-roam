// The outdoor pieces are made from cut paper, wire, sheet metal and hinges.
// Each function draws one mesh in pieces, in metres, with +Z towards the road.
import {P,PI,turn,pair,ease,lift} from './kit.js';
const {sin,cos}=Math;

export function paper(k,v){
  const {box,rod,coin,tri,joint,plinth,solid}=k;
  const paint=[P.red,P.blue,P.green][v];
  plinth(paint,1.29,1.04,.79);
  for(const m of pair){
    box(0,.855,m*.362,.715,.585,.028,P.ink);
    box(0,.86,m*.38,.631,.484,.014,P.cream);
    box(0,1.02,m*.389,.565,.082,.012,paint,.25);
    box(-.169,.833,m*.39,.226,.201,.012,P.iron);
    for(let i=0;i<4;i++)box(.128,.90-.052*i,m*.39,.298,.023,.012,P.ink);
    box(0,.68,m*.39,.56,.023,.012,paint);
    box(m*.51,.88,0,.08,.62,.67,paint);
    coin(m*.438,1.27,.374,.044,.078,P.gold,.35);
  }
  box(0,1.30,0,.95,.017,.64,P.ink);
  for(let i=0;i<3;i++)box(0,1.31+i*.014,.02,.63,.013,.39,i===1?P.tin:P.white,0,0,.07*i);
  solid(1.07,.80,.82,1.29);
  joint((at,t,a,r)=>at(0,1.33,-.355,r*-1.35));
  box(0,0,.36,1.08,.084,.79,paint,.08);
  box(0,.053,.36,.88,.033,.54,P.cream);
  box(0,.07,.36,.71,.024,.09,P.ruby);
  rod(-.27,0,.77,.27,0,.77,.035,P.gold,.25);

  // Single fold, then two independent wings per paper sculpture.
  // In Perry Street the first-person rider is low behind two rows of cars.
  // The flock clears the parked vans, catches the street and travels along it.
  const bias=-.623,cs=cos(bias),sn=sin(bias);
  for(let i=0;i<5;i++){
    const s=i%2?-1:1,col=[P.cream,P.teal,P.lemon,P.pink,P.white][i];
    const parent=joint((at,t,a,r,b)=>{
      const u=(a-.39-i*.29)/3.5,p=Math.max(0,Math.min(1,u));
      if(v===0){
        const up=ease(p*5.48);
        const along=24*p+1.25*up*sin(i*3+p*4);
        const across=5.43*ease(p*2.58)+2.09*up*sin(i*3.98+p*2.83);
        const height=1.434+up*(1.283+.294*sin(i*2.924+p*4.17)+.154*i);
        const size=1.47*ease(u*7)*ease((1-u)*3.89)*(1+.17*b);
        at(cs*along-sn*across,height,sn*along+cs*across,.17*cos(p*5+i),
           .76+1.156*ease(p*2.378)+.292*sin(t+i),.301*sin(p*9+i),size);
        return;
      }
      const up=ease(p*1.96),glide=p*(1.63-.63*p);
      const x=s*(1+i*.114)*glide+sin(i+p*4)*glide*1.03;
      const y=1.41+(2.24+.24*i)*up+.46*sin(p*PI)+.21*up*sin(p*9+i);
      const z=(v===1?1.65:4.98)*glide*(.8+i*.047);
      const size=ease(u*6)*ease((1-u)*4)*(1+.17*b);
      at(x,y,z,v===2?p*4:-.42+.52*p,s*(.14+.54*p),v===2?p*9:.33*sin(i+p*8),size);
    });
    if(v===2){
      box(0,.08,0,.59,.042,.59,P.ink);
      rod(0,-.1,0,0,.09,0,.159,P.iron,.10,.4,9);
      rod(0,.13,0,.26,.108,.26,.016,P.gold,.5);
      rod(.26,.108,.26,.32,-.19,.31,.016,P.gold,.51);
      rod(.32,-.19,.31,.334,-.35,.326,.028,P.lemon,.46,.31,8,1.8);
      continue;
    }
    tri([0,-.17,-.13],[-.06,.02,-.29],[0,0,.43],col,.35);
    tri([0,-.17,-.13],[.06,.02,-.29],[0,0,.43],P.tin,.35);
    if(v===0){
      tri([0,0,-.18],[0,.16,-.57],[0,-.09,-.33],P.gold,.28);
      tri([0,0,.11],[0,.27,.39],[0,-.06,.28],P.cream,.34);
      tri([0,.27,.39],[0,.17,.56],[0,.17,.3],P.orange,.52);
    }
    for(const h of pair){
      joint((at,t,a,r,b)=>{
        const u=a-.39-i*.29;
        at(0,0,0,0,0,h*(v===0 ? .34+.74*sin(u*10.8+i)+.37*b : .18+.13*sin(t*3+i)));
      },parent);
      tri([0,0,.40],[0,0,-.28],[h*.64,.025,v===0?-.43:-.31],col,.52);
      tri([h*.64,.025,v===0?-.43:-.31],[h*.45,0,-.27],[h*.52,.055,-.17],v?P.red:P.blue,.42);
      if(v===0){
        rod(.092*h,.019,-.096,.356*h,.034,-.262,.012,P.ink,.036,.14,5);
        rod(.122*h,.019,-.191,.327*h,.036,-.304,.013,P.ruby,.056,.14,5);
      }
    }
  }
}

export function wind(k,v){
  const {box,rod,tri,coin,joint,bind,plinth,solid}=k;
  plinth([P.green,P.iron,P.blue][v],.86);
  if(v===1){
    solid(2.18,2.51,.53,.86);
    box(0,.902,0,2.16,.128,.321,P.iron);
    for(const x of pair)box(x*1.03,2,0,.083,2.29,.15,P.iron);
    for(let j=0;j<3;j++){
      const y=1.33+j*.763;
      rod(-1.08,y,0,1.08,y,0,.045,P.gold);
      for(let i=0;i<5;i++){
        joint((at,t,a,r,b)=>at((i-2)*.39,y,0,.13*sin(2*t+i)+turn*(2*ease((a-j*.31-i*.104)/2.87)+b*.26)));
        box(0,0,0,.338,.64,.035,[P.teal,P.gold,P.tin][(i+j)%3],.22,.91);
        box(0,.12,.02,.30,.34,.017,P.cream,.42,.77);
      }
      bind(0);
    }
    return;
  }
  for(let i=0;i<3;i++){
    const x=[0,-.708,.716][i],y=[3.16,2.1,1.92][i],z=i*.125-.12;
    const r=[.754,.554,.52][i],c=[P.red,P.teal,P.gold][i];
    rod(x*.46,.84,z,x, y,z,.051,P.iron,.09);
    rod(x,y,z-.085,x,y,z+.225,.085,P.gold,.22,.76);
    solid(.24,y-.85,.33,.85,x*.71,z);
    solid(r*2,r*2,.45,y-r,x,z+.12);
    joint((at,t,a,r,b)=>{
      const spin=ease((a-.35*i)/4.8)*(3+i);
      at(x,y,z+.14,0,0,i*.8+.24*t+turn*(spin+b*.19));
    });
    if(v===2){
      tri([-.16,0,.025],[.16,0,.025],[0,r,.052],P.gold,.35,.8);
      tri([-.16,0,0],[.16,0,0],[0,-r,-.049],P.iron,.05,.78);
      rod(-r*.77,0,0,r*.77,0,0,.038,P.bronze,.1);
      coin(-r*.77,0,0,.093,.069,P.lemon,.35);
    }else for(let j=0;j<5;j++){
      const a=j*turn/5,pt=(b,q,w)=>[cos(a+b)*q*r,sin(a+b)*q*r,w];
      tri([0,0,0],pt(0,1,-.073),pt(.79,.833,.085),c,.45,.20);
      tri([0,0,.02],pt(.79,.833,.085),pt(.52,.46,.145),P.cream,.48);
      tri(pt(.079,.93,-.027),pt(.79,.833,.085),pt(.624,.791,.119),P.lemon,.36);
    }
    coin(0,0,.08,r*.183,.17,P.iron,.05);
    coin(0,0,.18,r*.129,.075,P.lemon,.55);
    bind(0);
  }
  if(v===0)for(let i=0;i<12;i++){
    // Strips of ribbon blow off the three spindles, then drift down the block.
    joint((at,t,a,r,b)=>{
      const q=i%3,p=(a-.48-.247*q-.084*i)/2.962;
      const f=Math.max(0,Math.min(1,p)),u=ease(f*3);
      const across=4.61*u+1.937*u*sin(f*6+i*7.31);
      const along=21*f+.717*sin(i*2.713);
      const size=ease(p*8)*ease((1-p)*4.3);
      const height=[3.16,2.1,1.92][q];
      at(-.832*along-.555*across,height*(1-u)+u*(2.941+.478*sin(f*5+i)),
         -.555*along+.832*across,p*15+i,p*3,i+p*12,size);
    });
    const c=[P.red,P.teal,P.lemon,P.cream][i%4];
    box(0,0,0,.312,.093,.014,c,.679,.62);
    tri([-.144,.043,0],[-.144,-.043,0],[-.274,-.086,.069],c,.71);
  }
}

export function liftOff(k,v){
  const {rod,ball,box,joint,bind,plinth,solid}=k;
  plinth([P.ruby,P.green,P.blue][v],.9);
  solid(2.18,3.13,.82,.91);
  for(let i=0;i<3;i++){
    const color=[[P.red,P.red,P.orange],[P.orange,P.teal,P.pink],[P.red,P.blue,P.gold]][v][i];
    const x=(i-1)*.722,top=[2.93,3.57,2.69][i];
    joint((at,t,a,r,b)=>{
      const y=1.43+(top-1.43)*lift(a,i*.31+.25*(i===2),1.15,3.64);
      const sway=.061*sin(t*2.2+i)+.082*b*sin(t*7+i);
      at(x*.59,.87,0,0,0,-.13*x+sway,1,y-.87,1);
    });
    rod(0,0,0,0,1,0,.015,P.gold,.17);
    const body=joint((at,t,a,r,b)=>{
      const h=.56+(top-1.43)*lift(a,i*.31+.25*(i===2),1.15,3.64);
      const twist=.13*x-.061*sin(t*2.2+i)-.082*b*sin(t*7+i);
      at(x*.59+h*sin(twist),.87+h*cos(twist),0,0,.31*sin(2*t+i),twist*.62);
    });
    if(v===0){
      const size=i===2?.215:.32;
      ball(0,0,0,size,.386,size,color,.75,.06,12);
      for(let j=-2;j<=2;j++)rod(0,j*.119-.012,0,0,j*.119+.012,0,
          size*Math.sqrt(1-(j*.307)**2)+.005,P.gold,.60,.35,12);
      for(const sign of pair)
        rod(0,sign*.322,0,0,sign*.409,0,.134,P.iron,.15,.58,10);
      for(let j=-1;j<=1;j++)
        rod(.052*j,-.4,0,.07*j,-.567,0,.019,P.red,.52,.19,6,1.4);
    }else if(v===1){
      ball(0,.025,0,.329,.417,.315,color,.4,.4,12);
      ball(-.11,.181,.252,.068,.098,.042,P.cream,.51,.56);
      rod(0,-.36,0,0,-.43,0,.018,P.iron,.05,.18,7,2);
    }else{
      box(0,0,0,.495,.43,.495,color,.24);
      box(0,.171,0,.52,.124,.52,P.cream,.4);
      box(0,0,0,.099,.48,.538,P.ruby,.15);
      box(0,0,0,.538,.48,.094,P.red,.25);
      for(const h of pair)ball(h*.091,.274,0,.106,.061,.067,P.red,.28);
      for(const h of pair){
        joint((at,t,a,r,b)=>at(h*.19,-.218,.031,.27*sin(t*5+i),0,h*.21+r*.32*sin(t*7+i)),body);
        box(0,-.194,0,.062,.396,.024,P.red,.43);
      }
    }
    bind(0);
  }
}
