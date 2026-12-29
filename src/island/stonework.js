// A whole house shares one set of materials, even when its street edge
// crosses two streaming tiles. Keys describe styles, not real addresses.
// Bed brick or field stone, trim, stair stone, door paint, sash, iron.
// Four finishes share the city surface and the pedestrian-scale skin.
// Door colours retain their original twelve-house sequence. A change
// to the stone must not recolour a subscriber’s door on the paper route.
// The first channel uniquely identifies the surface within these sets.
const brick = [
  [0x9b503c,0xceb295,0x9b8370,0x29443c,0x23211e,0x23252a],
  [0x904d3e,0x9f775f,0x846457,0x342420,0xe7ded1,0x212425],
  [0xa25643,0xdac4a5,0xae9380,0x162f36,0xefe5cd,0x1a2124],
  [0x824939,0xc2a788,0x956f58,0x782f24,0x2c231d,0x1e2122],
  [0x824337,0x9e704f,0x916a54,0x181d25,0x241f1d,0x191f1f],
  [0x784135,0xa58871,0x826858,0x473127,0xede2c8,0x272325],
  [0x944732,0xd3b499,0x9b806e,0x214444,0x282223,0x172727],
  [0x884b39,0xd8cdbd,0x937865,0x283a58,0xece0d1,0x152422],
  [0xa06d4f,0xd6bda5,0x836d5a,0x29444e,0x292425,0x1f2527]
];
const limestone = [
  [0xada795,0xe8ddc4,0xa99c87,0x3f2421,0x30323a,0x24292a],
  [0xcac2b1,0xf8efd9,0xb3a18f,0x2a4e48,0x222827,0x232724],
  [0xcdad87,0xe7cca6,0x987c65,0x752e2b,0x272727,0x281d18],
  [0xb6997d,0xcdb296,0x9c8a79,0x29443c,0xf5eedc,0x1d1c1f],
  [0xd5c5a7,0xf5edd9,0xab9982,0x342420,0x3c2e26,0x21221f]
];
const brownstone = [
  [0x926649,0x865f47,0x815a41,0x162f36,0x1f1a18,0x241919],
  [0x885e4c,0xa47c66,0x765345,0x782f24,0xd1c0ac,0x151b1d],
  [0x754939,0x79503e,0x6c4a38,0x181d25,0x201a17,0x151b1d],
  [0x8f6659,0x926b58,0x836050,0x473127,0x2d2324,0x171e20],
  [0x9f7359,0xb2927e,0x976d51,0x214444,0xede2ce,0x241d19],
  [0x785447,0x8b6954,0x826551,0x283a58,0x211f1e,0x18181b]
];
const limewash = [
  [0xd7d6cd,0xe8ddcb,0xb0a08a,0x29444e,0x22272d,0x1a2020],
  [0xafb6ae,0xe3deca,0x928c7c,0x3f2421,0x2c312f,0x2b2b2a],
  [0xe5dbbf,0xf3e9d0,0xb9a789,0x2a4e48,0x213839,0x1c2124],
  [0xbaa599,0xe5dcd1,0x927965,0x752e2b,0xe1d6c9,0x151a1e]
];
const masonry = [brick,limestone,brownstone,limewash];
const finishes = masonry.flat();
const surface = new Map(masonry.flatMap((rows,i)=>rows.map(([wall])=>[wall,i])));
export const houseSurface=wall=>surface.get(wall)??0;

// A finish can be carried by the spare high bits of a row facade or by
// a constant UV offset on its porch quad. Preserve both local UV axes.
export const wallOffset=wall=>2*houseSurface(wall);

export function mixSeed(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
// One OSM perimeter sometimes has several adjoining houses. Count from
// the left when facing the doors. Only vary the finish and the joinery;
// keep the edge, window axes, landings and building identity intact.
export const frontsOn=length=>Math.max(1,Math.round(length/9.6));
export const firstBay=(unit,count,bays)=>Math.round(unit*bays/count);
export function houseKey(b,unit=0){
  const key=mixSeed((b.osm||b.s)^946);
  if(!unit)return key;
  const variant=mixSeed(key^Math.imul(unit,0x9e3779b9));
  const joinery=((key>>>8)+unit*((key&1)?3:1))%4;
  return ((variant&~0x300)|(joinery<<8))>>>0;
}
export function housePaint(b,unit=0){
  const base=houseKey(b);
  // Both strides visit all twenty-four palettes before repeating.
  return finishes[(base+unit*((base>>>10)&1?7:5))%finishes.length];
}

// Draw a wedge between two concentric ellipses. Angled faces are in the
// batch's local frame; the ring has two separate radii and a real intrados.
export function wedge(g,x,y,z,h,rx,ry,th,a,b,colour,block){
  const u=Math.cos(a),v=Math.sin(a),U=Math.cos(b),V=Math.sin(b);
  const X=x+rx*u,Y=y+ry*v,A=x+rx*U,B=y+ry*V;
  const dx=th*u,dy=th*v;
  g.quad(X,Y,z,dx,dy,0,A-X,B-Y,0,colour,block?15:0);
  const k=(g.count-2)*3;
  g.p[k]+=g.a*(U-u)*th;
  g.p[k+1]+=(V-v)*th;
  g.p[k+2]+=g.b*(U-u)*th;
  if(!h)return;
  g.quad(X,Y,z,A-X,B-Y,0,0,0,-h,colour);
  const w=rx+th,t=ry+th;
  g.quad(x+w*u,y+t*v,z,0,0,-h,w*(U-u),t*(V-v),0,colour);
}
export function fan(g,x,y,w,paint,trim,number){
  const a=.5*w+.024, b=.464, step=Math.PI/14;
  for(let i=0;i<14;i++){
    const t=i*step,ca=Math.cos(t),sa=Math.sin(t),cb=Math.cos(t+step),sb=Math.sin(t+step);
    const glass=i%4===0?0x705641:0x4a4240;
    g.quad(x,y,.096,ca*a,sa*b,0,cb*a,sb*b,0,glass,2);
    // Collapse one corner on the outer arc to form a triangle.
    const k=(g.count-2)*3;
    g.p.copyWithin(k,k+3,k+6);
    wedge(g,x,y,.168,.062,a-.051,b-.047,.057,t,t+step,paint);
    if(i%2)g.beam(x,y,.14,x+a*ca,y+b*sa,.018,paint);
  }
  for(let i=0;i<11;i++){
    const t=i*Math.PI/11,keystone=i===5;
    const lip=keystone?.308:.256;
    wedge(g,x,y,lip,.183,a+.002,b,.136+(keystone?.066:0),t+.003,t+Math.PI/11-.003,i%2||keystone?trim:muted(trim),true);
  }
  g.box(x,y+.015,.206,w+.15,.082,.116,paint);
  // Stand clear of the radial bar that passes through the centre.
  g.box(x,y+.167,.182,.357,.19,.057,paint);
  g.face(x,y+.167,.2,.344,.18,number<<16,13);
}
// A shallow elliptical transom, fitted above an existing rectangular
// sash. Light comes through fan-shaped pieces of amber and smoky glass.
// The stone blocks return into the wall and project over the glazing.
// Do not extend the painted glass down over the moving scene in the sash.
export function sunburst(B,x,y,w,trim,sash,seed,upper){
  const g=B.g;
  const a=.5*w+.033,b=Math.min(.286,a*.354);
  const glass=upper?.032:.081,bead=upper?.071:.121;
  const face=upper?.158:.234,depth=face-(upper?.006:.041);
  const frame=muted(sash,.71),sand=muted(trim,.864);
  const count=9,delta=Math.PI/count;
  const warm=(seed&3)!==0;
  for(let j=0;j<count;j++){
    const t=delta*j,l=t+delta;
    const X=a*Math.cos(t),Y=b*Math.sin(t);
    const dark=j%3===1;
    const panel=warm?(dark?0x644838:0x8c704b):(dark?0x313b43:0x455258);
    g.quad(x,y,glass,X,Y,0,a*Math.cos(l),b*Math.sin(l),0,panel,2);
    const k=(g.count-2)*3;
    g.p.copyWithin(k,k+3,k+6);
    wedge(g,x,y,bead,0,a-.039,b-.038,.04,t,l,frame);
    if(j===2||j===4||j===5||j===7){
      const scale=.009/Math.hypot(X,Y);
      g.quad(x+Y*scale,y-X*scale,bead-.008,X,Y,0,-2*Y*scale,2*X*scale,0,frame);
    }
    const key=j===4,extra=key?.047:0,th=.132+extra;
    wedge(g,x,y,face+extra,depth+extra,a,b,th,t+.006,l-.006,
      j%2?sand:trim,true);
    if(key)for(const dir of [-1,1]){
      // Real cheeks on the projecting central keystone.
      const r=dir>0?t+.006:l-.006,dx=Math.cos(r),dy=Math.sin(r);
      g.quad(x+a*dx,y+b*dy,dir>0?face+extra:face-depth,0,0,-dir*(depth+extra),dx*th,dy*th,0,sand,15);
    }
  }
  g.box(x,y+.006,bead+.016,w+.124,.069,bead,frame);
  g.box(x,y+.026,bead+.022,.093,.089,.045,0xa9804e,1);
  for(const dir of [-1,1]){
    g.box(x+dir*(a+.063),y+.002,face+.009,.186,.092,depth+.008,trim,15);
  }
  const id=upper?'archedSashes':'archedParlours';
  B.stats[id]=(B.stats[id]||0)+1;
}

export function muted(col,t=.82){
  // Highlighted limestone can exceed 255. Clamp before packing, otherwise
  // one bright red channel wraps to black and the bevel turns cyan.
  const r=Math.min(255,Math.round((col>>16)*t));
  const g=Math.min(255,Math.round(((col>>8)&255)*t));
  const b=Math.min(255,Math.round((col&255)*t));
  return (r<<16)|(g<<8)|b;
}
// Profiles articulated at real storey heights. Shortening one of these
// pieces must not move a window, the fire escape, or any collision.
export function cornice(g,span,h,seed,trim,iron){
  const lip=(seed>>5)&1?0x45423a:muted(trim,.76);
  const fascia=seed%3?lip:iron;
  g.box(0,h-.36,.172,span,.321,.171,fascia,15);
  g.box(0,h-.58,.105,span,.092,.11,muted(lip,.65),15);
  g.box(0,h-.211,.294,span+.016,.104,.291,lip,15);
  g.box(0,h-.114,.415,span+.029,.087,.414,fascia,15);
  g.box(0,h-.048,.459,span+.022,.069,.463,lip,1);
  const profile=(seed>>>15)%4;
  if(profile===0||profile===2){
    // Italianate bracket pairs frame recessed panels. At the ends the
    // pilasters return against the party wall instead of hanging over it.
    const panels=Math.max(2,Math.round(span/(profile===0?1.81:2.56)));
    const pitch=(span-.414)/panels;
    const high=profile===0?trim:0x426059;
    const low=muted(fascia,.59);
    g.box(0,h-.523,.25,span,.054,.24,high,15);
    g.box(0,h-.624,.115,span,.098,.106,fascia,15);
    for(let j=0;j<=panels;j++){
      const x=(j-panels*.5)*pitch,edge=j===0||j===panels;
      const face=edge?high:lip;
      g.box(x,h-.449,.282,.244,.446,.225,face,15);
      g.box(x,h-.611,.336,.192,.121,.243,face,15);
      g.box(x,h-.284,.416,.276,.147,.276,face,15);
      g.box(x,h-.439,.369,.125,.201,.125,face,15);
      g.face(x,h-.45,.373,.054,.154,muted(face,.72));
      if(j===panels)break;
      const u=x+pitch*.5;
      g.face(u,h-.376,.177,pitch-.326,.217,low);
      g.face(u,h-.382,.18,pitch-.399,.155,lip);
      if(profile===0){
        g.box(u,h-.373,.209,pitch-.533,.087,.038,high,15);
      }else{
        g.face(u,h-.37,.188,pitch-.536,.141,low,3);
        g.face(u,h-.372,.195,.08,.143,high);
      }
    }
    return;
  }
  if(profile===3){
    // A lighter dentil course on the smaller houses.
    const teeth=Math.max(7,Math.round(span/.276));
    g.face(0,h-.47,.177,span,.078,muted(trim,.61),15);
    for(let i=0;i<teeth;i++)
      g.box(span*((i+.5)/teeth-.5),h-.312,.271,.126,.127,.104,trim,15);
    return;
  }
  const n=Math.max(3,Math.round(span/.526));
  for(let i=0;i<n;i++){
    const x=span*((i+.5)/n-.5),flank=i===0||i===n-1;
    g.box(x,h-.364,flank?.358:.27,flank?.19:.106,.257,flank?.212:.121,lip,15);
    if(flank)g.box(x,h-.56,.264,.222,.14,.238,fascia,15);
  }
}

// Wet downpipes wrap past the string course; the shoe discharges into
// the stone heel. Use a folded three-sided section instead of a round tube.
export function downpipe(g,x,h,tint){
  const metal=0x473d35;
  g.box(x,h*.5,.141,.077,h-.24,.097,tint,1);
  g.face(x-.026,h*.5,.143,.011,h-.24,0x887565,1);
  g.box(x,.22,.173,.117,.296,.139,metal,1);
  for(let y=.47;y<h-.22;y+=2.86){
    g.box(x,y,.167,.114,.054,.155,metal,1);
    g.face(x,y,.168,.164,.021,tint);
  }
  g.box(x,h-.078,.186,.121,.125,.185,metal,1);
}


// Real wall-hugging stems. Drooping sprays have unequal lengths and
// slightly different planes so a changing camera can see the separation.
export function climber(g,s,w,bay,h,gf,side){
  if(h<5.6 || (s>>>9)%9>=3 || bay<2.18)return;
  const right=(s>>>4)&1?side:-side;
  const X=right*(w*.5-.238),tall=Math.min(h-.89,4.62+((s>>>10)%65)*.119);
  let x=X,y=.234;
  const k=Math.ceil(tall/.694),step=(tall-y)/k;
  for(let i=0;i<k;i++){
    const seed=mixSeed(s+8405*i),t=(seed&255)/255,yn=y+step;
    const xn=X+right*(.12-.252*t);
    g.beam(x,y,.147,xn,yn,.054-i/k*.033,0x513729);
    const fall=Math.min(1.54,yn,.77+t*.81),spread=.79+.77*t;
    const tint=((((s>>>8)%121)+48+(seed>>>7)%85)&255)<<16|(seed&0xffff);
    const width=Math.min(bay*.59,spread);
    g.quad(xn-(.5+right*.10)*width,yn-fall+.058,.196+(.023*t),width,-.09*right,.039*(t-.55),0,fall,-.029,tint,108+seed%4);
    if(i>1&&(yn>gf-.25&&y<gf+.35||i===k-1)){
      const d=Math.min(w*.45,bay*((seed>>>12)%7+2)/7);
      const height=i===k-1?yn:gf+.16;
      g.beam(xn,yn,.205,xn-d*right,height,.028,0x392721);
      for(let u=.37;u<d;u+=.509){
        const a=mixSeed(seed+Math.round(u*100)),f=.572+(a%140)*.006;
        g.face(xn-u*right,yn+u/d*(height-yn)-f*.44,.254+(a%13)*.003,1.28,f,tint,108+(a>>>7)%4);
      }
    }
    x=xn;y=yn;
  }
}
