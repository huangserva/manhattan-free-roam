// Historic commercial streets. These are design families, not a cadastral
// survey. Keep each lot consistent across tile, shop and rendering boundaries.
import {districtAt} from './boroughs.js';
import {houseKey,muted,wedge} from './stonework.js';

const foundry=[0xccc6b5,0x8e9d92,0xbcbdb5,0xe3d9c5,0xc6b498,0xcecebd,0x859791,0xdbceba];
const brick=[0x9d5641,0x84503d,0xb56a4b,0x89604b,0x814339,0xaa5c42];
const buff=[0xc7b499,0xb3ada1,0xc4bfae,0xcfb798,0xc1a78d];
const metal=[0x34423b,0x374c50,0x403631,0x3f524a];
const lofts=new Set(['chinatown','les','east','kitchen']);
const limestone=new Set(['flatiron','union','korea','murray','fifty','wall','turtle','mile','ues','uws','lincoln']);
const uptown=new Set(['spanish','york','harlem','hamilton','sugar','washington','fort','valley','inwood']);

// Values 1..3 occupy the last two bits in the existing city attribute.
// The base shader and the actual castings share these exact apertures.
export const apertures=[null,[.132,.158,.824],[.196,.18,.797],[.229,.212,.856]];
export function orderOf(b,row,district){
  if(row||b.st>1||b.g||b.nr||b.lm!=null||b.civic||b.m||b.cr||b.ts||
     b.h<10.66||b.h>92||b.h-(b.r||0)<10.66)return 0;
  const id=district??districtAt(b.p[0],b.p[1]).id,key=houseKey(b)%12;
  if(id==='soho'&&b.h<43)return key===11?2:1;
  if(id==='tribeca'||id==='seaport')return b.h>45?3:key===8?1:2;
  if(id==='chelsea'&&b.h<50)return key<7?2:key<9?1:0;
  if(lofts.has(id)&&b.h<38)return key<4?2:0;
  if(limestone.has(id)&&b.h>16)return key<9?3:0;
  if(uptown.has(id))return key<5?2:key<8&&b.h>=17?3:0;
  return 0;
}
export function loftPaint(b,order){
  const tones=order===1?foundry:order===2?brick:buff;
  return tones[(houseKey(b)>>>5)%tones.length];
}

const sides=[-1,1];
// A continuous moulding, split on bay boundaries so adjoining segments
// never draw a coincident end plate. Keep the exit landing and sign clear.
function ledger(g,span,y,z,h,paint){
  g.face(0,y,z,span,h,paint);
  g.top(0,y+h*.5,z*.5,span,z,paint);
  g.quad(-span*.5,y-h*.5,0,span,0,0,0,0,z,muted(paint,.82));
}

export function loftLevels(B,b,order,width,gf,fh,n,top){
  const g=B.g,c=loftPaint(b,order),v=houseKey(b);
  const trim=order===2?buff[(v>>>10)%5]:c;
  const bright=muted(trim,1.084),deep=muted(trim,.62),alloy=metal[(v>>>7)%4];
  const height=gf+n*fh;
  if(order===1){
    for(let k=0;k<n;k++){
      const y=gf+k*fh;
      ledger(g,width,y+.116,.163,.272,c);
      ledger(g,width,y+.005,.242,.066,bright);
      g.face(0,y+.195,.166,width,.034,deep);
    }
  }
  if(order===2||order===3)ledger(g,width,gf+.11,.222,.165,trim);
  // Cap the run only at a real parapet. A taller building continues
  // with the same aperture and pier shader above the streamed work.
  if(top-height<fh+.34&&top-height>=.26){
    ledger(g,width,top-.434,.144,.27,order===3?alloy:trim);
    ledger(g,width,top-.243,.306,.115,trim);
    ledger(g,width,top-.144,.361,.07,bright);
    const teeth=Math.round(width/(order===3?.73:.48));
    for(let i=0;i<teeth;i++){
      g.box(((i+.5)/teeth-.5)*width,top-.431,.257,.119,.241,.132,trim,15);
    }
  }
  B.stats.lofts=(B.stats.lofts||0)+1;
  return {g,c,trim,deep,bright,alloy,v,order};
}

// Radiused iron shaft with a real silhouette, shadow under the capital,
// flared corbel and a bevelled skirt. Stays behind the fire escape.
function column(g,x,lo,hi,c,lip){
  const y=lo+.066,h=hi-y-.083;
  const r=.106;
  for(let i=-2;i<2;i++){
    const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
    g.quad(x+r*Math.sin(a),y,.091+r*Math.cos(a),
      r*(Math.sin(b)-Math.sin(a)),0,r*(Math.cos(b)-Math.cos(a)),0,h,0,c);
  }
  g.box(x,lo-.014,.23,.282,.194,.227,c);
  g.face(x,lo+.051,.235,.29,.033,lip);
  g.face(x,hi-.133,.202,.251,.044,lip);
  g.quad(x-.107,hi-.091,.204,.214,0,0,0,.137,.041,c);
  const at=(g.count-2)*3;
  for(let i=0;i<2;i++){
    const sign=i===0?1:-1;
    g.p[at+3*i]+=sign*.066*g.a;
    g.p[at+3*i+2]+=sign*.066*g.b;
  }
  g.box(x,hi+.093,.253,.357,.105,.25,lip);
}

function arch({g,c,trim,v},x,w,hi,k){
  // Nine voussoirs sit over an elliptical intrados. The lower edge
  // coincides with the curved opening in the main building shader.
  const a=w/2+.006,b=.274,span=Math.PI/9;
  const base=(v&4)?muted(c,1.128):muted(c,.89);
  for(let i=0;i<9;i++){
    const keystone=i===4&&(k===0||(v&2)!==0);
    const shade=keystone?trim:muted(base,[.83,.95,1.045,.89][(v+i*3)%4]);
    const z=keystone?.147:.108;
    wedge(g,x,hi-b,z,z,a,b,keystone?.252:.177,i*span+.004,(i+1)*span-.004,shade,false);
  }
}

export function loftBay(f,x,bay,w,lo,hi,k,start,end){
  const {g,c,trim,deep,bright,alloy,v,order}=f;
  const y=(hi+lo)/2,h=hi-lo;
  if(order===1){
    // Put only one shaft on a party line. The next frontage segment
    // draws its own left shaft, never another over this one's right.
    column(g,x-bay/2+(start?.18:0),lo,hi,c,bright);
    if(end)column(g,x+bay/2-.18,lo,hi,c,bright);
    g.box(x,hi+.108,.162,w+.227,.208,.16,c);
    g.face(x,hi+.161,.171,w+.148,.044,deep);
    g.face(x,lo-.162,.04,w+.114,.089,deep);
    for(const d of sides){
      g.box(x+d*(w/2+.044),y,.104,.086,h,.102,c);
      g.face(x+d*(w/2+.019),y,.112,.034,h,deep);
    }
  }else if(order===2){
    arch(f,x,w,hi,k);
    for(const d of sides)g.box(x+d*(w/2+.052),y-.137,.092,.106,h-.274,.09,muted(c,.832));
    g.box(x,lo-.112,.15,w+.28,.098,.149,trim,15);
    // Traditional iron anchor plates tie the end joists to the wall.
    if((v+k)%3===0&&!end){
      const X=x+bay*.5;
      for(const d of sides)g.beam(X-.106,lo+.19-d*.147,.062,X+.106,lo+.19+d*.147,.041,0x342e28);
      g.box(X,lo+.19,.098,.084,.084,.053,alloy);
    }
  }else{
    // A fluted limestone pier and folded bronze apron over the lintel.
    for(const d of sides){
      const X=x+d*(w*.5+.105);
      g.box(X,y,.141,.187,h+.26,.14,trim,15);
      g.face(X-d*.018,y,.147,.032,h+.24,deep);
      g.face(X+d*.018,y,.149,.027,h+.24,bright);
    }
    g.box(x,lo-.295,.086,w,.408,.085,alloy);
    for(const d of sides){
      g.beam(x,lo-.446,.12,x+d*w*.45,lo-.193,.032,muted(trim,.77));
    }
    g.box(x,lo-.176,.145,w*.142,.277,.138,trim,15);
    g.face(x,hi+.048,.061,w+.031,.126,alloy);
  }
}
