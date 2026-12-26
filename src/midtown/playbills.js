import {CanvasTexture} from 'three';

// Street and theatre names belong to this game's own district. Draw the eight
// programmes once, so a whole wall of signs can stay in the existing city draw.
let boards;
export function playbills() {
  // Offline geometry exporters build the same meshes without a browser.
  if (typeof document === 'undefined') return null;
  if (boards) return boards;
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 768;
  const ctx = c.getContext('2d');
  const palette = [
    ['#280919','#ba1530','#ffbc75','#fff8dc','MERCURY','THEATRE  /  50TH ST'],
    ['#080d39','#185ce2','#6cd1eb','#fffaf0','NIGHT LINE','MIDTOWN  —  GRAND CENTRAL'],
    ['#062f2e','#00735c','#ffc374','#fffce7','PINE & CO.','THE WINTER PRINT SERIES'],
    ['#3c1270','#9022c6','#ff9796','#fff9b2','TONE','LIVE FROM BROADWAY'],
    ['#190f1c','#772819','#e18933','#fff2c6','AFTER FIVE','COCOA  /  NORTH PLAZA'],
    ['#0b225b','#196891','#d4edf9','#fffafb','SNOWFALL','ONE NIGHT IN NEW YORK'],
    ['#250829','#a41362','#ff9774','#fff7d5','HART & HILL','A BOOK FOR EVERY STAR'],
    ['#032046','#0f7370','#51e1c7','#f6e5ab','MILO','TOYS  /  WEST 50TH STREET']
  ];
  const arc = (x,y,r) => {
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  };
  const line = (...coords) => {
    ctx.beginPath();ctx.moveTo(coords[0],coords[1]);
    for(let i=2;i<coords.length;i+=2)ctx.lineTo(coords[i],coords[i+1]);
    ctx.stroke();
  };
  for(let i=0;i<8;i++) {
    const [dark,mid,bright,ink,name,foot] = palette[i];
    ctx.save();
    ctx.translate((i%4)*384,Math.floor(i/4)*384);
    ctx.beginPath();ctx.rect(0,0,384,384);ctx.clip();
    const grad=ctx.createRadialGradient(190,130,7,166,150,275);
    grad.addColorStop(0,mid);grad.addColorStop(1,dark);
    ctx.fillStyle=grad;ctx.fillRect(0,0,384,384);
    ctx.save();
    ctx.translate(192,147);
    ctx.fillStyle=bright;ctx.strokeStyle=bright;
    if(i===0 || i===6) {
      ctx.globalAlpha=.24;ctx.lineWidth=2;
      for(let j=0;j<42;j++){ctx.rotate(Math.PI/21);line(0,65,0,370);}
      ctx.globalAlpha=1;ctx.fillStyle=ink;arc(0,0,68);
      if(i===6){
        ctx.fillStyle=mid;arc(29,-18,62);
        ctx.fillStyle=ink;arc(17,-19,6);arc(41,4,4);arc(55,-32,9);
      }else{
        ctx.strokeStyle=dark;ctx.lineWidth=6;
        ctx.beginPath();ctx.ellipse(0,0,112,22,-.37,0,Math.PI);ctx.stroke();
        ctx.strokeStyle=bright;ctx.lineWidth=4;
        ctx.beginPath();ctx.ellipse(0,0,112,22,-.37,0,Math.PI*2);ctx.stroke();
      }
    }else if (i===1 || i===7) {
      for(let j=-12;j<=12;j++){
        ctx.globalAlpha=.16+.14*Math.cos(j);
        ctx.fillRect(j*18,-220,6,555);
      }
      ctx.globalAlpha=1;
      ctx.fillStyle=bright;
      ctx.beginPath();ctx.roundRect(-98,-44,196,86,19);ctx.fill();
      ctx.fillStyle=dark;
      for(let j=0;j<5;j++)ctx.fillRect(-82+35*j,-27,25,31);
      arc(-58,43,15);arc(58,43,15);
      ctx.fillStyle=ink;ctx.fillRect(-164,59,328,4);
      ctx.fillRect(-98,17,196,4);arc(80,32,5);
      if(i===7){ctx.fillStyle=bright;ctx.fillRect(62,-70,23,32);arc(41,-79,12);arc(9,-86,18);}
    }else if(i===2 || i===5){
      if(i===2) {
        ctx.fillStyle=ink;arc(18,-29,62);
        for(let j=-8;j<=8;j++){
          const height=80+58*Math.cos(j*1.53);
          ctx.fillStyle=j%2?dark:mid;
          ctx.beginPath();ctx.moveTo(j*30,66-height);
          ctx.lineTo(j*30+33,78);ctx.lineTo(j*30-33,78);ctx.fill();
        }
        ctx.fillStyle=bright;
        ctx.beginPath();ctx.moveTo(-24,-91);ctx.lineTo(31,78);ctx.lineTo(-79,78);ctx.fill();
      } else {
        ctx.lineWidth=5;
        for(let j=0;j<6;j++){
          ctx.rotate(Math.PI/3);
          line(0,0,0,-88);line(-28,-64,0,-39,28,-64);
          line(-18,-81,0,-66,18,-81);
        }
      }
    }else if(i===3) {
      ctx.fillStyle=dark;arc(0,0,87);
      for(let j=0;j<7;j++){
        ctx.lineWidth=1.5;ctx.strokeStyle=j%2?mid:bright;
        ctx.beginPath();ctx.arc(0,0,80-6*j,.4,5.9);ctx.stroke();
      }
      ctx.fillStyle=ink;arc(0,0,29);ctx.fillStyle=mid;arc(0,0,8);
      ctx.strokeStyle=ink;ctx.lineWidth=8;line(95,-82,95,-16,36,50);
    }else {
      ctx.strokeStyle=bright;ctx.lineWidth=10;
      ctx.beginPath();ctx.arc(66,19,25,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle=ink;
      ctx.beginPath();ctx.roundRect(-67,-15,132,82,[4,4,47,47]);ctx.fill();
      ctx.fillRect(-87,72,174,6);
      ctx.lineWidth=5;
      for(let k=-1;k<=1;k++){
        ctx.beginPath();ctx.moveTo(k*39,-29);
        ctx.bezierCurveTo(k*39-31,-66,k*39+36,-62,k*39,-87);ctx.stroke();
      }
    }
    ctx.restore();
    ctx.textAlign='center';ctx.fillStyle=ink;
    ctx.font=(i%2?'900 56px Arial':'bold 48px Georgia');
    ctx.fillText(name,192,285,319);
    ctx.font='600 15px Arial';ctx.fillStyle=bright;
    ctx.fillText(foot,192,320,310);
    ctx.font='700 12px Arial';
    ctx.fillText('N  Y  C     /     0 '+(i+1),192,44);
    ctx.strokeStyle=bright;ctx.globalAlpha=.7;ctx.lineWidth=1.7;
    ctx.strokeRect(23,21,338,341);
    ctx.restore();
  }
  const texture=new CanvasTexture(c);
  texture.anisotropy=4;
  boards = texture;
  return boards;
}
