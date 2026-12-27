import {smallCover} from '../neighbours/covers.js';

// Island Gazette. The desk, cases and return walls belong to the spatial
// street mesh. At reading distance all the actual pages share one atlas
// with the newspaper boxes. Metres, +z faces customers, +x their right.
const green=[31,76,65], pine=[23,51,47], lip=[48,93,77], shadow=[20,34,36];
const walnut=[116,67,41], brass=[187,140,75], paper=[215,197,157], chalk=[235,226,202];
const ink=[[47,80,119],[156,45,28],[31,86,69],[190,148,59]];

export function newCounter(p){
  // Only the roof projects over the pavement. A person can stand behind
  // this desk, with a service hatch between the two magazine racks.
  p.box(0,0,0,3.2,.15,1.7,pine).box(0,.15,-.785,3.18,2.08,.13,green);
  p.box(0,.15,.695,3.2,.757,.308,green).box(0,.896,.777,3.1,.061,.586,walnut,0,true);
  p.box(0,.944,1.071,3.1,.014,.008,brass,0,true);
  for(const s of [-1,1]){
    p.box(1.528*s,.15,0,.128,2.08,1.69,green);
    p.box(1.511*s,.151,.782,.159,2.083,.149,lip);
    p.box(1.512*s,.152,.857,.023,2.081,.014,brass);
    p.box(1.52*s,.155,-.815,.15,2.058,.12,lip);
    p.box(1.22*s,.163,.854,.027,.721,.017,brass);
    // Shelf ends, mullions and warm work surfaces.
    p.box(.932*s,.951,.609,1.015,1.292,.084,shadow);
    p.box(.438*s,.951,.731,.042,1.292,.235,walnut);
    for(let j=0;j<3;j++){
      p.box(.947*s,.959+.402*j,.718,.981,.022,.218,brass);
      for(let i=0;i<3;i++)
        p.box((.619+.325*i)*s,.983+.402*j,.708,.284,.351,.129,ink[(i+j+(s<0?1:3))&3]);
    }
    p.box(.736*s,.159,.854,.872,.689,.037,pine);
    // Poster cases are mounted on the street side too, beside the wreath.
    p.box(s*1.065,.51,-.864,.812,1.399,.091,pine);
    for(const j of [-1,1])p.box(s*1.065+j*.401,.512,-.915,.021,1.38,.024,brass);
    for(const y of [.527,1.893])p.box(s*1.065,y,-.918,.829,.018,.021,brass);
    p.box(1.619*s,.471,-.028,.07,1.412,1.213,pine);
    for(const y of [.49,1.863])p.box(1.661*s,y,-.028,.015,.017,1.231,brass);
    for(const j of [-1,1])p.box(1.661*s,.487,-.028+j*.603,.016,1.38,.016,brass);
    // The back shelves are visible through the open hatch.
    for(let j=0;j<4;j++){
      const y=.886+j*.295;
      p.box(.742*s,y,-.559,1.417,.035,.311,walnut);
      for(let i=0;i<7;i++){
        const h=.117+.029*((i*3+j*4)%5);
        p.box((.128+i*.191)*s,y+.035,-.561,.157,h,.235,ink[(i+2*j+(s<0?1:2))&3]);
        p.box((.128+i*.191)*s,y+h-.014,-.441,.15,.021,.009,paper);
      }
    }
  }
  // Central brass cash tray and a stack of folded newspapers.
  p.box(-.289,.957,.731,.209,.061,.248,pine).box(-.289,1.018,.703,.195,.058,.153,brass);
  for(let i=0;i<5;i++){
    p.box(.274,.957+i*.016,.872,.278,.015,.266,i%2?paper:chalk,.027*(i-2),true);
  }
  p.box(0,.159,.852,.5,.705,.042,lip);
  p.box(0,2.203,.038,3.228,.254,1.801,green);
  p.box(0,2.437,.181,3.34,.098,2.118,pine,0,true);
  p.box(0,2.49,.25,3.5,.11,2.39,pine,0,true);
  p.box(0,2.51,.25,3.498,.022,2.4,brass);
  p.box(0,2.197,.94,3.235,.022,.042,brass);
  p.box(0,2.031,-.856,3.009,.03,.031,brass);
  // Warm filaments under the cornice, no big luminous wall at night.
  const warm=[1,.802,.536];
  for(const x of [-.918,0,.918]){
    const y=2.434;
    p.box(x,y-.029,1.103,.816,.031,.079,brass,0,true);
    p.glow([x-.387,y-.032,1.068],[x+.387,y-.032,1.068],
      [x+.387,y-.032,1.14],[x-.387,y-.032,1.14],warm,3);
  }
  return p;
}

// At the bottom of the atlas, one line of gilt signage and the little
// service plates. Only the middle column of the newspaper strip changes.
export const atlasHeight=800;
export function gilt(c){
  c.save();c.translate(0,320);
  c.fillStyle='#153d37';c.fillRect(0,0,1024,160);
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#f8d28e';
  c.fillRect(17,5,990,3);c.fillRect(17,76,990,3);
  c.font='bold 60px Georgia,serif';
  c.fillText('T H E   I S L A N D   G A Z E T T E',512,45,826);
  for(const x of [45,979]){
    c.beginPath();
    for(let i=0;i<16;i++){
      const r=i%2===0?23:8;
      c.lineTo(x+r*Math.sin(i*Math.PI/8),42+r*Math.cos(i*Math.PI/8));
    }
    c.fill();
  }
  c.fillStyle='#b4432e';c.fillRect(3,86,298,70);
  c.fillStyle='#ffeece';c.font='bold 42px Georgia,serif';c.fillText('N E W S',152,124,254);
  c.fillStyle='#ffdeb1';c.font='bold 38px Georgia,serif';c.fillText('MAPS   •   GUIDES   •   CITY PRINTS',663,124,670);
  c.restore();
}

export function counterPages(){
  const positions=[],uv=[],indices=[];
  function poster(x,y,z,dx,dz,h,[left,top,width,height]){
    const k=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x+dx*(u-.5),y+v*h,z+dz*(u-.5));
      uv.push((left+u*width)/1024,1-(top+height*(1-v))/atlasHeight);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const cover=i=>[256*i+2,2,252,316],name=[3,2+320,1018,79],red=[5,408,294,66],maps=[314,408,706,66];
  poster(0,2.222,.943,3.172,0,.21,name);
  poster(0,.564,.877,.467,0,.17,red);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)
      poster(s*(.619+.325*i),.986+.402*j,.784,.28,0,.348,
        i===1&&j===1?cover(s<0?0:1):smallCover((s<0?0:8)+j*3+i-(j*3+i>4?1:0)));
    for(let i=0;i<2;i++){
      poster(s*(.536+.402*i),.246,.883,.383,0,.485,cover((i+(s<0?3:1))&3));
    }
    poster(1.065*s,.673,-.921,-.764,0,.954,cover(s===1?1:0));
    poster(1.065*s,1.664,-.921,-.74,0,.182,red);
    poster(1.666*s,.569,-.028,0,-.884*s,1.103,cover(s===1?3:2));
    poster(1.666*s,1.704,-.028,0,-1.055*s,.127,maps);
  }
  poster(0,.801,-.859,-1.048,0,.286,red);
  poster(0,.543,-.859,-1.165,0,.143,maps);
  return {positions,uv,indices};
}
