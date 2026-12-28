import {teaLight} from '../island/teahouse.js';
import {shopDirectory,firstChoice} from '../island/shop-directory.js';
import {WIN,windowPitch,glassHeight,finishCloth} from '../island/cloth.js';
import {fireStairs} from '../island/fire-stairs.js';
import {apertures,orderOf,loftLevels,loftBay} from '../island/lofts.js';
import {districtAt} from '../island/boroughs.js';
import {stoneRun,stoneWindow} from '../island/masonry-bays.js';
import {rowLevels} from '../island/row-levels.js';
import {addPorch,isRowHome} from '../island/porches.js';
import {openColumn,oriel} from '../island/oriel.js';
import {balcony} from '../island/loggia.js';
import {houseKey,housePaint,muted,mixSeed,frontsOn,firstBay} from '../island/stonework.js';
import {address,east,north} from './sites.js';
import {hidesFront} from '../island/party-walls.js';
import {tradeSign} from '../island/hanging-signs.js';
import {cabinetStyle,mountCabinet} from '../island/shop-lanterns.js';
import {trades} from './blocks-atlas.js';
import {overlooks,courtWindows} from '../island/court-windows.js';
import {courtStyle,court} from '../island/arcades.js';
import {dressWindow,shopShade} from '../island/window-dress.js';

const iron=0x25282a, brass=0xc9944b;
export function reserved(x,z){
  const e=east(x,z),n=north(x,z);
  return e>-201&&e<104&&n>-38&&n<64;
}

function windowTrim(B,b,idx,from,to,bay,offset,gf,top,order,last,venue=false){
  if(b.ts||b.cr)return;
  const st=b.st||0,grid=WIN[st],residential=isRowHome(b);
  const apartment=st<2&&!residential&&!order;
  const layout=residential||apartment?rowLevels(top,gf,grid[1]):null;
  const fh=layout?.pitch??grid[1];
  const [jamb,sill,lintel]=order?apertures[order]:grid.slice(2);
  const n=layout?Math.min(apartment?5:Infinity,layout.count):Math.min(order?8:5,Math.floor((top-gf-(order?.9-(1-lintel)*fh:.32))/fh));
  if(n<1)return;
  const federal=residential&&(houseKey(b,idx)>>>8)%4===0;
  const g=B.g, trim=residential?housePaint(b,idx)[1]:st<3?(b.s%2?0xbda995:0xbebbb2):0x617480;
  const glass=st>=3;
  const flight=fh>=2.49&&!venue&&st<2&&idx===0&&(!residential||houseKey(b)%4===1)&&b.s%4!==1&&n>=2&&B.clear(0,.77,1.8,gf,gf+n*fh);
  const stone=apartment&&stoneRun(B,b,from,to,bay,offset,gf,fh,n,top,from===0,to===last);
  const loft=order&&loftLevels(B,b,order,(to-from)*bay,gf,fh,n,top);
  const seed=mixSeed(houseKey(b)^Math.imul(idx+1,37139));
  const deck=residential&&!flight&&to-from>=2&&seed%6===0
    ?from+((seed>>>8)%(to-from)):-1;
  const projecting=residential&&!flight&&deck<0&&to-from>=2&&((seed>>>3)%10)<4
    ?openColumn(B,seed,from,to,bay,offset):-1;
  for(let i=from;i<to;i++){
    const x=(i+.5)*bay-offset,w=bay*(1.-2*jamb);
    if(glass)g.box(x-bay/2+.035,gf+n*fh*.5,.081,.066,n*fh,.08,trim);
    const tiers=i===projecting?oriel(B,b,x,w,bay,gf,fh,sill,lintel,top,n,seed,idx):0;
    for(let k=tiers;k<n;k++){
      const lo=gf+(k+sill)*fh,hi=gf+(k+lintel)*fh;
      if(hi>top-.12)break;
      if(k===0&&i===deck&&balcony(B,x,gf+.148,bay,seed,b,w,hi-(gf+.148),idx))continue;
      if(!stone)g.box(x,lo-.043,.096,w+.14,.115,.096,loft?loft.trim:trim);
      if(glass)continue;
      const landing=flight&&Math.abs(x)<2.17+w*.5;
      const arched=dressWindow(B,b,idx,i,k,x,w,bay,lo,hi,top,residential,landing,loft||stone);
      if(stone){
        stoneWindow(stone,x,w,bay,lo,hi,top,k,i,landing);
        continue;
      }
      if(loft){
        loftBay(loft,x,bay,w,lo,hi,k,i===0,i===last-1);
        continue;
      }
      if(residential){
        const sash=housePaint(b,idx)[4],edge=federal?.036:.06;
        if(!arched)g.box(x,hi+.073,.119,w+.22,.155,.118,trim,15);
        g.face(x,lo-.125,.018,w+.126,.077,muted(trim,.38));
        for(const s of [-1,1]){
          g.box(x+s*(w*.5+.024),(hi+lo)/2,.083,edge,hi-lo,.082,sash);
          if(federal)g.face(x+s*w*.162,(hi+lo)/2,.018,.024,hi-lo,sash);
        }
        g.face(x,(hi+lo)/2,.022,w,.043,sash);
        continue;
      }
      g.face(x,hi+.053,.051,w+.146,.128,trim);
      for(const d of [-1,1])g.face(x+d*(w/2+.042),(hi+lo)/2,.038,.079,hi-lo,trim);
      if(st===2)g.face(x,(lo+hi)/2,.03,.038,hi-lo,iron);
    }
  }
  if(flight){
    fireStairs(B,(to-from)*bay,gf,fh,Math.min(n,5),seed);
    B.stats.escapes++;
  }
}

function planter(B,x,variant,flowers){
  if(!B.clear(x,.48,.44,0,1.8))return;
  const g=B.g;
  g.box(x,.32,.797,.68,.64,.68,0x474043,0,true);
  g.box(x,.59,.83,.75,.105,.75,0x796550,0,true);
  g.top(x,.647,.46,.62,.62,0x312a26);
  for(let i=0;i<6;i++)g.face(x-.265+i*.104,.305,.802,.038,.51,0x62574e);
  // Vary the profile independently of the trade and keep every spray
  // inside the planter's existing 75 cm footprint.
  const lips=variant&16?0x8b6d56:0x9a815a;
  for(const s of [-1,1]){
    g.box(x+s*.351,.339,.817,.036,.48,.704,0x554539,0,true);
    g.face(x+s*.351,.527,.819,.026,.026,lips,1);
  }
  g.box(x,.075,.81,.71,.052,.71,lips,1,true);
  g.box(x,.625,.835,.75,.024,.75,lips,1,true);
  g.lathe(x,.46,8,[[.643,.123,0x223723],[.858,.185,0x2b4324],[1.012,.025,0]]);
  const {x:X,z:Z,a,b}=g,key=mixSeed(variant);
  const u=X+a*x-b*.46,v=Z+b*x+a*.46;
  for(let j=0;j<23;j++){
    const t=mixSeed(key+217*j),angle=(key%54)*.113+j*2.39996;
    const c=Math.cos(angle),s=Math.sin(angle),tier=j<11?0:j<19?1:2;
    const r=[.228,.171,.076][tier],h=[.25,.315,.264][tier]+((t>>>12)%29)*.001;
    const width=[.235,.278,.217][tier];
    const start=[.63,.715,.821][tier],tip=[.06,-.008,-.05][tier];
    const tone=key&4?0x378800:0x995f00;
    g.frame(u-r*s,v+r*c,c,s);
    g.quad(-width/2,start,0,width,0,0,0,h,tip,tone,108+(t%4));
    if(flowers&&j%2===0)
      g.face(0,start+h*.9,tip+.021,.108,.092,j%3?0x633000:0xe00000,14);
  }
  g.frame(X,Z,a,b);
  B.solid('shop planter',x,0,.46,.75,1.12,.75);
  B.stats.planters++;
}
function rail(B,x,w){
  if(w<1.2||!B.clear(x,.24,w/2,.1,.94))return;
  const g=B.g;
  for(const y of [.16,.79])g.box(x,y,.39,w,.051,.056,iron,0,true);
  const n=Math.ceil(w/.177);
  for(let i=0;i<=n;i++){
    const u=x+(i/n-.5)*w;
    g.box(u,.44,.394,.03,.88,.046,iron,0,true);
    if(i%2===0)g.face(u,.86,.397,.046,.041,brass,1);
  }
  B.solid('display rail',x,0,.355,w,.88,.065);
  B.stats.rails++;
}

function shop(B,w,H,k,cover,variant,district,depth){
  const {g}=B,room=k>>2,[,,,,colour,trim]=trades[room];
  const cabinet=cover?null:cabinetStyle(district,room,variant);
  const pier=H>4.5?0xbdb3a0:0x987e68;
  const glassTop=glassHeight(H);
  const first=firstChoice(district,room,variant,cover?.cloth||cabinet);
  const ink=B.nameplate?.(g.x,g.z,variant,room,first)??first;
  const tea=district==='chinatown'&&room===1&&(ink===49||ink>=160&&ink<192);
  const glow=tea?(ink===49?0x020101:0x261712):[0xffeede,0xfff8eb,0xdecfc0,0xdfedff][(variant+ink)%4];
  const signY=glassTop+.49, doorWidth=Math.min(w*.32,1.63);
  const inner=w/2-.36;
  const door=w<6.4?0:(variant%3-1)*(inner-doorWidth/2-.19);
  // The main window sits beside the narrower centre pane. Number the
  // whole frontage once, even when one side has no space for a pane.
  const feature=door>0?4:2;
  const view=i=>60+room+8*((24+feature+i)%6);
  g.face(0,H/2,.023,w,H,colour,9);
  g.box(0,H-.099,.137,w,.198,.133,pier);
  g.face(0,.15,.07,w,.30,iron);
  for(const side of [-1,1]){
    const x=side*(w/2-.142);
    g.box(x,H*.5,.113,.268,H-.013,.11,pier,7);
    g.box(x,.24,.128,.28,.48,.12,iron);
    g.face(x-side*.139,H*.50,.13,.022,H-.3,trim,1);
    const a=door+side*(doorWidth/2+.055),sw=Math.abs(inner*side-a);
    if(sw<.52)continue;
    const bays=Math.max(1,Math.round(sw/2.38)),width=sw/bays;
    for(let j=0;j<bays;j++){
      const q=a+side*(j+.5)*width;
      g.face(q,(glassTop+.34)/2,.047,width-.049,glassTop-.34,glow,view(side*(j+1)));
      if(j>0)g.box(q-side*width/2,(glassTop+.34)/2,.092,.045,glassTop-.34,.046,iron);
    }
    const mid=(inner*side+a)/2;
    // A recessed showcase: stepped timber base, transom and brass reveal.
    // All of the added trim lies inside the existing shop front collider.
    g.face(mid,.145,.079,sw,.278,colour,9);
    g.box(mid,.068,.103,sw,.093,.047,iron);
    g.face(mid,.223,.095,sw-.065,.017,trim,1);
    g.box(mid,glassTop-.365,.103,sw,.052,.059,iron);
    g.face(mid,glassTop-.343,.134,sw,.01,trim,1);
    g.box(mid,.32,.125,sw,.086,.119,trim,1);
    g.face((inner*side+a)/2,glassTop-.071,.071,sw,.025,0xffd399,2);
  }
  // A raised display window, without a fake door, handles or arrows.
  // Only streamed shops with an interior have an OPEN light at eye level.
  g.face(door,(glassTop+.48)/2,.047,doorWidth,glassTop-.48,glow,view(0));
  for(const side of [-1,1])g.box(door+side*doorWidth/2,glassTop/2,.094,.098,glassTop,.088,iron);
  g.face(door,.25,.081,doorWidth,.48,colour,9);
  g.box(door,.46,.127,doorWidth,.08,.124,trim,1);
  g.face(door,glassTop-.25,.084,doorWidth,.058,iron);
  if(variant%3===2)for(const y of [.98,1.53,2.08])g.face(door,y,.064,doorWidth,.028,trim,1);
  const signWidth=Math.min(w-.76,5.77);
  g.box(0,signY,.101,w-.584,.86,.081,colour);
  if(!cover||cover.cloth){
    const panel=first<32?20+first:80+first;
    const faceStart=g.count;
    g.face(0,signY,.111,signWidth,Math.min(.75,signWidth/7.8),ink*65536+0xffff,panel);
    if(cover?.cloth)finishCloth(B,cover.cloth,room,faceStart);
  }else g.face(0,signY,.111,w-.64,.042,trim,1);
  if(H>4.5){
    g.face(0,5.11,.056,w-.63,.82,0x3d4b53,3);
    const n=Math.ceil(w/1.44);
    for(let i=1;i<n;i++)g.face((i/n-.5)*(w-.62),5.11,.071,.093,.85,pier);
  }
  const patio=room===1||room===2||room===5;
  const accent=!cover&&tea&&teaLight(B,w,glassTop,depth,variant);
  if(!cover&&!mountCabinet(B,w,H,depth,cabinet)&&!accent){
    const shade=depth>1.67&&(patio?variant%5!==1:variant%6===1)&&
      shopShade(B,w,glassTop+.018,colour,trim,variant);
    if(!shade&&!cabinet)tradeSign(B,w,glassTop,room,variant,depth);
  }
  B.solid('shop front',0,0,.069,w,H,.138);
  if(w>=6.4&&variant%3!==0){
    const side=door>0?-1:1;
    if(room===2||variant%5===1)planter(B,side*(inner-.53),variant,room===2);
    else if(variant%4===0)rail(B,side*(inner-.37)/2,inner-.89);
  }
  B.stats.shops++;
}
const palette={
  '5th Avenue':[4,7,3,4,1,7,0,3],
  '6th Avenue':[0,1,3,5,2,4,6,1],
  'West 48th Street':[6,5,0,1,6,2,7,6],
  Broadway:[6,3,1,6,5,7,0,4],
};
export function districtPlates(city,colliders,span,siteAt){
  return shopDirectory((i,j,register)=>{
    const area=siteAt(i,j);
    if(!area)return;
    const x=i*span,z=j*span;
    const B={stats:{},register,street:area.street,
      inside:(X,Z)=>X>=x&&X<x+span&&Z>=z&&Z<z+span};
    frontages(B,city,colliders,x,z,span,[]);
  },span);
}
export function frontages(B,city,colliders,x0,z0,span,awnings){
  const ids=new Set();
  for(let x=Math.floor(x0/40)*40;x<x0+span;x+=40)for(let z=Math.floor(z0/40)*40;z<z0+span;z+=40){
    const found=colliders._cell(x,z);
    if(found)for(const id of found)ids.add(id);
  }
  B.stats.buildings=0;
  for(const id of ids){
    const b=city.buildings[id];
    if(!b||b.lm!=null||b.m||b.h<3.52||b.nr)continue;
    const low=b.h<6.4;
    if(low&&B.register)continue;
    const district=districtAt(b.p[0],b.p[1]).id;
    const order=orderOf(b,isRowHome(b),district);
    const lobby=isRowHome(b)?0:courtStyle(b,district);
    const p=b.p,st=b.st||0,gf=st<2?4.3:5.8;
    const step=windowPitch(b);
    let area=0,accepted=false;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];
    const delta=area<0?2:-2;
    for(let i=0;i<p.length;i+=2){
      const j=(i+delta+p.length)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z;
      const len=Math.hypot(dx,dz);
      if(len<(B.register?4.25:2.55)||address(b.s,x,z,p[j],p[j+1])||hidesFront(b,x,z,p[j],p[j+1]))continue;
      const ux=dx/len,uz=dz/len,nx=-uz,nz=ux;
      const n=Math.max(1,Math.round(len/step)),bay=len/n;
      const count=frontsOn(len);
      for(let k=0;k<count;k++){
        const from=firstBay(k,count,n),to=firstBay(k+1,count,n);
        const width=(to-from)*bay,off=(from+to)*bay/2;
        const X=x+ux*off,Z=z+uz*off;
        if(!B.inside(X,Z)||reserved(X,Z))continue;
        const v=b.gameShop;
        if(v&&Math.abs(v.d(X,Z))<.36&&Math.abs(v.u(X,Z))<width/2+3.73){
          // The opening and its interaction volume end at 4.16 m. Keep
          // the exterior above it continuous, including on streamed shops.
          if(!B.register&&(order||st<2)&&v.matches(x,z,p[j],p[j+1])){
            B.g.frame(X,Z,ux,uz);
            windowTrim(B,b,k,from,to,bay,off,gf,b.h-(b.r||0),order,n,true);
            accepted=true;
          }
          continue;
        }
        // Times Square has several broad, pedestrian-only corners where
        // there is no motor road in front of a perfectly public shop.
        const road=B.street(X,Z,nx,nz)||(b.ts?{name:'Broadway',gap:7}:null);
        if(low||len<4.25||!road||road.gap<.65||(!b.ts&&road.gap>14)){
          // The secondary run has no stock, identity, awning or fire
          // stairs. Do not cut a room into an alley or a delivery porch.
          const top=b.h-(b.r||0);
          if(!B.register&&top>=3.52&&!isRowHome(b)&&overlooks(B,b,X,Z,nx,nz,width)){
            B.g.frame(X,Z,ux,uz);
            courtWindows(B,b,k,width-.012,Math.min(top,gf),i/2);
            if(top>gf+1.97)windowTrim(B,b,k,from,to,bay,off,gf,top,order,n,true);
            accepted=true;
          }
          continue;
        }
        if(colliders.hitPoint(X+nx*.46,Z+nz*.46,.28,3)||colliders.hitPoint(X+nx*2,Z+nz*2,.28,3))continue;
        // Two ground-floor footprints can have the same centre to within
        // the 10 cm street index. Give only one of them the actual frame.
        const cover=awnings.find(a=>(!a.cloth||a.cloth.owner===id)&&Math.abs((a.x-X)*nx+(a.z-Z)*nz)<.27&&
          Math.abs((a.x-X)*ux+(a.z-Z)*uz)<(a.cloth?.095:width/2+1.39)&&a.nx*nx+a.nz*nz>.9);
        const originalIndex=id+(id>=city.island?.frontShift?1:0);
        const key=(Math.imul(originalIndex,7)+i*11+131*b.s+k*19)>>>0;
        const shopType=palette[road.name]?.[key%8]??(key%8);
        if(B.register){
          // A canvas shell can depend on which road was streamed first.
          // Shop identities depend only on static sites and street styles.
          if(!isRowHome(b)&&!lobby){
            const first=firstChoice(district,shopType,key,district==='chinatown'||district==='korea');
            B.register(X,Z,key,shopType,district,first);
          }
          continue;
        }
        B.g.frame(X,Z,ux,uz);
        if(lobby&&!cover)court(B,b,width-.012,gf,lobby,k,i/2);
        else if(!addPorch(B,b,width,gf,key,road,cover,city,to-from,k))
          shop(B,width-.012,gf,shopType*4+Math.floor(key/8)%4,cover,key,district,road.gap);
        windowTrim(B,b,k,from,to,bay,off,gf,b.h-(b.r||0),order,n);
        accepted=true;
      }
    }
    if(accepted){
      B.stats.buildings++;
      B.record?.(b);
    }
  }
}
