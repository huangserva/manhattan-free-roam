import {
  ink, pine, blue, paper, gold, red, coral, dark, mint, buff, slate, soft, aqua, brown,
  rect, dot, cut, line, ring, at, turn, shade, text, hit, check, patch,
  tiles, stars, star, repeat, label
} from './ink.js';
import {parcelWeights} from './game.js';

function rails(d) {
  return line(d,dark,21)+line(d,buff,16)+line(d,ink,11)+
    '<path d="'+d+'" fill="none" stroke="'+soft+'" stroke-width="10" stroke-dasharray="3 8"/>';
}
const train=rect(-27,-22,27,23,red)+rect(-30,-25,32,5,gold)+rect(-22,-17,12,12,paper)+
  rect(-1,-13,25,15,red,3)+rect(9,-22,8,13,ink)+rect(6,-24,14,5,gold)+rect(-28,0,57,4,gold)+
  repeat(3,i=>dot(-18+i*18,6,7,dark)+dot(-18+i*18,6,3,paper));

function toys({s,won},reducedMotion=false) {
  const y=s.mirror?65:175, Y=240-y;
  const elbows=[[133,y],[133,Y],[347,Y],[347,y]];
  const route='M48 '+y+'H91Q133 '+y+' 133 '+(y>120?133:107)+'V'+(Y>120?133:107)+
    'Q133 '+Y+' 175 '+Y+'H305Q347 '+Y+' 347 '+(Y>120?133:107)+'V'+(y>120?133:107)+
    'Q347 '+y+' 389 '+y+'H431';
  return rect(0,0,480,240,pine)+shade(.2,tiles(46,20,aqua))+shade(.7,stars())+
    rails('M18 '+y+'H91 M133 107V133 M175 '+Y+'H305 M347 107V133 M389 '+y+'H462')+
    elbows.map(([x,z],i)=>{
      const correct=s.tiles[i]===s.route[i];
      const mark=i<2?-1:1;
      return at(x,z,
        rect(-46,-46,92,92,correct?mint:buff,11)+rect(-42,-42,84,84,correct?pine:brown,7)+
        turn(90*s.tiles[i],rails('M0 -42Q0 0 42 0'))+
        (correct?check(mark*38,z>120?38:-38):patch(mark*38,z>120?38:-38,i+1))+
        hit(i,-53,-53,106,106));
    }).join('')+
    at(431,y-29,star(0,0,18,gold)+line('M0 14V22',paper,4))+
    (won && !reducedMotion?
      '<g>'+at(0,-6,train)+'<animateMotion dur="1.8s" path="'+route+'" rotate="auto" fill="freeze"/></g>':
      at(won?431:48,y-6,train))+
    at(240,y,cut('M-41 -2L-6 -44H9L44 -2L5 16H-6Z',ink)+
      cut('M-48 0L-10 -36L8 -21L18 -25L49 0Z',mint)+
      cut('M-26 -17L-10 -36L9 -21L3 -18L-11 -24Z',paper)+rect(-48,0,97,21,ink)+
      repeat(7,i=>rect(-39+i*12,6,5,8,gold)));
}

function sleeve(shape) {
  if (!shape) return rect(-30,-30,60,60,red,3)+star(0,0,23,paper);
  if (shape===1) return rect(-30,-30,60,60,pine,3)+dot(0,0,21,mint)+dot(0,0,12,ink)+dot(0,0,4,mint);
  return rect(-30,-30,60,60,blue,3)+cut('M0 -23L21 18H-21Z',gold)+cut('M0 -10L9 10H-9Z',ink);
}

function records({s}) {
  return rect(0,0,480,240,brown)+shade(.35,repeat(6,i=>rect(0,i*41,480,2,soft)))+
    repeat(6,i=>{
      const match=s.done.includes(i);
      const show=match || s.up.includes(i);
      return at(101+139*(i%3),62+(i>2?115:0),
        rect(-60,-46,126,100,dark,6)+rect(-64,-51,126,100,match?mint:show?soft:ink,5)+
        at(11,0,dot(0,0,43,dark)+repeat(8,k=>ring(0,0,20+3*k,slate,1))+
          dot(0,0,16,show?coral:buff)+dot(0,0,4,ink))+
        (show?at(-13,0,sleeve(s.covers[i]),1.34):at(-12,0,rect(-40,-40,80,80,pine,3)+
          repeat(4,j=>ring(0,0,22+j*4,buff,1.2))+text(0,10,i+1,paper,31,'number')))+
        (match?check(38,-31):'')+
        hit(i,-64,-51,126,100));
    });
}

function packet(i){
  return rect(-16,-9,32,18,[mint,gold,coral][i],2)+rect(-4,-9,8,18,paper)+
    rect(-16,-1,32,2,paper)+dot(0,0,3,brown);
}
function pharmacy({s,won}) {
  const pct=s.grams/s.goal;
  const needle=turn(-94+146*pct,line('M0 7V-53',red,4));
  return rect(0,0,480,240,slate)+shade(.7,tiles(39,27,pine))+
    rect(0,200,480,40,buff)+rect(0,227,480,13,brown)+
    at(136,155,
      rect(-91,-62,182,120,red,19)+rect(-101,51,202,12,brown,7)+
      rect(-8,-62,16,10,ink)+rect(-97,-68,194,10,buff,4)+
      s.boxes.map((i,j)=>at(-72+j%5*36,-78-Math.floor(j/5)*19,packet(i))).join('')+
      dot(0,0,62,paper)+ring(0,0,56,brown,2)+
      repeat(19,i=>turn(-108+i*12,line('M0 -56V-48',brown,2)))+
      turn(52,cut('M-7 -57L7 -57L0 -42Z',pine))+
      needle+dot(0,0,7,ink)+text(0,34,s.grams+' g',ink,24,'number'))+
    at(360,93,rect(-79,-61,158,127,ink,6)+rect(-80,-66,154,127,paper,6)+
      line('M-62 -48H56 M-62 41H56',buff,2)+
      (won?check(-2,-27):star(-2,-27,13,red))+
      text(-2,19,s.goal+' g',ink,34,'number'))+
    repeat(3,i=>at(280+i*74,184,
      at(0,-9,packet(i),1.55)+label(0,24,parcelWeights[i],ink,58,26)+hit(i,-35,-33,68,72)));
}

function books({s,won}) {
  return rect(0,0,480,240,'#38212a')+shade(.44,tiles(65,32,brown))+
    rect(0,214,480,26,buff)+rect(0,224,480,16,brown)+
    repeat(2,j=>at(j?467:13,207,turn(j?13:-13,
      rect(-11,-157,25,157,j?brown:pine,3)+repeat(2,i=>rect(-11,-9-i*134,25,4,buff)))))+
    s.shelf.map((id,i)=>{
      const y=s.first===i?199:214;
      const h=155+id*9;
      return at(96+i*96,y,
        rect(-46,-h,92,h,[blue,red,pine,'#803243'][id],6)+
        rect(-42,-h+4,6,h-8,'#ffffff2a',2)+rect(35,-h+5,10,h-10,'#15050142',4)+
        repeat(2,j=>rect(-45,-15-j*(h-26),90,4,buff)+rect(-45,-21-j*(h-38),90,1,buff))+
        text(0,40-h,s.years[id],paper,26,'number')+
        at(0,-h+81,
          cut('M-35 17H-23V-13H-14V-4H-7V-22H9V-12H26V17H35V22H-35Z',gold)+
          rect(-4,-29,9,10,gold)+rect(0,-40,1,14,gold)+
          repeat(4,j=>rect(-3,-16+j*10,4,4,ink))+
          (id%2?star(22,-20,7):dot(22,-20,6,soft)))+
        (won?check(0,-39):patch(0,-39,i+1,s.first===i))+
        hit(i,-46,-h,92,h));
    }).join('');
}

function suitcase(w,i) {
  const v=[coral,mint,buff][i%3];
  return rect(-10,-27,20,12,dark,5)+rect(-6,-23,12,8,paper,3)+
    rect(-w/2,-18,w,36,v,6)+rect(-w/2,9,w,7,'#00000028',3)+
    repeat(2,j=>rect(-w/2+5+j*(w-15),-17,5,34,brown,2))+
    dot(0,-3,5,paper)+rect(-3,-5,6,5,red,2);
}

function hotel({s,won}) {
  const queue=s.bags.slice(s.history.length);
  const next=queue[0];
  return rect(0,0,480,240,'#1d373f')+shade(.36,repeat(19,i=>rect(i*26,0,2,240,mint)))+
    rect(200,0,280,240,pine)+rect(181,0,20,240,buff)+
    rect(0,205,480,35,brown)+
    (won?check(88,128,39):
      at(90,97,label(0,-59,next+' / 4',dark,85)+suitcase(next*44-3,next)+
        repeat(next,i=>rect(-next*22+i*44,29,41,7,paper,3))+
        // Read the remaining case sizes before committing the current bag.
        rect(-82,55,164,48,dark,6)+
        queue.slice(1).map((n,i)=>at(-65+i*26,79,
          rect(-12,-17,24,34,[coral,mint,buff][n%3],4)+text(0,7,n,ink,20,'number'))).join('')))+
    repeat(3,i=>{
      let start=-88;
      return at(361,47+i*69,
        patch(-125,0,i+1)+rect(-93,-24,187,51,ink,9)+
        repeat(4,j=>rect(-88+j*44,-20,42,42,slate,6))+
        rect(-98,22,195,5,buff,3)+dot(-74,31,6,dark)+dot(74,31,6,dark)+
        s.carts[i].map(size=>{
          const bag=at(start+22*size,0,suitcase(size*44-3,size));
          start+=44*size;
          return bag;
        }).join('')+hit(i,-146,-34,244,68));
    });
}
export const flatName = i => (3-Math.floor(i/2))+(i%2?'B':'A');
function stoop({s,won}) {
  return rect(0,0,480,240,brown)+shade(.45,tiles(51,21,buff))+
    rect(222,9,232,222,dark,9)+
    repeat(6,i=>at(285+i%2*108,50+Math.floor(i/2)*70,
      rect(-51,-33,102,65,slate,6)+rect(-41,-23,82,9,dark,4)+
      (s.envelopes.slice(0,s.delivered).includes(i)?
        rect(-31,-30,62,14,soft,3)+check(0,7):
        text(0,18,flatName(i),paper,27,'number'))+
      hit(i,-51,-33,102,65)))+
    at(113,116,turn(-8,rect(-74,-40,164,111,dark,4)+rect(-82,-53,164,111,paper,4)+
      line('M-79 -50H80V56H-79Z',coral,4)+rect(40,-41,29,33,pine,2)+star(55,-25,12,soft)+
      (won?check(0,0,26):text(0,21,flatName(s.envelopes[s.delivered]),ink,46,'number'))+
      line('M-45 33H45',buff,3)));
}
export const goods = {toys,records,pharmacy,books,hotel,stoop};
