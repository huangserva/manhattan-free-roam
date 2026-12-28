import {L} from '../lang.js';
import {openMemento} from '../matinee/ticket.js';

export function openBoat(host,api,leave,direct){
  openMemento(host,api.sail,leave,direct,{
    draw:postcard,title:L('借一圈风','A Little Wind'),
    alt:L('哥伦布环岛夜景，一条红色纸船漂过灯光倒影。','A red paper boat sails through the reflected lights of Columbus Circle.'),
    address:'COLUMBUS CIRCLE    /    W 59TH ST',
    message:L('“我在这儿修了三十年喷泉。今天最后一班，想送这条船出个远门。谢谢你，骑车的人。”','“Thirty years fixing these fountains. On my last shift, I wanted to send this boat on a long voyage. Thank you, stranger on a bicycle.”'),
    by:L('西奥  ·  喷泉维修工','Theo, fountain mechanic'),
    save:L('保存明信片','Save postcard'),prefix:'Columbus-Circle-',
    visit:!api.book.task&&!api.route.active&&!api.trial&&!api.hunt&&api.atrium
  });
}

// A two-colour night sky, lit jets, and the same red, cream and gold folds
// as the boat in Theo’s hands. All the art stays in the saved postcard.
export function postcard(page,serial){
  page.width=1800;page.height=1260;
  const c=page.getContext('2d');
  c.scale(2,2);
  const sand='#f8e6b7',ink='#072039',blue='#093753',gold='#edab4e',mist='#72d4d8',light='#fffde1';
  let seed=5836;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function rect(x,y,w,h,tone){c.fillStyle=tone;c.fillRect(x,y,w,h);}
  function path(tone,...coords){
    c.beginPath();c.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
    c.closePath();c.fillStyle=tone;c.fill();
  }
  function disk(x,y,r,tone){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=tone;c.fill();
  }
  function words(x,y,size,color,text,face='Georgia',w=800){
    c.font='bold '+size+'px '+face;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y,w);
  }
  function fade(y0,y1,...tones){
    const f=c.createLinearGradient(0,y0,0,y1);
    tones.forEach((tone,i)=>f.addColorStop(i/(tones.length-1),tone));return f;
  }
  function ray(x,y,s,tone){
    path(tone,x,y-s,x+.15*s,y-.15*s,x+.69*s,y,x+.15*s,y+.15*s,x,y+s,x-.15*s,y+.15*s,x-.69*s,y,x-.15*s,y-.15*s);
  }
  rect(0,0,900,630,sand);
  rect(12,12,876,606,blue);
  rect(14,14,872,602,sand);
  c.save();c.beginPath();c.rect(21,21,858,518);c.clip();
  rect(0,0,900,438,fade(20,365,'#0a213e','#0c507e','#2693a6','#f38153'));
  for(let i=0;i<177;i++){
    const x=rand()*914,y=rand()*277;
    if(x<476&&y<166)continue;
    disk(x,y,.4+rand()*1.1,sand);
  }
  for(const [x,y,s] of [[122,179,12],[451,202,6],[783,98,11],[537,67,8],[370,176,4],[460,70,13]])ray(x,y,s,sand);
  disk(693,156,79,'#ffcd66');
  disk(716,135,71,'#164c6e');
  for(let i=0;i<3;i++)path('#8db2b7',514,209+9*i,740,205+9*i,831,209+9*i,745,212+9*i);
  for(let x=0;x<891;){
    const w=13+rand()*30,h=63+60*rand()+116*Math.pow(rand(),10);
    rect(x,387-h,w,h,blue);rect(x,384-h,w*.67,4,blue);
    if(h>135)rect(x+w*.5,362-h,2,26,gold);
    for(let j=x+5;j<x+w-3;j+=6)for(let y=395-h;y<376;y+=9)if(rand()>.67)rect(j,y,2.5,4,rand()<.4?mist:gold);
    x+=w-1;
  }
  for(const [x,y,w] of [[505,65,73],[645,89,67]]){
    const r=x+w*.65;
    path(ink,x,y+36,r,y,x+w,y+20,x+w,370,x,370);
    path('#125a79',x+4,y+39,r,y+6,r,350,x+4,350);
    for(let j=0;j<6;j++){
      const u=x+7+j*(w*.65-9)/6,v=y+41-j*4.63;
      rect(u,v,.83,324-v,mist);
      for(let t=v+7;t<318;t+=8)if(rand()>.5)rect(u+1,t,4,3.6,rand()>.364?gold:mist);
    }
    path(sand,x,y+36,r,y,x+w,y+20,x+w,y+24,r,y+5,x,y+41);
    rect(r,y,2,305-y,sand);ray(r,y,11,light);
  }
  rect(0,331,900,86,ink);
  for(let j=0;j<7;j++){
    const x=443+j*43;
    rect(x,309,42,76,ink);rect(x+4,315,33,60,blue);
    for(let y=314;y<370;y+=12)rect(x+4,y,32,4,gold);
  }
  // The clock face and two gilded wings over the revolving doors.
  path(blue,545,296,636,296,640,390,541,390);
  rect(539,295,103,3,sand);rect(555,302,72,76,gold);
  for(let j=0;j<6;j++)rect(559+j*11,302,2.5,73,ink);
  for(let y=313;y<375;y+=12)rect(555,y,72,2,ink);
  for(let i=0;i<2;i++)for(let j=0;j<11;j++){
    const x=i?811:0;
    rect(x,262+10*j,146,7,j%2?blue:ink);
    rect(x,262+10*j,146,1.28,gold);
  }
  const x=333;
  path(ink,x-48,400,x-40,330,x-19,326,x-19,312,x-10,308,x-8,200,x+8,200,x+10,308,x+19,312,x+19,326,x+40,330,x+48,400);
  rect(x+3,207,5,101,gold);
  for(let i=0;i<4;i++)rect(x-24+i*2,197+i*3,48-i*4,2,i%2?ink:gold);
  path(gold,x-29,183,x-3,145,x-3,183,x+1,180,x+1,153,x+21,180,x+2,183,x+2,186,x+33,186,x+21,195,x-24,195,x-34,186,x-4,186,x-4,183);
  rect(0,389,900,196,fade(389,536,'#187994','#095079',ink));
  for(let i=0;i<636;i++){
    const x=rand()*900,y=392+rand()*144,k=rand();
    const colour=Math.abs(x-606)<75||Math.abs(x-338)<18?gold:mist;
    rect(x,y,rand()*33,1.1+rand(),k>.69?colour+'99':blue+'89');
  }
  for(let bank=0;bank<4;bank++){
    for(let j=0;j<7;j++){
      const x=-13+bank*243+23*j,y=390;
      const h=69+Math.sin(Math.PI*j/7)*80;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+36,y-h,x+75,y-1);
      c.lineWidth=3;c.strokeStyle=j%3?mist:sand;c.stroke();
      for(let g=0;g<53;g++){
        const a=rand();
        disk(x+75*a+rand()*5,y-2*h*a*(1-a)-rand()*11,rand()*1.34,light);
      }
      ray(x,y,9,light);rect(x-7,y+1,21,2,light);
    }
  }
  c.save();c.translate(506,451);c.rotate(-.06);
  path('#031c30',-137,35,99,35,156,52,-26,63,-178,54);
  path('#b32718',-199,-22,0,3,199,-22,95,44,-117,44);
  path('#f79332',-199,-22,0,3,-69,49);
  path('#ef3b22',-199,-22,-69,49,95,44,199,-22,0,1);
  path('#b8321c',-3,3,199,-22,95,44,69,44);
  path('#f5b53b',-117,-8,19,-104,81,-2,0,6);
  path(light,20,-104,3,4,124,-8);
  rect(17,-143,3,43,sand);
  path('#ff4f28',20,-144,91,-131,20,-119);
  path(light,-199,-22,6,0,199,-22,4,7);
  c.restore();
  rect(390,506,228,3,light);rect(492,513,160,2,gold);
  words(228,87,58,sand,'COLUMBUS','Georgia',369);
  words(225,136,33,gold,'C  I  R  C  L  E','Georgia',286);
  c.restore();
  words(180,576,23,blue,'N E W   Y O R K   C I T Y','Georgia',245);
  words(487,576,20,blue,'A   L I T T L E   W I N D','Georgia',253);
  words(769,577,20,blue,'Nº  '+String(serial).padStart(4,'0'),'monospace');
  for(const x of [337,639])ray(x,576,17,'#bd461f');
  for(let i=0;i<24000;i++)rect(rand()*900,rand()*630,1,1,rand()<.5?'#fff4d420':'#3514291c');
}
