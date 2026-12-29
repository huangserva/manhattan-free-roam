// The four profiles are inferred street furniture, not surveyed addresses.
// Keep all joinery in the host frontage's metre frame and existing draw.
import {muted,wedge} from './stonework.js';
import {gardenDoor} from './loggia.js';
import {bevel} from './entry-panels.js';

const sides=[-1,1], brass=0xc19358, bronze=0x806344;
const circle=Math.PI*2;

// Inset panel and local highlights on a moulded, bevelled edge.
function panel(g,x,y,z,w,h,paint){
  g.face(x,y,z,w,h,muted(paint,.48));
  g.face(x,y,z+.004,w-.047,h-.051,paint);
  g.face(x,y-h*.5+.023,z+.008,w-.013,.022,muted(paint,1.24));
  g.face(x,y+h*.5-.02,z+.007,w-.053,.031,muted(paint,.72));
}

// Pair of independent leaves. Single operable doors retain their original
// hinge, mail slot and one-piece backing in passage.js.
export function pairOfDoors(g,x,y,w,paint,seed){
  const glass=(seed>>>4)%4!==1,metal=seed%3?brass:bronze;
  const wing=.5*w,span=wing-.171,stop=muted(paint,1.29);
  for(const sign of sides){
    const u=x+sign*wing*.5;
    g.face(u,y+1.109,.097,wing-.008,2.217,paint);
    g.face(u,y+.117,.108,wing-.123,.129,bronze,1);
    panel(g,u,y+.536,.102,span+.026,.597,paint);
    if(glass){
      // Deep reveals, patterned privacy glass and a bottom bevel.
      const Y=y+1.559;
      g.face(u,Y,.108,span+.052,1.119,muted(paint,.43));
      g.face(u,Y,.114,span-.021,1.034,seed&2?0x917750:0x6c5955,255);
      for(const i of sides){
        g.box(u+i*span*.5,Y,.151,.039,1.102,.047,stop);
        g.box(u,Y+i*.526,.149,span,.037,.052,stop);
      }
      if(seed%2)for(const k of [-1,1])g.face(u,Y+k*.255,.13,span,.019,paint);
      else{
        for(const k of [-1,1]){
          g.beam(u+k*(span-.036)*.5,Y,.144,u,Y+.437,.017,paint);
          g.beam(u,Y-.437,.144,u+k*(span-.036)*.5,Y,.017,paint);
        }
      }
    }else{
      panel(g,u,y+1.552,.104,span+.019,1.023,paint);
      g.face(u,y+1.552,.117,span*.76,.862,paint,19);
    }
    const handle=x+sign*.094;
    g.face(handle,y+1.05,.116,.073,.331,muted(metal,.79),1);
    g.box(handle,y+1.054,.193,.031,.242,.031,metal,1,true);
    for(const k of sides)g.box(handle,y+1.054+k*.107,.195,.042,.037,.081,metal,1,true);
  }
  g.box(x,y+1.11,.127,.042,2.219,.037,muted(paint,.63));
  g.box(x+wing*.5,y+.933,.145,wing*.575,.083,.052,metal,1);
  g.face(x+wing*.5,y+.915,.15,wing*.461,.022,0x35241a);
}

// A leaded, backlit panel travels with the single door. It fits above
// the letter opening, clear of the lever and both transom styles.
export function leadedLight(g,x,y,w,paint,seed){
  const mid=y+1.561,width=Math.min(.71,w*.579),edge=width*.5;
  const frame=muted(paint,1.27),lead=seed&8?0x593d25:0x23282b;
  const colour=seed&32?0x9b7447:0x627277;
  const glass=seed&4?0x937646:0x625c4d;
  // A bevel on the four sides only. A painted backing just behind
  // the glass could hide a whole pane when seen from the street.
  bevel(g,x,mid,width+.168,1.079,.091,.077,.061,frame);
  g.face(x,mid,.119,width,.927,colour,255);
  for(const sign of sides){
    const u=x+sign*(edge-.061);
    g.box(x+sign*(edge+.012),mid,.154,.037,.95,.041,frame);
    g.box(x,mid+sign*.46,.155,width+.058,.042,.049,frame);
    g.face(u,mid,.14,.015,.922,lead);
    g.face(x,mid+sign*.394,.14,width,.017,lead);
    if((seed>>>7)&1){
      g.quad(u-.013,mid,.14,.026,0,0,x-u,.393,0,lead);
      g.quad(x-.013,mid-.393,.14,.026,0,0,u-x,.393,0,lead);
    }else{
      g.face(x+sign*width*.132,mid,.14,.018,.926,lead);
    }
  }
  const R=width*.113;
  // A small coloured diamond with a dark soldered surround.
  g.quad(x,mid-R*1.53,.144,R,R*1.53,0,-R,R*1.53,0,lead);
  g.quad(x,mid-R*1.28,.157,R*.805,R*1.28,0,-R*.805,R*1.28,0,glass,2);
}

// Four offset blocks make the shadow of each bracket read at cycling
// speed without an extrusion for every flute.
export function architrave(g,x,y,w,c,light,paired){
  const inset=muted(c,.65),side=w*.5+.115,top=y+2.633;
  for(const sign of sides){
    const u=x+sign*side;
    const shaft=y+1.283;
    g.box(u,shaft,.248,.164,1.973,.122,c,15);
    if(paired){
      for(const t of [-1,0,1])g.face(u+t*.043,shaft,.252,.017,1.861,inset);
    }else{
      g.box(u,shaft,.257,.091,1.884,.054,light,15);
      g.face(u,shaft,.261,.048,1.835,muted(c,.92));
    }
    g.box(u,y+.315,.284,.216,.095,.147,c,15);
    g.box(u,top-.359,.272,.174,.139,.174,light,15);
    g.box(u,top-.303,.311,.221,.091,.198,c,15);
    g.box(u,top-.218,.357,.169,.109,.156,light,15);
    g.box(u,top-.119,.404,.229,.124,.226,c,15);
  }
  g.box(x,top-.034,.433,w+.564,.085,.255,light,15);
  g.box(x,top+.063,.412,w+.61,.134,.288,c,15);
  g.face(x,top+.071,.416,w+.526,.074,muted(c,.77));
  g.box(x,top+.144,.475,w+.72,.056,.389,light,15);
}

// One railing across each full-height parlour sash. The returns and
// handrail have a silhouette in grazing views from either end of the block.
function guard(g,x,y,w,iron,seed){
  const half=w*.5,lip=muted(iron,1.45),inner=w-.085,h=.858;
  const count=Math.max(4,Math.round(inner/.292));
  const spacing=inner/count;
  for(const side of sides){
    const u=x+side*(half-.042);
    g.box(u,y+.472,.398,.046,.944,.045,iron,1,true);
    g.box(u,y+h,.391,.039,.047,.338,iron,1,true);
    g.box(u,y+.93,.414,.071,.051,.074,seed&2?bronze:lip,1,true);
    g.box(u,y+.073,.391,.029,.029,.329,iron,1,true);
    g.box(u,y+.42,.249,.022,.694,.021,iron,1,true);
  }
  g.box(x,y+h,.403,w,.047,.049,lip,1,true);
  for(const level of [.093,.267,.671,.794])g.face(x,y+level,.387,inner,.022,iron,1);
  // The flat pierced faces in the middle are only 17mm thick; give
  // physical depth to the heavier posts and top bar.
  const pierced=(seed&8)!==0;
  for(let j=0;j<count;j++){
    const u=x-inner*.5+spacing*(j+.5);
    g.face(u,y+.469,.393,.025,.764,iron,1);
    if(j>0)g.face(u-.5*spacing,y+.46,.381,.017,.734,iron,1);
    if(pierced){
      for(let k=0;k<8;k++){
        wedge(g,u,y+.469,.397,0,spacing*.407,.19,.021,circle*k/8,circle*(k+1)/8,iron);
      }
    }else{
      for(const sign of sides){
        const X=u+sign*spacing*.43;
        g.quad(u-.011,y+.28,.399,.022,0,0,X-u,.189,0,iron,1);
        g.quad(X-.011,y+.469,.399,.022,0,0,u-X,.19,0,iron,1);
      }
      g.face(u,y+.47,.404,.051,.073,seed%3?lip:bronze,1);
    }
  }
}

export function frenchWindows(B,x,y,w,seed,trim,sash,iron,foot,style){
  const {g}=B,head=3.592+(style%3)*.052,W=w+.4;
  const tread=muted(trim,.87);
  // Use one surface behind both leaves, so the salon stays in one
  // piece as the rider passes the meeting rail.
  gardenDoor(g,x,y,w,head-y,trim,sash,seed);
  for(const side of sides){
    g.box(x+side*(w*.5+.133),(head+y)*.5,.178,.088,head-y,.131,trim,15);
    g.box(x+side*(w*.5+.126),head-.092,.241,.125,.183,.099,trim,15);
    g.face(x+side*(w*.5+.11),head+.061,.218,.034,.12,muted(trim,.69));
    g.face(x+side*w*.255,(head+y+2.219)*.5,.091,.027,head-y-2.219,sash);
  }
  g.box(x,head+.067,.194,W,.163,.121,tread,15);
  g.box(x,head+.179,.287,W+.036,.073,.237,trim,15);
  g.box(x,y-.057,.433,W,.122,.412,trim,15,true);
  g.box(x,y-.146,.304,W-.052,.063,.279,tread,15);
  const span=y-foot-.309;
  if(span>.196){
    const Y=foot+.059+span*.5;
    g.face(x,Y,.071,w-.134,span,0x4d4037,3);
    g.face(x,Y,.131,w-.134,span,iron,12);
    g.box(x,foot+.057,.204,w-.025,.083,.16,trim,15);
    for(const side of sides)g.box(x+side*(w*.5-.046),Y,.164,.062,span,.108,trim,15);
  }
  guard(g,x,y,W-.064,iron,style);
  B.solid('parlour ironwork',x,y-.122,.2165,W,.122+.959,.433);
}
