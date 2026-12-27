// One atlas for the whole map. Each trade has a back wall and a closer,
// transparent display. Their independent parallax is evaluated on the glass.
import {teaStock} from '../island/teahouse.js';
import {hallPrints} from '../island/hall-prints.js';
import {CanvasTexture} from 'three';
import {shopLetters,shopFascia} from '../island/shop-lanterns.js';
import {stockRoom} from './window-stock.js';
import {listeningRoom,caseLighting} from './display-case.js';

export const trades=[
  ['MORROW BOOKS','LEAF & INK','CEDAR PRESS','FOLIO',0x193735,0xd4bd83],
  ['HOUR COFFEE','NORTHLINE','CAFÉ CLARA','BEAN & BRASS',0x452024,0xffc77e],
  ['FERN HOUSE','ELM FLORAL','THE ORCHARD','BLOOM',0x154238,0xf9d5c5],
  ['GALLERY No. 8','ATELIER N°5','STUDIO WEST','PAPER / GLASS',0x283646,0xeeeddc],
  ['TABOR','MARLOWE','LINEN & LOOM','ÉLODIE',0x241e26,0xe2cfa4],
  ['SALT & RYE','LOAF HOUSE','BAKE SHOP','OVEN No. 9',0x953d2d,0xffdfa2],
  ['SIDE B RECORDS','48 RPM','STEREO CITY','TONE MUSIC',0x152f45,0xff9276],
  ['V E R A','AMBER & GOLD','MAISON LAURE','HAYES',0x17262d,0xf5d28f],
];

// Local shop-window lettering. Row = neighbourhood family, columns
// follow the eight interiors above. These are fictional display names.
// Nothing in this atlas carries the illuminated OPEN mark or a door.
const panels=[
  ['TIDELINE PRESS','DOCKSIDE ROAST','SEA HOLLY','PIER STUDIOS','SAIL & THREAD','HARBOR RYE','FERRY RECORDS','ANCHOR TIME'],
  ['EXCHANGE BOOKS','PARK ROW','GARDEN COURT','LIBERTY STUDIO','WOOD & WORSTED','BROAD BREADS','DOWNTOWN WAX','BANK STREET'],
  null, // hand-lettered Mott Street fascia
  ['FOLD EDITIONS','COPPER BEAN','STEM No. 6','WHITE BRICK','CUT & SEW','BÂTON','NEEDLE ROOM','PATINA'],
  ['PERRY PRESS','ORANGE CUP','LILAC & IVY','STUDIO 12','VILLAGE WEAVE','BROWN BUTTER','GROVE JAZZ','OCTOBER'],
  ['EASTSIDE BOOKS','CORNER DELI','THE CUT STEM','OPEN PRINTS','NEW STITCH','GRAIN','EAST SIDE SOUL','DECO'],
  null, // West 32nd Street lightbox
  ['MARQUEE','LATE SHOW','BACKSTAGE','FOOTLIGHTS','COSTUME CO.','NIGHT KITCHEN','ENCORE','ROYAL TIME'],
  ['MADISON PRESS','CAFÉ BLANC','LILY PARLOUR','EASEL','MATIN','PETIT FOUR','CHAMBER','ATELIER V'],
  ['FOOTNOTES','POETS’ CAFÉ','PARK FLOWERS','THE STUDY','CEDAR KNITS','ORCHARD LOAF','SONATA','WEST END'],
  ['LENOX PRINT','UPTOWN BEAN','JUNE ROSE','STUDIO 125','SUNDAY BEST','SUN CORN','NORTH JAZZ','BRASS KEY'],
  ['LIBRERÍA','CAFÉ DEL NORTE','JARDÍN','TALLER ALTO','HILOS','PAN DULCE','DISCOS LUNA','NUEVA LUZ']
];
const css=n=>'#'+n.toString(16).padStart(6,'0');
const paper=['#f2d391','#893526','#e0a36c','#587261','#cf633f','#264649','#e9d2b4','#546179'];
const studios=[
  ['TWO PAGES','CAFE LARK','DAISY & FIG','STUDIO 21','WARP & WEFT','BISCUIT CLUB','LP EXCHANGE','SILVER BIRCH'],
  ['BRIAR BOOKS','GOLDEN CUP','CLOVER','LITHO HOUSE','HEM & HUE','TARTINE WORKS','HI-FI LANE','LAPIS'],
  ['RIVER EDITIONS','DAWN ROAST','BLUE PETAL','CANVAS NINE','FINE THREAD','LITTLE ROLL','NIGHT VINYL','TIMEKEEPERS'],
  ['CHAPTER WEST','STONE MUG','THE FERNERY','RELATED ARTS','SATIN ROW','WARM CRUST','NEON GROOVE','SABLE & PEARL']
];
export const displayRows=16;
export function displayAtlas(){
  const canvas=document.createElement('canvas');
  // Four rows of room layers, a bank of 128 shallow signs and four
  // additional hi-fi bays. Two more rows give returning panes a different wall.
  canvas.width=1024; canvas.height=256*displayRows;
  const c=canvas.getContext('2d');
  // Keep the two original record shop layouts reproducible independently
  // of how many objects another trade draws in its cell.
  let seed=3967231702;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h);}
  function oval(x,y,w,h,col,rot=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rot,0,2*Math.PI);c.fill();
  }
  function soft(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(240,150,55,0)');
    rect(x-r,y-r,r*2,r*2,g);
  }
  function plant(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    for(let i=0;i<26;i++){
      const a=3*(random()-.5);
      oval(Math.sin(a)*14,-28-Math.cos(a)*random()*33,3,7+random()*9,i%2?'#386045':'#729048',a);
    }
    for(let i=0;i<7;i++)oval(random()*21-10,-31-26*random(),3,4,i%2?'#fac48f':'#e56353');
    rect(-10,-24,20,24,'#b45431');rect(-12,-24,24,6,'#de9158');rect(4,-18,6,18,'#793825');
    c.restore();
  }
  function lamp(x,h){
    rect(x-1,0,2,h,'#272127'); soft(x,h+8,42,'#f5c584dd');
    oval(x,h+4,6,8,'#fff5c9');oval(x,h,13,7,'#835734');rect(x-13,h-1,26,4,'#f4bd61');
  }
  const objects={c,rect,oval,soft,plant,random,paper};
  for(let k=0;k<8;k++){
    c.save(); c.translate((k%4)*256,Math.floor(k/4)*256);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    if(k!==6){
      stockRoom(objects,k);
      caseLighting(c);
      c.restore();
      continue;
    }
    // The record shop has a longer continuous sequence of six bays.
    const wall=c.createLinearGradient(0,0,0,256);
    wall.addColorStop(0,'#261d1d');wall.addColorStop(.38,'#623039');wall.addColorStop(1,'#211718');
    rect(0,0,256,256,wall);
    for(let x=0;x<256;x+=32)rect(x,0,1,256,'#43241133');
    for(let i=0;i<3;i++)soft(42+86*i,78,84,'#ffc46b99');
    listeningRoom(objects);
    rect(0,229,256,27,'#261712');
    for(let i=0;i<2;i++)lamp(56+139*i,28+random()*14);
    caseLighting(c);
    c.restore();

    c.save();c.translate((k%4)*256,512+Math.floor(k/4)*256);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    const y=173+Math.floor(random()*20);
    rect(0,y,256,82,k===3?'#b09169':'#603824');
    for(let x=0;x<256;x+=7)rect(x,y,2,82,'#39261b69');
    rect(0,y,256,4,'#e8ab63');rect(0,y+4,256,7,'#281714');
    listeningRoom(objects,y);
    c.restore();
  }
  // Front windows occupy slots 8–15. Alternate walls use 36–43.
  for(const k of [0,1,2,3,4,5,7]){
    const x=(k%4)*256,row=Math.floor(k/4)*256;
    const y=179+(k*17)%13;
    c.save();c.translate(x,512+row);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    rect(0,y,256,82,k===3?'#b09169':'#603824');
    for(let u=0;u<256;u+=7)rect(u,y,2,82,'#39261b69');
    stockRoom(objects,k,0,y);
    rect(0,y,256,4,'#e8ab63');rect(0,y+4,256,7,'#281714');
    c.restore();
    c.save();c.translate(x,9*256+row);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    stockRoom(objects,k,1);
    caseLighting(c);
    c.restore();
  }
  c.save();c.translate(512,2560);
  teaStock(c);
  c.restore();
  // Rows 4–7 and 11–13 share 224 nameplates. The room atlas in
  // between them keeps its original UVs and full display resolution.
  for(let i=0;i<224;i++){
    c.save();c.translate((i%4)*256,(i<128?1024:1792)+32*Math.floor(i/4));
    const family=i>=160?(i<192?2:6):Math.floor((i-32)/8),trade=i<32?i>>2:i%8;
    if(family===2||family===6){
      shopFascia(c,family,trade,i<160?0:1+((i-160)>>3)%4);c.restore();continue;
    }
    const row=trades[trade],text=i<32?row[i%4]:(i>=128?studios[family-12]:panels[family])[trade];
    const style=i<32?0:(family*3+trade)%5;
    const alt=i>=128;
    const bg=style===2?'#ecdfbf':alt?['#592422','#273637','#142839','#2e242b'][family%4]:css(row[4]);
    const col=style===2?'#231d1b':alt?'#f8e5c1':css(row[5]);
    rect(0,0,256,32,bg);
    if(style!==1&&style!==3){
      for(const y of [2,29])rect(5,y,246,1,col);
      if(style===4)for(const y of [4,27])rect(9,y,238,1,col);
    }else for(const x of [4,243])for(let j=0;j<4;j++)rect(x,8+4*j,9,2,col);
    c.fillStyle=col;
    c.font=style===1?'italic bold 20px Georgia':trade===6||trade===3||style===3?'bold 16px Arial':'bold 17px Georgia';
    c.textAlign='center';c.textBaseline='middle';c.letterSpacing=style===1?'0px':style===3?'2px':'1px';
    if(trade===6){c.shadowBlur=3;c.shadowColor=col;}
    c.fillText(text,128,16,212);
    if(style===0)for(const x of [14,242]){oval(x,16,3,3,col);oval(x,16,1,1,bg);}
    c.restore();
  }
  seed=1509610098;
  for(let i=0;i<4;i++){
    c.save();c.translate(i*256,2048);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    listeningRoom(objects,undefined,i);
    c.restore();
  }
  hallPrints(c,(displayRows-2)*256);
  shopLetters(c,(displayRows-1)*256);
  const atlas=new CanvasTexture(canvas);
  atlas.anisotropy=2;atlas.flipY=false;
  return atlas;
}
