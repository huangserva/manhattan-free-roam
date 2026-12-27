// Sculpted steel brackets and double-sided enamel signs. Eight district
// shop trades share the bottom half of the existing porch texture.
const trades=[
  ['BOOKS','#174238'],['COFFEE','#722d25'],['FLORIST','#155244'],['GALLERY','#233448'],
  ['TAILOR','#432738'],['BREAD','#9a391e'],['RECORDS','#19314c'],['JEWELS','#233233']
];

export function enamel(c){
  const cream='#fff0c8',gold='#ecb96a',coral='#ee704f';
  c.save();c.lineCap=c.lineJoin='round';c.textAlign='center';
  const line=(t,w,d)=>{
    c.strokeStyle=t;c.lineWidth=w;c.stroke(new Path2D(d));
  };
  const paint=(t,d)=>{c.fillStyle=t;c.fill(new Path2D(d));};
  const dot=(x,y,r,t)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=t;c.fill();};
  for(let k=0;k<8;k++){
    c.save();
    c.translate(128*(k%4),256+128*(k>>2));
    const [name,ink]=trades[k];
    c.fillStyle=ink;c.fillRect(0,0,128,128);
    c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(7,7,114,114);
    for(const x of [14,114])for(const y of [14,114])dot(x,y,1.7,gold);
    switch(k){
      case 0:
        paint(cream,'M28 27Q48 24 61 33V72Q49 64 28 66ZM100 27Q80 24 67 33V72Q79 64 100 66Z');
        line(gold,3,'M22 34V72Q40 70 58 78M106 34V72Q88 70 70 78');
        paint(coral,'M76 27L85 25V54L80 49L76 55Z');
        break;
      case 1:
        line(cream,5,'M83 46Q107 38 97 55Q94 61 82 61M31 77H92');
        paint(cream,'M31 41H87Q86 70 69 71H49Q32 68 31 41');
        line(gold,3,'M45 34C52 27 39 26 48 19M60 33C68 24 53 24 62 15M74 34C82 28 71 27 78 21');
        break;
      case 2:
        line(cream,3.4,'M64 42V80');
        paint(gold,'M63 75Q36 77 31 53Q53 54 63 75M64 79Q68 58 93 58Q90 73 64 79');
        for(let j=0;j<8;j++)dot(64+16*Math.cos(j*.7854),37+16*Math.sin(j*.7854),9,j%2?cream:coral);
        dot(64,37,8,gold);
        break;
      case 3:
        paint(gold,'M29 20H99V77H29Z');
        paint(ink,'M33 24H95V73H33Z');
        paint(cream,'M37 69L61 38L73 54L83 46L91 57V69Z');
        dot(79,35,7,coral);
        break;
      case 4:
        for(const x of [43,85]){dot(x,67,13,gold);dot(x,67,8,ink);}
        paint(cream,'M47 60L84 14Q89 25 53 65ZM81 60L44 14Q39 25 75 65Z');
        dot(64,47,3,coral);
        break;
      case 5:
        paint(cream,'M22 64Q19 43 43 33Q65 25 87 33Q109 41 106 64Q104 73 99 73H30Q24 73 22 64');
        line(ink,5,'M38 36L49 52M55 31L67 48M72 31L84 47');
        line(gold,2,'M31 78H98');
        break;
      case 6:
        dot(64,47,34,cream);dot(64,47,31,'#131825');
        line(cream,2,'M37 48A27 27 0 0 1 55 22M43 48A21 21 0 0 1 58 27M91 46A27 27 0 0 1 74 72M85 46A21 21 0 0 1 70 67');
        dot(64,47,14,coral);dot(64,47,4,cream);
        break;
      case 7:
        line(cream,4,'M27 40L44 21H84L101 40L64 79ZM27 40H101M44 21L53 40L64 79L75 40L84 21M53 40L64 21L75 40');
        break;
    }
    c.font='bold 19px Georgia,serif';c.fillStyle=cream;
    c.fillText(name,64,105,96);
    c.restore();
  }
  c.restore();
}

// Stop above the rider and short of the kerb. Don't hang signs through
// an awning, a fire escape, a tree trunk or the next building.
export function tradeSign(B,w,top,kind,key,depth){
  if(w<4.1||depth<1.59||top<3.12||((key^(key>>>7))%5>1&&kind!==6))return false;
  const g=B.g,edge=w/2-.217;
  const y=top-.107,r=.399,out=.732,arm=y+.55;
  const black=0x252729,gold=0xb58c4e;
  // Offer the face with a clear sight line from the bicycle first.
  const space=u=>{
    let best=36;
    const X=g.x+g.a*u-g.b*out,Z=g.z+g.b*u+g.a*out;
    for(const tree of B.streetTrees||[])best=Math.min(best,(tree[0]-X)**2+(tree[1]-Z)**2);
    return best;
  };
  const left=space(-edge),right=space(edge);
  const first=left===right?((key>>>6)&1?1:-1):(left<right?1:-1);
  for(const side of [first,-first]){
    const x=side*edge;
    if((side<0?left:right)<1.49)continue;
    const X=g.x+g.a*x-g.b*.666,Z=g.z+g.b*x+g.a*.666;
    if((B.street(X,Z)?.gap??0)<1.036)continue;
    let free=true;
    for(let j=0;free&&j<=8;j++){
      const d=.109+j*.14;
      if(!B.clear(x,d,.146,y-r-.04,arm+.1)){free=false;break;}
      for(const u of [x-.08,x+.08]){
        if(B.colliders?.hitPoint(g.x+g.a*u-g.b*d,g.z+g.b*u+g.a*d,y-r-.04,arm+.1)){
          free=false;break;
        }
      }
    }
    if(!free)continue;
    // Backplate, arm, ferrule, hangers, rolled edge and enamel faces.
    g.box(x,arm-.18,.162,.142,.531,.051,black);
    g.box(x,arm,1.192,.063,.058,1.047,black,1,true);
    g.box(x,arm,1.226,.091,.084,.069,gold,1,true);
    g.quad(x-.021,arm-.374,.157,0,.324,.155,0,.056,0,black);
    g.quad(x+.021,arm-.05,.312,0,-.324,-.155,0,.056,0,black);
    g.quad(x-.021,arm-.374,.157,.042,0,0,0,.324,.155,black);
    for(const s of [-1,1])g.box(x,y+.468,out+s*.277+.016,.031,.148,.032,gold,1,true);
    g.box(x,y,out+r,.086,2*r,2*r,gold,1,true);
    for(const s of [-1,1]){
      g.quad(x+s*.046,y-r+.014,out+s*(r-.014),0,0,-s*(2*r-.028),0,2*r-.028,0,0xffffff,230+kind);
    }
    B.solid('enamel sign',x,y-r,.6685,.142,arm-y+r+.086,1.115);
    B.stats.signs=(B.stats.signs||0)+1;
    return true;
  }
  return false;
}
