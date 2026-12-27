// Draw the stock once, in the shared atlas. All drawings are original.
// Rear walls and foreground glass counters are separate parallax planes.
// Pixel coordinates below are in one 256 x 256 cell, measured downwards.
const ink='#19161c',shadow='#120e15ab',gold='#e7ae65',cream='#feeac5';
const flowers=['#e5a64c','#a93634','#eecc9d','#883442','#e5826c','#f0ead9'];
const greens=['#172e26','#264333','#527040','#64754a','#a2a462'];

function tools({c,rect,oval,soft,paper},seed){
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const pick=a=>a[Math.floor(rand()*a.length)];
  function glaze(x,y,w,h,...colors){
    const g=c.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function path(color,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke();}
    else {c.fillStyle=color;c.fill();}
  }
  function text(x,y,label,size,width,color=cream,face='Georgia,serif'){
    c.fillStyle=color;c.textAlign='center';c.font='bold '+size+'px '+face;
    c.fillText(label,x,y,width);
  }
  function rail(x,y,w,color='#77432c'){
    rect(x,y,w,12,glaze(0,y,0,12,shadow,'#130c1100'));
    rect(x,y,w,5.2,color);rect(x,y,w,1.3,gold);rect(x,y+4.4,w,1,ink);
  }
  function pendant(x,y){
    rect(x-1,0,2,y,ink);
    soft(x,y+7,42,'#ffa631b2');
    rect(x-4,y-5,8,8,'#472c20');
    oval(x,y+6,6,8,cream);
    path(glaze(x-14,y,29,0,'#2d2523','#cc9c63','#6d422a','#302622'),0,
      x-16,y+7,x-6,y,x+6,y,x+16,y+7);
    oval(x,y+7,15,1.6,'#ffde88');oval(x,y+8,8,2,'#fffbde');
  }
  function artwork(x,y,w,h,type){
    // A night crossing, late sun over water, or an arrangement of flowers.
    c.save();c.translate(x,y);c.scale(w/50,h/66);
    c.beginPath();c.rect(0,0,50,66);c.clip();
    const sky=['#132938','#dc8d58','#182e31','#d8b87d'][type%4],lamp=type%2?'#fff4c0':'#e67a41';
    rect(0,0,50,66,sky);
    if(type%3===2){
      rect(0,45,50,21,lamp);
      for(let j=0;j<14;j++){
        const u=7+37*rand(),v=8+23*rand();
        path('#869650',.98,25,42,u,v);
        oval(u-2,v+6,3,7,pick(greens),rand()*3);
        oval(u,v,2+3*rand(),3+2*rand(),pick(flowers));
      }
      oval(25,45,11,11,cream);rect(18,31,14,10,'#b6946b');rect(21,33,2,16,'#f5deb9');
    }else{
      oval(34,24,10,10,lamp);rect(0,40,50,26,'#325354');
      for(let x=0;x<50;x+=4){
        const h=5+(x<25?22:9)*rand();
        rect(x,42-h,5,h,'#161d28');
        if(x===12||x===44)rect(x+1,34-h,1,10,'#131c25');
        for(let y=44-h;y<41;y+=3)if(rand()<.58)rect(x+1,y,1.3,1,gold);
      }
      if(type%3===0){
        path('#684131',1.8,0,15,13,25,26,29,46,9,51,21);
        path('#110e19',3,0,32,51,24);rect(26,10,7,38,ink);rect(28,14,3,11,sky);
      }
      for(let i=0;i<34;i++)rect(rand()*50,43+22*rand(),rand()*8,.9,pick([lamp,ink,'#497476']));
    }
    c.restore();
  }
  function framed(x,y,w,h,k){
    rect(x+3,y+3,w,h,shadow);rect(x,y,w,h,ink);rect(x+1,y+1,w-2,h-2,'#967045');
    rect(x+2,y+2,w-4,h-4,cream);artwork(x+6,y+6,w-12,h-12,k);
  }
  return {c,rect,oval,soft,paper,rand,pick,glaze,path,text,rail,pendant,artwork,framed};
}

function bookshop(t,y,alt){
  const {c,rect,oval,paper,rand,pick,glaze,path,text,rail,artwork}=t;
  function stack(x,b,n){
    for(let i=0;i<n;i++){
      const w=27+rand()*11,x0=x+rand()*5-2;
      rect(x0,b-i*6-6,w,6,pick(paper));rect(x0+2,b-i*6-4,w-4,3,cream);
      rect(x0,b-i*6-2,w,2,shadow);
    }
  }
  function book(x,b,w,h,k){
    c.save();c.translate(x,b);c.rotate(k===2?-.087:.025);
    rect(-1,-h+2,w+6,h+3,shadow);
    rect(0,-h,w,h,['#334942','#b64522','#19485a','#672431'][k]);
    rect(0,-h,w,2,cream);rect(1,-h,2,h,'#130d1899');
    artwork(5,-h+16,w-10,h-22,k);
    text(w/2,-h+11,['H A R B O R','AFTER SIX','GARDENS','UPTOWN'][k],7,w-7);
    rect(5,-3,w-10,.7,gold);c.restore();
  }
  if(y){
    stack(8,y,5);book(47,y,41,66,0);book(94,y,50,79,1);
    stack(151,y,2);book(151,y-12,38,58,2);book(193,y,44,70,3);
    return;
  }
  rect(0,0,256,242,'#311f1c');
  for(let r=0;r<4;r++){
    const yy=86+r*43;
    rect(0,yy-38,256,38,glaze(0,yy-38,0,38,ink,'#593720'));
    for(let k=0;k<3;k++){
      let x=4+k*84;
      const end=x+76;
      if((k+r+alt)%4===0){stack(x+1,yy,4);x+=41;}
      while(x<end-4){
        const w=Math.min(end-x,3+rand()*5.8),h=19+rand()*17;
        rect(x,yy-h,w,h,pick(paper));rect(x,yy-h,1,h,shadow);rect(x+w-1,yy-h,1,h,'#ffe1af40');
        for(const y0 of [yy-h+3,yy-h+5,yy-4])rect(x+1,y0,w-2,.9,gold);
        if(w>5)rect(x+w/2-1,yy-15,2,7,shadow);
        x+=w+.4;
      }
    }
    rail(0,yy,256);
  }
  for(let k=0;k<4;k++){rect(k*84,27,5,201,'#321f15');rect(k*84,27,1,201,'#c2804b');}
  if(alt){
    for(const x of [56,85]){
      path(shadow,6,x,46,x-35,240);path('#bd8b5b',4,x-2,46,x-37,240);
    }
    for(let j=0;j<9;j++)rail(50-j*3.6,56+j*20,31);
  }else{
    book(94,171,27,39,3);book(128,171,26,38,1);
    oval(126,45,19,18,'#cfa060');text(126,51,'NY',16,31,ink);
  }
}

function florist(t,y,alt){
  const {rect,oval,rand,pick,glaze,path,text,rail,c}=t;
  function bunch(x,b,s,hue,wrap){
    c.save();c.translate(x,b);c.scale(s,s);
    oval(0,-.5,20,3,shadow);
    const colors=[['#801e36','#d8423c','#ff9272'],['#ba7b3f','#f7b84f','#ffdb8e'],
      ['#cf9981','#edd3ba','#fff5dd'],['#974050','#df797e','#ffbda8']][hue%4];
    for(let i=0;i<20;i++){
      const v=rand()*2-1,u=v*29,a=-28-rand()*30;
      path(pick(greens),1.4,0,-11,u,a);
      oval(u,a,3+rand()*3,8+rand()*13,pick(greens),v*1.25);
      oval(u*.64-6,a*.67,4,8,pick(greens),-.78);
    }
    if(wrap)path('#be8557',0,-12,-10,-27,-47,0,-38,26,-56,11,-10);
    for(let i=0;i<19;i++){
      const u=(rand()-.5)*43,v=-69+26*rand()+u*u/64;
      path('#608048',1,0,-17,u,v);
      const size=3+3*rand();
      oval(u,v,size,size,colors[0]);
      for(let j=0;j<5;j++){
        const a=(j*2+i)*Math.PI/5;
        oval(u+size*.42*Math.sin(a),v-size*.41*Math.cos(a),size*.52,size*.62,colors[1+(j>2?1:0)],a);
      }
      oval(u,v,size*.38,size*.35,hue%2?'#6d331f':colors[0]);
    }
    const color=wrap?['#815631','#f5cb88','#9e6d3b']:['#26363a','#9fa9a8','#5c7376','#2b3433'];
    path(glaze(-16,0,32,0,...color),0,-16,-26,16,-26,11,0,-11,0);
    rect(-17,-27,34,2,cream);rect(-15,-23,30,1,shadow);rect(-6,-19,14,8,'#eee1c2');
    text(1,-13,hue%2?'18':'12',6,12,ink);c.restore();
  }
  if(y){
    bunch(41,y,.84,2,false);bunch(98,y,1.32,0,true);
    bunch(162,y,1.03,1,false);bunch(220,y,1.31,3,true);
    return;
  }
  for(let j=0;j<4;j++){
    rect(8+62*j,34,57,132,glaze(0,34,0,133,'#282e2a','#918b72','#44392e'));
    if(j%2===alt)for(let i=0;i<36;i++){
      const x=29+62*j+rand()*14+17*Math.sin(i*.29);
      oval(x,31+i*2.3,3,6,pick(greens),i);
    }
  }
  rail(0,137,256);
  if(alt){
    bunch(54,136,.87,3,false);bunch(112,136,1.21,2,false);bunch(180,136,.82,1,true);
    rect(0,161,256,68,'#31332b');rail(0,162,256);
    for(let i=0;i<6;i++)bunch(i*46+7,222,.58,i%2,false);
  }else{
    for(let i=0;i<4;i++)bunch(i*57+39,204,i%2?1.38:1.07,i,false);
    rail(0,204,256);
  }
}

function espresso(t,y,alt){
  const {c,rect,oval,rand,pick,glaze,path,text,rail,soft}=t;
  function cup(x,b,w,col){
    oval(x+w*.45,b-w*.31,w*.21,w*.21,cream);
    oval(x+w*.44,b-w*.31,w*.13,w*.122,'#503026');
    path(col,0,x-w*.5,b-w*.59,x+w*.5,b-w*.59,x+w*.29,b-1,x-w*.31,b-1);
    rect(x-w*.47,b-w*.6,w,.9,cream);
    oval(x,b,w*.62,w*.07,'#b18f72');
  }
  function bags(x,b,n){
    for(let j=0;j<n;j++){
      const h=18+rand()*7,a=x+16*j;
      rect(a,b-h,14,h,pick(['#9f592c','#bd8854','#a74a2b']));
      rect(a,b-h+1,13,1.4,'#eabb74');rect(a+10,b-h+4,4,h-4,shadow);
      rect(a+2,b-17,7,11,cream);oval(a+5.5,b-12,2,3,'#46251b',.44);
    }
  }
  function board(x,h){
    rect(x+4,58,110,h,shadow);rect(x,54,110,h,'#ba8b50');rect(x+2,56,106,h-4,'#1e2c2b');
    text(x+55,72,'D A I L Y',10,93);rect(x+10,76,90,.8,gold);
    c.font='italic 8px Georgia';c.fillStyle='#fdeac9';c.textAlign='left';
    ['Espresso','Cappuccino','Pour over','Hazelnut Latte','Cold brew','Earl grey'].forEach((name,i)=>{
      c.fillText(name,x+10,89+i*11);c.fillText(['3','4.5','4','5','4.5','3'][i],x+85,89+i*11);
    });
  }
  if(!y){
    board(alt?129:17,102);
    const a=alt?12:139;
    for(const b of [87,119,155]){
      if(b===119)for(let j=0;j<6;j++)cup(a+12+j*16,b,13,cream);
      else bags(a+7,b,6);
      rail(a,b,105);
    }
    rect(0,181,256,47,'#67452b');rail(0,181,256);
    for(let j=0;j<10;j++)rect(22*j,166+rand()*4,14,15,j%4?'#352319':'#cfa25c');
    return;
  }
  const chrome=glaze(66,0,114,0,'#595957','#e6ddc6','#868687','#eed9b6','#615954');
  // The espresso machine, pressure gauges and a grinder hopper.
  rect(66,y-59,114,55,chrome);rect(71,y-43,104,38,'#1b1c21');
  rect(63,y-61,120,4,ink);rect(65,y-54,116,8,'#a33825');
  rect(67,y-6,114,5,chrome);rect(65,y-3,118,4,ink);
  for(let j=0;j<3;j++){
    const a=89+j*32;
    rect(a-7,y-45,14,8,'#b5b4a6');oval(a,y-50,4,4,ink);oval(a,y-50,3,3,cream);
    path(ink,1,a,y-50,a+1,y-52);
    path('#b7b4a6',2,a,y-37,a,y-32,a+10,y-37);
    path('#1f1917',4,a+8,y-37,a+17,y-39);
    cup(a,y-7,21,j===2?'#e8c495':cream);
  }
  for(let j=0;j<6;j++)for(let k=0;k<1+Number(j<2);k++)cup(80+j*17,y-61-k*9,14,cream);
  rect(22,y-52,24,52,'#26211d');rect(21,y-45,26,7,chrome);
  path('#4b2517',0,20,y-77,48,y-77,43,y-54,27,y-54);
  rect(25,y-76,3,14,'#eed9bd83');rect(18,y-80,32,4,ink);
  bags(192,y,3);
  soft(147,y-59,41,'#ffe7b972');
}

function gallery(t,y,alt){
  const {rect,framed,oval,glaze,soft}=t;
  if(!y){
    rect(0,26,256,200,glaze(0,34,0,188,'#554c42','#c99f75','#ebd5ad','#997655'));
    if(alt){
      framed(24,82,52,63,2);framed(92,53,79,118,3);framed(187,83,44,61,0);
    }else{
      framed(22,58,101,130,1);framed(151,72,77,54,0);framed(151,138,57,64,2);
    }
    for(const x of [72,196])soft(x,83,72,'#fffbe464');
    return;
  }
  rect(0,y,256,96,'#a08467');
  for(let i=0;i<7;i++){rect(7+i*16,y-38+i,13,41-i,ink);rect(10+i*16,y-32,5,27,cream);}
  framed(22,y-54,50,54,3);
  oval(173,y-3,38,4,shadow);rect(148,y-10,52,10,ink);
  for(let i=0;i<4;i++)oval(174,y-38,17,33,i%2?'#ab5a26':'#77471e',.23+.8*i);
  oval(178,y-40,8,31,gold,.32);oval(184,y-44,3,26,cream,.23);
}

function atelier(t,y,alt,jewels){
  const {c,rect,oval,path,rail,glaze,pick,text,framed,soft}=t;
  const dyes=['#526467','#d6a570','#863d30','#1f3642','#d4bfa3','#5d3630','#272636'];
  function chain(x,b,s,col){
    c.save();c.translate(x,b);c.scale(s,s);
    rect(-28,-6,56,6,ink);rect(-24,-8,48,2,gold);
    path(glaze(-32,0,62,0,ink,col,ink),0,-12,-70,12,-70,16,-56,33,-48,19,-9,-19,-9,-33,-48,-16,-56);
    oval(0,-70,12,2.7,col);
    for(let j=0;j<=26;j++){
      const u=j/13-1,v=-29-u*u*25;
      oval(u*17,v,1.23,1.26,j%3?gold:cream);
    }
    path(cream,0,0,-32,3,-24,0,-20,-3,-24);
    soft(0,-26,12,'#ffebaa7c');c.restore();
  }
  if(jewels){
    if(y){
      for(let i=0;i<3;i++)chain(56+i*70,y,i===1?1.33:.84,i%2?'#3b3e54':'#a78c64');
    }else{
      for(let j=0;j<3;j++){
        const x=14+78*j;
        rect(x-3,42,73,166,'#94603a');
        rect(x,44,68,162,glaze(0,44,0,168,'#b39667',ink,'#43322c'));
        if(j===1&&alt)framed(x+6,61,57,88,3);
        else for(let k=0;k<2;k++){
          const b=120+69*k;
          if(k===0)chain(x+34,b,.81,'#3c312d');
          else {chain(x+20,b,.5,'#34444c');chain(x+51,b,.47,'#503031');}
          rail(x,b,68);
        }
        soft(x+34,58,45,'#ffe1aaa3');
      }
    }
  }else if(y){
    for(let j=0;j<2;j++){
      const x=74+j*94,h=116-j*17,col=j?'#993f32':'#d2b080';
      oval(x,y-2,35,3,shadow);rect(x-2,y-56,4,52,'#875537');
      rect(x-7,y-h-6,14,13,'#cdac86');rect(x-8,y-h-6,16,3,ink);
      path(col,0,x-9,y-h,x-27,y-h+6,x-35,y-43,x-25,y-41,x-18,y-78,x-21,y-27,
        x+22,y-27,x+19,y-78,x+26,y-41,x+36,y-46,x+27,y-h+6,x+9,y-h);
      path('#17151f78',0,x-15,y-h+3,x-3,y-h+31,x+12,y-h+2,x,y-h+8);
      path('#fadaaa',2,x-12,y-h,x-4,y-h+20,x+8,y-h);
      rect(x-19,y-60,39,4,'#502e21');rect(x-5,y-60,8,4,gold);
      for(let i=0;i<5;i++)oval(x,y-78+i*10,1.3,1.4,ink);
    }
    text(128,y-15,'A / W',10,49,cream);
  }else{
    if(alt)framed(16,59,67,85,2);
    const x0=alt?98:15;
    rail(x0,71,244-x0);
    for(let x=x0+12;x<235;x+=18){
      path(gold,1,x,71,x,78,x-15,87,x+15,87,x,78);
      const col=pick(dyes);
      path(col,0,x-4,81,x-16,87,x-18,163,x-11,162,x-10,181,x+10,181,x+14,87,x+4,81);
      rect(x-10,95,4,84,'#191c235e');rect(x-7,88,1,78,'#e8bf865e');
    }
    for(let j=0;j<6;j++)rect(26+j*36,193,32,21,pick(dyes));rail(14,215,225);
  }
}

function bakery(t,y,alt){
  const {c,rect,oval,rand,pick,glaze,path,text,rail}=t;
  function loaf(x,b,w,h,angle=0){
    c.save();c.translate(x,b);c.rotate(angle);
    oval(0,-h/2+2,w*.52,h*.54,shadow);
    oval(0,-h*.5,w*.5,h*.5,glaze(0,-h,0,h,'#ffe0a0','#d98d34','#753b16'));
    for(const k of [-.23,0,.23]){
      oval(k*w,-h*.60,w*.038,h*.29,'#8d4018',.57);
      oval(k*w-1,-h*.66,w*.026,h*.24,'#ffe2a7',.57);
    }
    c.restore();
  }
  if(y){
    const wood='#8e542c';
    rect(6,y-67,244,67,'#86b4cb2e');
    for(let i=0;i<5;i++){
      const x=34+i*48;
      loaf(x,y-34,42,24);
      oval(x,y-11,23,9,wood);rect(x-18,y-19,36,12,'#e8b876');
      rect(x-17,y-15,34,3,'#fff4d7');oval(x,y-19,18,6,'#fae2b5');
      for(let j=0;j<11;j++){
        const a=j*Math.PI/5.5;
        oval(x+13*Math.cos(a),y-22+4*Math.sin(a),3,4,pick(['#c83b2c','#7f1b1e','#842b1e']));
      }
    }
    for(const v of [0,33,67])rail(2,y-v,252);
    for(const x of [7,126,247])rect(x-1,y-68,3,68,'#c99756');
    path('#f8ebc52b',0,123,y-66,160,y-66,128,y,86,y);
    path('#fff4db39',1.2,165,y-66,133,y);
  }else{
    const from=alt?7:12,to=alt?157:248;
    if(alt){
      rect(174,54,67,84,ink);text(207,77,'RYE',17,53);
      for(let i=0;i<6;i++)rect(180,84+i*8,22+rand()*31,1,cream);
      for(let j=0;j<10;j++)loaf(188+6*j,211,79,11,1.22);
      rect(176,173,72,45,'#885524');rail(172,171,78);
    }
    for(let i=0;i<4;i++){
      const b=89+39*i;
      for(let x=from+16;x<to;x+=34)loaf(x,b,31,17+rand()*11,i%2?-.44:0);
      rail(from,b,to-from);
      for(let j=from+28;j<to;j+=84){
        rect(j,b-3,16,8,cream);rect(j+4,b+1,8,1,ink);
      }
    }
  }
}

const stock=[bookshop,espresso,florist,gallery,atelier,bakery,null,
  (t,y,alt)=>atelier(t,y,alt,true)];

export function stockRoom(brush,kind,alt=0,counter=0){
  const t=tools(brush,19721+kind*271+7919*alt+counter);
  const {rect,glaze,pendant,c,soft}=t;
  c.save();
  if(!counter){
    const stain=['#895235','#a76c47','#426050','#e6d6ac','#89593f','#b37b44',null,'#50394a'][kind];
    rect(0,0,256,256,glaze(0,0,0,238,ink,stain,'#351f1b'));
    for(let x=0;x<256;x+=27)rect(x,0,1,239,shadow);
    for(let i=0;i<3;i++)soft(44+84*i,68,93,'#f6b56699');
  }
  stock[kind](t,counter,alt);
  if(!counter){
    rect(0,230,256,26,glaze(0,230,0,26,'#614229',ink));
    rect(0,0,256,55,glaze(0,0,0,55,ink,'#1a0a0d00'));
    for(const x of (alt?[32,153,225]:[65,196]))pendant(x,29+t.rand()*23);
    soft(115+alt*51,112,148,'#edb46c23');
  }
  c.restore();
}
