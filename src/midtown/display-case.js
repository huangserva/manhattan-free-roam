// In the record window the back wall stays behind the counter as we ride
// past. Both layers live in the original 256 px atlas cells. Nothing needs
// a network request or a new draw for each window.
export function listeningRoom({c,rect,oval,soft,plant,random,paper}, counter, bay) {
  function panel(x,y,w,h) {
    rect(x,y,w,h,'#21181a');
    rect(x+2,y+2,w-4,h-5,'#553528');
    rect(x+3,y+3,w-6,h-8,'#17161a');
    rect(x,y+h-1,w,1,'#ae8055');
  }
  function speaker(x,y,w,h) {
    panel(x,y,w,h);
    const mid=x+w/2;
    for(const [v,r] of [[.25,.14],[.654,.363]]) {
      const Y=y+h*v;
      for(const [s,t] of [[1.08,'#594233'],[1,'#0e1014'],[.88,'#423c38'],[.82,'#19191b'],[.69,'#272729'],[.35,'#0d0e12']])
        oval(mid,Y,w*r*s,w*r*s,t);
      oval(mid-r*w*.132,Y-w*r*.156,w*r*.18,w*r*.1,'#ffffff39',-.43);
    }
    rect(mid-3,y+h-6,6,2,'#a78555');
  }
  function sleeve(x,y,s,ref) {
    c.save();c.translate(x,y);c.scale(s/40,s/40);
    // Original abstract sleeves, with no borrowed cover art.
    rect(-1,-1,42,43,'#170d0b');rect(0,0,40,40,paper[(ref+4)%8]);
    if(ref%3===0) {
      for(let i=0;i<4;i++)oval(12+i*5,19,9,10,i%2?'#eed389':'#b64935');
      rect(4,32,16,2,'#efdeb7');rect(26,32,10,2,'#efdeb7');
    } else if(ref%3===1) {
      rect(3,3,34,34,'#233342');
      for(let j=0;j<9;j++)rect(5+j*3.6,13+Math.sin(j*.7)*6,2,14,paper[(j+ref)%8]);
      rect(5,5,14,1.5,'#ffecc7');
    } else {
      oval(16,14,9,9,'#fbc780');
      for(let i=0;i<10;i++)rect(0,22+1.8*i,40,1.7,i%2?'#0c2634':'#25555a');
      rect(4,33,11,1.3,'#ffdeb4');
    }
    rect(1,0,1,39,'#ffe5cf4c');
    c.restore();
  }
  function spines(x,y,n) {
    for(let j=0;j<n;j++){
      const h=24+random()*5;
      rect(x+2.4*j,y-h,2.2,h,paper[Math.floor(random()*8)]);
      rect(x+2.4*j,y-4,2,.94,'#ffdfad');
    }
  }
  // A bay gets a specific purpose. Single texture samples preserve depth
  // outside the main window without copying its turntable into every pane.
  if(counter===undefined && bay!==undefined) {
    const ground=c.createLinearGradient(0,0,0,246);
    ground.addColorStop(0,'#111319');
    ground.addColorStop(.47,['#80603d','#43352b','#785642','#66513b'][bay]);
    ground.addColorStop(1,'#12131b');
    rect(0,0,256,256,ground);
    for(let x=7;x<256;x+=14)rect(x,0,1.5,256,'#23160f43');
    if(bay===0) {
      // Flats tucked into sloping record bins below the new releases.
      for(const x of [19,96,172]){
        sleeve(x,48+(x===96?10:0),62,Math.floor(x/61));
        rect(x-4,122,71,4,'#30231d');
        spines(x-2,157,28);
      }
      rect(0,154,256,76,'#241915');
      for(let j=0;j<2;j++)for(let i=0;i<3;i++){
        const x=15+i*76, y=141+j*41;
        for(let k=0;k<5;k++)rect(x+2*k,y+k*4,63-3*k,54,paper[(i+3*k+4*j)%8]);
        sleeve(x+7,y+13,50,5+j*2+i);
        rect(x-5,y+36,81,13,'#664328');rect(x-5,y+36,81,2,'#e2ba7a');
        rect(x+5,y+39,23,7,'#deceb7');rect(x+8,y+42,16,1,'#684424');
      }
    }else if(bay===1){
      // An upright double bass leans against a folded velvet drape.
      for(let i=0;i<18;i++){
        rect(i*14,0,14,227,i%2?'#461f1e':'#542925');
        rect(i*14,0,4,227,'#210e1055');
      }
      c.save();c.translate(122,168);c.rotate(.12);
      rect(-3,28,6,23,'#0b0d10');
      for(let i=0;i<3;i++){
        const r=[1.07,1,.903][i], stain=['#381911','#dc9852','#a4471f'][i];
        oval(0,0,37*r,33*r,stain);oval(0,-38,28*r,26*r,stain);
        rect(-19*r,-38,38*r,31,stain);
      }
      rect(-5,-122,10,99,'#211611');rect(-7,-133,14,17,'#873914');
      oval(0,-135,8,7,'#ad642f');
      for(let s of [-1,1]){
        for(let i=0;i<2;i++)rect(s*8-3,-130+i*7,7,3,'#dba25c');
        oval(s*15,-14,2,12,'#441608',s*.16);
      }
      rect(-11,-6,22,3,'#e4bd83');rect(-6,9,12,22,'#260f0e');
      for(let i=0;i<4;i++)rect(-3.5+i*2,-117,.63,133,'#fff2cc8c');
      c.restore();
      plant(198,218,1.25);
    }else if(bay===2){
      // Pair of speaker cabinets and a stack of brushed metal amplifiers.
      for(const x of [19,175]){
        speaker(x,68,62,109);speaker(x,177,62,68);
      }
      sleeve(98,50,58,4);
      for(let i=0;i<4;i++){
        const y=125+i*23;
        panel(85,y,86,22);rect(88,y+4,80,14,i%2?'#ad9677':'#4c4540');
        rect(91,y+6,44,6,'#38271a');
        for(let j=0;j<12;j++)rect(93+j*3.4,y+6,1,2+2*(j%2),'#ffe7ae');
        for(const x of [144,158])oval(x,y+11,5,5,'#201b1a');
      }
      rect(7,215,242,6,'#1a110e');
    }else{
      // An illuminated listening spot with a single pair of headphones.
      panel(29,46,89,110);sleeve(36,55,75,0);
      rect(132,31,5,179,'#2e221f');
      for(let j=0;j<3;j++){
        spines(143,90+j*36,38);rect(135,90+j*36,113,4,'#251815');
      }
      rect(39,176,177,39,'#4c2c20');rect(32,175,190,5,'#b18a55');
      rect(97,144,76,30,'#241b18');rect(102,151,65,17,'#59493d');
      oval(152,160,7,7,'#c7a276');rect(105,155,25,7,'#241e17');
      c.lineWidth=6;c.strokeStyle='#131316';c.beginPath();c.arc(75,153,24,3,6.52);c.stroke();
      for(let side of [-1,1]){
        oval(75+side*21,159,9,16,'#151317',side*.32);
        oval(75+side*24,159,4,10,'#9d602f',side*.32);
      }
    }
    soft(111+bay*15,54,115,'#ffcf8b64');
    caseLighting(c);
    return;
  }

  if(counter===undefined) {
    // Timber coves, LP bins flanking a framed sunset print.
    rect(0,0,256,256,'#312623');rect(0,40,256,174,'#704f3d');
    for(let x=0;x<256;x+=12) rect(x,40,1.2,160,'#301a145e');
    for(const x of [4,177]){
      panel(x,61,75,127);
      for(let j=0;j<3;j++){
        const y=99+j*40;
        spines(x+4,y,27);
        sleeve(x+8+Math.floor(random()*29),y-32,31,j+(x>10?2:0));
        rect(x+2,y,71,4,'#543328');rect(x+2,y,71,1,'#d8985c');
      }
    }
    panel(86,51,82,91);rect(90,55,74,83,'#e3ceb0');
    sleeve(95,61,64,5);
    for(let j=0;j<3;j++)rect(96,129+j*2,33-j*8,1,'#593e37');
    rect(0,186,256,49,'#321f17');rect(0,184,256,3,'#c69459');
    speaker(84,146,23,39);speaker(148,146,23,39);
    panel(108,160,39,25);
    rect(111,164,32,5,'#cd9d64');
    for(let j=0;j<5;j++)oval(114+j*6.4,175,2.2,2.2,'#d9c6a6');
    soft(125,63,87,'#ffc88f7a');
    return;
  }
  const y=counter;
  // A turntable and the pick-up arm immediately behind the glass.
  const x=127;
  speaker(10,y-82,47,82);speaker(199,y-82,47,82);
  plant(31,y-83,.64);
  sleeve(162,y-73,52,1);
  rect(65,y-25,123,22,'#4e2c1f');rect(64,y-24,125,3,'#bc7c49');
  rect(66,y-18,121,2,'#321b1a');
  for(const mid of [76,173])rect(mid-7,y-4,14,4,'#0f1213');
  oval(x-11,y-24,43,8,'#92938e');oval(x-11,y-27,43,8,'#10151b');
  oval(x-11,y-27,16,3,'#e59f5a');rect(x-12,y-32,2,5,'#e9d4ad');
  oval(174,y-31,8,4,'#0b1923');rect(170,y-39,9,9,'#9e8968');
  c.save();c.translate(175,y-38);c.rotate(-.265);
  rect(-34,-1,35,2.4,'#e1dfd3');rect(-35,-1.4,7,4.6,'#bc432f');c.restore();
  oval(76,y-12,2,1.5,'#ffe69c');
  rect(85,y-12,18,1.4,'#e4c19c');
}

export function caseLighting(c) {
  // Recess the corners, ceiling and kickboard of every trade.
  const edge=c.createRadialGradient(124,103,50,128,116,168);
  edge.addColorStop(0,'#18132000');
  edge.addColorStop(.62,'#170c1133');
  edge.addColorStop(1,'#0e0b13d2');
  c.fillStyle=edge;c.fillRect(0,0,256,256);
  for(const x of [4,247]){
    c.fillStyle='#0d0d14a4';c.fillRect(x,0,6,246);
    c.fillStyle='#eed5a54f';c.fillRect(x,0,1.2,244);
  }
}
