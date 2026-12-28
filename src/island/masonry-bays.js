// Upper lights on apartment blocks and older masonry offices. The shell
// supplies the room, the reveal and the glass. This batch builds only the
// pieces one can see in relief from the pavement. No new material slots.
import {houseKey,muted,wedge} from './stonework.js';

const paints=[
  // Bed, cut stone, metalwork, spandrel.
  [0x866a52,0xd1b897,0x373532,0x785343],
  [0xa69178,0xe4d6bc,0x2d403b,0x875643],
  [0x776652,0xb9967b,0x372e2c,0x6f3c34],
  [0x868477,0xd7d0bc,0x445c58,0x4a605f],
  [0x857971,0xbdb7a9,0x373735,0x445252],
  [0x9f815f,0xd5b693,0x514433,0x86472e],
  [0x8f7b67,0xd1b594,0x333533,0x63574a]
];
const sides=[-1,1];

// A mitred vertical member joins the sill and head. Those two pieces
// already cap it, so emit the three visible faces without hidden ends.
function post(g,x,y,w,h,z,trim){
  g.face(x,y,z,w,h,trim,15);
  g.quad(x-w/2,y-h/2,0,0,0,z,0,h,0,trim);
  g.quad(x+w/2,y-h/2,z,0,0,-z,0,h,0,trim);
}

// Long ledges meet their neighbours end to end. Close them only where
// the wall itself finishes. The underside matters most from a bicycle.
function course(g,w,y,h,z,colour,first,last){
  g.face(0,y,z,w,h,colour,15);
  g.top(0,y+h/2,z*.5,w,z,colour);
  g.quad(-w/2,y-h/2,0,w,0,0,0,0,z,colour);
  if(first)g.quad(-w/2,y-h/2,0,0,0,z,0,h,0,colour);
  if(last)g.quad(w/2,y-h/2,z,0,0,-z,0,h,0,colour);
}

// Units at a tile seam use the same stone, finish, floor lines and style.
// Return blocks belong to the two physical ends only, never a shop boundary.
export function stoneRun(B,b,from,to,bay,offset,gf,pitch,n,top,first,last){
  const key=houseKey(b),family=key%5;
  const [bed,trim,metal,panel]=paints[family===0||family===2?((key>>>4)&1?5:family):
    family===3?3:family===4?4:((key>>>4)&1?6:1)];
  const g=B.g,width=(to-from)*bay;
  const lit=muted(trim,1.091),under=muted(bed,.69);
  const roof=top-gf-n*pitch<.615&&pitch>=2.6;
  const deco=family===3||family===4;
  if(pitch>=2.6){
    // Raised string course. The first apron may already be supporting
    // a sign or awning, so all projections start above street level.
    const band=family===2?2:1;
    if(n>band){
      const y=gf+pitch*band;
      course(g,width,y-.065,.147,.105,deco?bed:trim,first,last);
      course(g,width,y+.036,.061,.163,lit,first,last);
      g.face(0,y-.194,.009,width-.003,.1,under);
    }
    if(roof&&top-gf>2.76){
      const colour=deco?metal:trim;
      course(g,width,top-.422,.208,.153,colour,first,last);
      course(g,width,top-.27,.105,.246,deco?panel:bed,first,last);
      course(g,width,top-.156,.108,.335,deco?metal:lit,first,last);
      g.face(0,top-.221,.248,width-.002,.032,under);
      const teeth=Math.max(1,Math.round(bay/(deco?.66:.47)));
      for(let i=from*teeth;i<to*teeth;i++){
        g.box((i+.5)*bay/teeth-offset,top-.394,.214,.125,.151,.064,colour,15);
      }
    }
    if(!deco){
      const end=roof?top-.56:gf+n*pitch-.018;
      for(const d of sides){
        if(d<0?!first:!last)continue;
        const count=Math.round((end-gf-.07)/.419),h=(end-gf-.07)/count;
        for(let i=0;i<count;i++){
          const w=Math.min((i%2?.313:.459),bay*.212);
          const colour=i%3===0?muted(trim,.905):trim;
          const x=d*(width*.5-w*.5-.006),y=gf+.07+(i+.5)*h;
          g.face(x,y,.072,w,h-.017,colour,15);
          g.quad(x-w/2,y-(h-.017)*.5,0,w,0,0,0,0,.072,colour);
          g.quad(x-d*w*.5,y-(h-.017)*.5,.036-d*.036,0,0,d*.072,0,h-.017,0,colour);
        }
      }
    }
  }
  B.stats.apartments=(B.stats.apartments||0)+1;
  return {g,bed,trim,metal,panel,lit,under,roof,family};
}

// Shallow relieving arch. The tympanum sits above a *rectangular*
// opening, leaving the entire animated sash and its night light visible.
function relievingArch(t,x,y,w){
  const {g,bed,trim,lit,panel,under}=t,rx=w/2+.043;
  g.face(x,y+.094,.024,w+.08,.182,panel,15);
  // One continuous shadow under the stones, with a projecting key.
  for(let j=0;j<4;j++){
    const a=j*Math.PI*.25,b=(j+1)*Math.PI*.25;
    g.quad(x+rx*Math.cos(a),y+.014+.196*Math.sin(a),.131,
      rx*(Math.cos(b)-Math.cos(a)),.196*(Math.sin(b)-Math.sin(a)),0,0,0,-.11,bed);
  }
  for(let k=0;k<9;k++){
    const start=k*Math.PI/9+.011,stop=(k+1)*Math.PI/9-.011;
    const key=k===4;
    wedge(g,x,y+.014,key?.173:.132,key?.115:0,rx,.196,key?.178:.115,start,stop,
      key?lit:k%2?bed:trim,true);
  }
  g.box(x,y+.114,.164,.122,.205,.144,trim,15);
  g.box(x,y+.035,.176,w+.243,.071,.171,lit,15);
  g.face(x,y-.018,.025,w+.208,.027,under);
}

// Keep the fluting on its own side of the party pier. The adjoining
// unit might be culled, a porch or a completely different storefront.
function fluting(t,x,y,h,w,tall){
  const {g,bed,metal,panel,lit}=t;
  g.box(x,y,.064,w,h,.063,bed,15);
  g.face(x,y,.066,w*.67,h-.051,panel,1);
  for(const d of [-1,0,1]){
    const H=h*(d?.65:.92);
    g.box(x+d*w*.21,y,.094,w*.107,H,.031,d?metal:lit,1);
  }
  if(tall)g.face(x,y+h*.5-.026,.097,w*.69,.044,lit);
}

export function stoneWindow(t,x,w,bay,lo,hi,top,level,index,flight){
  const {g,trim,bed,metal,panel,lit,under,family,roof}=t;
  const height=hi-lo,y=(hi+lo)*.5,depth=flight?.063:.122;
  const spare=top-hi-(roof?.558:.025),breadth=(bay-w)*.5;
  const deco=family===3||family===4;
  const surround=deco?muted(trim,.871):trim;
  const jamb=flight?.061:deco?.112:.085;
  // A bedding joint in the shade of the sill and two returns
  // into the recess. Keep even the smallest bay clear of its neighbour.
  const sill=flight?.091:deco?.151:.179;
  g.box(x,lo-.054,sill,w+(flight?.16:.281),.11,sill,flight?trim:deco?metal:lit,15);
  g.face(x,lo-.138,.019,w+.21,.062,under);
  for(const d of sides){
    const side=x+d*(w+jamb)*.5;
    post(g,side,y,jamb,height,depth,surround);
    g.face(x+d*(w*.5-.015),y,.044,.041,height,metal,1);
    if(!flight&&!level&&breadth>.44)g.face(side+d*.018,y,depth+.004,.026,height,lit,15);
  }
  g.face(x,y,.027,w,.048,metal,1);
  if(height>1.15&&family!==4&&level<3){
    // Narrow upper divided lights; the lower sash is a clear sheet.
    for(const d of sides)g.face(x+d*w/6,y+height*.25,.028,.019,height*.5,metal);
    if(family===2)g.face(x,y+height*.25,.031,w,.024,metal);
  }
  if(flight||spare<.315||height<1.24){
    const h=Math.min(spare,.117);
    if(h>.012)g.box(x,hi+h*.5,.082,w+.18,h,.081,trim,15);
    return;
  }
  if(!deco){
    if(level===0){
      for(const d of sides)g.box(x+d*(w*.5-.062),lo-.195,.142,.123,.165,.141,bed,15);
    }
  }
  if((family===0&&level<2||family===2&&level===0)&&spare>.411){
    relievingArch(t,x,hi,w);
  }else if(family===1&&level===0&&spare>.505){
    g.box(x,hi+.087,.156,w+.285,.165,.152,bed,15);
    g.box(x,hi+.169,.229,w+.412,.068,.226,lit,15);
    for(const d of sides){
      g.beam(x+d*(w*.5+.164),hi+.174,.215,x,hi+.396,.076,trim);
      g.beam(x+d*(w*.5+.216),hi+.21,.26,x,hi+.45,.055,lit);
    }
    g.box(x,hi+.25,.235,.138,.13,.231,trim,15);
  }else if(deco){
    g.box(x,hi+.08,.148,w+.27,.155,.147,bed,15);
    if(family===3&&breadth>.49){
      fluting(t,x-bay*.5+(breadth-.12)*.5,hi-.463,1.363,Math.min(.356,breadth-.19),!level);
    }else{
      g.box(x,hi+.197,.115,w*.816,.091,.11,panel,1);
      for(const d of sides)g.face(x+d*w*.38,hi+.206,.119,.053,.08,lit);
    }
  }else{
    g.box(x,hi+.075,.147,w+.228,.142,.145,trim,15);
    g.box(x,hi+.166,.187,w+.311,.048,.184,lit,15);
    if(family!==2)g.box(x,hi+.127,.168,.154,.243,.164,trim,15);
  }
}
