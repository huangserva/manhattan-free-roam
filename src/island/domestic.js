import {CanvasTexture} from 'three';

// A shared window atlas, authored here in the same display space as the
// rest of the street. Back walls and near objects travel at different rates.
// Two empty squares serve as panes with an unobstructed view into a room.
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
