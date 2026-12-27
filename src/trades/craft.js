import {
  ink, blue, paper, gold, red, coral, dark, mint, buff, slate, soft, brown,
  rect, dot, cut, line, ring, at, turn, shade, text, hit, twinkle,
  check, patch, rays, tiles, stars, star, repeat, city
} from './ink.js';

function garage({s,won,moves}) {
  const hint=s.flips.findIndex(Boolean);
  return rect(0,0,480,240,'#183037')+shade(.7,tiles(62,26,slate))+
    rect(0,206,480,34,dark)+
    rect(70,152,59,77,dark,10)+rect(351,152,59,77,dark,10)+
    cut('M53 172V102L96 86L132 28L170 15H316L345 30L384 86L427 102V172Z',red)+
    cut('M115 84L146 35L173 28H310L334 39L365 84Z',dark)+
    cut('M124 79L153 35H233V79Z M247 35H324L356 79H247Z',slate)+
    cut('M158 35H196L171 79H133Z M286 35H301L276 79H261Z',blue)+
    rect(33,87,56,13,red,6)+rect(391,87,56,13,red,6)+
    rect(52,102,376,77,red,8)+rect(69,111,342,52,brown,15)+
    rect(37,170,406,16,buff,5)+rect(53,179,374,8,ink,3)+
    repeat(4,i=>{
      const on=s.lamps[i],show=moves>=4&&hint===i;
      return at(108+88*i,137,
        dot(0,0,37,ink)+ring(0,0,31,buff,3)+
        (on?shade(.15,dot(0,0,48,gold))+dot(0,0,29,gold)+dot(0,0,20,paper)+twinkle(19,-17,16,paper):
          dot(0,0,28,slate)+repeat(3,j=>rect(-14,-10+j*9,28,3,blue,1)))+
        (won?check(0,69):patch(0,69,i+1,show))+
        hit(i,-41,-39,82,126));
    });
}

function wheel(rotation) {
  return ring(0,0,52,dark,8)+ring(0,0,47,paper,2)+
    turn(rotation,'<g class="'+(rotation?'trade-spin':'')+'">'+
      repeat(9,i=>turn(20*i,line('M0 -46V46',paper,1)))+
      rect(-3,39,6,7,gold,1)+'</g>');
}
function bikes({s,won}) {
  const p=s.pedals/s.limit, turnBy=s.pedals*105;
  return rect(0,0,480,240,'#336979')+dot(369,68,42,gold)+
    shade(.28,stars(11,soft))+city(0,170,slate,'#bf9261',1.55)+
    rect(0,170,480,70,'#b57342')+rect(0,184,480,56,ink)+
    repeat(9,i=>rect(i*66-s.pedals*22%66,176,28,3,buff,1))+
    at(238,124,
      at(-99,0,wheel(turnBy))+at(99,0,wheel(turnBy))+
      line('M-100 0L-40 -80 M-100 0L-17 0L49 -66L-36 -66L-17 0 M99 0L35 -95',dark,12)+
      line('M-100 0L-40 -80 M-100 0L-17 0L49 -66L-36 -66L-17 0 M99 0L35 -95',coral,6)+
      dot(-100,0,7,paper)+dot(99,0,7,paper)+
      line('M-38 -72L-43 -87 M38 -89L45 -92Q95 -106 78 -71L68 -65',paper,6)+
      rect(-64,-94,51,10,dark,5)+dot(81,-67,6,gold)+
      line('M-100 -5L-17 -16M-100 6L-17 16',dark,3)+
      dot(-17,0,19,dark)+ring(-17,0,15,mint,3)+
      at(-17,0,turn(s.stroke?23:203,line('M0 -27V27',paper,5)+
        rect(-11,-28,22,7,ink,2)+rect(-11,24,22,7,gold,2)))+
      dot(-17,0,5,paper))+
    (won?repeat(2,i=>at(i?445:35,114,star(0,0,23,paper))):repeat(2,i=>at(i?445:35,114,dot(0,0,24,s.stroke===i?gold:ink)+
      turn(i?180:0,line('M12 0H-11L-2 -9M-11 0L-2 9',s.stroke===i?ink:buff,4)))))+
    rect(36,209,408,6,slate,3)+rect(36,209,408*p,6,gold,3)+
    repeat(s.limit+1,i=>dot(36+i*408/s.limit,212,6,i<=s.pedals?paper:blue))+
    (won?check(445,211,17):star(445,211,16))+
    hit(0,0,0,240,190)+hit(1,240,0,240,190);
}

const plugs=[
  ring(0,0,10,ink,5),rect(-10,-10,20,20,ink,3),
  cut('M0 -13L14 11H-14Z',ink),star(0,0,14,ink)
];
const cables=[gold,coral,mint,paper];
function music({s,won}) {
  return rect(0,0,480,240,brown)+rect(10,11,460,218,ink,8)+
    repeat(4,i=>at(i%2?456:24,i>1?214:26,dot(0,0,4,buff)+line('M-2 -2L2 2',ink,1)))+
    repeat(4,i=>at(84+i*104,0,rect(-42,17,84,206,slate,3)+
      repeat(12,j=>rect(-32,85+6*j,64,2,ink,1))))+
    repeat(4,i=>{
      const v=s.sources[i],c=cables[v], x=84+i*104, X=84+104*s.sockets.indexOf(v);
      if(i>=s.jacks) return '';
      const wire='M'+x+' 49C'+x+' 147 '+X+' 85 '+X+' 156';
      return line(wire,dark,13)+line(wire,c,7);
    })+
    repeat(4,i=>{
      const j=s.sources[i], k=s.sockets[i], done=s.sources.indexOf(k)<s.jacks;
      return at(84+104*i,0,
        (s.jacks===i?ring(0,49,30,gold,4)+cut('M-9 85H9L0 99Z',gold):'')+
        dot(0,49,25,ink)+dot(0,49,20,cables[j])+at(0,49,plugs[j])+
        dot(0,156,25,ink)+(done?check(0,156,19):dot(0,156,20,paper)+at(0,156,plugs[k]))+
        (won?'':text(0,211,i+1,paper,23,'number'))+
        hit(i,-49,104,98,124));
    });
}

const time=(h,m)=>String(h||12)+':'+String(m*5).padStart(2,'0');
export function clockTime(s,target=false){
  return target?time(s.hour,s.minute):time(s.h,s.m);
}
function clock({s,won}){
  return rect(0,0,480,240,'#41232a')+shade(.14,rays(141,119,coral))+
    rect(218,60,262,4,buff)+rect(218,176,262,4,buff)+
    at(141,119,
      dot(0,0,110,dark)+ring(0,0,103,buff,6)+dot(0,0,95,paper)+
      repeat(60,i=>turn(6*i,rect(-1,-92,2,i%5?6:10,brown)))+
      repeat(12,i=>text(70*Math.sin(Math.PI*i/6),7-70*Math.cos(Math.PI*i/6),i||12,ink,20,'number'))+
      turn(30*s.h+2.5*s.m,line('M0 5V-43',ink,8))+
      turn(30*s.m,line('M0 11V-59',red,5))+
      dot(0,0,8,ink)+dot(0,0,4,gold))+
    at(357,119,rect(-93,-53,186,106,ink,9)+rect(-88,-48,176,96,buff,6)+rect(-84,-44,168,88,dark,5)+
      text(0,15,clockTime(s,true),gold,45,'number')+
      (won?check(0,79,18):twinkle(0,78,16))+twinkle(0,-78,16));
}

export const craft={garage,bikes,music,clock};
