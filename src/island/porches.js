// A reversible layer over the OSM shells. Use the same BlockBatch, shadow
// model, material and collision owner as the other street frontages.
import {mixSeed as hash,houseKey,housePaint,houseSurface,wallOffset,fan,sunburst,muted,cornice,downpipe,climber} from './stonework.js';
import {architrave,pairOfDoors,frenchWindows,leadedLight} from './parlour-craft.js';
import {entranceRoof,hallLight,grille,doorFurniture} from './entrances.js';
import {buildGardenRoom,gardenPlan} from './garden-room.js';
import {parlour,bayDepth,frontGarden} from './parlour.js';
import {numberRow,doorNumber} from './door-plates.js';
import {frontCourt,hasCourt} from './front-courts.js';
import {raisedFlight,townhouseRails,riser,tread,porch} from './grand-stair.js';
import {frontSeat} from './front-steps.js';
const rows=new WeakSet();
export const isRowHome=b=>rows.has(b)&&!b.gameShop;

// Many low-rise NYC rowhouses have no building subtype. On minor streets
// only, use a short, street-parallel facade as a visual inference. This is
// scenery for the game, not an update to the addresses or uses in OSM.
const lanes=/^(?:(?:West|East) [0-9]+(?:st|nd|rd|th)|Perry|Charles|Horatio|Bank|Jane|Bethune|Barrow|Morton|Leroy|Christopher|Grove|Gay|Bedford|King|Vandam|Dominick|Sullivan|MacDougal|Minetta|Patchin|Clinton|Carmine|Downing|Jones|Ridge|Orchard|Ludlow|Jumel|Edgecombe|Sylvan|Hamilton|Beekman|Stuyvesant|Waverly|Washington Square|Saint Luke[’\']?s|Commerce|Gramercy Park|Irving|Charlton|Stanton|Sutton|Bleecker|Pitt|Allen|Henry|Monroe|Mangin|Henderson|Pleasant|Hudson View|Cabrini|Pinehurst|Bennett|Convent) (?:Street|Place|Terrace|Row|Gardens|Lane|Alley|North|South)$/;
export function preparePorches(city,kerb){
  const edges=new Map(),streets=new Map();
  const cell=x=>Math.floor(x/48);
  for(const r of city.roads){
    if(r.k!==0||r.c!==2||r.w>9.6||r.w<4.25||!r.n||r.y?.some(y=>y>.3))continue;
    const local=lanes.test(r.n);
    const p=r.p;
    for(let i=0;i<p.length-2;i+=2){
      const x=p[i],z=p[i+1],X=p[i+2],Z=p[i+3],len=Math.hypot(X-x,Z-z);
      if(len<.4)continue;
      const edge={x,z,ux:(X-x)/len,uz:(Z-z)/len,len,edge:r.w/2,local,name:r.n};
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
  for(let id=0;id<city.buildings.length;id++){
    const b=city.buildings[id];
    if(!b.home||b.gameShop||b.civic||b.g||b.cr||b.ts||b.m||b.nr||b.lm!=null||
       b.st>1||b.h<6.4||b.h>(b.home===2?25:29))continue;
    const p=b.p;
    let area=0,good=false;
    const faces=[];
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
      area+=p[j]*p[i+1]-p[i]*p[j+1];
    if(Math.abs(area)<62||Math.abs(area)>(b.home===2?1050:1660))continue;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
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
        good=true;
        // A short terrace can have both its front and its rear within
        // 10 m of the same kerb. Only number the side facing the street.
        const dir=area<0?1:-1;
        if(dir*((X-along*r.ux)*dz-(Z-along*r.uz)*dx)<=0)continue;
        const entry=faces.find(f=>f.name===r.name);
        if(entry&&entry.gap<=gap)continue;
        const face={i,j,x,z,dx:dir*dx,dz:dir*dz,gap,local:r.local,name:r.name};
        if(entry)Object.assign(entry,face);
        else faces.push(face);
      }
    }
    if(!good)continue;
    total++;
    // Leave corner houses intact. Both streets get a plate on their
    // respective doors, but neither has priority to move the return.
    if(kerb&&faces.length===1&&faces[0].local&&faces[0].gap<3.78){
      const {j,i}=faces[0];
      city.buildings[id]=frontCourt(b,j,i,area,kerb,city.island.grid)||b;
    }
    for(const front of faces){
      const name=front.name;
      let street=streets.get(name);
      if(!street){street=[];streets.set(name,street);}
      front.b=city.buildings[id];
      street.push(front);
    }
    rows.add(city.buildings[id]);
  }
  for(const street of streets.values())numberRow(street);
  return total;
}

const brass=0xc29855,soot=0x382a26;
const dirs=[-1,1];
// Reject a stair/areaway when it would narrow the pavement or overlap a
// shop approach. Sample the whole front edge, not just the centre line.
// Leave two pedestrian widths, a parked mirror and a margin for
// angled stoops. This matters where adjacent handrails meet.
const clearWidth=1.75;
// Measured at the kerb, a generous pavement can still have a tree right
// in front of a stair. Reserve a through path behind a full iron bed,
// including one owned by an adjoining tile that has not loaded yet.
export function pastTrees(B,x,w,depth){
  if(!B.streetTrees?.length)return depth;
  const {a,b,x:X,z:Z}=B.g;
  let limit=depth;
  for(const [tx,tz] of B.streetTrees){
    const u=tx-X,v=tz-Z;
    const along=Math.abs(u*a+v*b-x);
    if(along>w*.5+1.01)continue;
    const d=v*a-u*b;
    if(d<-.1||d>limit+1.85)continue;
    const lane=B.street(tx,tz);
    // Project both axes of a 1.412 m tree guard onto the house axes.
    const r=lane?.ux==null?1:.706*(Math.abs(a*lane.ux+b*lane.uz)+Math.abs(a*lane.uz-b*lane.ux));
    if(along<w*.5+r+.01)limit=Math.min(limit,d-r-.814);
  }
  return limit;
}
function space(B,city,x,w,depth,h){
  const g=B.g;
  if(depth<.31)return false;
  if(pastTrees(B,x,w,depth)<depth)return false;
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
function slopingRail(g,x,y,z,Y,Z,w,col,h=w,id=0){
  const l=x-w/2,dz=Z-z,dy=Y-y;
  g.quad(l,y,z,0,dy,dz,w,0,0,col,1);
  g.quad(l,y-h,z,w,0,0,0,dy,dz,col);
  g.quad(l,y-h,z,0,dy,dz,0,h,0,col,id);
  g.quad(l+w,y-h,z,0,h,0,0,dy,dz,col,id);
}
function post(g,x,y,z,iron,top,turned=false){
  if(turned){
    // A spun newel, captured by the existing stair and handrail volume.
    // The ring reaches under the handrail. The riser owns the pedestal.
    const mid=muted(iron,1.35),d=z-.006;
    g.box(x,y+.089,d+.054,.108,.178,.108,iron,1,true);
    g.lathe(x,d,8,[
      [y+.174,.049,iron],[y+.19,.052,mid],[y+.234,.037,iron],
      [y+.284,.024,iron],[y+.512,.034,mid],[y+.535,.049,top],
      [y+.558,.049,mid],[y+.611,.026,iron],[y+.782,.026,mid],
      [y+.82,.046,iron],[y+.859,.046,mid],[y+.87,.037,iron],
      [y+.879,.039,mid],[y+.905,.053,mid],[y+.936,.045,iron],
      [y+.962,.02,top],[y+.981,0,0]
    ]);
    return;
  }
  g.box(x,y+.45,z+.042,.084,.90,.084,iron,1,true);
  g.box(x,y+.078,z+.067,.134,.156,.134,iron,0,true);
  g.box(x,y+.89,z+.065,.13,.068,.13,iron,1,true);
  g.box(x,y+.957,z+.044,.088,.066,.088,top,1,true);
}

// All families share the same tread faces, foundations and colliders.
function stairs(B,x,width,n,run,stone,cap,iron,seed,court,flight){
  const cheek=n>=3&&width>1.52&&seed%5<2&&!court;
  const ornament=!cheek&&n>2&&(court||seed%3===1);
  const flag=seed&4?muted(stone,.91):muted(cap,.82);
  const g=B.g,rise=riser,deep=tread,landing=run-(n-1)*deep,y=n*rise;
  const half=width/2;
  for(let i=0;i<n;i++){
    const front=run-i*deep,d=i===n-1?landing:deep,Y=(i+1)*rise;
    g.face(x,Y-rise*.5,front-.021,width,rise,stone,15);
    g.top(x,Y,front-d/2,width,d,flag,250);
    g.face(x,Y-.021,front,width,.042,cap,15);
    g.face(x,Y-.054,front-.017,width,.024,soot);
    for(const side of dirs)g.quad(x+side*half,0,front-(side<0?d:0),0,0,-side*d,0,Y,0,stone,15);
    B.solid('stoop tread',x,0,front-d*.5,width,Y,d);
  }
  if(n<2)return;
  if(flight)return townhouseRails(B,x,width,n,run,stone,cap,iron,flight.order);
  for(const side of dirs){
    const u=x+side*(half-.067),z=run-.064,Z=landing-.071;
    const high=y+.868,low=rise+.868;
    post(g,u,rise,z,iron,brass,court);
    slopingRail(g,u,high,Z,low,z,.061,iron);
    if(cheek){
      // Sloped stone stringers, oversailing cap and a shadow line.
      // All additions stay within the 108 mm rail profile and land
      // below the mounted reader's elbows, clear of the seat.
      slopingRail(g,u,high-.468,Z,low-.468,z,.091,stone,.49,15);
      slopingRail(g,u,high-.459,Z,low-.459,z,.096,soot,.018);
      slopingRail(g,u,high-.402,Z,low-.402,z,.106,cap,.056,15);
      g.box(u,rise+.231,z+.061,.106,.462,.118,stone,15,true);
      g.box(u,y+.231,Z+.049,.106,.462,.112,stone,15,true);
      g.box(u,y+.223,Z,.092,.446,Z-.102,stone,15,true);
      g.box(u,y+.443,Z,.106,.045,Z-.102,cap,15,true);
    }else slopingRail(g,u,high-.696,Z,low-.696,z,.043,iron);
    for(let i=1;i<n;i++){
      const t=(i-.5)/(n-1),v=z+(Z-z)*t,top=low+(high-low)*t;
      const h=cheek?.417:.901;
      g.box(u,top-.5*h-.019,v+.021,.033,h,.042,iron,0,true);
      if(ornament||cheek){
        g.box(u,top-(cheek?.217:.346),v+.033,.053,.079,.066,ornament?brass:iron,1,true);
      }
    }
    if(ornament||(!cheek&&n>3&&seed%4===3)){
      const dz=(z-Z)/(n-1),dy=(high-low)/(n-1);
      for(let k=0;k<n-2;k++){
        grille(g,u,high-.703-(k+.5)*dy,Z+(k+.5)*dz,dz,.656,-dy,iron);
      }
    }
    g.box(u,high-.03,Z,.061,.06,Z-.074,iron,1,true);
    post(g,u,y,Z,iron,iron);
    if(Z>.33)g.box(u,y+.414,.112,.049,.829,.049,iron,0,true);
    B.solid('stoop handrail',u,.126,run/2,.108,y+.868,run);
  }
  B.stats.rails+=2;
}

function frontFence(B,x,w,d,col,cap,seed,projecting){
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
  if(!projecting||d>1.117)frontGarden(g,x,w,d,seed);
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
  B.solid('flower box',x,y-.283,.255,w+.04,.52,.39);
  B.stats.planters++;
}
function windowBay(B,x,base,w,s,trim,sash,iron,bloom,style,bottom,arched=false){
  const {g}=B;
  const y=base+1.027;
  const high=y+1.027;
  const simple=style===0||style===2;
  const dark=style===2?0x2c2521:0x37332c;
  g.face(x,y,.055,w+(simple?.18:.24),simple?2.185:2.335,0x231e1d);
  // The tint encodes two curtain/light choices. The back wall is sampled
  // from the existing book & gallery atlas, with separate glass parallax.
  g.face(x,y,.077,w,2.054,s&0xffffff,11);
  for(const side of dirs){
    g.box(x+side*(.5*w+.038),y,.136,.082,2.114,.093,sash);
    if(!simple)g.box(x+side*(.5*w+.124),y,.178,.097,2.15,.14,trim,15);
    else g.box(x+side*(.5*w+.081),y,.153,.027,2.15,.125,dark);
  }
  // Rebated meeting rail. A narrow top catches afternoon sun and the
  // bottom casts a small shadow on the lower pane when seen from a bike.
  g.box(x,y-.033,.124,w,.071,.044,sash);
  g.face(x,y-.056,.129,w,.012,muted(sash,.56));
  g.face(x,y-.018,.131,.089,.022,0xb19051,1);
  const panes=style===0?2:style===1?1:style===2?0:((s>>>8)%2);
  if(panes>0)for(let i=1;i<=panes;i++)g.face(x+((i/(panes+1))-.5)*w,y,.11,.023,2.042,sash);
  if(style===0 || style===3)for(const side of dirs)g.face(x,y+side*.485,.109,w,.022,sash);
  const head=simple?w+.294:w+.452;
  if(arched)sunburst(B,x,high+.036,w,trim,sash,s,false);
  else g.box(x,high+.053,.185,head,.157,.17,trim,15);
  if(!simple)g.box(x,high+.151,.242,w+.55,.065,.235,trim,15);
  if(!arched&&(style===2||style===3))g.box(x,high+.079,.207,.145,.221,.152,trim,15);
  g.box(x,base-.068,.247,head+.03,.138,.213,trim,15);
  g.face(x,base-.17,.06,head-.061,.065,muted(trim,.42),15);
  if(!simple){
    // Twin cut-stone ears and a drip edge run under the hood. Keep the
    // returns shy of the adjacent window on short frontages.
    for(const side of dirs){
      const col=x+side*(w/2+.13);
      g.box(col,high-.036,.208,.126,.184,.085,trim,15);
      g.box(col,high+.022,.235,.153,.046,.09,trim,15);
    }
  }else if(style===2&&!arched){
    const groove=muted(trim,.44);
    for(const side of dirs)for(const ratio of [.21,.364]){
      g.quad(x+side*head*ratio-.007,high-.023,.188,.014,0,0,side*.045,.153,0,groove);
    }
  }
  if(base>1.179&&(s%7!==2)){
    // The iron infill starts *above* the plinth. Close it with a frame
    // on all sides, even when there is no garden fence to hide the foot.
    const low=bottom+.038,high=base-.407,h=high-low,mid=(high+low)*.5;
    g.face(x,mid,.067,w-.089,h,0x493c33,3);
    g.face(x,mid,.119,w-.089,h,iron,12);
    for(const side of dirs)g.box(x+side*(w*.5-.054),mid,.126,.033,h,.079,iron,1);
    g.box(x,high,.151,w+.029,.058,.108,trim,15);
    g.box(x,low-.012,.174,w+.031,.056,.131,trim,15);
    g.face(x,low+.041,.125,w-.082,.036,iron,1);
  }
  // In deeper areaways there is room for a window box (and no conflict
  // with the path through the centre of the pavement).
  if(bloom)boxOfFlowers(B,x,base-.089,w+.055,s,iron);
}

function frontDoor(g,x,s,y,w,trim,paint,iron,style,number,look,operable){
  const paired=!operable&&w>=1.204&&(look>>>14)%5<3;
  const arch=style===2&&y<1.26;
  const plain=style===0;
  const h=2.218,top=y+h+.415,wide=w+.395;
  const reveal=g.count;
  g.face(x,y+(arch?1.11:1.294),.061,wide+.097,arch?2.22:2.6,0x241e1d);
  g.face(x,y+1.11,.088,w,h,paint,19);
  if(arch){
    fan(g,x,y+h,w,paint,trim,number);
    for(const side of dirs){
      const X=x+side*(w*.5+.092);
      g.box(X,y+1.116,.216,.167,2.232,.172,trim,15);
      g.box(X,y+.178,.26,.234,.39,.219,trim,15);
      g.box(X,y+h-.029,.27,.23,.12,.23,trim,15);
      g.face(X,y+1.242,.219,.028,1.663,muted(trim,.63),15);
    }
  }else{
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
  if(!plain)g.box(x,top+.149,.384,wide+.38,.096,.339,trim,15);
  g.face(x,y+h+.175,.138,.373,.228,number<<16,13);
  }
  const hood=(s>>>9)%8;
  if(!arch&&w>=1.108&&(hood===4||hood===6))
    architrave(g,x,y,w,trim,muted(trim,1.064),paired);
  const first=g.count;
  if(paired)pairOfDoors(g,x,y,w,paint,look);
  else{
    const glazed=(look>>>21)%5<2&&w>1.07;
    if(glazed)leadedLight(g,x,y,w,paint,look);
    doorFurniture(g,x,y,w,s,glazed);
  }
  const end=g.count;
  // Wall-mounted lantern. Its bracket touches the jamb.
  const side=s&1?-1:1,X=x+side*(w*.5+.11),Y=y+1.912;
  hallLight(g,X,Y,iron,soot,s);
  return {reveal,first,end};
}

export function addPorch(B,b,width,gf,key,road,cover,city,openings,unit=0){
  if(!isRowHome(b))return false;
  if(width<4.11||cover||gf>4.31)return true;
  const {g}=B;
  const s=hash(key^b.osm),look=houseKey(b,unit),style=(look>>>8)%4;
  const [wall,trim,cap,doorTint,sash,iron]=housePaint(b,unit);
  const paint=s%5===3?[0x652420,0x264039,0x20202b,0x322d22][s%4]:doorTint;
  const w=width-.027,slots=Math.max(2,Math.min(5,openings||Math.round(w/2.716))),bay=w/slots;
  let side=(s>>>7)&1?1:-1;
  let centre=(s>>>3)%5===0&&slots%2===1;
  let door=centre?0:side*(w-bay)/2;
  let stairW=Math.min(1.941,bay-.282);
  const doorW=Math.min(stairW-.424,1.36);
  const grid=city.island?.grid;
  if(grid&&grid.reserved(g.x,g.z,.3))return true;
  const room=Math.min(2.35,road.gap-clearWidth-.02);
  let span=pastTrees(B,door,stairW+.105,room);
  // Where even three treads do not fit, try the other end of the
  // frontage. The rest of the house uses the same new door axis.
  if(span<1.046&&span<room){
    for(const sign of [-side,side]){
      const axis=sign*(w-bay)/2;
      const there=pastTrees(B,axis,stairW+.105,room);
      if(there>span&&space(B,city,axis,stairW+.105,Math.min(there,1.046),1.5)){
        centre=false;side=sign;door=axis;span=there;
      }
    }
  }
  let n=Math.min(5+((s>>>6)%3),1+Math.floor((span-porch)/tread));
  let run=0;
  for(;n>0;n--){
    run=porch+(n-1)*tread;
    if(space(B,city,door,stairW+.105,run,n*riser+.948))break;
  }
  n=Math.max(0,n);
  const build=raisedFlight(n,Math.min(2.996,road.gap-clearWidth-.02),bay,s,
    (w,d,H)=>space(B,city,door,w,d,H));
  // A seated reader needs the complete width between the slim posts.
  const flight=build&&!frontSeat(g,door,build.run,build.n,build.width,s,road.name)?build:null;
  if(flight){stairW=flight.width;n=flight.n;run=flight.run;}
  const rise=n*riser;
  const start=g.count;
  const band=.243+.075*((look>>>4)%4);
  // Some houses have a faced basement under the brick. Dressed sandstone
  // continues down to its plinth, even when the door has an arch.
  const finish=houseSurface(wall);
  const ashlar=finish!==2&&(style===3||finish===1&&style===1);
  const canted=bay>=2.276&&room>=bayDepth+.042&&(s>>>9)%7<4;
  const garden=centre||canted?null:gardenPlan(B,s,slots,bay,side,room,
    (u,w,d,h)=>space(B,city,u,w,d,h));
  g.face(0,gf*.5,.039,w,gf,ashlar?cap:wall,ashlar?10:16,ashlar?0:wallOffset(wall));
  g.box(0,band*.5,.109,w,band,.104,cap,15);
  if(style===1||style===3){
    g.face(0,gf-.249,.052,w,.105,muted(cap,.52),15);
    g.box(0,gf-.119,.216,w,.177,.214,trim,15);
    g.box(0,gf-.011,.268,w,.074,.266,trim,15);
  }else if(s%3){
    g.box(0,gf-.021,.112,w,.081,.11,muted(trim,.78),15);
  }
  if(style===3)for(const j of dirs)g.box(j*(w/2-.073),gf/2,.1,.133,gf-.13,.085,cap,7);
  const h=b.h-(b.r||0);
  if(h>6.7&&h<28){
    cornice(g,w,h-.035,look,trim,iron);
    if(s%4===2)downpipe(g,-side*(w/2-.104),h-.53,iron);
  }
  // Climbing stems stay on the exposed wall when the parlour comes forward.
  climber(g,s,w,bay,h,gf,garden&&!((s>>>4)&1)?-side:side);
  B.solid('brownstone plinth',0,0,.079,w,gf,.158);
  if(n>0)stairs(B,door,stairW,n,run,cap,trim,iron,s,hasCourt(b),flight);
  const spot=n>=3&&stairW>1.672&&B.frontSteps?.(door,run,n,stairW,s,road.name);
  const number=doorNumber(b,unit,road.name,s);
  const operable=spot?.step&&n>=4&&doorW>=1.248;
  const leaf=frontDoor(g,door,s,rise,doorW,trim,paint,iron,style,number,look,operable);
  if(operable){
    // Keep scene objects off the serializable target sent to the throw solver.
    Object.defineProperty(spot.step,'entry',{value:{...leaf,start,slot:spot.slot,building:b,
      x:g.x+g.a*door,z:g.z+g.b*door,c:g.a,s:-g.b,n,w:doorW,run,street:road.name,seed:s,paint,number}});
  }
  entranceRoof(B,door,rise,doorW,run,s,iron,trim,style===2&&rise<1.26);
  const pick=door<0?slots-1:door>0?0:(s%2?0:slots-1);
  let projecting=false;
  if(garden){
    const base=Math.max(.88,Math.min(1.382,rise+.54));
    buildGardenRoom(B,garden,housePaint(b,unit),base,(x,plinth)=>{
      const i=Math.round((x+w*.5)/bay-.5);
      const grow=garden.bloom&&(garden.span===1||garden.seed&2||i===garden.seed%2);
      windowBay(B,x,base,Math.min(1.525,bay-.961),hash(s+29*i),trim,sash,iron,grow,style,plinth);
    },ashlar);
  }
  for(let i=0;i<slots;i++){
    const x=(i+.5)*bay-w*.5;
    if(Math.abs(x-door)<.3||garden&&Math.abs(x-garden.u)<garden.w*.5)continue;
    const v=hash(s+29*i);
    if(i===pick&&canted){
      const pane=Math.min(1.918,bay-.447);
      if(space(B,city,x,pane+.142,bayDepth+.036,4.06)){
        parlour(B,x,Math.max(.88,Math.min(1.576,rise+.6)),pane,v,trim,iron,sash);
        projecting=true;continue;
      }
    }
    // Keep the same profile across a house. Exclude the landing and
    // check the rail's full slab against roads, trees and other entries.
    const clear=Math.min(1.704,bay-.774);
    const tall=style===1||style===3||(look>>>18)%5===0;
    if(tall&&clear>1.225&&rise>.41&&room>.466&&
        space(B,city,x,clear+.442,.441,3.938)){
      frenchWindows(B,x,Math.min(1.228,Math.max(.868,rise+.082)),clear,
        v,trim,sash,iron,band,look);
      continue;
    }
    const flower=((s>>>6)%3===0||v%6===2)&&space(B,city,x,Math.min(bay-.468,1.716),.457,1.78);
    windowBay(B,x,Math.max(.88,Math.min(1.576,rise+.6)),Math.min(1.525,bay-.691),
      v,trim,sash,iron,flower,style,band,
      style===2&&bay>1.718&&gf>=4.27&&((look>>>12)%10)!==4);
  }
  for(const j of dirs){
    const edge=door+j*(stairW/2+.144);
    // The new return takes up the last bay(s) only. Terminate the iron
    // fence at the masonry, leaving any other basement windows visible.
    const end=garden?garden.u-j*(garden.w*.5+.178):j*(w/2-.136);
    const h=j*(end-edge),mx=(edge+end)/2;
    const d=Math.min(room-.056,n>1?run-.111:.80,1.22);
    if(h>1.2&&d>(projecting?.692:.57)&&s%7!==6&&space(B,city,mx,h,d+.067,1.18))
      frontFence(B,mx,h,d,iron,cap,hash(s+j*721),projecting);
  }
  g.sconce?.(start,door+(s&1?-1:1)*(doorW*.5+.11),rise+1.912,.408);
  B.stats.porches=(B.stats.porches||0)+1;
  return true;
}
