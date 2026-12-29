// Local coordinates match BlockBatch. The roof, its struts and the head of
// the door share the same anchor. None of this moves an entrance or its steps.
import {muted} from './stonework.js';
import {mailSlot} from './entry-panels.js';

const pair=[-1,1],gold=0xbf9157;

// Both strips have outward winding. The same signed-distance profile is
// also used by the trim shadow pass, so the gaps between bars let light in.
export function grille(g,x,y,z,d,h,dy,ink,id=238){
  g.quad(x-.007,y,z,0,dy,d,0,h,0,ink,id);
  g.quad(x+.007,y+dy,z+d,0,-dy,-d,0,h,0,ink,id);
}

export function hallLight(g,x,y,steel,dark,s){
  const aged=s%3===1?0x8b6342:steel;
  const z=.408;
  g.box(x,y+.124,.252,.107,.185,.134,steel,1,true);
  g.box(x,y+.173,z+.016,.042,.047,.227,aged,1,true);
  if((s&4)===0){
    // Leave the side panes visible along the street. The old vertical
    // iron plates covered the whole depth of the lantern.
    const glass=s%2?0xf1c18d:0xffd499;
    g.face(x,y,z+.073,.145,.263,glass,240);
    g.quad(x+.073,y-.131,z-.073,-.146,0,0,0,.263,0,steel);
    g.box(x,y-.137,z+.101,.186,.046,.201,steel,1,true);
    g.box(x,y+.139,z+.112,.213,.039,.223,steel,1,true);
    g.box(x,y+.169,z+.091,.177,.037,.186,aged,1,true);
    for(const side of pair){
      const u=x+side*.072;
      g.quad(u,y-.131,z+side*.073,0,0,-side*.146,0,.263,0,muted(glass,.84),2);
      for(const end of pair)g.box(u,y,z+.012+end*.073,.022,.273,.024,steel,1,true);
    }
    g.face(x,y,z+.091,.011,.251,aged,1);
    g.face(x,y-.052,z+.092,.14,.011,aged,1);
  }else{
    // A tapered, six-sided gaslight and cap. The cross bars reach each
    // other at the corners, even on the side facing the brick reveal.
    g.lathe(x,z,6,[
      [y-.226,.003,aged],[y-.186,.044,aged],[y-.165,.044,steel],
      [y-.144,.088,aged],[y-.118,.083,steel]
    ]);
    g.lathe(x,z,6,[
      [y+.105,.112,steel],
      [y+.118,.137,aged],[y+.141,.131,steel],[y+.191,.061,steel],
      [y+.207,.026,aged],[y+.218,.023,aged],[y+.23,0,aged]
    ]);
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,X=Math.sin(a),Z=Math.cos(a);
      const dx=Math.sin(a+Math.PI/3)-X,dz=Math.cos(a+Math.PI/3)-Z;
      const r=.083,R=.112;
      // One continuous shell. No opaque wall 2 mm behind a lit pane,
      // which used to show through the glass from across the road.
      for(const [start,end] of [[0,.087],[.087,.913],[.913,1]]){
        const u=X+start*dx,v=Z+start*dz,w=end-start;
        const glass=w>.5;
        g.quad(x+u*r,y-.118,z+v*r,w*r*dx,0,w*r*dz,
          u*(R-r),.223,v*(R-r),glass?(s%3?0xffcf8f:0xffbf7c):steel,glass?240:1);
        const k=(g.count-2)*3,h=w*(R-r);
        g.p[k]+=(g.a*dx-g.b*dz)*h;
        g.p[k+2]+=(g.b*dx+g.a*dz)*h;
      }
    }
  }
  g.box(x,y-.171,z+.029,.056,.046,.058,dark,1,true);
}

// Copper and zinc hoods have four or five folded standing seams. They
// drain away from the wall. Never bridge the head of a neighbouring bay.
export function entranceRoof(B,x,y,w,run,s,steel,trim,arch){
  const g=B.g,top=y+2.633;
  const type=(s>>>9)%8,span=w+.742;
  if(arch||w<1.04)return;
  const d=Math.min(run-.055,1.31);
  if(type>2||d<.965||y>1.198){
    if(type===4||type===6)return;
    // Alternating coursed and bracketed hoods. The dentils are set
    // below the projecting drip moulding, not in front of the glass.
    g.box(x,top+.109,.345,span,.063,.286,trim,15);
    g.box(x,top+.049,.292,span-.058,.029,.2,muted(trim,.71),15);
    for(const side of pair){
      const X=x+side*(w*.5+.081);
      g.box(X,top-.084,.343,.141,.258,.161,trim,15);
      g.box(X,top-.162,.368,.098,.146,.134,muted(trim,.88),15);
      g.box(X,top-.022,.4,.156,.065,.144,trim,15);
    }
    for(let j=-3;j<=3;j++)g.box(x+j*w/7.8,top+.022,.326,.065,.061,.062,trim,15);
    return;
  }
  for(const side of [-1,0,1])for(const dist of [.45,d-.129]){
    if(!B.clear(x+side*(span*.5-.191),dist,.219,y+2.185,top+.208))return;
  }
  const ink=type===0?0x30514a:type===1?0x48504d:0x4d342c;
  const cap=muted(ink,1.29),interior=muted(ink,.834);
  const high=top+.071,low=y+2.467,w2=span/2,length=d-.242;
  const gap=high-low;
  g.box(x,high-.021,.336,span,.093,.254,ink,1,true);
  // Upper surface and soffit. The board and the ironwork are opaque.
  g.quad(x-w2,low,d,span,0,0,0,gap,-length,ink,1);
  g.quad(x-w2,high-.033,.242,span,0,0,0,-gap,length,interior,1);
  const n=4+type%2;
  for(let j=0;j<=n;j++){
    const p=x+(j/n-.5)*(span-.026);
    g.quad(p-.012,low+.017,d,.024,0,0,0,gap,-length,cap,1);
    g.quad(p+.012,low+.017,d,0,-.06,0,0,gap,-length,ink);
    g.quad(p-.012,low-.043,d,0,.06,0,0,gap,-length,ink);
  }
  g.box(x,low-.019,d+.033,span+.018,.086,.079,steel,1,true);
  g.box(x,low+.024,d+.044,span+.029,.021,.097,cap,1,true);
  g.box(x,low-.068,d+.035,span-.038,.016,.076,cap,1,true);
  for(const side of pair){
    const u=x+side*(w*.5+.106);
    g.box(u,y+2.332,.311,.084,.311,.173,steel,1,true);
    g.box(u,low-.057,d-.031,.056,.067,d-.251,steel,1,true);
    g.box(u,low-.131,d-.046,.064,.085,.067,gold,1,true);
    grille(g,u,y+2.252,.297,d-.41,.083,.104,steel,239);
    g.quad(u-.021,y+2.227,.28,0,.125,d-.394,0,.04,0,steel,1);
    g.quad(u+.021,y+2.352,d-.114,0,-.125,.394-d,0,.04,0,steel,1);
    for(let j=0;j<3;j++){
      const t=(j+.5)/3;
      g.box(u,low-.043+t*gap*.5,d-length*t,.038,.087+t*gap,.038,steel,1,true);
    }
  }
  B.solid('door hood',x,y+2.368,(d+.048)*.5,span+.03,.45,d+.048);
  B.stats.hoods=(B.stats.hoods||0)+1;
}

// Letterbox, thumb latch and a loose brass ring on the painted panel.
export function doorFurniture(g,x,y,w,s,glazed=false){
  const shadow=0x503724,bronze=s%4===0?0x906341:gold,lip=muted(bronze,1.19);
  const u=x+w*.408;
  mailSlot(g,x,y,w,bronze);
  g.box(u,y+.982,.118,.076,.22,.032,bronze,1);
  g.box(u,y+1.032,.182,.032,.028,.068,shadow,1,true);
  g.box(u-.052,y+1.032,.192,.142,.027,.031,bronze,1,true);
  g.face(u,y+.93,.121,.018,.029,shadow);
  if(glazed)return;
  if(s%7===0){g.face(x,y+1.584,.116,.516,.516,0x264b34,17);return;}
  if(s%3===0)return;
  g.box(x,y+1.574,.108,.111,.099,.023,shadow,1);
  g.box(x,y+1.571,.152,.094,.044,.055,lip,1);
  g.box(x,y+1.408,.13,.059,.056,.048,bronze,1);
  for(let i=0;i<10;i++){
    const a=(i-.5)*Math.PI/5,t=a+Math.PI/5;
    g.beam(x+.077*Math.cos(a),y+1.49+.084*Math.sin(a),.148,
      x+.077*Math.cos(t),y+1.49+.084*Math.sin(t),.02,i<5?lip:bronze);
  }
}
