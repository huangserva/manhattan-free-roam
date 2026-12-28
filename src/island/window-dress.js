// Terra-cotta console, dark green shutters, projecting stone, ironwork,
// screens and air conditioners. Placement is tied to the actual window
// grid. Upper-floor decorations are omitted on the fire stair flight.
import {friezeClearance} from './row-levels.js';
import {muted,mixSeed,houseKey,housePaint,houseSurface,sunburst} from './stonework.js';

const dark=0x292b28,ash=0x484c46;
const pair=[-1,1];
function louvers(g,x,y,w,h,colour){
  const deep=muted(colour,.69);
  g.box(x,y,.096,w,h,.092,deep);
  for(const s of pair){
    g.face(x+s*(w*.5-.026),y,.115,.046,h,colour);
    g.face(x,y+s*(h*.5-.029),.114,w,.058,colour);
    g.face(x,y+s*h*.243,.106,w-.097,h*.437,colour,3);
  }
  g.face(x,y,.115,w,.066,colour);
}
function ironwork(g,x,y,w,iron){
  g.box(x,y+.026,.322,w+.08,.058,.3,iron,0,true);
  g.box(x,y+.528,.344,w+.091,.043,.051,iron,1,true);
  for(const s of pair){
    const X=x+s*(w/2+.014);
    g.box(X,y+.528,.338,.047,.043,.302,iron,1,true);
    g.box(X,y+.275,.342,.046,.523,.049,iron,0,true);
    g.box(X,y+.565,.357,.071,.043,.083,0xa67944,1,true);
  }
  for(let i=1;i<8;i++){
    const X=x+(i/8-.5)*w;
    g.face(X,y+.279,.33,.023,.455,iron);
    if(i%2)g.face(X,y+.289,.341,.055,.067,iron);
  }
}
function condenser(g,x,y,w,key){
  const h=.405,frame=[0x858578,0xb7b3a2,0x93958e][key%3];
  const W=Math.min(.705,w-.14);
  g.box(x,y+h*.5+.031,.39,W,h,.384,frame,0,true);
  g.face(x,y+.237,.398,W-.071,.309,0x474b4c,3);
  for(const dir of pair){
    g.box(x+dir*.19,y+.233,.41,.016,.306,.015,frame);
    g.box(x+dir*.23,y-.026,.408,.043,.044,.376,ash,0,true);
    g.face(x+dir*(w+W)*.25,y+.239,.049,(w-W)*.5,.428,0x978a70);
  }
  g.box(x,y+.463,.087,w+.05,.062,.055,dark);
  g.face(x+W*.36,y+.259,.402,.067,.043,0xb6482a);
}
function valance(g,x,y,w,trim,arch){
  const ink=muted(trim,.64),light=muted(trim,1.084);
  g.face(x,y+.19,.065,w+.225,.117,ink,15);
  if(arch){
    const half=(w+.34)*.5;
    for(const sign of pair){
      g.beam(x+sign*half,y+.178,.157,x,y+.349,.098,trim);
      g.beam(x+sign*(half+.026),y+.235,.198,x,y+.407,.068,light);
    }
    g.box(x,y+.241,.227,.129,.303,.187,trim,15);
  }else{
    g.box(x,y+.191,.178,w+.345,.078,.171,trim,15);
    g.box(x,y+.251,.254,w+.418,.068,.248,light,15);
    g.box(x,y+.31,.263,w+.45,.054,.259,trim,15);
    for(const s of pair)g.box(x+s*(w*.5-.026),y+.089,.201,.105,.184,.157,ink,15);
  }
}

// A return at each jamb casts a narrow line at an oblique view.
// Keep the existing sash footprint, shutters and stair landings free.
// The height of each cap is measured from the head of its real opening.
export function surround(g,x,w,bay,lo,hi,top,trim,kind,family,k,code){
  if(hi+.303>=top-friezeClearance||bay-w<.61||lo<.32)return;
  const stone=kind===2||kind===1;
  const shutter=family===2||family===6;
  const cap=(k===0&&family!==3)||(k===1&&family<5);
  const high=muted(trim,1.077),ink=muted(trim,.714);
  if(stone&&!shutter&&k<3){
    const deep=kind===2?.164:.124;
    // End blocks, recessed architrave and an inner stop. The return
    // rises to the lintel, not into the cornice or the balcony floor.
    for(const s of pair){
      const u=x+s*(w*.5+.113);
      g.box(u,(hi+lo)*.5,deep,.135,hi-lo,deep-.004,trim,15);
      g.face(u-s*.056,(hi+lo)*.5,deep+.005,.019,hi-lo,high);
      g.face(u+s*.053,(hi+lo)*.5,deep+.006,.016,hi-lo,ink);
      g.box(u,lo+.062,deep+.024,.159,.134,deep+.016,trim,15);
    }
    if(!cap){
      g.box(x,hi+.095,deep+.026,w+.37,.171,deep+.022,trim,15);
      g.box(x,hi+.192,deep+.077,w+.438,.051,deep+.072,high,15);
      if(kind===1||k===0)g.box(x,hi+.141,deep+.109,.176,.236,deep+.094,trim,15);
    }
    g.box(x,lo-.062,deep+.065,w+.393,.126,deep+.058,trim,15);
    g.face(x,lo-.142,.034,w+.36,.064,ink,15);
  }else if(!cap&&!shutter&&(code>>>16)%3!==0){
    // A jack arch over a rectangular opening. The two halves are raked
    // in opposite directions and tuck under a centred keystone.
    const half=.5*w+.086;
    g.box(x,hi+.109,.144,2*half,.188,.136,ink,15);
    for(const s of pair){
      const step=(half-.072)/4;
      for(let j=0;j<4;j++){
        const start=s*(.072+j*step)+(s<0?-step:0);
        g.quad(x+start+.006,hi+.016,.157,step-.012,0,0,.042*s,.183,0,
          muted(trim,j%2?.928:1),15);
      }
    }
    g.box(x,hi+.137,.196,.174,.248,.134,high,15);
  }
}

export function dressWindow(B,b,idx,i,k,x,w,bay,lo,hi,top,residential,flight,loft=false){
  if((b.st||0)>1||w<.85||hi>21)return;
  const g=B.g,code=houseKey(b,idx),key=mixSeed(code^Math.imul(i+1,2311)^Math.imul(k+1,8941)^idx);
  const [wall,trim,,,sash,iron]=housePaint(b,idx);
  const edge=bay-w;
  let arched=false;
  if(residential&&hi+.493<top-friezeClearance){
    const family=(code>>>12)%10;
    if(!flight&&edge>.59&&((family===3&&k<2)||(family===9&&k===0))){
      sunburst(B,x,hi+.023,w,trim,sash,key,true);
      arched=true;
    }else if(family===2||family===6){
      const W=Math.min(.559,edge/2-.156);
      if(W>.311&&!flight&&k<4){
        const tone=[0x2b4840,0x353736,0x3a4848,0x333d36][(code>>>5)&3];
        for(const side of pair)louvers(g,x+side*(w*.5+W*.5+.119),(hi+lo)/2,W,hi-lo+.013,tone);
      }
    }else if((k===0&&family!==3)||(k===1&&family<5)){
      valance(g,x,hi,w,trim,family===0||family===4);
    }
    if(!flight&&!arched)surround(g,x,w,bay,lo,hi,top,trim,houseSurface(wall),family,k,code);
    if(!flight&&k===0&&(family===5||family===8)){
      ironwork(g,x,lo+.011,w+.19,iron);
    }else if(k===0&&family===1){
      for(const d of pair)g.box(x+d*w*.405,lo-.159,.146,.113,.176,.134,trim,15);
    }
    if(k>=1&&key%9===4)g.face(x,lo+(hi-lo)*.77,.034,w,.026,sash);
  }else if(!residential&&!loft&&k===0&&key%3===1){
    g.box(x,hi+.153,.125,w+.291,.083,.116,0xb9a48a,15);
  }
  if(!flight&&key%(residential?17:11)===3&&(k!==0||!residential)){
    condenser(g,x,lo,w,key);
    B.stats.units++;
  }
  return arched;
}

// A cloth canopy has a sloping upper surface, a shaded underside,
// a scalloped front skirt and two folding arms. No false OPEN signs.
export function shopShade(B,w,y,ink,metal,seed){
  const {g}=B;
  if(w<4.01||w>11.6||!B.clear(0,.695,.58,y-.776,y+.089))return;
  const cloth=[0x214942,0x873836,0x304965,0x865432,ink][seed%5];
  const hi=0xede1c5,d=(seed&256)?1.026:.863,dh=.398;
  const count=Math.max(9,Math.round((w-.75)/.229)|1),span=(w-.75)/count;
  for(let i=0;i<count;i++){
    const x=(i-count/2)*span;
    const shade=i%2&&(seed&32)?hi:cloth;
    g.quad(x,y-dh,d,span,0,0,0,dh,-d+.094,shade);
    g.quad(x+span,y-dh-.012,d,-span,0,0,0,dh,-d+.094,muted(shade,.72));
    g.face(x+.5*span,y-dh-.086,d+.009,span+.001,.179,shade);
    g.face(x+.5*span,y-dh-.148,d+.011,span+.003,.019,hi);
    if(i%2===0)g.face(x+.5*span,y-dh-.178,d+.009,span*.76,.034,shade);
  }
  g.box(0,y-dh-.061,d,w-.74,.068,.058,dark,1,true);
  for(const sign of pair){
    const x=sign*(w/2-.425);
    g.box(x,y-dh-.077,d-.022,.042,.046,d-.143,metal,1,true);
    g.box(x,y-dh-.103,.168,.072,.284,.079,dark,0,true);
  }
  B.solid('shop canopy',0,y-dh-.186,d/2,w-.742,dh+.192,d);
  B.stats.canopies=(B.stats.canopies||0)+1;
  return true;
}
