// Side-on shop signs read from a moving bicycle. The lettering describes
// the trade behind this window, never an entrance or an interaction.
const china=['書房','茶室','花店','畫廊','綢莊','餅家','唱片','珠寶'];
const korea=['서점','커피','꽃집','화랑','의류','제과','음반','보석'];
const below=['BOOKS','COFFEE','FLORA','ART','CLOTH','BAKES','MUSIC','GEMS'];
const lacquer=['#93271e','#18463d','#aa3029','#16453a','#753423','#c33521','#83322c','#215048'];
const glass=['#12566e','#62342f','#ac4458','#303747','#6f3645','#995030','#233267','#235860'];

// Only the street display layer uses these invented shop names. The
// playable doors, with their own names and OPEN marks, have a separate atlas.
const mott=['墨林書房','蘭亭茶室','春華花店','明月畫廊','華埠綢莊','金杏餅家','南音唱片','古玉珠寶'];
const west32=['달빛서점','마루커피','나래꽃집','여울화랑','모아의류','서울제과','별빛음반','하늘보석'];
const business=['BOOKSHOP','COFFEE HOUSE','FLOWERS','GALLERY','FABRICS','BAKERY','RECORDS','JEWELRY'];
export function shopFascia(c,family,k){
  const red=family===2,local=(red?mott:west32)[k];
  const bg=(red?lacquer:glass)[k],ink=red?'#ffdf93':'#fff9df';
  c.fillStyle=bg;c.fillRect(0,0,256,32);
  c.textBaseline='middle';c.textAlign='center';
  c.fillStyle=ink;
  if(red){
    for(const y of [2,29])c.fillRect(3,y,249,1);
    for(const x of [11,245]){
      c.save();c.translate(x,16);c.rotate(.7854);
      c.fillRect(-5,-5,10,10);c.fillStyle=bg;c.fillRect(-3,-3,6,6);c.restore();
    }
    c.font='bold 22px "Songti TC", "Noto Serif TC", serif';
    for(let i=0;i<4;i++)c.fillText(local[i],40+i*27,16.5,23);
    c.fillRect(136,7,1,18);
  }else{
    c.fillStyle='#fff8e8';c.fillRect(123,0,133,32);
    c.fillRect(0,0,10,32);
    c.font='bold 22px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    c.fillText(local,66,17,98);
    c.fillStyle=bg;
    c.beginPath();c.arc(235,16,8,0,2*Math.PI);c.fill();
    c.fillStyle='#fff8e8';c.beginPath();c.arc(235,16,3,0,2*Math.PI);c.fill();
    c.fillStyle=bg;
  }
  c.font=red?'bold 13px Georgia':'bold 14px Arial';
  c.fillText(red&&k===1?'TEA HOUSE':business[k],red?187:174,16.5,87);
}

// One 256 px strip at the foot of the existing shop atlas, mip-safe edges.
export function shopLetters(c,y){
  for(let i=0;i<16;i++){
    const k=i%8,chinaTown=i<8;
    const text=(chinaTown?china:korea)[k];
    const paper=chinaTown?'#ffdc8a':'#fcf6e6',ink=(chinaTown?lacquer:glass)[k];
    c.save();c.translate(i*64,y);
    c.beginPath();c.rect(0,0,64,256);c.clip();
    c.fillStyle=ink;c.fillRect(0,0,64,256);
    if(chinaTown){
      c.strokeStyle='#eeba67';c.lineWidth=1.6;
      c.strokeRect(5,13,54,230);c.strokeRect(8,18,48,220);
      for(const from of [0,1]){
        c.save();
        if(from){c.translate(0,256);c.scale(1,-1);}
        for(const x of [9,55]){
          c.beginPath();c.arc(x,19,7,0,Math.PI*2);
          c.fillStyle=ink;c.fill();c.stroke();
        }
        c.fillStyle='#ffc872';c.fillRect(15,38,34,2);
        c.translate(32,39);c.rotate(.7854);c.fillRect(-5,-5,10,10);c.restore();
      }
    }else{
      c.fillStyle='#fff7e3';c.fillRect(0,12,64,223);
      c.fillStyle=ink;c.fillRect(3,16,58,215);c.fillRect(0,208,64,17);
      c.fillStyle='#fff7e3';c.fillRect(0,179,64,40);c.fillRect(12,42,40,3);
      c.fillStyle='#ffb556';c.beginPath();c.arc(32,31,5,0,Math.PI*2);c.fill();
    }
    c.textAlign='center';c.textBaseline='middle';
    c.font=chinaTown?'bold 43px "Songti TC", "Noto Serif TC", serif':'bold 46px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
    c.fillStyle=paper;
    for(let j=0;j<2;j++)c.fillText(text[j],32,(chinaTown?83:84)+j*63,45);
    c.fillStyle=chinaTown?paper:ink;
    c.font='bold 15px Arial, sans-serif';
    c.fillText(chinaTown&&k===1?'TEA':below[k],32,196,44);
    c.restore();
  }
}

export function cabinetStyle(district,kind,variant){
  if(district!=='chinatown'&&district!=='korea')return null;
  // Hash independently of the room and shop shade, which use the low bits.
  const key=Math.imul(variant^(variant>>>11),0x45d9f3b)>>>0;
  if(key%7===6)return null;
  return {id:kind+(district==='korea'?8:0),key};
}

export function mountCabinet(B,w,H,depth,style){
  if(!style||depth<1.72||w<4.3)return false;
  const {id,key}=style,chinaTown=id<8;
  const {g}=B,top=Math.min(H-.241,4.45+(key%5)*.172);
  const low=2.735+((key>>>5)%4)*.063;
  const tall=top-low,span=Math.min(.749,tall*.397);
  const back=.395,outer=back+span,h=(top+low)/2;
  const edge=w*.5-.155;
  const shell=chinaTown?0x60281d:0x283038,trim=chinaTown?0xd49849:0xacc5c7;
  const reach=outer+.035;
  // Use the left pier consistently so adjoining shops cannot hang
  // cabinets back to back across a party wall, even between tiles.
  const x=-edge;
  const a=g.x+g.a*x,b=g.z+g.b*x;
  const X=a-g.b*reach,Z=b+g.a*reach;
  if((B.street(X,Z)?.gap??0)<.452)return false;
  if(B.streetTrees?.some(([u,v])=>(u-X)**2+(v-Z)**2<1.60))return false;
  let clear=true;
  for(let j=0;j<=9&&clear;j++){
    const z=.111+(reach-.111)*j/9;
    clear=B.clear(x,z,.135,low-.02,top+.04);
  }
  if(!clear)return false;
  // Project the box from a masonry pier, not a pane. The stop blocks
  // enter the housing, with two straps and folded brass end caps.
  for(const p of [low+.187,top-.187]){
    g.box(x,p,.159,.166,.302,.053,shell,1,true);
    g.box(x,p,back+.04,.078,.076,back-.103,shell,1,true);
    g.box(x,p,back,.112,.118,.055,trim,1,true);
  }
  g.box(x,h,outer,.131,tall,span,shell,1,true);
  for(const y of [low+.039,top-.039]){
    g.box(x,y,outer+.017,.173,.078,span+.034,trim,1,true);
    g.box(x,y,outer+.028,.18,.022,span+.056,shell,1,true);
  }
  for(const s of [-1,1]){
    g.quad(x+s*.068,low+.082,(s>0?outer-.019:back+.019),
      0,0,-s*(span-.038),0,tall-.164,0,id<<16,249);
  }
  // The narrow edge facing traffic on the opposite side is luminous
  // acrylic on 32nd Street, a painted raised spine on Mott Street.
  g.face(x,h,outer+.002,.082,tall-.19,chinaTown?0xb5894c:0xffe7b3,chinaTown?1:2);
  B.solid('projecting shop cabinet',x,low,(reach+.104)/2,.185,tall,reach-.104);
  B.stats.signs=(B.stats.signs||0)+1;
  B.stats.cabinets=(B.stats.cabinets||0)+1;
  return true;
}
