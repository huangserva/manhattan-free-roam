import {P,PI,turn,pair,lift,ease} from './kit.js';
const {sin,cos}=Math;

export function harbor(k,v){
  const {box,coin,tri,rod,joint,bind,solid,plinth,ball}=k;
  plinth(P.blue,1.058,1,.69);
  solid(2.495,1.82,.865,1.045);
  box(0,1.139,0,2.46,.176,.859,P.iron);
  box(0,1.277,0,2.32,.131,.79,P.teal,.38);
  for(const h of pair){
    rod(h*.412,.65,.162,h*.996,1.12,.162,.052,P.gold,.25);
    box(0,1.13,h*.432,2.078,.041,.02,P.gold,.65);
  }
  for(let i=0;i<8;i++){
    joint((at,t,a,r,b)=>at((i-3.5)*.294,1.374+sin(t*3+i*1.14)*(.022+.059*r),.327));
    ball(0,0,0,.155,.096,.088,i%2?P.sky:P.cream,.36,.24,8);
  }
  bind(0);
  if(v===0){
    box(-.857,1.565,-.229,.764,.104,.325,P.bronze);
    for(const x of [-1.075,-.606])rod(x,1.219,-.291,x,1.757,-.291,.045,P.wood);
    joint((at,t,a,r,b)=>{
      const f=lift(a,.32,.95,2.23);
      at(-1.142+.514*f,1.609+.044*Math.abs(sin(t*8))*f,-.195,0,0,-.152*f,ease((3.1-a)*3));
    });
    rod(0,0,0,0,.266,0,.082,P.orange,.45,.2,8,.711);
    ball(0,.312,0,.074,.077,.074,P.cream,.33);
    coin(-.09,.118,.038,.087,.032,P.ruby,.27);
  }
  for(let i=0;i<(v===0?1:2);i++){
    const color=v===0?P.gold:v===1?i?P.green:P.red:i?P.red:P.blue;
    const s=i?1:-1,w=v===0?1.129:.796;
    joint((at,t,a,r,b)=>{
      const f=ease((a-.216*i)/4.657),pass=cos(f*turn);
      const x=v===0?.544-1.083*lift(a,.551,1.433,2.427):
        v===1?-.429+s*.492+.898*lift(a,.029+i*.146,2.65,3.158):s*pass*.674;
      const z=v===0?.113:v===1?-.062:s*.186;
      at(x,1.591+sin(t*4+i)*(.035+.045*r),z,.087*sin(t*2+i),
         v===0?PI*ease((a-.253)/.741)-PI*ease((a-2.476)/.853):.07*sin(t+i),.097*sin(t*3+i));
    });
    box(0,0,0,w*.802,.231,.274,color,.36);
    for(const h of pair){
      for(const face of pair)tri([h*w*.398,-.106,.136*face],[h*w*.398,.14,.136*face],[h*w*.586,.14,.136*face],color,.42);
      box(0,.091,h*.141,w*.876,.054,.026,P.cream,.46);
    }
    rod(-w*.557,.14,0,w*.562,.14,0,.044,P.ink);
    if(v===2){
      rod(0,.103,0,0,1.117,0,.021,P.gold,.33);
      tri([0,1.074,.027],[-.368,.216,.056],[0,.215,.029],P.cream,.56);
      tri([.046,.924,0],[.412,.231,.051],[.052,.244,0],color,.52);
    }else if(!i){
      box(.086,.286,0,w*.561,.265,.27,P.white,.34);
      for(const h of pair)for(let j=-1;j<=1;j++)box(.086+j*w*.162,.309,.141*h,w*.09,.099,.015,P.iron,.07);
      box(.084,.44,0,w*.62,.061,.33,color,.34);
      rod(-.144,.422,0,-.144,.67,0,.067,P.ink);
      rod(-.144,.594,0,-.144,.645,0,.073,P.red,.51);
    }else for(let j=-1;j<=1;j++){
      box(j*.224,.277,0,.201,.233,.25,P.bronze,.19);
      box(j*.224,.277,0,.043,.252,.261,P.gold,.26);
    }
  }
}

export function cargo(k,v){
  const {box,coin,rod,joint,bind,solid,plinth,hoop}=k;
  plinth(P.green,.841);
  solid(2.343,2.09,.604,.829);
  box(0,.944,0,2.274,.219,.569,P.iron);
  for(const h of pair){
    box(h*1.059,1.923,-.122,.116,1.987,.203,P.iron);
    coin(h*1.067,2.876,-.055,.132,.245,P.gold,.37);
    rod(h*.39,.712,.081,h*.968,1.181,.081,.048,P.gold,.17);
  }
  const over=v===1;
  for(const z of pair)rod(-1.092,over?2.718:1.72,z*.145,1.092,over?2.718:1.72,z*.145,.028,P.gold,.39);
  if(!over){
    for(let i=-4;i<=4;i++)box(i*.218,1.657,0,.08,.064,.451,P.bronze);
    for(const x of pair){
      box(x*.551,1.314,0,.09,.628,.22,P.iron);
      rod(x*.574,1.161,0,x*.955,1.64,0,.032,P.iron);
      rod(x*.574,1.161,0,x*.176,1.64,0,.032,P.iron);
    }
  }
  const trolley=joint((at,t,a,r,b)=>{
    const run=lift(a,.29,2.292,3.357);
    at(-.527+run*1.073,over?2.704:1.836,0,0,0,over?.12*sin(t*4)*r:0);
  });
  box(0,.058,0,.867,.066,.462,P.ink);
  for(const z of pair)for(const h of pair)coin(h*.291,-.018,z*.154,.092,.075,P.bronze,.21);
  if(over){
    box(0,-.133,0,.057,.193,.076,P.gold,.42);
    box(0,-.514,0,.913,.553,.359,P.blue,.53);
    box(0,-.845,0,.934,.109,.433,P.iron);
    for(const z of pair)for(const h of pair)
      rod(h*.42,-.284,z*.194,0,-.61,z*.194,.025,P.white,.64,.19);
  }else if(v===0){
    joint((at,t,a,r,b)=>at(0,.496,0,0,0,turn*lift(a,.29,2.292,3.357)),trolley);
    coin(0,0,0,.389,.249,P.iron,.18);coin(0,0,0,.355,.265,P.tin,.39);
    for(let i=0;i<6;i++)coin(.233*sin(PI*i/3),.233*cos(PI*i/3),0,.087,.277,P.ink);
    coin(0,0,0,.065,.291,P.gold,.49);
  }else{
    box(0,.366,0,.942,.547,.39,P.green,.51);
    box(0,.667,0,.968,.082,.458,P.iron);
    for(const x of [-.351,-.12,.12,.351])box(x,.431,0,.149,.22,.413,P.lemon,.78);
    box(0,.174,0,.97,.053,.419,P.gold,.56);
    for(const h of pair)coin(h*.414,.219,.22,.052,.062,P.cream,.85);
  }
}

export function book(k,v){
  const {plinth,box,hoop,coin,solid,joint,bind,tri}=k;
  plinth([P.green,P.ruby,P.iron][v],.928,1.044,.725);
  solid(2.147,2.059,.842,.926);
  box(0,1.018,0,2.112,.18,.812,P.bronze);
  for(const h of pair){
    box(h*.51,1.166,0,.979,.108,.738,P.cream,.27);
    box(h*.512,1.121,.351,.935,.024,.051,P.gold,.32);
    if(v===1){
      box(h*.948,2.069,-.279,.129,1.835,.18,P.ruby,.23);
      for(let i=0;i<6;i++)coin(h*.936,1.411+i*.249,-.173,.053,.039,P.lemon,.81);
    }else{
      joint((at,t,a,r,b)=>at(.027*h,1.233,0,0,0,h*(1.428-1.417*lift(a,.03,.889,4.56))));
      box(h*.469,0,0,.913,.055,.72,P.white,.37);
      for(let i=0;i<4;i++)box(h*.457,.036,.108*i-.16,.591,.008,.045,P.bronze,.04);
      bind(0);
    }
  }
  if(v===0){
    joint((at,t,a,r,b)=>at(0,1.27,-.071,0,0,0,1,lift(a,.616,1.179,2.896),1));
    for(const h of pair)box(h*.457,.388,0,.229,.789,.287,P.cream,.37);
    hoop(0,.727,0,.472,.131,P.cream,.37,.17,16,0,PI);
    box(0,1.357,0,1.438,.2,.39,P.cream,.44);
    box(0,1.493,0,1.571,.074,.454,P.gold,.55);
    coin(0,1.344,.215,.082,.072,P.gold,.58);
  }else if(v===1){
    box(0,2.916,-.129,2.064,.21,.424,P.iron);
    for(let i=-4;i<=4;i++)coin(i*.211,2.912,.091,.062,.067,P.gold,.88);
    box(0,1.989,-.34,1.861,1.616,.082,P.ink);
    for(const h of pair){
      joint((at,t,a,r,b)=>{
        const f=lift(a,.021,1.277,3.8);
        at(h*(.438+.37*f),2.007,.137,0,0,0,1-f*.785,1,1);
      });
      for(let i=-2;i<=2;i++)box(i*.169,0,(i%2)*.027,.209,1.57,.053,i%2?P.red:P.ruby,.26);
    }
    joint((at,t,a,r,b)=>at(0,2.026,-.08,0,0,t*.51,lift(a,.752,.898,3.03)));
    for(let i=0;i<5;i++){
      const a=turn*i/5;
      tri([.188*sin(a-.989),.188*cos(a-.989),0],[.188*sin(a+.989),.188*cos(a+.989),0],[.544*sin(a),.544*cos(a),0],P.gold,.94);
    }
    coin(0,0,0,.203,.029,P.gold,.792);
  }else{
    const house=joint((at,t,a,r,b)=>at(0,1.271,0,0,0,0,1,lift(a,.649,1.364,2.76),1));
    box(0,.633,0,1.241,1.264,.366,P.red,.34);
    box(0,1.265,0,1.411,.157,.421,P.cream,.36);
    for(let i=0;i<3;i++){
      for(let j=0;j<3;j++)box(.369*(i-1),.226+j*.389,0,.237,.309,.391,P.ink);
      joint((at,t,a,r,b)=>at(.369*(i-1),1.004,0,0,0,0,1,lift(a,1.81+i*.32,.296,1.345),1),house);
      box(0,0,0,.17,.237,.408,P.lemon,.91);
      bind(house);
    }
  }
}
