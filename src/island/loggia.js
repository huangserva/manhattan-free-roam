import {housePaint} from './stonework.js';

const pair=[-1,1];
// Local dimensions shared with the keeper of the window garden.
// A 47 cm rail box hangs on the outside of the front rail.
export const planter={x:-.415,y:.865,z:1.409,w:.47,d:.237};
const bronze=0x634936;

function basket(g,x,y,z,col,seed){
  const {w,d}=planter;
  g.box(x,y-.116,z+d/2,w,.226,d,col,15,true);
  g.box(x,y-.019,z+d/2+.02,w+.05,.044,d+.04,0x914632,15,true);
  g.top(x,y+.005,z,w-.018,d-.036,0x3f3025);
  for(const sign of pair){
    const u=x+w*.34*sign;
    g.box(u,y-.241,z+.123,.044,.036,.323,bronze,1,true);
    g.box(u,y-.065,z-.112,.044,.395,.043,bronze,1,true);
    g.box(u,y+.106,z-.085,.044,.028,.118,bronze,1,true);
  }
  for(let i=0;i<9;i++){
    const u=x+(i-4)*.047,h=.114+.101*Math.sin(i*1.937+seed%7)**2;
    const tilt=i%2?.067:-.062;
    const v=z+.07*Math.cos(i*2.53);
    g.quad(u-.056,y,v,.104,0,0,tilt,h,.075,i%2?0x59703c:0x2e623a,14);
    g.quad(u-.015,y,v+.06,0,0,-.112,tilt,h,.065,0x446135,14);
    if(i%3!==0)g.face(u+tilt,y+h+.012,v+.065,.133,.134,((seed%2)<<16)|((seed&4)<<6),14);
  }
}

export function balcony(B,x,y,bay,seed,b){
  const g=B.g,w=Math.min(2.254,bay-.436);
  if(w<1.73)return false;
  // Require space all the way from both brackets to the end of the slab,
  // including where a second facade turns a corner toward the street.
  for(const d of [.39,.824,1.57])for(const r of [-.5,-.25,0,.25,.5]){
    const u=x+w*r;
    if(!B.clear(u,d,.256,y-.54,y+2.03))return false;
    const X=g.x+g.a*u-g.b*d,Z=g.z+g.b*u+g.a*d;
    if((B.street(X,Z)?.gap??0)<1.767||B.colliders?.venues?.reserved(X,Z,.45))return false;
  }
  const [,trim,,,sash,iron]=housePaint(b),post=w*.5-.067;
  // Slab, cut stone fascia and two stepped corbels.
  g.box(x,y-.073,1.326,w,.149,1.324,trim,15,true);
  g.box(x,y-.111,1.357,w+.048,.046,1.354,trim,15,true);
  g.top(x,y+.004,.661,w-.05,1.237,0x796557);
  for(const sign of pair){
    const u=x+sign*post;
    for(let i=0;i<3;i++)g.box(u-sign*.169,y-.202-.113*i,1.156-i*.34,.21,.115,1.131-i*.34,trim,15,true);
    g.box(u,y+.496,1.291,.065,1.016,.063,iron,0,true);
    g.box(u,y+1.029,1.305,.086,.047,.094,bronze,1,true);
    for(const h of [.124,.962])g.box(u,y+h,1.254,.038,.044,1.235,iron,1,true);
    for(let i=0;i<7;i++)g.box(u,y+.528,.176+i*.158,.027,.864,.027,iron,0,true);
  }
  for(const h of [.115,.876,.967])g.box(x,y+h,1.28,w-.14,h>.9?.062:.024,.043,iron,1,true);
  for(let i=-6;i<=6;i++){
    const u=x+(post/7)*i;
    g.box(u,y+.533,1.277,.026,.868,.028,iron,0,true);
    if(i%2===0)g.box(u,y+.49,1.286,.048,.077,.052,bronze,1,true);
  }
  // The full-height threshold meets the balcony and returns into the
  // original window opening. The upper glazing remains the house shader.
  const door=bay*((b.st||0)===0?.46:.4);
  g.face(x,y+.273,.042,door,.561,sash);
  for(const sign of pair){
    g.box(x+sign*door*.481,y+.289,.082,.06,.588,.06,sash);
    g.face(x+sign*door*.228,y+.303,.046,door*.365,.372,iron);
  }
  basket(g,x+planter.x,y+planter.y,planter.z,0x954126,seed);
  basket(g,x+.474,y+planter.y,planter.z,0x98482d,seed);
  B.solid('window garden',x,y-.541,.783,w+.048,1.716,1.565);
  B.terrace?.({seed,y:y+.005,
    x:g.x+g.a*x-g.b*.863,z:g.z+g.b*x+g.a*.863,angle:-Math.atan2(g.b,g.a)});
  B.stats.balconies=(B.stats.balconies||0)+1;
  return true;
}
