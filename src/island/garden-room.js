// A projecting, flat-roofed parlour with a return window facing the stoop.
// Only use space between the mapped shell and the clear sidewalk. No change
// to the house footprint, upstairs bays, door, treads or position of a reader.
import {mixSeed,muted,wallOffset} from './stonework.js';

const both=[-1,1];
const apron=.249;
export function gardenPlan(B,seed,slots,bay,side,room,free){
  const t=mixSeed(seed^0x412feb2);
  if(bay<2.29||slots<2||room<.86||t%7>4)return null;
  const span=slots>2&&(t&8)?2:1;
  const u=-side*bay*(slots-span)*.5,w=bay*span-.37;
  const length=Math.min(.624+.223*((t>>>5)%5),room-apron-.055);
  for(const [x,z] of B.streetTrees||[]){
    const {x:X,z:Z,a,b}=B.g;
    const d=(z-Z)*a-(x-X)*b;
    if(d<-.7||d>length+1.81)continue;
    if(Math.abs((x-X)*a+(z-Z)*b-u)<w*.5+1.24)return null;
  }
  if(!free(u,w+.21,length+apron,4.28))return null;
  const bloom=!!((t>>>16)%3)&&room>=length+.47&&free(u,w+.21,length+.47,1.9);
  return {u,w,length,side,span,seed:t,bloom};
}

// The street windows share the original household's curtains. On the
// side, a narrow margin-light catches the view before the main panes do.
function sidelights(g,base,depth,palette,seed){
  const [,trim,,,,iron]=palette;
  const w=depth-.54,y=base+1.002;
  g.face(0,y,.011,w+.087,1.978,0x2a2221);
  g.face(0,y,.023,w,1.889,seed&0xffffff,11);
  for(const side of both){
    g.box(side*(w+.049)*.5,y,.049,.051,1.969,.055,iron,1);
    g.face(0,y+side*.95,.03,w,.061,iron);
  }
  g.face(0,y+.009,.037,w,.061,iron);
  g.face(0,y+.621,.038,w,.033,iron);
  if(seed&4)g.face(0,y,.034,.023,1.82,iron);
  g.box(0,y+.997,.068,w+.165,.115,.072,trim,15);
  g.box(0,y-1.019,.078,w+.181,.107,.08,trim,15);
}

// Build side returns, masonry, individual capstones and a dark weathering
// seam below the copper roof. +z points to the street in the house frame.
export function buildGardenRoom(B,plan,palette,base,drawWindow,stone){
  const {u,w,length:d,side,seed}=plan;
  const [brick,trim,cap,,,iron]=palette,{x,z,a,b}=B.g,g=B.g;
  // Finish below the lowest stepped concrete bracket of an upstairs balcony.
  const h=3.606,skin=stone?cap:brick,lip=muted(trim,.8);
  const left=u-w/2,right=u+w/2;
  for(const s of both){
    const j=s<0?left:right;
    const origin=d*.5+.02;
    g.frame(x+a*j-b*origin,z+b*j+a*origin,s*b,-s*a);
    g.face(0,h*.5,0,d+.04,h,skin,stone?10:16,stone?0:wallOffset(skin));
    if(s===side&&d>=.97)sidelights(g,base,d,palette,seed);
    else{
      const v=muted(cap,.86);
      for(const H of [base-.17,base+2.14])g.box(0,H,.031,d-.041,.084,.034,v,15);
    }
  }
  g.frame(x,z,a,b);
  g.face(u,h*.5,d+.039,w,h,skin,stone?10:16,stone?0:wallOffset(skin));
  const band=Math.min(.439,base-.568);
  g.box(u,band*.5,d+.093,w+.079,band,d+.077,cap,15);
  g.box(u,band+.027,d+.115,w+.105,.063,d+.075,trim,15);
  for(const s of both){
    const X=u+s*(w/2-.041);
    // A short corner pilaster, not a slab over the whole return. At
    // full depth its outer face hid the side glass and the bed joints.
    g.box(X,h/2,d+.077,.139,h,.137,muted(trim,.88),15);
    if(seed&1){
      for(let y=band+.266;y<h-.18;y+=.509)
        g.box(X,y,d+.102,.177,.183,.134,trim,15);
    }else g.face(X,h*.5,d+.084,.041,h-.114,muted(trim,.63),15);
  }
  // Stagger a few climbing vines around the outside corner, away
  // from the light on the door jamb and clear of the side glazing.
  if((seed>>>8)%3!==1){
    const edge=u-side*(w/2-.02);
    const vine=muted(0x814434,.87);
    let X=edge,foot=band+.12;
    for(let j=0;j<5;j++){
      const t=mixSeed(seed+153*j),top=Math.min(3.613,foot+.568+.029*(t%5));
      const Y=edge+((t>>>8)%13-6)*.013;
      g.beam(X,foot,d+.154,Y,top,.024,vine);
      const tint=(((t%111)+87)<<16)|(t&0xffff);
      g.face(Y,top-.214,d+.192,.543+.038*(j%2),.882,tint,108+t%4);
      if(j===4){
        for(let i=0;i<Math.min(4,Math.floor(w/.664));i++){
          const u0=edge+side*(i*.509+.236);
          g.face(u0,3.503-.019*(t>>>(i*2)&7),d+.232,.957,.527+i*.078,tint,108+(t+i)%4);
        }
      }
      X=Y;foot=top;
    }
  }
  const sheet=seed&16?0x43635c:iron;
  g.box(u,3.573,d+.069,w+.062,.125,d+.063,lip,15);
  g.box(u,3.670,d+.121,w+.114,.094,d+.11,muted(sheet,.67),1);
  g.box(u,3.775,d+.169,w+.179,.13,d+.157,trim,15);
  const n=Math.ceil(w/.96);
  for(let j=0;j<n;j++){
    const span=(w+.18)/n;
    g.box(u+(j-(n-1)*.5)*span,3.843,d+.201,span-.006,.045,d+.194,sheet,1);
  }
  // Include the projecting sill and both sides of the coping in the collider.
  B.solid('garden room',u,0,(d+apron)*.5,w+.18,3.866,d+apron);
  g.frame(x-b*d,z+a*d,a,b);
  for(let i=0;i<plan.span;i++){
    const bay=(w+.37)/plan.span;
    drawWindow(u+(i-(plan.span-1)*.5)*bay,band+.059);
  }
  g.frame(x,z,a,b);
  B.stats.returns=(B.stats.returns||0)+1;
}
