import {CanvasTexture} from 'three';

// A shared window atlas, authored here in the same display space as the
// rest of the street. Back walls and near objects travel at different rates.
// The two transparent foregrounds hold a breakfast table and cut stems.
export function roomAtlas(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  let seed=13588;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const pick=a=>a[Math.floor(random()*a.length)];
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function poly(col,...a){
    c.beginPath();c.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    c.closePath();c.fillStyle=col;c.fill();
  }
  function oval(x,y,w,h,col,rot=0){
    c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);
    c.fillStyle=col;c.fill();
  }
  function line(x,y,X,Y,w,col){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function spot(x,y,r,col){
    const a=c.createRadialGradient(x,y,1,x,y,r);
    a.addColorStop(0,col);a.addColorStop(1,'#ffbd6600');rect(x-r,y-r,r*2,r*2,a);
  }
  function frame(x,y,w,h,k){
    rect(x+3,y+4,w,h,'#26171755');
    rect(x,y,w,h,'#30261e');rect(x+1,y+1,w-2,h-2,'#976744');
    rect(x+3,y+3,w-6,h-6,'#ded0b4');
    rect(x+8,y+7,w-16,h-14,['#606953','#354948','#967554'][k]);
    oval(x+w*.62,y+h*.32,h*.103,h*.085,k===2?'#ddccb6':'#db8846');
    poly('#273536',x+8,y+h*.64,x+w*.28,y+h*.46,x+w*.52,y+h*.66,x+w-8,y+h*.43,
      x+w-8,y+h-7,x+8,y+h-7);
    rect(x+8,y+h*.72,w-16,2,'#b3a281');
  }
  function books(x,y,w,h){
    const last=x+w;
    while(x<last-4){
      const W=3+random()*6,H=h*(.56+random()*.44);
      rect(x,y-H,W,H,pick(['#39362c','#7a4532','#ae8671','#633738','#425b50','#4b4649','#8a753e','#b09b7f']));
      rect(x,y-H,1,H,'#ffffff24');
      if(random()<.48)rect(x+1,y-H+3,W-2,1,'#d9b975');
      x+=W+1;
    }
  }
  function lamp(x,y,s,col){
    c.save();c.translate(x,y);c.scale(s,s);
    oval(0,-1,17,2,'#453027');
    rect(-2,-57,4,55,'#8c5d34');
    oval(0,-17,11,13,col);
    oval(-3,-20,2.8,5,'#e1b58985');
    poly('#ffdf9f',-26,-39,26,-39,16,-63,-16,-63);
    for(let k=-4;k<=4;k++)line(k*3.8,-62,k*5.7,-40,1.15,'#c1804d63');
    oval(0,-39,26,2,'#fff1b9');spot(0,-43,47,'#ffe08065');c.restore();
  }
  function table(){
    // A rounded walnut edge. The floor shows through below the apron.
    rect(28,198,200,9,'#3c251d');
    rect(24,193,208,7,'#764730');rect(24,193,208,2,'#c68a5b');
    for(const x of [39,207]){
      rect(x,206,9,50,'#472a1d');rect(x+2,209,2,47,'#895233');
      oval(x+4,215,7,6,'#5b3523');
    }
  }
  function breakfast(){
    table();
    // Enamel pendant, opal glass and rolled rim.
    line(92,-1,92,52,2,'#32221c');
    rect(85,34,14,12,'#8b5d37');
    oval(92,57,29,15,'#375551');rect(63,53,58,7,'#24423b');
    oval(92,59,31,4,'#d39a59');oval(92,60,28,3,'#fff3bd');
    oval(92,62,8,6,'#fffce5');spot(92,64,62,'#ffd57692');
    // Carafe on a folded cloth. Keep the outline intact at low mips.
    c.save();c.translate(128,193);c.scale(.79,.79);c.translate(-128,-193);
    rect(112,191,64,15,'#c2b7a4');rect(118,192,4,14,'#b24c34');
    rect(125,192,2,14,'#b24c34');
    oval(162,170,12,13,'#37291f');oval(162,170,8,9,'#9b6544');
    poly('#b87648',124,153,156,153,163,188,156,192,122,192,118,187,123,165,110,151);
    poly('#ffc581',125,154,134,154,131,189,122,187);
    poly('#78402a',145,154,156,154,163,187,149,189);
    rect(119,184,43,4,'#633b28');rect(122,153,36,3,'#efd1a5');
    oval(139,152,18,4,'#7b4930');oval(139,146,5,4,'#28201d');
    oval(88,191,22,2,'#eadfc5');oval(102,180,9,7,'#fbefd0');
    oval(102,180,6,4,'#785b46');
    poly('#e7d9bc',72,172,101,172,98,189,76,189);
    rect(74,178,26,3,'#32615d');oval(86,172,14,2,'#492319');
    c.restore();
  }
  function sideboard(){
    table();
    c.save();c.translate(128,193);c.scale(.835,.835);c.translate(-128,-193);
    for(let i=0;i<3;i++){
      const x=55+i*4,y=184-i*10;
      rect(x,y,59-i*4,9,['#42554a','#c57441','#762c23'][i]);
      rect(x+5,y+2,53-i*4,5,'#c9b392');rect(x+9,y+5,46-i*4,1,'#8b6e53');
    }
    // A few individual stems crossing the window at different angles.
    for(let i=0;i<11;i++){
      const x=129+(i*43)%77,y=84+(i*31)%47;
      line(168,171,x,y,2,'#31452b');
      oval((168+x)*.5,(165+y)*.5,5,13,i&1?'#39482c':'#7e8439',i&1?.8:-.71);
      const colour=['#b13723','#db6641','#f2b859','#fcdfac'][i%4];
      for(let j=0;j<6;j++)oval(x+5*Math.cos(j*1.047),y+5*Math.sin(j*1.047),4,4,colour);
      oval(x,y,3,3,'#6e3728');
    }
    oval(167,173,19,21,'#275653');rect(158,147,18,29,'#275653');
    rect(156,146,22,4,'#bd9a67');oval(158,169,4,9,'#94b2a5',.23);
    rect(153,189,29,3,'#193937');
    c.restore();
  }
  function palm(x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let i=0;i<16;i++){
      const X=(random()-.5)*96,Y=-34-random()*88;
      line(0,-19,X,Y,1.35,'#31371c');
      oval(X,Y,6+random()*6.1,12+random()*9,pick(['#182914','#374229','#282f18','#2b4534']),X*.019);
      line(X,Y-12,X+2,Y+12,.7,'#85935355');
    }
    poly('#784028',-17,-24,17,-24,12,0,-12,0);
    rect(-19,-25,38,5,'#ab614b');rect(-12,-19,6,17,'#efcc8425');
    c.restore();
  }
  for(let n=0;n<16;n++){
    c.save();c.translate(n%4*256,(n>>2)*256);c.beginPath();c.rect(0,0,256,256);c.clip();
    if(n<6){
      const wall=['#b7a389','#827e6b','#b29b81','#928061','#a69c87','#a3a69b'][n];
      rect(0,0,256,256,wall);
      rect(0,171,256,85,'#655040');rect(0,167,256,5,'#c4b29c');
      rect(0,22,256,6,'#e1d4bd');rect(0,28,256,2,'#7d7460');
      if(n===0||n===3){
        frame(n?48:69,52,n?66:107,n?57:77,n?0:1);
        if(n)frame(130,52,66,57,1);
        rect(15,161,231,7,'#493120');rect(18,168,225,77,'#553b26');
        for(let i=24;i<187;i+=54){rect(i,172,49,33,'#684b31');oval(i+25,180,2,1.7,'#bb9553');}
        if(n===0){spot(195,109,95,'#ffcf8fda');lamp(194,161,.93,'#30534f');}
        else palm(94,161,.44);
      }else if(n===1){
        rect(20,16,146,205,'#44312a');rect(25,18,136,189,'#241e1c');
        for(let y=54;y<217;y+=39){
          books(27,y,129,33);rect(22,y,143,4,'#986749');rect(22,y+4,143,1,'#261b19');
        }
        palm(190,196,1.2);
      }else if(n===2){
        rect(0,20,112,220,'#524738');rect(0,22,109,218,'#23201d');
        rect(0,28,95,211,'#413329');rect(0,31,91,207,'#726457');
        frame(138,82,72,49,2);spot(104,90,125,'#fbc8887f');
        rect(97,12,2,67,'#403322');oval(98,87,26,11,'#d4af7b');
        rect(72,87,52,6,'#ffdf96');oval(98,93,25,3,'#fff5ba');
      }else if(n===4){
        rect(106,24,156,180,'#ede5d7');rect(0,102,256,41,'#706147');
        for(let i=0;i<256;i+=12)for(let j=0;j<4;j++)rect(i,104+j*9,11,8,'#c0b9ae');
        for(let i=0;i<259;i+=54){
          rect(i,23,53,79,'#ad9d80');rect(i+6,30,42,66,'#7b6c56');
          rect(i+8,32,39,63,'#b9ae94');rect(i+42,84,3,10,'#493925');
        }
        rect(0,140,256,58,'#48342b');rect(0,140,256,6,'#c5ad91');palm(68,139,.31);
      }else{
        frame(139,64,60,76,0);
        for(let i=0;i<6;i++){
          rect(24+i*13,0,10,176,'#71563b');rect(25+i*13,0,3,176,'#c7b393');
        }
        rect(0,174,256,34,'#342a23');palm(115,175,.58);
      }
      const g=c.createLinearGradient(0,0,0,256);
      g.addColorStop(0,'#120e11a8');g.addColorStop(.55,'#231e1600');g.addColorStop(1,'#1a1412df');rect(0,0,256,256,g);
    }else if(n===6||n===10){
      rect(32,205,218,7,'#361d12');
      if(n===6){palm(95,205,1.07);books(148,205,52,30);}
      else{lamp(146,205,1.29,'#833d23');books(63,205,39,41);}
    }else if(n===7){
      sideboard();
    }else if(n===11){
      breakfast();
    }else if(n===8){
      rect(28,185,145,41,'#442d22');oval(114,180,82,17,'#542d1c');palm(192,203,.78);
    }else if(n===9){
      for(let i=0;i<17;i++){
        const x=55+i*9;
        line(x,198,x+random()*25-10,154+random()*20,1.3,'#24281b');
        oval(x,164+random()*9,5,5,pick(['#cb9b6a','#f6e6cc','#8c2724','#45582f']));
      }
      rect(52,180,159,15,'#513520');rect(32,195,208,5,'#292622');
    }else if(n>11){
      // Vines emerge from a real stem on the wall and hang from short
      // side shoots. Solid backing in the brown channel survives winter.
      for(let i=0;i<15;i++){
        const a=(i*.38197%1-.5)*2,dx=a*(54+45*random()),dy=(1-Math.abs(a)*.54)*(96+random()*96);
        const X=123+dx,Y=22+dy;
        const hue=.26+.65*random();
        line(127,14,X,Y,2.4,'#ff0502');line(128,14,X,Y,1.15,'#d10803');
        for(let j=16;j>0;j--){
          const u=j/17;
          const x=127+u*dx+random()*26-13,y=14+u*dy+random()*20-8;
          const r=10+random()*15;
          c.save();c.translate(x,y);c.rotate(-a*.62+random()*1.77-.89);c.scale(r*.934,r);
          const l=Math.round((.3+.64*random())*255),t=Math.round(255*(.22+.76*hue));
          poly(`rgb(4,${l},${t})`,0,-.42,-.64,-.27,-.53,.07,-.9,.41,-.36,.47,0,1.1,.24,.56,.82,.38,.55,.04,.71,-.35);
          line(0,-.31,0,.85,.046,`rgb(0,${Math.min(253,l+41)},${t})`);
          c.restore();
        }
      }
    }
    c.restore();
  }
  const texture=new CanvasTexture(canvas);
  texture.flipY=false;texture.anisotropy=2;
  return texture;
}
