// One atlas for the whole map. Each trade has a back wall and a closer,
// transparent display. Their independent parallax is evaluated on the glass.
import {CanvasTexture} from 'three';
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
  ['墨  林   INK','茶  记   TEA','春  华   BLOOMS','仕  样   ARTS','华  埠   SILK','饼  家   BAKES','南  音   SOUND','古  玉   JADE'],
  ['FOLD EDITIONS','COPPER BEAN','STEM No. 6','WHITE BRICK','CUT & SEW','BÂTON','NEEDLE ROOM','PATINA'],
  ['PERRY PRESS','ORANGE CUP','LILAC & IVY','STUDIO 12','VILLAGE WEAVE','BROWN BUTTER','GROVE JAZZ','OCTOBER'],
  ['EASTSIDE BOOKS','CORNER DELI','THE CUT STEM','OPEN PRINTS','NEW STITCH','GRAIN','AVENUE B SOUL','DECO'],
  ['서 점   BOOKS','차 향   TEA','꽃 집   FLORA','HAN STUDIO','비 단   SILK','빵 집   BAKERY','SEOUL WAX','달 빛   MOON'],
  ['MARQUEE','LATE SHOW','BACKSTAGE','FOOTLIGHTS','COSTUME CO.','NIGHT KITCHEN','ENCORE','ROYAL TIME'],
  ['MADISON PRESS','CAFÉ BLANC','LILY PARLOUR','EASEL','MATIN','PETIT FOUR','CHAMBER','ATELIER V'],
  ['FOOTNOTES','POETS’ CAFÉ','PARK FLOWERS','THE STUDY','CEDAR KNITS','ORCHARD LOAF','SONATA','WEST END'],
  ['LENOX PRINT','UPTOWN BEAN','JUNE ROSE','STUDIO 125','SUNDAY BEST','SUN CORN','NORTH JAZZ','BRASS KEY'],
  ['LIBRERÍA','CAFÉ DEL NORTE','JARDÍN','TALLER ALTO','HILOS','PAN DULCE','DISCOS LUNA','NUEVA LUZ']
];
const css=n=>'#'+n.toString(16).padStart(6,'0');
const paper=['#f2d391','#893526','#e0a36c','#587261','#cf633f','#264649','#e9d2b4','#546179'];
export function displayAtlas(){
  const canvas=document.createElement('canvas');
  // Four rows of room layers, a bank of 128 shallow signs and four
  // additional hi-fi bays. Match the layout in blocks-material.js.
  canvas.width=1024; canvas.height=2304;
  const c=canvas.getContext('2d');
  let seed=9837;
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
  function book(x,y,w,h,col){
    rect(x,y-h,w,h,col);rect(x+1,y-h+3,w-2,1,'#eed299');
    rect(x+1,y-5,w-2,1,'#bda574');rect(x+w-1,y-h,1,h,'#170f0a');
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
    const wall=c.createLinearGradient(0,0,0,256);
    wall.addColorStop(0,'#261d1d');wall.addColorStop(.38,['#754a31','#946242','#725435','#d8b78b','#ba8f72','#b97338','#623039','#806a57'][k]);wall.addColorStop(1,'#211718');
    rect(0,0,256,256,wall);
    for(let x=0;x<256;x+=32)rect(x,0,1,256,'#43241133');
    for(let i=0;i<3;i++)soft(42+86*i,78,84,'#ffc46b99');
    if(k===6){
      listeningRoom(objects);
    }else if(k===0||k===5||k===2){
      for(let y=90;y<235;y+=40){
        rect(0,y,256,5,'#422311');rect(0,y,256,1.6,'#e5ac61');
        if(k===0){
          for(let x=0;x<253;){const w=4+random()*7;book(x,y,w,21+random()*13,paper[Math.floor(random()*8)]);x+=w;}
        }else if(k===5){
          for(let x=15;x<256;x+=28){
            oval(x,y-8,13,8,'#d88b42');for(let i=-1;i<2;i++)oval(x+i*6,y-11,1.6,4,'#ffce87',.4);
          }
        }else{
          for(let x=18;x<255;x+=33)plant(x,y,.34+.19*random());
        }
      }
      for(let x=0;x<=256;x+=85)rect(x,41,4,190,'#472618');
    } else if(k===1){
      rect(22,49,121,86,'#351f17');rect(25,52,115,80,'#283738');
      c.fillStyle='#ffe7ba';c.font='bold 11px Georgia';c.fillText('C O F F E E',45,71);
      for(let j=0;j<6;j++){rect(34,80+j*8,31+random()*39,1.8,'#d4b492');rect(116,80+j*8,15,1.8,'#bda583');}
      for(let y=76;y<164;y+=26){
        rect(152,y,105,4,'#482724');
        for(let x=160;x<251;x+=14){rect(x,y-13,10,13,'#d9b881');rect(x,y-16,10,3,'#543225');}
      }
    } else if(k===4){
      rect(0,67,256,3,'#513722');
      for(let x=14;x<255;x+=21){
        rect(x,67,1,10,'#502e11');const col=paper[Math.floor(random()*8)];
        oval(x,85,17,10,col);rect(x-12,85,25,52+random()*32,col);rect(x-12,91,4,43,'#2b140f42');
      }
    } else {
      for(let i=0;i<3;i++){
        const x=10+i*83;
        rect(x,60,67,98,'#412723');rect(x+3,63,61,92,'#e2cca0');
        rect(x+9,69,49,80,paper[(i+k)%8]);
        oval(x+35,94,15,15,'#ffd480');rect(x+9,114,49,35,'#3b5954');
        oval(x+39,130,19,11,'#6f4433');
      }
    }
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
    if(k===6){
      listeningRoom(objects,y);
    }else if(k===0){
      for(let i=0;i<4;i++){
        const x=i*59+18,h=46+random()*13;
        rect(x,y-h,42,h,paper[i+1]);rect(x+6,y-h+7,30,2,'#f1cc90');
        oval(x+21,y-23,13,13,'#d09a55');oval(x+21,y-23,5,5,'#d9583b');
      }
    }else if(k===1){
      rect(112,y-48,91,45,'#cec1a3');rect(112,y-29,91,21,'#442e25');rect(111,y-3,94,3,'#2b1c19');
      for(let x=117;x<191;x+=18){rect(x,y-58,12,10,'#e7d6b8');oval(x+6,y-36,3,3,'#46322b');}
      plant(35,y,.93);
    }else if(k===2){
      for(let x=22;x<256;x+=43)plant(x,y,1.2+random()*.68);
    }else if(k===4||k===7){
      for(let i=0;i<3;i++){
        const x=51+78*i, h=(i===1?64:47)*(k===4?1.59:1);
        rect(x-23,y-12,46,12,'#342628');rect(x-2,y-h,4,h,'#a27941');
        oval(x,y-h,25,15,'#e8cbaf');rect(x-8,y-h-24,16,15,'#cfac90');
        oval(x,y-h+17,18,20,k===4?paper[i*2+3]:'#c1a287');
        oval(x,y-h+3,12,13,'#f1c352');oval(x,y-h-1,11.5,14,'#e6cdb8');
      }
    }else if(k===5){
      rect(0,y-66,256,66,'#ffd88033');
      for(let j=0;j<2;j++){
        for(let i=0;i<5;i++)oval(27+i*49,y-13-j*33,20,12,'#f9b54d');
        rect(0,y-33-j*33,256,4,'#6a4737');
      }
      rect(130,y-66,4,66,'#e0a264');
    }else{plant(55,y,1.31);rect(165,y-59,49,59,'#221718');rect(169,y-55,41,50,'#e0bc89');}
    c.restore();
  }
  for(let i=0;i<128;i++){
    c.save();c.translate((i%4)*256,1024+32*Math.floor(i/4));
    const family=Math.floor((i-32)/8),trade=i<32?i>>2:i%8;
    const row=trades[trade],text=i<32?row[i%4]:panels[family][trade];
    const style=i<32?0:(family*3+trade)%5;
    const bg=style===2?'#ecdfbf':css(row[4]),col=style===2?'#231d1b':css(row[5]);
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
  for(let i=0;i<4;i++){
    c.save();c.translate(i*256,2048);
    c.beginPath();c.rect(0,0,256,256);c.clip();
    listeningRoom(objects,undefined,i);
    c.restore();
  }
  const atlas=new CanvasTexture(canvas);
  atlas.anisotropy=2;atlas.flipY=false;
  return atlas;
}
