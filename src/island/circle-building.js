// Columbus Circle. Plan coordinates come from the game's OpenStreetMap
// data. The granite façades, storefronts and gallery are drawn here.
import * as T from 'three';
import {Kit,signAtlas} from './icons-kit.js';
import {facade,points,ORIGIN} from './circle-plan.js';
import {arcadeMaterial} from './circle-glass.js';
import {arcade} from './circle-hall.js';
import {exhibition} from './circle-theatre.js';
import {fountainCourt} from './circle-water.js';

const nickel=0xa9b6bd,frame=0x354651,sill=0x75848b,granite=0xae9c89,
  pink=0xbbab97,black=0x243139,bronze=0x84643c,soft=0xffdb94;
const stores=['MOON & TIDE','LANTERN BOOKS','A S T E R','MORNING  WALK','MUSE','THE LONG ROOM','THIRD BELL',
  'PAPER  PALACE','THE UPSTAIRS','SUNDAY COATS','COLUMBIA PATH','TWO  RIVERS','INTERVAL','West  &  Co.','FRONT ROW'];
const awning=[0x47434b,0x1f4a40,0x303533,0x673b38];
function lid(k,r,y,c,m=0){
  const triangles=T.ShapeUtils.triangulateShape(r.map(a=>new T.Vector2(...a)),[]);
  for(const face of triangles)k.panel(face.reverse().map(j=>[r[j][0],y,r[j][1]]),c,0,m);
}
function edge(k,a,b,fn){
  const {angle,w}=facade(a,b);
  if(w>.04)k.at((a[0]+b[0])*.5,(a[1]+b[1])*.5,angle,()=>fn(w));
}
const line=(k,w,z,y,h,c,m=0,light=0)=>k.panel([[-.5*w,y,z],[.5*w,y,z],[.5*w,y+h,z],[-.5*w,y+h,z]],c,light,m);
function offices(k,b){
  const r=points(b.p),h=b.h;
  const crown=h>200,high=h>165;
  for(const [j,a] of r.entries())edge(k,a,r[(j+1)%r.length],w=>{
    const top=crown?h-6.27:h;
    // Start one metre inside the coping. Lower volumes share the same
    // glazing alignment but receive a deeper horizontal ledge.
    line(k,w,0,34,top-34,0x6699af,9);
    k.box(-w/2,(h+34)*.5,0,.145,h-34,.194,nickel,.031,.57);
    if(crown){
      line(k,w,0,top,h-top,frame,.49,.147);
      const n=Math.max(1,Math.round(w/1.5));
      for(let j=0;j<n;j++){
        const x=(j+.5)*w/n-w/2;
        k.box(x,top+3.076,.129,.163,6.07,.38,nickel,.31,.58);
      }
      for(let j=0;j<5;j++)k.box(0,top+.48+j*1.31,.111,w,.069,.112,sill,.26,.59);
      k.box(0,h-.47,.034,w+.04,.304,.211,0xd1f4fd,1.25,.35);
    }
    for(const y of high?[83.49,141.1,183.95]:[57.68]){
      if(y>top-1)continue;
      k.box(0,y,.023,w,.538,.173,frame,.036,.32);
      k.box(0,y+.337,.034,w,.094,.25,sill,.211,.46);
    }
    k.box(0,h,.02,w+.114,.21,.287,nickel,.28,.51);
    if(w>6&&high)k.close(()=>{
      const n=Math.round(w/2.9);
      for(let i=1;i<n;i++)k.box((i/n-.5)*w,(top+34)*.5,.099,.068,top-34,.236,frame,.08,.586);
    });
  });
  lid(k,r,h-.14,frame);
}
function showcase(k,w,bay){
  const tw=w/2;
  k.box(0,2.63,-.182,w,5.28,.294,black,0,8);
  k.box(0,.163,.032,w,.326,.207,black,.09,.18);
  k.box(0,4.217,.022,w,.796,.312,black,.085,.23);
  k.box(0,3.775,.183,w,.067,.184,soft,.92,.14);
  k.box(0,2.92,.024,w,.112,.114,frame,.21,.38);
  const count=Math.max(1,Math.floor(w/1.476));
  for(let j=1;j<count;j++)k.box((j/count-.5)*w,2.02,.047,.104,3.714,.132,frame,.076,.62);
  if(w>2.6){
    k.box(0,4.708,.31,w-.376,.141,.818,awning[bay%4],.21,.046);
    k.label(0,4.2,.218,Math.min(w-.72,6.2),.54,stores[bay%stores.length],'#ffe9bf','#12212b');
    for(const a of [-1,1])k.box(a*.34,1.32,.15,.045,.72,.111,nickel,.14,.632);
  }
  k.box(-tw+.023,2.743,.102,.47,5.46,.436,pink,.06,12);
}
function storeys(k,w,i){
  const n=Math.max(1,Math.round(w/6.67)),g=w/n;
  const angle=i===6||i===7;
  // The shop windows give way to a grid of deep stone jambs.
  line(k,w,-.004,5.51,27.43,0x63859b,8);
  for(let j=0;j<n;j++){
    const x=(j+.5)*g-w/2;
    k.box(x-g/2,16.507,.047,.51,32.97,.532,granite,.08,12);
    k.box(x-g/2,22.138,.289,.268,21.37,.16,pink,.07,12);
    k.close(()=>{
      k.at(x,0,0,()=>showcase(k,g,i+j));
      for(const a of [-1,1])k.box(x+a*g*.166,18.8,.052,.091,25.89,.167,frame,.036,.47);
    });
  }
  for(const y of [5.82,11.53,17.24,22.95,28.66,32.27]){
    const h=y===5.82?1.12:y===28.66?.412:.794;
    k.box(0,y,0,w,h,.467,y===28.66?sill:granite,.051,y===28.66?.33:12);
    k.box(0,y+h*.5,.172,w+.021,.138,.234,nickel,.15,.55);
    k.close(()=>k.box(0,y-h*.5,.094,w,.094,.354,soft,.364,.09));
  }
  line(k,w,0,32.46,2.6,angle?frame:nickel,.32,.064);
  for(let i=0;i<6;i++)k.box(0,32.8+i*.40,.11,w,.133,.31,sill,.24,.48);
  k.box(0,35,.136,w+.15,.363,.811,nickel,.18,.43);
  k.box(0,34.72,.534,w+.08,.103,.142,0xffebc7,1.166,.123);
}

function retail(k,{walk,tower,span}){
  // The run from vertex 40 to 0 is entirely open, spanned by the glass
  // net. Keep even the small returns beside the two ramps.
  const end=walk.length-2;
  for(let i=0;i<end;i++){
    edge(k,walk[i],walk[i+1],w=>{
      if(i<8||i>=25)storeys(k,w,i);
      else{
        line(k,w,0,.01,34.99,pink,12);
        if(w>3.5){
          const n=Math.round(w/6.8)||1;
          for(let j=0;j<n;j++){
            const X=((j+.5)/n-.5)*w;
            k.box(X,17.25,.045,w/n*.77,31.5,.183,frame,.084,8);
            k.box(X,3.81,.127,w/n*.881,.61,.45,black,.118,.26);
          }
        }
        for(const y of [.46,9.8,27.3,34.72])k.box(0,y,.044,w,.467,.294,sill,.17,.212);
      }
    });
  }
  lid(k,walk,34.967,sill);
  // No slab at street height in the central bay. The two towers have
  // their own footprints and rooftop heights, including the setbacks.
  for(const b of tower)offices(k,b);
  const [x,z]=span.at(span.w/2,-9.75);
  k.at(x,z,span.angle,()=>{
    k.box(0,37.7,.05,span.w+1.03,5.87,19.72,frame,.03,8);
    k.box(0,40.81,0,span.w+1.35,.54,20.37,nickel,.21,.39);
  });
  return arcade(k,span);
}

export function buildCircle(plan){
  const wave=new T.Vector4(0,0,0,0);
  const keel=new T.Vector4(0,0,0,-1);
  const k=new Kit({x:0,z:0,angle:0,id:'deutschebank',n:'Columbus Circle'},null,arcadeMaterial(wave,keel),signAtlas());
  const gallery=retail(k,plan);
  const display=exhibition(k,plan.span);
  const court=fountainCourt(k,plan,wave,keel,lid);
  const {root,near}=k.build();
  const shell=root.getObjectByName('Structure');
  shell.name='deutschebank';
  const shape=shell.geometry;
  shape.computeBoundingBox();
  shell.userData.portraitBounds=shape.boundingBox.clone();
  root.add(...gallery.lights,gallery.glass);
  near.add(display.ferry,display.vane);
  court.add(near);
  let time=0;
  function update(eye,dt){
    const d=(eye.x-ORIGIN[0])**2+(eye.z-ORIGIN[1])**2+Math.max(0,eye.y-230)**2;
    root.visible=d<3130**2;
    near.visible=d<330**2;
    if(!root.visible)return;
    if(!near.visible)return;
    time+=dt;
    gallery.move(time);
    court.move(time,eye);
    display.set(time,wave.w);
  }
  return {root,shape,plan,update,court,keel,display};
}
