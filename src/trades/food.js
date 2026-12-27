import {
  ink, pine, paper, gold, red, coral, dark, mint, buff, slate, soft, aqua, brown,
  rect, dot, oval, cut, line, ring, at, turn, shade, text, hit, twinkle,
  check, patch, rays, tiles, stars, star, repeat
} from './ink.js';

const mahogany='#733224', honey='#ea9536', wheat='#ffdf8f';

function bean(x,y,a) {
  return at(x,y,turn(a,oval(0,0,10,6,brown)+line('M-9 1Q-3 2 0 0Q5 -2 9 -1',buff,1.2)));
}
function cafe({s,won}) {
  const surface = 201 - 1.53*s.cup;
  const target = 201 - 1.53*s.marks[s.phase];
  const hot=s.pouring && s.inBand();
  const coffee=201-1.53*Math.min(s.marks[0],s.cup);
  const cup=rect(148,44,132,160,'#95cabc',12)+
    rect(154,45,120,156,'#477d78',9)+
    rect(154,coffee,120,201-coffee,mahogany)+
    (s.cup?rect(154,coffee,120,Math.min(7,201-coffee),honey):'')+
    (s.phase?rect(154,surface,120,coffee-surface,soft)+rect(154,surface,120,7,paper):'')+
    (won?repeat(3,i=>at(214,surface+18+i*9,cut('M0 7Q-32 -5 -22 -7Q-8 -7 0 4Q8 -7 22 -7Q32 -5 0 7',honey))):'')+
    shade(.43,rect(162,56,7,133,paper,4)+rect(175,58,3,108,paper,2))+
    repeat(13,i=>rect(i%3?263:253,58+i*11,i%3?12:22,2,paper))+
    rect(145,41,138,7,paper,4)+rect(154,199,120,6,paper,3);
  return rect(0,0,480,240,pine)+shade(.3,tiles(52,24,aqua))+
    rect(0,184,480,56,buff)+rect(0,222,480,18,'#b1764c')+
    oval(220,209,124,9,brown)+oval(220,205,120,8,paper)+
    at(100,121,ring(34,0,40,paper,10)+rect(37,-45,22,90,paper,6))+
    cup+rect(194,0,39,20,buff,5)+rect(159,-4,109,18,ink,5)+rect(202,18,23,6,paper)+
    (s.pouring ? rect(210,24,7,surface-16,s.phase?paper:honey,4)+oval(214,surface+3,19,4,s.phase?paper:gold):'')+
    (won ? stars(14) : shade(.6,rect(145,target-9,139,18,hot?mint:gold,2))+
      line('M148 '+target+'H284',hot?mint:gold,3)+
      at(286,target,cut('M0 0L13 -10H38V10H13Z',hot?mint:gold)+text(26,7,s.phase+1,ink,18)))+
    at(400,117,rect(-48,-62,96,132,ink,7)+
      rect(-41,-55,82,117,paper,4)+
      repeat(2,i=>at(0,i*57-25,(i<s.phase||won?check(0,0,18):
        dot(0,0,21,i?buff:mahogany)+text(0,7,i+1,i?ink:paper,21,'number'))))+
      rect(-26,1,52,2,buff))+
    (won?twinkle(248,29,12)+twinkle(235,61,7,paper):'')+
    bean(51,209,12)+bean(70,199,-29)+bean(364,208,80)+bean(389,204,141)+
    hit(0,0,0,480,240);
}

function bloom(n) {
  if (!n) return repeat(8,i=>turn(i*45,oval(0,-13,10,14,red)))+
    repeat(7,i=>turn(i*360/7,oval(0,-8,6,10,coral)))+
    dot(0,0,10,mahogany)+line('M-7 -1 Q-1 -9 4 -6 Q11 -1 4 4 Q-3 8 -3 3 Q-4 -2 0 -2',coral,3);
  if (n===1) return repeat(10,i=>turn(i*36,oval(0,-14,6,14,paper)))+
    dot(0,0,11,honey)+dot(-2,-3,7,gold)+repeat(6,i=>turn(i*60,dot(0,-7,1,brown)));
  return cut('M-22 -18Q-14 -16 -10 -11L0 -27L11 -11Q17 -19 22 -18L21 3Q19 19 0 18Q-18 19 -21 4Z',gold)+
    cut('M-22 -18Q8 -10 16 9Q12 25 -13 15Q-25 8 -22 -18Z',honey)+
    cut('M22 -18Q-4 -4 -5 17Q15 22 21 4Z',wheat);
}

function florist({s,won}) {
  const slots=[[-57,-45],[57,-45],[-12,-72],[-24,-14],[27,-14],[32,-67]];
  return rect(0,0,480,240,'#063c36')+shade(.08,rays(122,138,paper))+
    shade(.42,stars())+at(128,121,
      repeat(7,i=>turn((i-3)*16,cut('M0 72Q-11 -58 0 -101Q28 -43 0 72',i%2?pine:aqua)))+
      repeat(6,i=>turn((i-2.5)*29,cut('M0 42Q-21 -34 -3 -66Q17 -32 0 42',i%2?mint:'#468b73')))+
      s.bouquet.map((n,i)=>line('M4 85L'+slots[i].join(' '),aqua,4)).join('')+
      cut('M-89 -3L-21 96L23 96L88 -1L0 13Z',buff)+cut('M-90 -4L-21 96H-1L75 8Z',soft)+
      cut('M86 -2L22 101L-13 97L0 43Z',paper)+
      rect(-42,58,81,10,red,3)+
      (won?cut('M0 62C-64 12 -67 84 0 62C71 72 58 21 0 62M-7 63L-31 95L-15 91L-14 105L1 65L23 98L25 84L40 84L7 63Z',red)+dot(0,62,10,coral):'')+
      s.bouquet.map((n,i)=>at(slots[i][0],slots[i][1],turn(i*16-30,bloom(n)),1.17)).join(''))+
    rect(259,19,191,202,ink,8)+
    repeat(3,i=>at(0,55+i*65,
      rect(269,-27,171,54,s.order[i]===s.picked[i]?mint:soft,5)+at(310,0,bloom(i),.83)+
      (s.order[i]===s.picked[i]?check(390,0,20):text(389,8,s.picked[i]+' / '+s.order[i],ink,26,'number'))+
      hit(i,260,-32,188,63)));
}

function loaf(b) {
  const m=Math.min(1,b.progress/b.duration);
  const c=b.out || b.ready ? honey : m>.74?buff:soft;
  const d=b.out || b.ready ? wheat : paper;
  const shape=b.shape;
  if (shape===0) return rect(-42,-28,84,55,c,25)+repeat(3,i=>at(i*20-20,0,turn(30,oval(0,0,4,21,d))));
  if (shape===1) return oval(0,0,39,31,c)+line('M-18 0H18 M0 -17V17',d,7)+repeat(13,i=>turn(i*28,dot(-8,21,1.5,brown)));
  return repeat(3,i=>at(i*23-23,0,rect(-16,-28,32,56,c,14)+oval(-3,-6,8,16,d)));
}

function bakery({s}) {
  return rect(0,0,480,240,mahogany)+shade(.34,tiles(53,22,buff))+
    rect(12,13,456,213,ink,19)+rect(23,23,434,188,dark,11)+
    repeat(3,i=>{
      const b=s.buns[i],c=b.out?mint:b.ready?gold:coral;
      const radius=Math.min(1,b.progress/b.duration);
      return at(93+147*i,0,
        rect(-65,33,130,134,b.out?slate:'#562a21',11)+
        repeat(4,j=>rect(-60,87+j*20,120,3,brown,1))+
        shade(b.out?0:.12+radius*.48,dot(0,96,56,honey))+
        rect(-51,132,102,6,dark,4)+rect(-49,128,98,6,c,4)+
        at(0,101,loaf(b),.73+.27*radius)+
        (b.out?check(0,56,16):b.ready?twinkle(0,57,15,gold)+twinkle(-40,82,11)+twinkle(40,60,8):
          repeat(3,j=>at(20*(j-1),57,line('M0 7C14 -2 -10 -2 0 -12',coral,3))))+
        patch(-43,148,i+1,b.ready)+
        rect(-57,183,114,11,slate,6)+rect(-57,183,114*radius,11,c,6)+
        hit(i,-65,34,130,160));
    });
}

function cake(width,n) {
  const w=width/2;
  return rect(-w,0,width,31,n%2?'#804032':honey,7)+
    rect(-w,13,width,6,paper)+rect(-w,0,width,7,paper,3)+
    repeat(Math.floor(w/10),i=>dot(-w+11+i*20,6,6,paper))+
    repeat(Math.floor(w/17),i=>dot(-w+16+i*34,0,4,red));
}
function patisserie({s,won}){
  const n=s.layers.length;
  return rect(0,0,480,240,'#78342d')+shade(.12,repeat(21,i=>rect(i*24,0,14,240,coral)))+
    rect(0,202,480,38,'#3e2120')+stars(16,soft)+
    at(240,0,
      rect(-12,180,24,34,mint,7)+oval(0,213,77,8,mint)+rect(-124,180,248,10,mint,5)+
      rect(-130,171,260,12,paper,4)+
      s.layers.map((x,i)=>at(x/2,140-i*31,cake(190-i*46,i))).join('')+
      (won?
        repeat(3,i=>at(i*24-24,72,rect(-4,-20,8,28,coral,2)+
          cut('M0 -42Q-13 -24 0 -20Q11 -22 0 -42Z',gold)))+
        at(0,38,star(0,-10,14)):
        rect(-s.band(),11,s.band()*2,158-31*n,s.inBand()?'#538c6c':'#a26e4a',3)+
        line('M0 20V'+(166-31*n),gold,2)+
        at(s.x(),46,cut('M-11 -23H11L0 -8Z',s.inBand()?mint:paper)+cake(190-n*46,n))+
        at(0,161-n*31,cut('M-13 3L0 -13L13 3Z',s.inBand()?mint:gold))))+
    hit(0,0,0,480,240);
}

function diner({s,won}){
  const dish=at(0,0,dot(0,0,22,ink)+dot(0,0,18,paper)+
    rect(-14,-3,28,7,brown,2)+rect(-13,4,26,6,honey,3)+rect(-14,1,28,4,pine,2)+
    cut('M-14 -2Q-12 -13 0 -13Q13 -13 14 -2Z',honey)+dot(5,-8,1,paper)+dot(-5,-6,1,paper));
  const booth=rect(-25,-21,50,42,mahogany,7)+rect(-22,-19,44,33,red,7)+
    repeat(5,j=>rect(j*9-19,-18,3,30,coral,1));
  return rect(0,0,480,240,pine)+
    repeat(2,j=>at(30+j*420,120,
      repeat(4,i=>rect(-18,-94+i*50,36,36,red,8)+dot(0,-77+i*50,10,paper)+dot(0,-77+i*50,5,buff))))+
    rect(54,12,372,216,ink,9)+
    repeat(4,y=>repeat(6,x=>at(90+60*x,42+52*y,
      rect(-30,-26,60,52,(x+y)%2?paper:soft)+
      ((x===1 && y!==s.pass[0]) || (x===4 && y!==s.pass[1]) ? booth : '')+
      (x===s.end&&y===s.row?rect(-30,-26,60,52,pine)+star(0,0,20):'')+
      (x===s.x&&y===s.y ? won?check(0,0,19):dish:'')+
      (Math.abs(x-s.x)+Math.abs(y-s.y)===1 ? hit(x<s.x?0:x>s.x?1:y<s.y?2:3,-30,-26,60,52):''))));
}

export const food={cafe,florist,bakery,patisserie,diner};
