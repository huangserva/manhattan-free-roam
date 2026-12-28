// Exposed ground floors outside the retail generator: old carriage
// houses, short clipped corners and quieter façades across a forecourt.
// These are architectural windows. They do not create a shop or a false
// navigation target. Limit their projection to a collidable 119 mm plinth.
import {houseKey,muted} from './stonework.js';
import {arrangement} from './arcades.js';

const skins=[
  // Base stone, reveals, joinery, handles and metalwork.
  [0x67534a,0xc7aa8c,0x304e45,0xb58049],
  [0x4a4140,0xb8aba0,0x64342c,0xcc9652],
  [0x493b32,0xbaa384,0x4e4240,0xc4935c],
  [0x3e4240,0xbab4a1,0x31444d,0x9e896d],
  [0x484647,0x908677,0x262e31,0xb8935f],
  [0x3c3934,0xa79980,0x2b3332,0xe7ce95]
];
const sides=[-1,1];

// The road can be oblique. Check a line back to the actual kerb, not
// an unbounded ray along the wall normal which might end in a yard.
export function overlooks(B,b,x,z,nx,nz,width){
  if(!B.approach||b.gameShop||b.wtc||b.lm!=null||b.m||b.nr||b.cr||b.ts||width<2.54)return false;
  const road=B.approach(x,z,nx,nz);
  if(!road||road.gap<.72)return false;
  const c=B.colliders;
  for(const s of [0,-1,1]){
    const y=s*(width*.5-.09);
    if(c.hitPoint(x+y*nz+.185*nx,z-y*nx+.185*nz,.28,3.87))return false;
  }
  // A neighbour can hide the whole passage, even when the jambs are
  // exposed. Do not decorate an enclosed lightwell as a street frontage.
  for(let t=.53;t<road.gap;t+=1.61)
    if(c.hitPoint(x+road.dx*t,z+road.dz*t,.3,3.87))return false;
  return true;
}

// Two recessed sliding leaves, boarded lower halves and a fixed transom
// above the iron head rail. No handle at the height of an interactive shop.
function carriage(g,x,w,lo,hi,col,brass){
  const h=hi-lo,deep=muted(col,.56),lit=muted(col,1.26),top=lo+h*.665;
  const step=w/2;
  g.face(x,(hi+lo)/2,.029,w,h,deep);
  for(const d of sides){
    const u=x+d*step/2,W=step-.078;
    g.box(u,(top+lo)/2,.055,W,top-lo,.038,col);
    const boards=Math.max(3,Math.round(W/.186));
    for(let i=0;i<boards;i++){
      const b=u+((i+.5)/boards-.5)*(W-.112);
      g.face(b,(top+lo)/2,.059,(W-.112)/boards-.012,top-lo-.142,i%3?deep:muted(col,.675));
    }
    for(const e of sides){
      const X=u+e*(W/2-.037);
      g.box(X,(top+lo)/2,.072,.069,top-lo,.023,lit);
      for(const y of [lo+.197,top-.18]){
        g.face(X-e*.068,y,.079,.195,.039,0x241e1c,1);
        g.face(X,y,.082,.016,.021,brass,1);
      }
    }
    g.beam(u-d*(W*.5-.099),lo+.099,.087,u+d*(W*.5-.099),top-.084,.069,col);
    g.face(u,(top+hi)*.5,.045,W-.026,hi-top-.069,0x354638,255);
    const panes=Math.max(3,Math.round(W/.32));
    for(let i=1;i<panes;i++)g.face(u+W*(i/panes-.5),(top+hi)*.5,.061,.026,hi-top,col);
    g.face(u,(top+hi)*.5,.063,W,.035,col);
  }
  g.box(x,top,.088,w,.101,.072,col,1);
  g.face(x,top+.043,.091,w,.013,brass,1);
}

function lights(g,x,w,lo,hi,key,metal,brass,high){
  const h=hi-lo,y=(hi+lo)/2,iron=muted(metal,.51);
  // Vary the reading room, mail court, garden room and marble lobby.
  const dye=(Math.round(w*16)<<16)|(Math.round(h*32)<<8)|key;
  g.face(x,y,.033,w,h,dye,high?254:253);
  const panes=Math.max(2,Math.round(w/(high?1.43:.99)));
  for(let j=0;j<=panes;j++){
    const u=x+(j/panes-.5)*w;
    g.box(u,y,.076,j===0||j===panes?.06:.038,h,.049,metal,1);
    if(j!==panes)g.face(u+.013,y,.08,.006,h,brass,1);
  }
  const head=hi-Math.min(.726,h*.261);
  g.box(x,head,.094,w,.062,.064,iron,1);
  g.face(x,head+.012,.098,w,.014,brass,1);
  if(!high)for(let j=0;j<panes;j++)g.face(x+w*((j+.5)/panes-.5),(head+hi)/2,.078,.023,hi-head,metal);
  for(const d of sides){
    const y0=y+d*(h/2-.028);
    g.box(x,y0,.08,w,.057,.046,metal,1);
  }
}

export function courtWindows(B,b,unit,width,H,edge=0){
  const g=B.g,key=houseKey(b),tall=b.h>=28||b.g||b.st>2;
  const [base,stone,metal,brass]=skins[(tall?3:0)+(key>>>7)%3];
  const service=!tall&&b.h<6.4&&key%4===1&&unit===0;
  const lo=service?.128:tall?.44:.638,hi=H-(tall?.51:.563);
  const n=Math.max(1,Math.round(width/(tall?4.62:3.851))),step=width/n;
  const pier=Math.min(step*.18,tall?.318:.395),w=step-2*pier;
  const under=muted(base,.72);
  g.face(0,H/2,.014,width,H,stone,15);
  g.box(0,lo*.5,.11,width,lo,.109,base,15);
  g.box(0,lo,.119,width,.063,.114,tall?metal:stone,15);
  g.box(0,H-.093,.114,width,.159,.11,tall?metal:base,15);
  g.face(0,H-.211,.021,width,.07,under,15);
  g.box(0,hi+.112,.086,width,.082,.082,stone,15);
  g.face(0,hi+.174,.021,width,.035,under,15);
  const rim=b.h-(b.r||0)-H;
  const parapet=rim>.59&&rim<1.968&&!b.r;
  if(parapet){
    g.box(0,H+rim-.097,.179,width,.142,.172,stone,15);
    g.box(0,H+rim-.205,.107,width,.076,.101,base,15);
    g.face(0,H+rim-.312,.016,width,.12,under);
  }
  for(let i=0;i<n;i++){
    const x=(i+.5)*step-width*.5;
    if(parapet&&rim>.852){
      const h=Math.min(.58,rim-.619),y=H+(rim-.277)*.5;
      // Do not lay the grille 2 mm over a full stone slab. With an
      // oblique view from the bicycle one triangle could cover the slats.
      // Leave the opening empty and connect its four sides to the wall.
      const W=w*.707;
      g.face(x,y,.043,W-.122,h-.078,under,3);
      for(const d of sides)g.box(x+d*(W-.065)*.5,y,.088,.065,h-.079,.084,stone,15);
      g.box(x,y+h*.5-.018,.097,W,.045,.092,stone,15);
      g.box(x,y-h*.5+.01,.115,W+.083,.062,.109,stone,15);
    }
    if(service&&i===(key>>>13)%n)carriage(g,x,w,lo,hi,metal,brass);
    else lights(g,x,w,lo,hi,arrangement(key,edge,unit,i),metal,brass,tall);
    for(const d of sides){
      const u=x+d*(step-pier)*.5;
      g.box(u,(lo+hi)/2,.082,pier-.009,hi-lo,.079,stone,15);
      g.face(u-d*(pier/2-.046),(lo+hi)/2,.086,.034,hi-lo,base,15);
      if(tall)g.box(u,(lo+hi)/2,.112,.06,hi-lo,.034,metal,1);
      else{
        const rows=Math.max(4,Math.round((hi-lo)/.444));
        for(let j=1;j<rows;j++)g.face(u,lo+(hi-lo)*j/rows,.088,pier-.01,.016,base);
      }
    }
  }
  B.solid('shop front',0,0,.0595,width,H,.119);
  B.stats.courts=(B.stats.courts||0)+1;
}
