import {
  ink, pine, blue, paper, gold, red, coral, dark, mint, buff, slate, soft, aqua, brown,
  rect, dot, oval, cut, line, ring, at, turn, shade, text, hit,
  check, patch, rays, stars, star, repeat, city, group
} from './ink.js';

function photo({s,won}) {
  const x=60+s.landmark*60;
  const view=60+s.frame*60;
  const width=[117,92,69];
  function corners(w,c,t){
    return repeat(4,i=>group(line('M'+(-w/2+14)+' -80h-14v17',c,t),
      'transform="scale('+(i%2?-1:1)+' '+(i>1?-1:1)+')"'));
  }
  return rect(0,0,480,240,slate)+shade(.21,rays(x,71,aqua))+
    stars(24)+dot(x>240?113:389,76,35,soft)+
    city(0,189,blue,'#c6a585',1.5)+
    at(x,0,
      rect(-3,57,6,121,mint)+rect(-18,84,36,95,ink)+rect(-11,71,22,17,ink)+
      rect(-24,107,48,93,ink)+
      repeat(3,i=>rect(i*10-12,89,5,78,i%2?gold:buff))+
      dot(0,58,10,red)+dot(0,58,5,paper))+
    city(0,222,dark,buff,.78)+rect(0,221,480,19,dark)+
    at(x,118,corners(width[s.lens],gold,8))+
    at(view,118,corners(width[s.zoom],won?mint:paper,3)+
      line('M-15 0H-6M6 0H15 M0 -15V-6M0 6V15',paper,3)+
      (won?check(0,-76,14):''))+
    rect(0,0,480,25,dark)+rect(13,8,12,11,coral,3)+
    repeat(7,i=>dot(60+i*60,13,4,i===s.frame?paper:slate))+
    text(237,235,[24,35,50][s.zoom]+' mm',soft,19,'number');
}

const gull=at(0,0,line('M-12 -3Q-5 -6 0 3Q2 -6 12 -4',ink,3));
const boat=cut('M-27 0H27L17 10H-13Z',ink)+cut('M-20 -4H-2V-41Z',paper)+
  cut('M2 -35V-4H18Z',red)+line('M0 -43V2',ink,2);
const balloon=oval(0,-2,12,16,red)+oval(0,-2,6,16,coral)+
  line('M-6 11L-3 22H3L6 11',ink,2)+rect(-4,20,8,6,brown);
const cloud=oval(0,4,22,5,paper)+dot(5,0,8,paper)+dot(-6,2,6,paper);

function gallery({s,won}) {
  const details=[at(-52,-40,dot(0,0,19,gold)),at(31,59,boat),at(-18,-9,gull),
    at(48,-33,balloon),at(-5,-56,cloud)];
  // Tapping part of the original painting restores the same detail.
  // Each exposed target has an equivalent, larger button below the print.
  const areas=[[-82,-68,52,50],[1,12,72,60],[-38,-18,42,30],[24,-65,54,73],[-30,-76,54,41]];
  function scene(ids,interactive=false) {
    return rect(-111,-96,222,192,brown,4)+rect(-110,-101,219,191,buff,3)+
      rect(-102,-93,203,176,paper)+rect(-93,-85,186,159,'#8dd1cb')+
      cut('M-93 -6L-50 -19L-16 11L25 -6L70 8L93 -19V35H-93Z',blue)+
      cut('M-93 0L-81 10V-12H-71V19H-58V-1H-48V9H-29V23H-10V12H7V26H26V17H59V-2H71V-12H79V14H93V34H-93Z',pine)+
      rect(-93,29,186,45,blue)+repeat(7,i=>rect((i*25+8)%142-80,33+i*5,25,2,soft,1))+
      ids.map(i=>details[i]).join('')+
      (interactive ? ids.map(i=>hit(i,...areas[i])).join('') : '');
  }
  return rect(0,0,480,240,'#472228')+at(124,119,scene(s.original,!won))+
    at(356,119,scene(s.restored))+
    at(124,211,star(0,0,14,gold))+
    (won?check(356,211):repeat(3,i=>dot(332+24*i,212,8,i<s.restored.length-1?mint:buff)));
}

function dancer(i,lit) {
  const c=[red,pine,blue][i], h=[coral,mint,soft][i];
  const hat=[
    cut('M-27 -41L-18 -64L0 -47L19 -65L27 -41Z',gold),
    rect(-24,-72,48,36,ink,4)+rect(-25,-51,50,8,gold)+rect(-35,-42,70,7,ink,3),
    at(0,-55,star(0,0,25,gold))
  ][i];
  return at(0,0,oval(0,25,55,10,ink)+
    line(lit?'M-19 -4L-48 -37 M19 -4L50 -36':'M-21 13L-34 6 M21 13L34 6',c,13)+
    cut('M-32 23Q-23 -28 0 -28Q23 -28 32 23Z',c)+
    cut('M-24 -10L0 7L24 -10L13 -20L0 -13L-13 -20Z',h)+
    dot(0,-28,23,paper)+
    cut('M-23 -36Q-12 -43 0 -33Q12 -43 23 -36Q18 -16 0 -27Q-18 -16 -23 -36Z',c)+
    dot(-9,-32,3,dark)+dot(9,-32,3,dark)+line('M-6 -21Q0 -15 6 -21',ink,2)+hat);
}
function theatre({s,won}) {
  const seen=s.watching?[]:s.script.slice(0,s.cursor);
  return rect(0,0,480,240,'#2b1726')+shade(.4,stars(24))+
    rect(0,177,480,63,brown)+rect(0,190,480,50,ink)+
    repeat(3,i=>{
      const lit=s.flash===i || won;
      return at(100+140*i,0,
        (lit?shade(.68,cut('M-14 4H14L65 174H-64Z',gold))+oval(0,174,65,11,gold):'')+
        shade(lit?1:(s.watching ? .44 : .85),at(0,143,
          won?group(dancer(i,true),'class="trade-bow"'):dancer(i,lit)))+
        patch(0,181,i+1,lit)+hit(i,-60,49,120,155));
    })+
    repeat(2,i=>at(i?456:0,0,rect(0,0,24,190,red,3)+rect(6,0,6,190,brown)))+
    repeat(6,i=>at(40+80*i,-11,oval(0,0,50,50,brown)+oval(0,-8,48,51,red)+dot(0,21,4,gold)))+
    repeat(4,i=>at(181+i*39,218,i<seen.length?patch(0,0,seen[i]+1,true):ring(0,0,11,buff,2)));
}

function cinema({s,won}) {
  const reel = c => line('M-121 59H122 M-105 53H102 M-47 41L-74 -6V-32Q-74 -52 -42 -52H49Q74 -52 74 -27V-6L49 41Z',c,4)+
    line('M-42 41H42L56 4H-56Z M0 -51V1 M-73 0H73 M-72 -38H72',c,3)+
    ring(-29,19,9,c,4)+ring(29,19,9,c,4)+
    line('M-37 52L-29 41 M37 52L29 41',c,4)+
    rect(-30,-48,60,7,c,2)+
    line('M-91 -50H-117V-19 M91 -50H117V-19 M-88 33H-117V4 M88 33H117V4',c,2)+
    text(-36,-11,'N',c,23,'number')+text(37,-11,'Y',c,23,'number');
  return rect(0,0,480,240,dark)+
    repeat(2,i=>repeat(17,j=>rect(7+j*28,i?216:9,18,15,soft,3)))+
    rect(39,34,402,172,'#121928',8)+
    shade(.35,repeat(17,i=>rect(40,40+i*10,400,1,slate)))+
    (won?at(240,121,reel(paper)):
      at(240,121,reel(aqua))+group(at(240+s.x*9,121+s.y*5,reel('#f73531')),'style="mix-blend-mode:screen"'))+
    repeat(2,i=>at(i?461:19,120,turn(i?180:0,cut('M-9 0L7 -12V12Z',buff))+hit(i,-18,-65,36,130)));
}

export const stage={photo,gallery,theatre,cinema};
