import {M,brass,black,charcoal,cream,gold,milk,steel} from './parts.js';
import {tiles} from './prints.js';

const sides=[-1,1];
const mint=0x7cfcd6;
// Cut the two sloping awnings independently. The central opening and sign
// stay visible from the opposite pavement and from the cyclist's eye height.
function fabric(b,side){
  const {body,accent,variant,canopy}=b.t.front;
  const market=canopy==='market', n=market?7:(variant%2?9:11),width=2.323/n;
  for(let j=0;j<n;j++){
    const x=(1.054+(j+.5)*width)*side;
    const paint=j%2?market?accent:milk:body;
    b.box(x,2.907,.288,width,.044,.693,paint,M.cloth,[.595,0,0]);
    b.box(x,2.642,.568,width,.165,.031,paint,M.cloth);
    if(variant!==1)b.ball(x,2.565,.566,width*.498,.077,.016,paint,M.cloth,6);
  }
  b.tube(side*3.345,2.405,0,side*3.345,2.694,.528,.016,steel,M.steel,6);
  b.box(side*2.218,2.664,.511,2.32,.035,.026,cream,M.neon);
}

function stage(b,s){
  const {body,accent,variant}=b.t.front;
  const x=2.275*s;
  b.box(x,2.843,.251,2.422,.502,.603,body,M.wood);
  for(const d of sides){
    b.box(x,2.845+d*.226,.554,2.42,.041,.04,gold,M.brass);
    for(let j=0;j<13;j++)b.ball(x+(j-6)*.182,2.845+d*.148,.561,.039,.035,.029,
      variant===2&&j%2?accent:cream,M.chase,5);
  }
  b.plate(x,2.843,.564,s===1?1.655:1.114,.243,s===1?tiles.area:tiles.type,M.letters);
  if(b.t.kind==='theatre')for(let j=0;j<13;j++)
    b.ball(s*3.453,.273+j*.184,.004,.044,.044,.015,cream,M.bulb,5);
}

function lanterns(b,s){
  const {body,trim,variant}=b.t.front;
  b.box(2.261*s,2.99,.213,2.47,.162,.627,body,M.wood);
  b.box(2.261*s,3.026,.524,2.469,.053,.063,trim,M.brass);
  for(const offset of [1.538,2.277,3.022]){
    const x=s*offset;
    b.tube(x,2.895,.33,x,3.157,.33,.035,brass,M.brass,6);
    const c=variant%2&&offset===2.277?0xe9ad46:0xe43c1f;
    b.ball(x,2.692,.329,.19,.214,.186,c,M.neon,10);
    for(const h of [-.191,.191])b.tube(x,2.68+h,.328,x,2.72+h,.328,.098,trim,M.brass,8);
    for(const j of [-1,0,1])b.hoop(x,2.692,.329,.185,.007,0xab281c,M.cloth,12,[0,j*1.047,0]);
    b.box(x,2.429,.326,.027,.097,.028,trim,M.cloth);
  }
}

function deco(b,s){
  const {body,trim,accent}=b.t.front;
  for(let j=0;j<3;j++){
    b.box(s*2.241,2.781+j*.132,.151,1.856+j*.248,.145,.391+j*.078,body,M.wood);
    b.box(s*2.241,2.756+j*.132,.362+j*.039,1.856+j*.248,.039,.045,trim,M.brass);
  }
  for(let j=-3;j<=3;j++){
    const theta=j*.312;
    b.box(s*2.242+Math.sin(theta)*.168,2.663+Math.cos(theta)*.165,.503,
      .068,.308,.045,j%2?trim:accent,j%2?M.brass:M.neon,[0,0,-theta]);
  }
}
function dock(b,s){
  const {body,trim,accent}=b.t.front;
  b.box(s*2.236,3.012,.163,2.412,.131,.63,body,M.steel);
  b.box(s*2.236,3.061,.491,2.441,.042,.031,milk,M.neon);
  const flags=[accent,milk,0xb73c25,0x288b9c,milk];
  for(let j=-2;j<=2;j++){
    const x=s*(2.251+j*.462);
    b.box(x,2.821,.393,.338,.307,.035,flags[j+2],M.cloth);
    b.box(x,2.665,.394,.238,.238,.032,flags[j+2],M.cloth,[0,0,.7854]);
    if(j%2===0)b.box(x,2.832,.416,.337,.071,.016,body,M.cloth);
  }
  b.tube(s*1.14,2.976,.397,s*3.41,2.976,.397,.044,trim,M.brass,8);
}
function slim(b,s){
  const {style,trim,body,accent,variant}=b.t.front;
  const metal=['neon','metal','mill','studio'].includes(style);
  const x=s*2.241;
  b.box(x,2.988,.177,2.382,.189,.595,metal?black:body,metal?M.steel:M.wood);
  b.box(x,3.052,.473,2.41,.039,.042,trim,M.brass);
  if(style==='neon'){
    for(let j=0;j<2;j++)b.box(x,2.938-j*.083,.503,2.326,.041,.031,j?trim:accent,M.neon);
    for(let j=-1;j<=1;j++)b.box(x+j*.245,2.719,.421,.078,.221,.064,accent,M.neon,[0,0,-.482]);
  }else if(style==='mill'||style==='metal'){
    for(let j=-1;j<=1;j++){
      b.tube(x+j*.932,3.226,.145,x+j*.932,3.073,.431,.022,steel,M.steel,6);
      b.box(x+j*.911,2.878,.308,.393,.031,.082,cream,M.neon);
    }
  }else{
    for(const j of sides){
      const at=x+j*.737;
      b.tube(at,2.747,.261,at,2.95,.261,.029,brass,M.brass,6);
      b.tube(at,2.714,.261,at,2.817,.261,.149,metal?black:brass,M.brass,10,.39);
      b.ball(at,2.689,.259,.094,.091,.093,variant===1?cream:milk,M.bulb,6);
    }
  }
}

function badge(b,s){
  // Splay the paired marks toward approaching traffic. Recessed return
  // boxes join the sign to the cornice, with no unsupported floating plates.
  const {trim,body,style,variant}=b.t.front;
  const x=s*2.971;
  b.box(x,3.579,.211,.321,.584,.17,body,M.steel);
  b.frame(x,3.579,.345,s*.442,()=>{
    b.box(0,0,0,.832,.822,.092,black,M.steel);
    b.box(0,0,.053,.804,.795,.026,trim,M.brass);
    b.plate(0,0,.073,.725,.715,tiles.badge,M.lightbox);
    if(style==='neon'||variant===3){
      for(const j of sides)b.box(j*.392,0,.072,.026,.781,.015,mint,M.neon);
    }
  });
}
function lobby(b){
  const {trim,body}=b.t.front;
  b.box(0,2.863,.126,2.135,.408,.372,body,M.wood);
  b.box(0,2.918,.29,2.18,.329,.376,black,M.steel);
  b.box(0,2.865,.468,2.14,.443,.148,trim,M.brass);
  b.box(0,2.865,.53,2.09,.399,.069,charcoal,M.steel);
  b.plate(0,2.865,.569,1.948,.363,tiles.open,M.lightbox);
  b.box(0,2.655,.179,2.046,.037,.238,mint,M.neon);
  // Give departing shoppers a legible district name above the glass.
  b.box(0,2.836,-.126,1.851,.275,.065,body,M.wood);
  b.plate(0,2.836,-.166,1.599,.225,tiles.area,M.letters,Math.PI);
  // Applied to the stationary jambs, clear of both sliding leaves.
  for(const s of sides){
    b.box(1.22*s,1.42,.0002,.087,2.415,.021,black);
    b.box(1.22*s,1.424,.015,.037,2.403,.008,mint,M.neon);
    for(const y of [.238,2.607])b.box(1.219*s,y,.011,.089,.068,.014,trim,M.brass);
  }
}
function masthead(b){
  const {style,trim,variant,canopy,mirror:s}=b.t.front;
  // A pair of brass return beams leaves the approach readable from either
  // side of an avenue. Narrower lanes have a single name and a hanging crest.
  if(canopy==='stage'){
    for(const side of sides){
      badge(b,side);
      for(let j=0;j<4;j++)
        b.box(side*(2.33+j*.051),3.59,.181,.031,.304+j*.082,.031,trim,M.brass);
    }
    b.plate(0,3.579,.162,4.516,.735,tiles.mast,M.letters);
    return;
  }
  if(['studio','metal','mill'].includes(style)||style==='neon'&&variant%2){
    badge(b,-s);
    b.box(s*1.389,3.587,.176,.026,.655,.043,trim,M.brass);
    b.plate(s*-.57,3.579,.162,3.728,.609,tiles.mast,M.letters);
    b.plate(s*2.45,3.729,.162,1.705,.413,tiles.type,M.letters);
    b.plate(s*2.45,3.371,.162,1.736,.247,tiles.area,M.letters);
    return;
  }
  if(['village','market','garden'].includes(style)){
    badge(b,s);
    for(let j=0;j<4;j++)
      b.box(-s*3.047,3.584,.183,.562,.043,.049,trim,M.brass,[0,0,j*.785]);
    b.box(-s*3.047,3.584,.216,.133,.133,.028,cream,M.neon,[0,0,.785]);
    b.plate(-.119*s,3.696,.162,5.153,.549,tiles.mast,M.letters);
    b.plate(-.119*s,3.305,.162,4.25,.223,tiles.label,M.letters);
    return;
  }
  for(const side of sides)badge(b,side);
  b.plate(0,3.71,.163,4.833,.576,tiles.mast,M.letters);
  b.plate(0,3.306,.161,4.166,.234,tiles.label,M.letters);
}

export function marquee(b){
  const {style,trim,body,accent,canopy}=b.t.front;
  const industrial=['metal','neon','mill','studio'].includes(style);
  b.box(0,3.589,-.09,7.2,1.135,.467,body,industrial?M.steel:M.wood);
  b.box(0,4.117,.134,7.2,.152,.522,industrial?steel:0xc2ac8c,industrial?M.steel:M.stone);
  for(const s of sides){
    b.box(0,3.585+s*.461,.149,7.15,.073,.123,body,M.wood);
    b.box(0,3.585+s*.418,.199,7.051,.023,.039,trim,M.brass);
    if(style==='neon'||style==='stage'){
      b.box(0,3.585+s*.47,.225,7.05,.039,.046,s>0?accent:trim,M.neon);
    }
    if(canopy==='stage')stage(b,s);
    else if(canopy==='cloth'||canopy==='market')fabric(b,s);
    else if(canopy==='lantern')lanterns(b,s);
    else if(canopy==='quay')dock(b,s);
    else if(canopy==='deco')deco(b,s);
    else slim(b,s);
  }
  masthead(b);
  lobby(b);
}
