// A row in the existing window atlas. Eight screen prints of the city,
// four wall treatments and four cut-outs. No downloaded images or fonts.
export function hallPrints(c,top){
  const ink='#182c38',bone='#fff1c8',brass='#efbc65',wine='#862e32';
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function ellipse(x,y,w,h,col,rot=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fill();
  }
  function line(x,y,u,v,w,col){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function poly(col,...pts){
    c.fillStyle=col;c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fill();
  }
  function curtain(x,w,red){
    for(let j=0;j<w;j++){
      const t=(Math.sin(j*.56)+1)*.5;
      rect(x+j,0,1.1,128,red?'#8a3027':'#385955');
      rect(x+j,0,1.1,128,'rgba(255,192,107,'+t*.33+')');
    }
  }
  function brassLamp(x,y){
    rect(x-1,y-24,2,24,brass);
    rect(x-7,y-2,14,2,brass);
    ellipse(x,y-22,13,5,'#bf7e39');
    ellipse(x,y-20,12,3,bone);
    poly('#1a624c',x-14,y-23,x-8,y-30,x+8,y-30,x+14,y-23);
    line(x-9,y-28,x+8,y-28,1,'#aae29a');
  }
  function vase(x,y,h){
    for(let i=0;i<11;i++){
      const a=(i-5)*.274,b=x+h*.51*Math.sin(a),d=y-h*(.212+.54*Math.cos(a))+(i%2)*6;
      line(x,y,b,d,1.14,'#7c813f');
      ellipse(b,d,5,h*.163,i%3===1?'#648353':i%3===0?'#294543':'#9aab64',a);
    }
    poly('#af7149',x-13,y-8,x+13,y-8,x+8,y+13,x-8,y+13);
    rect(x-14,y-10,28,5,'#e9a966');rect(x+3,y-4,4,13,'#904934');
  }
  // The city in eight silhouettes. Keep the centre of each panel legible
  // at the scale of a street sign through the double glazing.
  for(let i=0;i<16;i++){
    c.save();c.translate(128*(i%8),top+128*(i>>3));
    c.beginPath();c.rect(0,0,128,128);c.clip();
    if(i<12)rect(0,0,128,128,['#29878c','#ffb548','#192c46','#fadfad','#b9513e','#f3d999','#153e47','#5596ae',
      '#4b3530','#233839','#31434b','#3d2b1e'][i]);
    if(i===0){
      ellipse(76,33,21,21,'#ffb56d');
      for(let j=0;j<13;j++)rect(j*10,52-(j*7)%19,9,48,'#1e596a');
      rect(0,79,128,49,ink);
      for(const x of [26,99])rect(x,17,6,89,ink);
      for(let j=0;j<128;j+=3){
        const sag=18+32*Math.sin(Math.PI*Math.abs(j-29)/73);
        line(j,sag,j,80,1,bone);line(j,sag,j+3,sag,2.2,ink);
      }
      for(let j=0;j<14;j++)rect(j*9,99+j*13%20,13,1.2,'#629ba0');
    }else if(i===1){
      for(let j=-6;j<7;j++)poly(j%2?'#da6940':'#fee9b1',62,113,64+42*j,-10,78+42*j,-10);
      for(let j=0;j<4;j++)rect(15+j*13,103-j*21,96-j*26,29,j%2?ink:'#25414a');
      for(let j=0;j<5;j++)rect(59+2*j,26,1,99,brass);
      rect(62,5,2,79,ink);
    }else if(i===2){
      ellipse(33,31,16,16,bone);
      for(let j=0;j<23;j++){
        const x=j*6,y=66-(j*71%13)*3.8;
        rect(x,y,6,94,'#345779');
        for(let t=0;t<6;t++)rect(x+(j+t)%2*3,y+6*t,1.5,2.3,(t+j)%3?brass:ink);
      }
      rect(0,89,128,39,'#091e37');
      for(let j=0;j<26;j++)rect(j*5,85,2,5+j*17%31,j%4?'#27516b':'#f7b14d');
    }else if(i===3){
      for(let j=0;j<6;j++){
        const x=j*22,y=26+(j%3)*9;
        rect(x,y,20,111,j%2?wine:'#ba623c');
        rect(x-1,y-3,22,4,ink);
        for(let l=0;l<4;l++)for(const u of [3,12]){
          rect(x+u,y+6+16*l,5,10,ink);rect(x+u-1,y+16+16*l,7,1.6,bone);
        }
        rect(x+6,111,9,17,ink);
      }
    }else if(i===4){
      ellipse(87,57,31,31,'#ed9751');
      rect(0,85,128,43,'#2b6a70');
      poly(bone,56,21,56,80,12,80);poly(brass,61,32,99,80,61,80);
      poly(ink,7,85,112,85,91,98,23,98);
      for(let t=0;t<10;t++)rect(t*14,106+t*3%9,13,2,bone);
    }else if(i===5){
      for(let x=0;x<135;x+=42){
        ellipse(x,62,18,43,'#a13d32',.51);ellipse(x+12,59,19,39,'#2a5346',-.39);
        line(x+10,50,x+14,128,2,ink);
      }
      rect(0,113,128,15,ink);
    }else if(i===6){
      for(let j=0;j<5;j++)ellipse(19+23*j,65,17,52,('#d7b977'));
      for(let j=0;j<5;j++)ellipse(19+23*j,65,15,50,ink);
      ellipse(64,64,35,35,'#ce5946');ellipse(64,64,22,22,bone);ellipse(64,64,14,14,ink);
    }else if(i===7){
      poly(ink,7,128,58,10,71,10,122,128);
      for(let j=0;j<14;j++)rect(32-j*2,48+j*6,64+4*j,2,brass);
      rect(61,6,5,122,bone);
    }else if(i===8){
      // Numbered deposit boxes with oval brass pulls.
      for(let x=5;x<127;x+=20)for(let y=3;y<128;y+=15){
        rect(x,y,19,14,'#9d704a');rect(x+1,y+1,17,12,'#673e2c');
        rect(x+6,y+4,8,3,brass);ellipse(x+10,y+10,2.6,1.7,brass);
      }
    }else if(i===9){
      for(let y=5;y<128;y+=24){
        for(let x=4;x<126;x+=6){
          const h=11+(x*3+y*7)%11;
          rect(x,y+21-h,5,h,[wine,'#597572',brass,'#395360','#b75d3b'][(x+y)%5]);
          rect(x,y+24-h,4,.8,bone);
        }
        rect(0,y+21,128,2,'#bf8451');
      }
      for(const x of [0,41,82,123])rect(x,0,5,128,'#483a2b');
    }else if(i===10){
      const sun=c.createLinearGradient(0,0,0,128);
      sun.addColorStop(0,'#79acbe');sun.addColorStop(.66,'#fff0ba');sun.addColorStop(1,'#adc1af');
      rect(0,0,128,128,sun);
      for(let j=0;j<16;j++)rect(j*8,43+(j*7)%47,9,96,'#495d66');
      for(let x=14;x<129;x+=25)rect(x,0,3,128,ink);
      for(const y of [15,36,102])rect(0,y,128,3,ink);
      curtain(0,18,false);curtain(109,19,false);
    }else if(i===11){
      curtain(0,128,true);
      rect(33,0,60,128,'#3e3832');rect(36,31,54,97,brass);
      rect(39,34,48,94,ink);rect(62,33,2,95,'#cd8857');
      ellipse(63,17,13,13,brass);ellipse(63,17,11,11,bone);
      line(63,17,57,11,1.6,ink);line(63,17,69,16,1.6,ink);
    }else if(i===12){
      vase(40,112,86);vase(86,111,46);
    }else if(i===13){
      rect(8,89,112,39,'#6d452d');
      for(let x=12;x<120;x+=22)rect(x,95,18,28,'#49291d');
      rect(5,86,118,4,'#d39e64');brassLamp(38,86);brassLamp(94,86);
      rect(49,78,22,8,ink);rect(50,80,20,3,bone);
    }else if(i===14){
      for(const x of [31,96]){
        rect(x-16,87,32,32,wine);rect(x-19,105,38,13,'#b05a3e');
        for(const l of [-16,14])rect(x+l,115,2,13,brass);
      }
      rect(52,99,22,4,'#18272b');rect(57,73,12,26,brass);
      ellipse(63,74,14,6,bone);
    }else{
      rect(48,84,32,44,'#d4c5ab');rect(72,84,8,44,'#917562');
      for(let j=0;j<6;j++)ellipse(60+Math.sin(.82*j)*8,77-7*j,21-j*2,7,j%2?brass:'#b87842',j*.286);
    }
    c.restore();
  }
}
