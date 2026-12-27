import { M, brass, gold, black, milk, walnut, cream, steel, charcoal } from './parts.js';
import { marquee } from './marquee.js';

const historic=['books','music','theatre','pharmacy','cafe'];
const workshop=['garage','bikes','photo','records'];
const PI=Math.PI;

function facade(b){
  const {kind,variation,front:{body:paint}}=b.t;
  const classic=historic.includes(kind), utility=workshop.includes(kind);
  const band=utility?black:paint,edge=utility?steel:gold;
  // The outer edges stay on the lot. Only overhead fixtures extend
  // beyond the threshold. Clear opening between jambs is 2.30 × 2.63.
  for(const s of [-1,1]){
    b.box(3.452*s,1.547,-.176,.296,3.094,.349,paint,M.wood);
    b.box(3.453*s,.252,-.127,.293,.461,.277,0x786d5f,M.stone);
    for(let k=-1;k<=1;k++)b.box(3.453*s+k*.074,1.678,.006,.026,2.349,.021,edge,M.brass);
    b.box(1.213*s,1.523,-.137,.126,3.046,.266,band,M.wood);
    b.box(1.173*s,1.353,-.007,.019,2.622,.028,edge,M.brass);
    b.box(2.31*s,.282,-.112,2.086,.528,.212,paint,M.wood);
    b.box(2.31*s,.516,-.104,2.085,.07,.239,edge,M.brass);
    b.box(2.31*s,.079,-.107,2.085,.12,.212,charcoal,M.stone);
    b.box(2.31*s,.298,.002,1.92,.232,.02,edge,M.brass);
    b.box(2.31*s,.298,.012,1.871,.190,.012,paint,M.wood);
    for(const x of [1.281,3.289]){
      b.box(x*s,1.601,-.079,.049,2.09,.087,edge,M.brass);
    }
    if(classic||kind==='florist'||variation===3){
      b.box(2.315*s,2.324,-.055,2.065,.045,.048,edge,M.brass);
      for(const x of [1.62,1.96,2.302,2.644,2.986]){
        b.box(x*s,2.461,-.061,.026,.277,.034,band,M.wood);
      }
    }
    // Brass posts and transom rails behind the glazing.
    b.box(1.17*s,2.83,-.061,.056,.38,.094,band,M.wood);
    b.box(2.35*s,2.83,-.061,.047,.38,.083,edge,M.brass);
  }
  b.box(0,2.653,-.061,6.68,.046,.128,edge,M.brass);
  b.box(0,2.997,-.062,6.68,.063,.212,band,M.wood);
  marquee(b);
}

function pendant(b,x,z,y,mode){
  const hue=b.t.hue;
  b.tube(x,3.953,z,x,4.077,z,.105,brass,M.brass);
  b.tube(x,y+.053,z,x,3.954,z,.009,black,M.rubber,6);
  if(mode===0){
    b.tube(x,y,z,x,y+.149,z,.255,brass,M.brass,16,.38);
    b.tube(x,y-.019,z,x,y+.009,z,.241,hue,M.neon,16);
    b.ball(x,y-.061,z,.082,.106,.082,hue,M.bulb);
  }else if(mode===1){
    b.ball(x,y,z,.158,.158,.158,hue,M.neon,14);
    b.tube(x,y+.134,z,x,y+.223,z,.087,brass,M.brass,12,.56);
    b.hoop(x,y-.007,z,.166,.008,brass,M.brass,16,[PI/2,0,0]);
  }else{
    b.tube(x,y,z,x,y+.251,z,.084,black,M.steel,12);
    b.tube(x,y-.021,z,x,y+.003,z,.078,hue,M.bulb,12);
  }
}

function interior(b){
  const {kind,paint,floor,variation}=b.t;
  const industrial=workshop.includes(kind), art=kind==='gallery', warm=historic.includes(kind);
  const shade=industrial?0x794838:art?0xe7e2d8:warm?0x8d6a4f:0xc7b292;
  const material=industrial||kind==='cafe'?M.brick:art?M.stone:warm?M.wood:M.paint;
  const trim=art?0xe3d8cd:industrial?0x373c44:walnut;
  const tile=kind==='bakery'||kind==='pharmacy'||kind==='diner';
  const fl=floor==='wood'?[0x93643c,M.floor]:floor==='tile'?[0xb7a081,M.check]:
    floor==='check'?[0xe0d4c3,M.check]:[0xb0a89c,M.terrazzo];
  b.box(0,.021,-3,7.19,.042,6,...fl);
  b.box(0,4.127,-3,7.2,.144,6,industrial?0x34393c:art?0xeee4d5:0x75584a,M.stone);
  b.box(0,2.082,-5.938,7.2,4.145,.124,tile?milk:shade,tile?M.tile:material);
  b.box(0,3.837,-5.795,7.089,.216,.191,trim,M.wood);
  b.box(0,3.724,-5.776,6.964,.038,.08,cream,M.neon);
  for(const s of [-1,1]){
    b.box(s*3.539,2.08,-3,.122,4.15,6,tile?milk:shade,tile?M.tile:material);
    b.box(s*3.423,.504,-3,.11,.972,5.93,paint,M.wood);
    for(const y of [.117,.896,3.698])b.box(s*3.397,y,-3,.177,.065,5.951,trim,M.wood);
    if(!art)b.box(s*3.39,3.655,-3,.127,.022,5.85,cream,M.neon);
    if(warm)for(let k=0;k<7;k++){
      b.box(s*3.418,2.288,-.48-.837*k,.084,2.709,.062,trim,M.wood);
    }
    for(const z of [-1.33,-4.1]){
      pendant(b,s*1.927,z,industrial||art?3.503:3.242,industrial||art?2:(variation%2));
    }
  }
  for(const z of [-.27,-2.18,-3.92,-5.726]){
    b.box(0,3.965,z,6.87,.16,.137,trim,industrial?M.steel:M.wood);
    if(industrial){
      b.tube(-3.37,3.741,z,3.37,3.741,z,.034,steel,M.steel);
      for(let i=-2;i<=2;i++)b.tube(1.565*i,3.73,z,1.565*i,3.99,z,.017,steel,M.steel,5);
    }
  }
  if(industrial||art){
    for(const s of [-1,1]){
      b.box(.716*s,3.824,-2.95,.098,.129,5.499,black,M.steel);
      b.box(.716*s,3.742,-2.95,.064,.03,5.406,milk,M.neon);
    }
  }else pendant(b,0,-3.03,3.221,variation%2?0:1);
  // Recessed threshold and a woven runner.
  b.box(0,.051,-.096,2.287,.019,.188,brass,M.brass);
  if(!industrial&&!art){
    const length=warm?3.56:1.01;
    const z=-.315-length*.5;
    b.box(0,.053,z,1.871,.018,length,paint,M.cloth);
    for(const s of [-1,1]){
      b.box(.831*s,.063,z,.023,.004,length-.18,gold,M.cloth);
      b.box(0,.063,z+(length*.5-.081)*s,1.689,.004,.025,gold,M.cloth);
    }
  }
}

function counter(b){
  const {paint,kind,accent,variation}=b.t;
  const steelwork=workshop.includes(kind)||kind==='diner';
  const art=kind==='gallery', cinema=kind==='theatre';
  const under=steelwork?black:charcoal;
  const top=steelwork?steel:art?0xebe8de:cinema?walnut:0xe3cead;
  const topM=steelwork?M.steel:cinema?M.wood:M.terrazzo;
  const width=6.67;
  b.box(0,.122,-4.642,width-.199,.159,.54,under);
  b.box(0,.513,-4.642,width-.069,.696,.613,art?0xddd9c9:paint,steelwork?M.steel:M.wood);
  for(const y of [.214,.826])b.box(0,y,-4.309,width-.084,.039,.071,steelwork?steel:brass,M.brass);
  b.box(0,.912,-4.63,width,.104,.76,top,topM);
  b.box(0,.852,-4.303,width-.07,.022,.064,accent,M.neon);
  b.block(0,-5.058,6.96,1.616);
  if(art)return;
  if(steelwork||variation===2){
    for(let x=-3.184;x<3.208;x+=.131)b.box(x,.507,-4.320,.024,.547,.036,steelwork?steel:walnut,steelwork?M.steel:M.wood);
  }else{
    for(let i=-2;i<=2;i++){
      const x=i*1.28;
      b.box(x,.513,-4.311,1.179,.479,.032,walnut,M.wood);
      b.box(x,.513,-4.298,1.115,.416,.029,paint,M.wood);
    }
  }
}

// Side glazing and the merchandised windows are outside the central aisle.
function plinths(b){
  const {kind,paint}=b.t;
  const hi=kind==='gallery'?.503:kind==='bikes'||kind==='garage'?.437:.648;
  for(const s of [-1,1]){
    const x=s*2.515;
    b.box(x,(hi+.042)*.5,-.694,1.66,hi-.042,1.021,paint,M.wood);
    b.box(x,hi-.029,-.694,1.665,.057,1.029,kind==='gallery'?milk:walnut,M.wood);
    b.box(x,hi-.076,-.179,1.562,.015,.018,cream,M.neon);
    b.block(x,-.693,1.674,1.046);
  }
  return hi;
}
export function room(b){
  interior(b);
  facade(b);
  counter(b);
  return plinths(b);
}
