import {firstBay,frontsOn,mixSeed,muted} from './stonework.js';

export const WIN=[
  // Width, floor height, jamb, sill and lintel from the city's window shader.
  [3.2,3.3,.27,.20,.80],[2.7,3,.30,.22,.78],[3,3.5,.24,.30,1.02],
  [1.6,4,.035,.03,.985],[3,3.6,.03,.36,.86],[1.8,3.8,.10,.22,.96]
];

// A candidate in street.js is measured along the polygon. Convert it to
// the same row of shop bays as the facade, which faces the oncoming eye.
// Lengths are in metres. The direction depends on the footprint winding.
export const windowPitch=b=>WIN[b.st||0][0]*(.9+.2*(((b.s/1000)*7.3)%1));
export const glassHeight=H=>H>4.5?3.6:3.18;
const textile=[0x193f3d,0x752932,0x293d59,0x874124,0x583644,0x214b40,0x292f38,0x40483b];
export function clothBay(b,len,c,forward){
  const bays=Math.max(1,Math.round(len/windowPitch(b)));
  const span=len/bays,total=frontsOn(len),v=forward?c:len-c;
  let k=Math.min(total-1,Math.floor(v*total/len));
  if(k>0&&v<firstBay(k,total,bays)*span)k--;
  else if(k+1<total&&v>=firstBay(k+1,total,bays)*span)k++;
  const a=firstBay(k,total,bays)*span,end=firstBay(k+1,total,bays)*span;
  const width=end-a,centre=(end+a)/2;
  if(width<3.86)return null;
  const seed=mixSeed((b.osm||b.s)+Math.imul(k+3,191));
  const y=glassHeight((b.st||0)<2?4.3:5.8)+.006;
  const fall=(seed&512)?.416:.362;
  const L=Math.min(6.89,width-.808,Math.max(3.44,width*((seed&128)?.724:.89)));
  return {
    u:forward?centre:len-centre,L,H:y-fall-.256,fall,
    colour:textile[(seed>>>6)%textile.length],pattern:(seed>>>1)%4
  };
}

const iron=0x242927,ivory=0xffdda7,brass=0xb78b58;
export function finishCloth(B,cap,room,faceStart=B.g.count){
  const {L,D,H,fall,colour,pattern}=cap;
  const {g}=B,top=H+.256+fall,lip=H+.256;
  // street.js retains a plain outer shell out to the next intersections.
  // These stitches, narrow panels and seams sit on top of that same shell.
  const n=Math.round((L-.16)/.309)|1,band=(L-.16)/n;
  const pipe=pattern===0?0xdbc398:ivory;
  const canvas=pattern===2?0xcdbd96:muted(colour,.75);
  for(let i=0;i<n;i++){
    const x=(i-n*.5)*band;
    if(i%2===1&&pattern!==1)
      g.quad(x,lip+.009,D,band,0,0,0,fall,-D+.061,canvas);
    if(i%2===0&&pattern===3)
      g.quad(x+.025,lip+.016,D,.022,0,0,0,fall,-D+.061,pipe);
    // A stitched, folded hem. The scallop is inside the same two triangles.
    g.face(x+band*.5,H+.088,D+.012,band+.0003,.302,colour,244);
  }
  g.box(0,top+.021,.17,L+.063,.064,.154,iron,1,true);
  g.box(0,lip-.056,D-.024,L-.02,.052,.063,iron,1,true);
  g.face(0,lip-.024,D+.017,L,.014,pipe,1);
  g.face(0,lip-.041,D+.017,L,.006,pipe);
  for(const side of [-1,1]){
    // Triangular folding arms, with a wall cleat and a pin at the end.
    const x=side*(L*.5-.158);
    g.box(x,top-.28,.172,.094,.566,.118,iron,1,true);
    g.box(x,lip-.063,D-.047,.049,.061,D-.153,iron,0,true);
    for(const sign of [-1,1]){
      g.quad(x-sign*.022,top-.087,.128,0,lip-top+.03,D-.206,0,sign*.042,0,iron);
      g.quad(x+sign*.022,top-.087+(sign===1?.042:0),.128,-sign*.044,0,0,0,lip-top+.03,D-.206,iron);
    }
    g.box(x,lip-.07,D-.035,.099,.117,.106,brass,1,true);
    const edge=(L*.5-.03)*side;
    g.quad(edge-.022,lip+.011,D,.044,0,0,0,fall,-D+.054,pipe);
    g.face(edge,H+.129,D+.012,.044,.258,pipe);
    const strap=(L*.5-.146)*side;
    for(const j of [-1,1])g.face(strap+j*.021,H+.128,D+.018,.012,.179,pipe);
  }
  // Both the enamel disc and the shop name use the window's trade.
  g.box(0,H+.14,D+.041,.316,.312,.037,brass,1,true);
  g.face(0,H+.14,D+.047,.293,.293,0xeeeeee,230+room);
  // A narrow brass trough above the roller lights the sign. Its light
  // vector is local to the letters, cloth and brackets of this window.
  const bar=Math.min(2.08,L*.422);
  for(const k of [-1,1]){
    g.box(k*(bar*.42),top+.049,.387,.053,.048,.24,iron,1,true);
  }
  g.box(0,top+.069,.413,bar+.056,.067,.079,brass,1,true);
  g.quad(-bar*.5,top+.107,.405,bar,0,0,0,-.018,-.078,0xffdda4,2);
  g.face(0,top+.057,.415,bar-.026,.014,0xf9ce98,2);
  g.sconce(faceStart,0,top+.109,.39);
  const floor=H-.106;
  B.solid('fitted awning',0,floor,(D+.054)/2,L+.064,top+.112-floor,D+.054);
  B.stats.cloth=(B.stats.cloth||0)+1;
}
