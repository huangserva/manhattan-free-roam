import * as T from 'three';
import {ELM} from '../matinee/plans.js';
import { emblem } from './signs.js';

// One local hand-lettered fascia, a window mark, a menu, four art prints
// and the stock labels share a single canvas texture for each address.
export const tiles={
  mast:[0,0,1024,112], label:[0,112,768,46], open:[768,112,256,46],
  artwork:[0,158,218,354], second:[218,158,218,354], menu:[436,158,270,354],
  square:[706,158,158,158], sleeve:[864,158,158,158],
  card:[706,316,316,90], badge:[706,406,106,106], type:[812,406,212,62], area:[812,468,212,44]
};
const fonts={serif:'Baskerville, "Times New Roman", serif',
  plain:'"Avenir Next", "Helvetica Neue", Helvetica, Arial, sans-serif',
  mono:'Menlo, monospace'};
const ink=['#f8e9cc','#f8db98','#fff5dc','#ffd691'];
const palettes=[
  ['#142e3c','#e5804b','#d7b068','#e5e2c3','#204d53'],
  ['#4f1b36','#d87e91','#f7c97d','#fbe4cb','#9d3541'],
  ['#172b49','#4c7eca','#edab44','#f2edda','#264475'],
  ['#0f342f','#67997d','#dca65b','#f5e5ba','#35574c']
];
const kinds={
  cafe:'Coffee',florist:'Flowers',bakery:'Bakery',toys:'Toys',records:'Records',
  pharmacy:'Pharmacy',books:'Books',photo:'Photo Lab',garage:'Garage',bikes:'Bikes',
  gallery:'Gallery',theatre:'Theatre',diner:'Diner',music:'Music'
};
const cards={
  cafe:['Espresso','Cappuccino','Americano','Flat White','Mocha','Pour over'],
  florist:['Peony','Hyacinth','Garden Rose','Sunflower','Lily','Dahlia'],
  bakery:['Brioche','Olive Loaf','Millefeuille','Sourdough','Challah','Baguette'],
  toys:['Sun Express','Paper Sail','Tin Plane','Flying Ace','Little Moon','Red Rocket'],
  records:['Velvet Moon','Midnight','Blue Notes','Gold Sound','Polaris','Rose Steps'],
  pharmacy:['Neroli','Patchouli','Sandalwood','Sage','Rosemary','Lavender'],
  books:['Architecture','Fiction','Art','Poetry','History','Music'],
  photo:['Portraits','Print Film','Monochrome','Slideshow','Lenses','Lightboxes'],
  garage:['Ignition','Oil Change','Air Filters','Body Shop','Batteries','Tires'],
  bikes:['Touring','Repairs','Wheels','Saddles','Bearings','Lights'],
  gallery:['Cyanotype','Oil','Gouache','Graphite','Lithograph','Linocut'],
  theatre:['Gallery','Orchestra','Box Seats','Matinee','Evening','Weekend'],
  diner:['Milkshake','Burger','Fries','Cheesecake','Pancakes','Coffee'],
  music:['Keys','Piano','Guitar','Strings','Brass','Percussion']
};
const circle=(c,x,y,r,col)=>{
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=col;c.fill();
};
function nameplate(c,s,x,y,max,h,font,weight,col,tracking=0){
  c.save();
  c.fillStyle=col;
  c.font=weight+' '+h+'px '+fonts[font];c.textBaseline='middle';c.textAlign='center';
  if('letterSpacing' in c)c.letterSpacing=tracking+'px';
  c.fillText(s,x,y,max);
  c.restore();
}
function panel(c,rect,col){
  const [x,y,w,h]=rect;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  if(col){c.fillStyle=col;c.fillRect(0,0,w,h);}
}
function print(c,rect,i,title,rng,district){
  const [base,mid,hot,light,dim]=palettes[i%4],W=rect[2],H=rect[3];
  panel(c,rect,base);c.scale(W/220,H/354);
  c.fillStyle=dim;c.fillRect(11,11,198,332);
  const g=c.createLinearGradient(0,40,0,300);
  g.addColorStop(0,mid);g.addColorStop(1,hot);
  c.fillStyle=g;c.fillRect(18,18,184,274);
  circle(c,110,100,53,light);
  switch(i%4){
    case 0: // east-facing terraces and a rising sun
      for(let n=0;n<7;n++){
        c.fillStyle=n%2?base:dim;
        c.beginPath();c.moveTo(-4,116+n*22);c.lineTo(149,86+n*26);
        c.lineTo(222,160+n*25);c.lineTo(222,296);c.lineTo(-4,296);c.closePath();c.fill();
      }
      break;
    case 1:
      for(let n=0;n<19;n++){
        const x=n*12,y=133+rng()*86;
        c.fillStyle=n%3?base:dim;c.fillRect(x,y,14,296-y);
        c.fillStyle=light;
        for(let k=y+6;k<275;k+=10)if(rng()<.4)c.fillRect(x+3,k,5,3);
      }
      c.fillStyle=base;
      for(let n=0;n<4;n++)c.fillRect(83+6*n,144-22*n,54-12*n,135);
      c.fillRect(108,36,4,62);
      break;
    case 2:
      for(let n=0;n<9;n++){
        circle(c,31+20*n,206+36*Math.sin(n*.6),72,n%2?dim:base);
        circle(c,31+20*n,206+36*Math.sin(n*.6),55,n%2?light:mid);
      }
      break;
    default:
      c.save();c.translate(95,193);
      for(let n=0;n<12;n++){
        c.rotate(Math.PI/6);c.fillStyle=n%2?dim:base;
        c.beginPath();c.ellipse(0,57,22,71,0,0,2*Math.PI);c.fill();
      }
      c.restore();circle(c,95,193,22,light);
  }
  c.fillStyle=base;c.fillRect(0,290,220,64);
  nameplate(c,title.toUpperCase(),110,313,185,21,'serif','600',light,2);
  nameplate(c,district,110,335,178,10,'plain','600',light,2);
  c.strokeStyle=light;c.lineWidth=1.75;c.strokeRect(10,10,200,334);
  c.restore();
}

// A matching pair in the ticket windows. The bicycle and the last cup
// share the same night sky, street and rising sun.
function elmPoster(c,rect,bicycle){
  const red='#c3422c',blue='#142b43',paper='#ffe8ac',teal='#348e92',gold='#ed9f44';
  panel(c,rect,blue);
  c.translate(109,0);
  c.fillStyle=bicycle?teal:red;c.fillRect(-98,12,196,330);
  c.fillStyle=paper;c.fillRect(-92,18,184,317);
  c.fillStyle=blue;c.fillRect(-86,22,172,181);
  circle(c,0,111,71,bicycle?gold:red);
  circle(c,0,111,63,bicycle?paper:gold);
  for(let d=-4;d<=4;d++){
    const top=164-4*d*d-(d%2?21:0);
    c.fillStyle=blue;c.fillRect(19*d-10,top,20,226-top);
    if(Math.abs(d)===4){
      for(let row=0;row<7;row++){
        c.fillStyle=gold;c.fillRect(19*d-5,top+8+12*row,3,6);
        c.fillRect(19*d+2,top+13+12*row,3,6);
      }
    }
  }
  c.lineCap='round';
  if(bicycle){
    for(const x of [-44,44]){
      circle(c,x,176,28,paper);circle(c,x,176,24,blue);
      circle(c,x,176,4,gold);
    }
    c.lineJoin='round';c.lineWidth=5;c.strokeStyle=red;
    c.beginPath();c.moveTo(-44,176);c.lineTo(-19,138);c.lineTo(31,136);
    c.lineTo(-5,176);c.lineTo(-44,176);c.moveTo(-5,176);c.lineTo(-23,123);
    c.moveTo(44,176);c.lineTo(25,111);c.lineTo(40,109);c.stroke();
    c.strokeStyle=blue;c.beginPath();c.moveTo(-34,123);c.lineTo(-17,123);c.stroke();
  }else{
    for(const x of [-19,3,20]){
      c.strokeStyle=paper;c.lineWidth=5;c.beginPath();
      c.moveTo(x,113);c.bezierCurveTo(x+17,92,x-21,91,x,72);c.stroke();
    }
    circle(c,34,146,19,paper);circle(c,34,146,12,blue);
    c.fillStyle=paper;c.beginPath();c.moveTo(-47,125);c.lineTo(35,125);
    c.bezierCurveTo(35,197,-48,196,-47,125);c.fill();
    c.fillStyle=red;c.fillRect(-50,184,95,7);
    nameplate(c,'42',-5,149,55,33,'serif','800',blue,0);
  }
  nameplate(c,'ELM   •   W 42 ST',0,214,152,13,'plain','700',paper,1);
  nameplate(c,'THE LAST',0,251,155,28,'plain','900',blue,1);
  nameplate(c,'CUP',0,289,141,56,'serif','900',red,2);
  nameplate(c,'ONE NIGHT ONLY',0,323,158,12,'plain','700',blue,2);
  c.restore();
}

export function makeAtlas(t){
  if(typeof document==='undefined')return null;
  const el=document.createElement('canvas');
  el.width=1024;el.height=512;
  const c=el.getContext('2d');
  const n=t.variation, words=cards[t.kind], col=ink[n];
  const style=t.front.style;
  const district=t.front.area.toUpperCase(),type=kinds[t.kind].toUpperCase();
  const big=['stage','metal','mill','neon'].includes(style)||
    style!=='deco'&&['garage','bikes','photo','toys','records','diner','theatre'].includes(t.kind);
  const face=big?'plain':'serif', heavy=big?'800':t.kind==='gallery'?'400':'600';
  const italic=!big&&style!=='deco'&&['cafe','bakery','florist','music'].includes(t.kind);
  const label=t.name.toUpperCase();
  panel(c,tiles.mast);
  nameplate(c,italic?t.name:label,512,58,994,90,face,(italic?'italic ':'')+heavy,col,big?6:3);
  c.restore();
  panel(c,tiles.label);
  nameplate(c,type+'   /   '+district,384,24,736,38,'plain','800','#ffeecc',4);c.restore();
  panel(c,tiles.open,'#052e2b');c.strokeStyle='#72fbd3';c.lineWidth=3;c.strokeRect(3,3,250,40);
  nameplate(c,'OPEN',132,24,169,36,'plain','900','#9dffe5',5);
  for(const x of [24,232]){
    c.beginPath();c.moveTo(x-7,20);c.lineTo(x,27);c.lineTo(x+7,20);c.stroke();
  }
  c.restore();
  print(c,tiles.artwork,n,['RIVERSIDE','DAWN','WAVES','GARDEN'][n],t.rng,district);
  print(c,tiles.second,n+1,['THE AVENUE','RETROGRADE','BOTANICA','DUSK'][n],t.rng,district);
  if(t.id===ELM){
    elmPoster(c,tiles.artwork,false);
    elmPoster(c,tiles.second,true);
  }
  print(c,tiles.square,n+2,words[n],t.rng,district); print(c,tiles.sleeve,n+3,words[n+1],t.rng,district);
  panel(c,tiles.menu,'#202d2e');
  c.lineWidth=2;c.strokeStyle='#be9155';c.strokeRect(7,7,256,340);
  nameplate(c,t.label,135,45,227,25,'serif','600','#ffe8b3',1);
  c.fillStyle='#bd8950';c.fillRect(22,68,226,2);
  for(let i=0;i<6;i++){
    c.fillStyle='#d9b879';c.fillRect(27,96+i*35,4,4);c.fillRect(239,96+i*35,4,4);
    nameplate(c,words[i],135,100+i*35,196,20,'serif','400','#ffeec8',1);
  }
  c.fillStyle='#bd8950';c.fillRect(22,298,226,2);
  nameplate(c,district,135,321,218,16,'plain','500','#ffc979',4);c.restore();
  panel(c,tiles.card,'#f3deb0');c.strokeStyle='#5c3329';c.lineWidth=2;c.strokeRect(6,6,304,78);
  nameplate(c,t.label,158,32,276,29,'serif','600','#392222',1);
  nameplate(c,label,158,62,275,18,'plain','600','#734126',2);c.restore();
  panel(c,tiles.badge,'#f7dc94');
  emblem(c,t.kind,'#10232d');
  c.restore();
  panel(c,tiles.type);
  nameplate(c,type,106,32,196,48,'plain','900','#ffefcd',2);c.restore();
  panel(c,tiles.area);
  nameplate(c,district,106,22,198,30,'plain','700','#ffefcd',2);c.restore();
  const texture=new T.CanvasTexture(el);
  texture.name='Local prints • '+t.name;texture.anisotropy=4;
  return texture;
}
