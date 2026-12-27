// A reversible layer over the OSM shells. Use the same BlockBatch, shadow
// model, material and collision owner as the other street frontages.
const rows=new WeakSet();
export const isRowHome=b=>rows.has(b)&&!b.gameShop;

// Many low-rise NYC rowhouses have no building subtype. On minor streets
// only, use a short, street-parallel facade as a visual inference. This is
// scenery for the game, not an update to the addresses or uses in OSM.
const lanes=/^(?:(?:West|East) [0-9]+(?:st|nd|rd|th)|Perry|Charles|Horatio|Bank|Jane|Bethune|Barrow|Morton|Leroy|Christopher|Grove|Gay|Bedford|King|Vandam|Dominick|Sullivan|MacDougal|Minetta|Patchin|Clinton|Carmine|Downing|Jones|Ridge|Orchard|Ludlow|Jumel|Edgecombe|Sylvan|Hamilton|Beekman|Stuyvesant|Waverly|Washington Square|Saint Luke[’\']?s|Commerce|Gramercy Park|Irving|Charlton|Stanton|Sutton|Bleecker|Pitt|Allen|Henry|Monroe|Mangin|Henderson|Pleasant|Hudson View|Cabrini|Pinehurst|Bennett|Convent) (?:Street|Place|Terrace|Row|Gardens|Lane|Alley|North|South)$/;
export function preparePorches(city){
  const edges=new Map();
  const cell=x=>Math.floor(x/48);
  for(const r of city.roads){
    if(r.k!==0||r.c!==2||r.w>9.6||r.w<4.25||!r.n||r.y?.some(y=>y>.3))continue;
    const local=lanes.test(r.n);
    const p=r.p;
    for(let i=0;i<p.length-2;i+=2){
      const x=p[i],z=p[i+1],X=p[i+2],Z=p[i+3],len=Math.hypot(X-x,Z-z);
      if(len<.4)continue;
      const edge={x,z,ux:(X-x)/len,uz:(Z-z)/len,len,edge:r.w/2,local};
      for(let a=cell(Math.min(x,X)-16);a<=cell(Math.max(x,X)+16);a++)
        for(let b=cell(Math.min(z,Z)-16);b<=cell(Math.max(z,Z)+16);b++){
          const key=a*2048+b;
          let bucket=edges.get(key);
          if(!bucket){bucket=[];edges.set(key,bucket);}
          bucket.push(edge);
        }
    }
  }
  let total=0;
  for(const b of city.buildings){
    if(!b.home||b.gameShop||b.civic||b.g||b.cr||b.ts||b.m||b.nr||b.lm!=null||
       b.st>1||b.h<6.4||b.h>(b.home===2?25:29))continue;
    const p=b.p;
    let area=0,good=false;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
      area+=p[j]*p[i+1]-p[i]*p[j+1];
    if(Math.abs(area)<62||Math.abs(area)>(b.home===2?1050:1660))continue;
    for(let i=0,j=p.length-2;i<p.length&&!good;j=i,i+=2){
      const dx=p[i]-p[j],dz=p[i+1]-p[j+1],len=Math.hypot(dx,dz);
      if(len<4.25||len>(b.home===2?28:32))continue;
      const x=p[j]+dx*.5,z=p[j+1]+dz*.5,bucket=edges.get(cell(x)*2048+cell(z));
      if(!bucket)continue;
      for(const r of bucket){
        if((b.home===2&&!r.local)||Math.abs(r.ux*dx+r.uz*dz)<.95*len)continue;
        const X=x-r.x,Z=z-r.z,along=X*r.ux+Z*r.uz;
        if(along<-.75||along>r.len+.75)continue;
        const gap=Math.abs(X*r.uz-Z*r.ux)-r.edge;
        if(gap<.92||gap>10.5)continue;
        rows.add(b);
        good=true;total++;
        break;
      }
    }
  }
  return total;
}

// Brownstone, brick and limestone. Each palette has its own mouldings,
// stone nosings, door lacquer, sash paint and ironwork.
const palette=[
  [0x9d6850,0xb48264,0xbd9376,0x2b433d,0xe0d0af,0x26282b],
  [0xb5795a,0xd6b18a,0xc09776,0x3b2520,0x322827,0x2b2525],
  [0x995241,0xdab894,0xb68a68,0x172f36,0xe1ceaa,0x1d292a],
  [0xb0755c,0xb88f76,0xad8871,0x762f29,0xe7d3b3,0x282725],
  [0xb3a089,0xe2caa8,0xcab090,0x303441,0x383940,0x2b2c31],
  [0x915942,0xc7a282,0x917261,0x59362d,0xe9dbbc,0x292528],
  [0x976955,0xa97657,0xba9374,0x224a46,0x534036,0x203333],
  [0xc47c60,0xe1c5a4,0xbca589,0x382e35,0xffefd9,0x272931],
];
const brass=0xd7aa5e,soot=0x382a26;
const dirs=[-1,1];
function hash(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}

// Reject a stair/areaway when it would narrow the pavement or overlap a
// shop approach. Sample the whole front edge, not just the centre line.
// Leave two pedestrian widths, a parked mirror and a margin for
// angled stoops. This matters where adjacent handrails meet.
const clearWidth=1.75;
function space(B,city,x,w,depth,h){
  const g=B.g;
  if(depth<.31)return false;
  const n=Math.max(2,Math.ceil(w/.64));
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5);
    const X=g.x+g.a*u-g.b*depth,Z=g.z+g.b*u+g.a*depth;
    if(B.street(X,Z)?.gap<clearWidth||city.island?.grid.reserved(X,Z,.35))return false;
    for(let d=depth;d>.29;d-=.49){
      if(!B.clear(u,d,.25,0,h))return false;
    }
  }
  return true;
}
function slopingRail(g,x,y,z,Y,Z,w,col){
  const l=x-w/2,dz=Z-z,dy=Y-y;
  g.quad(l,y,z,0,dy,dz,w,0,0,col,1);
  g.quad(l,y-w,z,w,0,0,0,dy,dz,col);
  g.quad(l,y-w,z,0,dy,dz,0,w,0,col);
  g.quad(l+w,y-w,z,0,w,0,0,dy,dz,col);
}
function post(g,x,y,z,iron,top){
  g.box(x,y+.45,z+.042,.084,.90,.084,iron,1,true);
  g.box(x,y+.078,z+.067,.134,.156,.134,iron,0,true);
  g.box(x,y+.89,z+.065,.13,.068,.13,iron,1,true);
  g.box(x,y+.957,z+.044,.088,.066,.088,top,1,true);
}

// A single grate spans the void between the solid rails. Unlike a row of
// quads facing the camera, these remain in place when viewed from the side.
function stairs(B,x,width,n,run,stone,cap,iron){
  const g=B.g,rise=.171,deep=.267,landing=run-(n-1)*deep,y=n*rise;
  const half=width/2;
  for(let i=0;i<n;i++){
    const front=run-i*deep,d=i===n-1?landing:deep,Y=(i+1)*rise;
    g.face(x,Y-rise*.5,front-.021,width,rise,stone,15);
    g.top(x,Y,front-d/2,width,d,cap);
    g.face(x,Y-.021,front,width,.042,cap,15);
    g.face(x,Y-.054,front-.017,width,.024,soot);
    for(const side of dirs)g.quad(x+side*half,0,front-(side<0?d:0),0,0,-side*d,0,Y,0,stone,15);
    B.solid('stoop tread',x,0,front-d*.5,width,Y,d);
  }
  if(n<2)return;
  for(const side of dirs){
    const u=x+side*(half-.067),z=run-.064,Z=landing-.071;
    const high=y+.868,low=rise+.868;
    post(g,u,rise,z,iron,brass);
    slopingRail(g,u,high,Z,low,z,.061,iron);
    slopingRail(g,u,high-.696,Z,low-.696,z,.043,iron);
    for(let i=1;i<n;i++){
      const t=(i-.5)/(n-1),v=z+(Z-z)*t;
      g.box(u,rise*i+.46,v+.021,.033,.924,.042,iron,0,true);
    }
    g.box(u,high-.03,Z,.061,.06,Z-.074,iron,1,true);
    post(g,u,y,Z,iron,iron);
    if(Z>.33)g.box(u,y+.414,.112,.049,.829,.049,iron,0,true);
    B.solid('stoop handrail',u,.126,run/2,.108,y+.868,run);
  }
  B.stats.rails+=2;
}

function frontFence(B,x,w,d,col,cap,seed){
  const {g}=B;
  const start=x-w/2,k=Math.max(1,Math.round(w/1.54)),bay=w/k;
  g.box(x,.089,d+.047,w,.178,d+.01,cap,15,true);
  for(const y of [.22,.946])g.box(x,y,d+.025,w,.049,.05,col,1,true);
  for(let i=0;i<=k;i++){
    const X=start+i*bay;
    g.box(X,.59,d+.044,.088,.903,.088,col,1,true);
    g.box(X,1.038,d+.071,.126,.063,.142,i%2&&seed%2?brass:col,1,true);
    if(i===k)continue;
    g.face(X+bay*.5,.606,d+.006,bay,.788,col,12);
    g.quad(X+bay,.212,d-.006,-bay,0,0,0,.788,0,col,12);
  }
  for(const side of dirs){
    const X=x+side*w/2;
    g.box(X,.943,d,.044,.05,d-.11,col,1,true);
    for(const sign of dirs)
      g.quad(X+sign*.008,.212,sign===1?d-.03:.1,0,0,-sign*(d-.13),0,.788,0,col,12);
  }
  B.solid('areaway',x,0,(d+.05)*.5,w+.09,1.06,d+.05);
  B.stats.rails++;
}

function boxOfFlowers(B,x,y,w,s,iron){
  const {g}=B;
  const box=[0x354437,0x453533,0x6b4d34,0x723928,0x303238][s%5];
  g.box(x,y-.105,.424,w,.22,.338,box,15,true);
  g.box(x,y-.024,.449,w+.036,.049,.371,iron,1,true);
  g.top(x,y+.006,.274,w-.041,.241,0x372820);
  for(const sign of dirs)g.box(x+sign*w*.34,y-.181,.433,.047,.255,.313,iron,0,true);
  // A short, individually angled spray of folded leaves and berries. The
  // boxes and all of their brackets are attached below the stone sill.
  for(let i=0;i<12;i++){
    const k=hash(s+17*i),X=x+(i/12-.458)*w;
    const h=.091+(k%127)*.0014,z=.248+.008*((k>>>9)%18);
    const hue=[0x3d633e,0x71935e,0x35604b,0x274435,0x68834a][k%5];
    const lean=(k&1?.081:-.089);
    g.quad(X-.106,y,z,.212,0,0,lean,h,.06,hue,14);
    g.quad(X+.021,y,z+.057,0,0,-.168,lean,h,.065,hue,14);
    g.quad(X-.021,y,z-.065,0,0,.168,lean,h,.064,hue,14);
    if(k%4!==0)g.face(X+lean,y+h-.007,z+.073,.118,.112,((s%2)<<16)|(((s>>>1)%2)<<8),14);
  }
  B.solid('flower box',x,y-.283,.255,w+.033,.52,.39);
  B.stats.planters++;
}
function windowBay(B,x,base,w,s,trim,sash,iron,bloom){
  const {g}=B;
  const y=base+1.027;
  const high=y+1.027;
  g.face(x,y,.055,w+.24,2.335,soot);
  // The tint encodes two curtain/light choices. The back wall is sampled
  // from the existing book & gallery atlas, with separate glass parallax.
  g.face(x,y,.077,w,2.054,s&0xffffff,11);
  for(const side of dirs){
    g.box(x+side*(.5*w+.043),y,.133,.092,2.114,.093,sash);
    g.box(x+side*(.5*w+.139),y,.183,.115,2.15,.14,trim,15);
  }
  g.face(x,y-.033,.121,w,.071,sash);
  const panes=(s>>>9)%3;
  if(panes>0)for(let i=1;i<=panes;i++)g.face(x+((i/(panes+1))-.5)*w,y,.11,.023,2.042,sash);
  if((s>>>6)%3)for(const side of dirs)g.face(x,y+side*.485,.109,w,.022,sash);
  g.box(x,high+.046,.191,w+.45,.13,.174,trim,15);
  g.box(x,high+.141,.271,w+.56,.067,.25,trim,15);
  if(s&1)g.box(x,high+.084,.238,.166,.226,.144,trim);
  g.box(x,base-.068,.255,w+.509,.138,.221,trim,15);
  g.face(x,base-.189,.06,w+.306,.099,soot,15);
  if(base>1.179){
    const h=base-.637;
    g.face(x,.236+h*.5,.067,w-.089,h,0x493c33,3);
    g.face(x,.236+h*.5,.119,w-.089,h,iron,12);
    g.box(x,.232+h,.146,w+.029,.058,.103,trim);
  }
  // In deeper areaways there is room for a window box (and no conflict
  // with the path through the centre of the pavement).
  if(bloom)boxOfFlowers(B,x,base-.089,w+.055,s,iron);
}

function frontDoor(g,x,s,y,w,trim,paint,iron){
  const h=2.218,top=y+h+.415,wide=w+.395;
  g.face(x,y+1.294,.061,wide+.214,2.6,0x241e1d);
  g.face(x,y+1.11,.088,w,h,paint,19);
  // Transom and slim side jambs. A projecting cornice casts a strong line.
  g.face(x,y+h+.18,.093,w,.358,(s&1)?0xd68a4a:0x95603f,2);
  g.box(x,y+h,.135,w,.083,.075,paint);
  for(const side of dirs){
    g.face(x+side*.185*w,y+h+.172,.12,.037,.334,paint);
    const X=x+side*(w*.5+.108);
    g.box(X,y+1.297,.216,.202,2.604,.17,trim,15);
    g.box(X,y+.17,.267,.253,.384,.217,trim,15);
    g.box(X,top-.105,.274,.271,.168,.233,trim,15);
    g.box(X,top-.244,.258,.258,.082,.19,trim,15);
    g.face(X,y+1.307,.222,.071,1.857,0x79604e,15);
  }
  g.box(x,top+.035,.279,wide+.214,.137,.226,trim,15);
  g.box(x,top+.149,.384,wide+.38,.096,.339,trim,15);
  g.face(x,y+.909,.107,w*.294,.061,brass,1);
  g.box(x+w*.403,y+.98,.153,.079,.214,.059,brass,1,true);
  g.box(x+w*.403,y+.98,.209,.079,.069,.06,brass,1,true);
  if(s%3)g.face(x,y+1.584,.116,.516,.516,0x264b34,17);
  g.face(x,y+h+.175,.138,.373,.228,((21+s%77)<<16),13);
  // Wall-mounted lantern. Its bracket touches the jamb.
  const side=s&1?-1:1,X=x+side*(w*.5+.11),Y=y+1.912;
  g.box(X,Y+.172,.443,.052,.057,.258,iron);
  g.box(X,Y,.524,.191,.311,.188,0xffcb80,2,true);
  g.box(X,Y-.174,.551,.218,.044,.244,iron,1,true);
  g.box(X,Y+.173,.558,.229,.047,.256,iron,1,true);
  g.face(X,Y,.527,.021,.326,iron);
  g.face(X,Y,.539,.176,.159,0xffedb3,2);
}

export function addPorch(B,b,width,gf,key,road,cover,city){
  if(!isRowHome(b))return false;
  if(width<4.11||cover||gf>4.31)return true;
  const {g}=B;
  const s=hash(key^b.osm),[wall,trim,cap,paint,sash,iron]=palette[s%palette.length];
  const w=width-.027,slots=Math.max(2,Math.min(5,Math.round(w/2.716))),bay=w/slots;
  const side=(s>>>7)&1?1:-1;
  const centre=(s>>>3)%5===0&&slots%2===1;
  const door=centre?0:side*(w-bay)/2;
  const stairW=Math.min(1.941,bay-.282);
  const doorW=Math.min(stairW-.424,1.36);
  const grid=city.island?.grid;
  if(grid&&grid.reserved(g.x,g.z,.3))return true;
  const room=Math.min(2.35,road.gap-clearWidth-.02);
  let n=Math.min(5+((s>>>6)%3),1+Math.floor((room-.512)/.267));
  let run=0;
  for(;n>0;n--){
    run=.512+(n-1)*.267;
    if(space(B,city,door,stairW+.105,run,n*.171+.948))break;
  }
  n=Math.max(0,n);
  const rise=n*.171;
  const band=.241+.05*((s>>>4)%4);
  g.face(0,gf*.5,.039,w,gf,wall,s%4===2?16:10);
  g.box(0,band*.5,.109,w,band,.104,cap,15);
  g.face(0,gf-.268,.052,w,.137,soot,15);
  g.box(0,gf-.119,.216,w,.177,.214,trim,15);
  g.box(0,gf-.011,.268,w,.074,.266,trim,15);
  for(const j of dirs)g.box(j*(w/2-.073),gf/2,.1,.133,gf-.13,.085,cap,7);
  B.solid('brownstone plinth',0,0,.079,w,gf,.158);
  if(n>0)stairs(B,door,stairW,n,run,cap,trim,iron);
  frontDoor(g,door,s,rise,doorW,trim,paint,iron);
  for(let i=0;i<slots;i++){
    const x=(i+.5)*bay-w*.5;
    if(Math.abs(x-door)<.3)continue;
    const v=hash(s+29*i),flower=!!(v%4)&&space(B,city,x,Math.min(bay-.468,1.716),.457,1.78);
    windowBay(B,x,Math.max(.88,Math.min(1.576,rise+.6)),Math.min(1.525,bay-.691),
      v,trim,sash,iron,flower);
  }
  for(const j of dirs){
    const edge=door+j*(stairW/2+.144),end=j*(w/2-.136);
    const h=j*(end-edge),mx=(edge+end)/2;
    const d=Math.min(room-.056,n>1?run-.111:.80,1.22);
    if(h>1.2&&d>.57&&s%7!==6&&space(B,city,mx,h,d+.067,1.18))
      frontFence(B,mx,h,d,iron,cap,s);
  }
  B.stats.porches=(B.stats.porches||0)+1;
  return true;
}
