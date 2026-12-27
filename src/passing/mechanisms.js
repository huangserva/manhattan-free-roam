import {P,PI,turn,pair,ease,lift} from './kit.js';
const {sin,cos}=Math;

export function market(k,v){
  const {plinth,solid,box,coin,joint,bind,rod}=k;
  const colors=[[P.teal,P.cream,P.gold,P.red],[P.teal,P.lemon,P.red,P.pink],[P.gold,P.pink,P.teal,P.orange]][v];
  plinth([P.green,P.ruby,P.blue][v],.83);
  solid(2,2.26,.37,.82);
  for(const side of pair){
    box(side*.959,1.94,0,.116,2.07,.275,P.iron);
    box(side*.949,1.94,.153,.043,1.91,.043,P.bronze,.19);
    for(let i=0;i<3;i++)coin(side*.952,1.12+i*.817,.17,.035,.053,P.lemon,.65);
  }
  for(const y of [.913,2.999])box(0,y,0,2.029,.149,.38,P.ink);
  box(0,1.945,-.081,1.819,1.96,.065,P.ink);
  if(v===0){
    // Domino display: edge-lit shutters rotate through the closing auction.
    for(let i=0;i<16;i++){
      const x=(i%4-1.5)*.431,y=1.243+(i>>2)*.465;
      joint((at,t,a,r,b)=>{
        const f=lift(a,.108*i,.31,2.28);
        at(x,y,.107,1.502*(1-f),0,0,1,.15+.85*f,1);
      });
      box(0,0,0,.396,.396,.065,colors[i>>2],.73);
      coin(0,0,.032,.073,.046,P.ink,.17);
    }
  }else{
    for(let i=0;i<9;i++){
      const x=(i-4)*.19;
      joint((at,t,a,r,b)=>{
        const f=lift(a,i*.086,.48,3.37);
        const peak=.55+.45*sin(t*6+v*1.7+i*.88);
        const h=.12+(v===1?1.46*peak:f>.1?1.37*(.51+.49*cos(t*4+i*.93)):0)*f;
        at(x,1.034+h*.5,.071,0,0,0,1,h,1);
      });
      for(let j=0;j<5;j++)box(0,j*.2-.4,0,.143,.161,.083,colors[Math.min(3,j)],.64);
      if(v===2){
        joint((at,t,a,r,b)=>{
          const p=lift(a,2.86+i*.108,.19,1.074);
          at(x,2.725,.114,0,0,0,.36+.64*p);
        });
        coin(0,0,0,.078,.052,P.cream,1.08);
      }
    }
  }
  bind(0);
  for(const h of pair)rod(h*.35,.68,0,h*.81,.94,0,.051,P.gold,.26);
}

export function clock(k,v){
  const {box,rod,post,coin,solid,tri,joint,bind}=k;
  post(2.76,P.iron,.107);
  solid(1.79,1.74,.474,1.89);
  const paint=[P.green,P.ruby,P.blue][v];
  if(v===0){
    tri([-.98,1.936,0],[.98,1.936,0],[0,4.01,0],paint,.13);
    for(const s of pair)rod(s*.98,1.931,0,0,4.019,0,.053,P.gold,.13);
    rod(-.98,1.931,0,.98,1.931,0,.053,P.gold,.13);
  }
  const y=2.769;
  coin(0,y,0,.821,.347,P.ink);
  coin(0,y,0,.781,.403,P.gold,.21);
  coin(0,y,0,.714,.425,paint,.28);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    coin(.61*sin(a),y+.61*cos(a),0,i%3?.036:.061,.46,P.cream,.76);
  }
  for(const m of pair){
    joint((at,t,a,r,b)=>{
      const f=ease((a-(m===1&&v===1?.8:0))/2.64);
      const angle=m<0?1.58:4.72;
      at(0,y,.269+m*.024,0,0,angle*(1-f)-turn*f+angle*ease((a-4)/2));
    });
    box(0,m>0?.25:.181,0,.055,m>0?.51:.367,.042,m>0?P.cream:P.orange,.67);
  }
  bind(0);coin(0,y,.33,.088,.074,P.gold,.52);
  joint((at,t,a,r,b)=>at(0,1.946,.258,0,0,sin(t*5.2)*(.096+.55*r)));
  rod(0,0,0,0,-.948,0,.035,P.gold,.22);
  coin(0,-.951,0,.189,.074,P.gold,.34);
  coin(0,-.951,.045,.116,.027,P.lemon,.43);
  bind(0);
  solid(1.641,1.281,.198,.687,0,.268);
  if(v===1){
    joint((at,t,a,r,b)=>{
      const f=lift(a,1.95,.3,.82)+lift(a,3.23,.22,.487);
      at(0,3.46,.032,0,0,.5*sin(t*9)*f,1,.1+.9*f,1);
    });
    rod(0,0,0,0,.944,0,.028,P.bronze);
    tri([0,.937,0],[0,.504,0],[.666,.768,.045],P.red,.59);
  }else for(const s of pair){
    bind(0);rod(s*.09,1.917,0,s*.792,1.633,0,.045,P.bronze,.11);
    joint((at,t,a,r,b)=>at(s*.79,1.584,0,0,s*(1-lift(a,.5,.77,3.21))*PI*.5));
    if(v===2){
      coin(0,0,0,.25,.232,P.red,.33);
      for(const z of pair)coin(0,0,z*.115,.243,.039,P.cream,.54);
      for(let j=0;j<8;j++){
        const p=j*PI/4;rod(.245*cos(p),.245*sin(p),-.122,.245*cos(p+.282),.245*sin(p+.282),.122,.013,P.gold,.39);
      }
    }else{
      box(0,0,0,.421,.436,.078,P.gold,.47,.89);
      coin(0,0,.041,.151,.04,P.cream,.69);
    }
  }
}

export function mobile(k,v){
  const {post,coin,hoop,ball,rod,joint,bind,solid}=k;
  post(2.56,P.iron,.09);
  solid(2.25,2.38,1.48,1.404);
  if(v===1){
    coin(0,2.58,0,.785,.092,P.blue,.33);
    coin(0,2.58,.11,.45,.087,P.lemon,.64);
    joint((at,t,a,r,b)=>at(.742*cos(t*.47)*(1-lift(a,.45,1.3,2.05)),2.58,.249,0,.39*sin(t)*(1-r)));
    coin(0,0,0,.482,.088,P.bronze,.28,.92);
    hoop(0,0,0,.485,.028,P.gold,.72,.95);
    return;
  }
  if(v===2){
    hoop(0,2.58,0,.43,.126,P.tin,.468,.85,19,PI*.42,PI*1.58);
    coin(0,2.58,0,.082,.13,P.gold,.29);
    for(let j=0;j<3;j++){
      joint((at,t,a,r,b)=>at(0,2.58,0,.165*j,.36,j*2.11+t*.323+turn*ease(a/5.3)+.23*b));
      rod(.071,0,0,.925,0,0,.022,P.bronze,.23,.83);
      ball(.92,0,0,.123,.123,.123,[P.red,P.teal,P.gold][j],.52,.74);
      if(j===2)hoop(.92,0,0,.21,.019,P.tin,.35);
    }
    return;
  }
  coin(0,2.58,0,.29,.305,P.tin,.43,.88);
  for(let j=0;j<2;j++){
    const s=j*2-1,r=.692+j*.363;
    joint((at,t,a,r,b)=>at(0,2.58,0,.32*s,.46*s,s*(t*.254+turn*ease(a/4.5))));
    hoop(0,0,0,r,.026,P.iron,.12);
    rod(-r,0,0,r,0,0,.027,P.iron,.13,.77);
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      const x=r*cos(a),y=r*sin(a);
      ball(x,y,0,.085,.139,.041,i%2?P.white:P.tin,.47,.99,8);
    }
    bind(0);
  }
}

export function petal(k,v){
  const {post,coin,hoop,rod,tri,ball,solid,joint,bind}=k;
  const y=2.517;
  post(y,v===1?P.green:P.iron,.089);
  solid(2.304,2.34,1.16,1.353,0,.205);
  if(v===3)hoop(0,y,.03,1.051,.066,P.iron,.13,.77,24);
  if(v===1)for(const h of pair){
    rod(0,1.219,0,h*.531,1.474,0,.046,P.green);
    ball(h*.51,1.471,0,.21,.095,.087,P.teal,.33);
  }
  coin(0,y,.059,.378,.156,P.iron);
  coin(0,y,.165,.337,.091,v===0?P.tin:P.lemon,.51,.9);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    const c=[[P.orange,P.gold],[P.blue,P.sky],[P.red,P.lemon],[P.pink,P.teal,P.blue,P.gold]][v];
    const shade=c[i%c.length];
    joint((at,t,s,r,b)=>{
      const f=lift(s,i*(v===2?.122:.043),.862,3.33);
      const spin=a+(v===3?.249*f:.038*sin(t*3+a)*f);
      const radius=v===3?.087+.269*f:.149;
      at(-radius*sin(spin),y+radius*cos(spin),.218,v===3?0:(1-f)*(v===2?.42:1.158),
         (1-f)*.34,spin,1,v===2?.321+.679*f:1,1);
    });
    const r=v===3?.641:.921;
    tri([0,-.012,0],[.228,.64*r,.045],[0,r,0],shade,.49,.71);
    tri([0,-.012,0],[-.228,.64*r,.045],[0,r,0],c[(i+1)%c.length],.4,.70);
    rod(0,0,-.01,0,r,-.01,.016,P.gold,.37,.67,6);
    bind(0);
  }
}
