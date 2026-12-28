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
  function shade(x,y,dx,dy,...colours){
    const g=c.createLinearGradient(x,y,x+dx,y+dy);
    colours.forEach((colour,i)=>g.addColorStop(i/(colours.length-1),colour));
    return g;
  }
  function pool(x,y,r,strength){
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,'rgba(255,202,114,'+strength+')');
    light.addColorStop(1,'rgba(247,156,46,0)');
    rect(x-r,y-r,r*2,r*2,light);
  }
  function brassLamp(x,y){
    ellipse(x+1,y,11,1.8,'#291807');
    rect(x-1.5,y-22,3,22,shade(x-1.5,y,3,0,'#362410','#ffe3a0','#96602e'));
    ellipse(x,y-1,6,1.5,'#bc8441');
    const green=shade(x-11,y,22,0,'#0a2c25','#26825c','#134633','#091d1b');
    ellipse(x,y-21,12,4,'#a56631');
    ellipse(x,y-20,11,2.6,'#fff9b7');
    poly(green,x-13,y-22,x-8,y-28,x+8,y-28,x+13,y-22);
    line(x-6,y-27,x+4,y-27,.67,'#adf3bd');
    pool(x,y-16,18,.29);
  }
  function vase(x,y,h){
    // Side-lit rubber plant. Separate the upper and lower leaflets and
    // darken the underside of each blade before painting the centre vein.
    ellipse(x,y+12,15,2.2,'#0f0907bf');
    const leaves=['#1a3429','#466535','#304929','#749251','#2d5738'];
    for(let i=0;i<15;i++){
      const a=(i-7)*.19,u=x+h*.39*Math.sin(a),v=y-h*(.186+.641*Math.cos(a))+(i*17)%13;
      line(x,y,u,v,1.03,'#444229');
      for(let d=1;d>=-1;d-=2){
        const ang=a+d*.721,l=h*(.077+.046*Math.cos(i*3.188+d));
        const r=u+Math.sin(ang)*l,t=v-Math.cos(ang)*l;
        ellipse(r,t,3.87,l,shade(r-3,t,6,2,leaves[(i+2+d)%5],'#112c22'),ang);
        line(u,v,r+(r-u)*.71,t+(t-v)*.71,.49,'#bfd38c84');
      }
    }
    const clay=shade(x-13,y,26,0,'#35261b','#b16a42','#80452c','#341c11');
    poly(clay,x-13,y-8,x+13,y-8,x+8,y+13,x-8,y+13);
    rect(x-14,y-10,28,5,clay);rect(x-13,y-10,26,1,'#dfa378');
    rect(x-12,y-5,24,1.5,'#341511a0');
  }
  function chair(x){
    const leather=shade(x-17,94,32,2,'#391819','#864439','#662928','#401811');
    ellipse(x+2,126,23,2.6,'#160d09cc');
    rect(x-16,89,32,26,leather);ellipse(x,89,16,6,leather);
    for(let j=-2;j<=2;j++)line(x+j*5,87,x+j*5,107,.65,'#311616a0');
    rect(x-16,102,32,11,shade(x,102,0,11,'#301511','#a25138','#5e201b'));
    rect(x-16,113,32,4,'#301a12');
    for(const d of [-1,1]){
      const u=x+d*15;
      rect(u-1,116,2,11,'#311814');rect(u-1.1,123,2.2,2,brass);
      rect(u-3,99,6,17,leather);ellipse(u,99,3.1,1.7,'#a05541');
    }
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
      rect(8,89,112,39,shade(8,89,0,39,'#281411','#7d4327','#39221c'));
      for(let x=12;x<120;x+=22){
        rect(x,95,18,28,'#b08053');rect(x,95,17,27,'#281915');
        rect(x+1,96,16,26,shade(x,96,0,22,'#4c291c','#723c24'));
        rect(x+7,95,4,2,'#aa7343');
      }
      rect(5,86,118,5,shade(6,86,0,5,'#e1ba77','#6b401c','#361d09'));
      brassLamp(27,86);pool(27,86,27,.239);
      for(let i=0;i<8;i++){
        const h=9+i*13%11,x=81+4*i;
        rect(x,86-h,3.6,h,[wine,'#64462a',ink][i%3]);
        rect(x,87-h,2.8,1,brass);
      }
      rect(49,78,22,8,ink);rect(50,80,20,3,bone);
    }else if(i===14){
      chair(31);chair(96);
      ellipse(63,126,14,2,'#3d2618');rect(61,100,4,26,ink);
      ellipse(63,100,15,2.6,'#3c2616');ellipse(63,99,15,1,brass);
      rect(62,76,2,23,brass);ellipse(63,98,5,2,'#714628');
      const silk=shade(53,73,20,0,'#cd8e46','#ffefb5','#dc9e61');
      poly(silk,52,78,56,65,70,65,74,78);ellipse(63,78,11,2.2,bone);pool(63,79,27,.204);
    }else{
      rect(48,84,32,44,shade(48,84,0,44,'#635245','#cebe9f','#837366'));
      rect(72,84,8,44,'#624c3c');
      rect(50,87,11,2,ink);ellipse(60,84,11,2.5,'#54452b');
      const bronze=shade(44,77,34,-23,'#27190b','#986830','#ffcc65','#755237','#30210e');
      for(let j=0;j<6;j++)ellipse(60+Math.sin(.82*j)*8,77-7*j,21-j*2,7,bronze,j*.286);
    }
    c.restore();
  }
}
