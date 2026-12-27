// The alternate record-store wall lives with the listening room. Its
// unused cell 42 fits two 128 x 168 walls and a 256 x 80 counter cutout.
export function teaStock(c){
  const gold='#efbd6d',bone='#faebc2',mahogany='#4e2217',shade='#2e1510';
  const r=(x,y,w,h,colour)=>{c.fillStyle=colour;c.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,colour)=>{
    c.fillStyle=colour;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
  };
  const stroke=(width,colour,...points)=>{
    c.strokeStyle=colour;c.lineWidth=width;c.beginPath();
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.stroke();
  };
  const label=(x,y,font,colour,name)=>{
    c.fillStyle=colour;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(name,x,y);
  };
  const colours=['#95352a','#c38b38','#33605a','#5c392b','#2b474d'];
  function tin(x,y,i,height){
    const darker=colours[i%5];
    r(x-8,y-height,16,height,darker);
    oval(x,y,8,2,darker);oval(x,y-height,8,2,bone);
    r(x-8,y-height,16,3,gold);
    r(x-3.5,y-height+4,7,height-7,'#f3d191');
    r(x-8,y-height+2,2,height-2,'#ffcf6a63');r(x+5,y-height,3,height,'#29081955');
    for(let j=0;j<height-10;j+=3)r(x-2,y-height+6+j,4,.88,darker);
  }
  function cup(x,y,s){
    oval(x,y,11*s,2*s,shade);
    oval(x,y-6*s,9*s,7*s,'#d8bda2');
    r(x-9*s,y-9*s,18*s,4*s,bone);
    oval(x,y-9*s,9*s,2*s,'#fef3d1');
    oval(x,y-9*s,7*s,1.1*s,'#87512c');
    r(x-8*s,y-5*s,16*s,s,'#174757');
  }
  c.save();
  c.beginPath();c.rect(0,0,256,256);c.clip();
  r(0,0,256,170,shade);
  for(let x=4;x<256;x+=7)r(x,5,3,160,mahogany);
  r(5,27,117,115,'#231e1a');
  for(let j=0;j<3;j++){
    const b=68+34*j;
    for(let x=17,i=0;x<120;x+=19,i++){
      if(j!==1)tin(x,b-1,i+j,17+((j+7)*i)%12);
      else for(let n=0;n<2;n++)for(let k=0;k<1+((i+n)%3);k++)cup(x-4+n*9,b-1-4*k,.44);
    }
    r(3,b,122,5,'#865534');r(3,b,122,1.2,gold);
  }
  for(let j=0;j<5;j++){
    r(6+23*j,143,20,14,'#934930');
    oval(15+23*j,149,2,1.7,gold);
  }
  r(141,20,102,128,'#955134');r(144,23,96,122,'#103e39');
  for(const x of [149,234])r(x,28,1,111,gold);
  for(const y of [28,139])r(149,y,86,1,gold);
  label(192,44,'bold 15px Georgia,serif',gold,'茗 茶');
  r(157,55,70,.8,gold);
  for(const [j,title] of ['龍井  Longjing','烏龍  Oolong','茉莉  Jasmine','普洱  Pu’er'].entries())
    label(192,70+j*17,'bold 9px Georgia,serif',bone,title);
  for(const x of [0,128]){
    const light=c.createRadialGradient(x+61,29,5,x+61,69,99);
    light.addColorStop(0,'#ffd7a35a');light.addColorStop(1,'#481b1859');
    r(x,0,128,170,light);
  }
  // A clay pot, brass tray and cups float on a separate depth plane.
  c.save();
  c.translate(59,132);
  c.scale(.53,.43);
  for(let i=0;i<3;i++)tin(29+i*19,230,i+2,37-i*6);
  r(29,228,193,8,'#874d2a');r(31,228,189,2,gold);
  cup(165,226,1.44);cup(196,226,1.41);
  stroke(6,'#8f321d',123,199,135,195,143,194,148,207,142,214,130,216);
  stroke(8,'#a64221',109,211,93,207,83,192,76,192);
  oval(113,209,24,17,'#9c3e24');
  oval(117,206,17,12,'#af4a29');oval(113,199,18,4,'#742710');
  oval(113,197,17,4,'#d06837');oval(113,192,4,4,'#a84727');
  oval(103,206,3,4,'#e88955');
  c.restore();
  for(const x of [32,56,203,226]){
    tin(x,232,x%5,26-(x%6));
  }
  r(0,231,256,25,mahogany);r(0,231,256,2,gold);
  for(let x=0;x<256;x+=15)r(x,235,2,20,shade);
  c.restore();
}

// A silk shade hung from the right-hand pier. The cloth-covered
// shops have a separate wall rail, so don't mount a second fitting there.
export function teaLight(B,width,top,depth,seed){
  if(width<4.12||depth<1.34)return false;
  const {g}=B,x=width*.5-.517,z=.494,y=top-.326;
  const low=y-.413;
  if(!B.clear(x,z,.292,low,top+.07)||!B.clear(x,.18,.187,low,top+.07))return false;
  const brass=0xc99148,iron=0x402821,radius=seed&1?.222:.196;
  const start=g.count;
  g.box(x,top-.018,.158,.136,.166,.092,iron,1,true);
  g.box(x,top+.016,z+.037,.045,.052,z-.09,iron,0,true);
  g.box(x,top-.062,z+.009,.018,.15,.018,brass,1,true);
  g.lathe(x,z,8,[[y-.22,0,iron],[y-.22,.069,iron]]);
  const base=g.count;
  g.lathe(x,z,12,[[-.22,.069,brass],[-.185,.125,0xc84329],[-.094,radius,0xd35732],
    [.103,radius,0xc94227],[.195,.125,brass],[.211,.067,iron],[.211,0,0]].map(([v,r,c])=>[y+v,r,c]));
  // The centre three faces of each segment use the silk lighting.
  for(let i=base;i<g.count;i+=24)for(let j=i+4;j<i+16;j++)g.attrib[3*j+2]=243;
  g.box(x,y-.238,z+.041,.078,.054,.082,brass,1,true);
  for(let i=-1;i<=1;i++)g.box(x+i*.02,y-.33,z+.01,.016,.161,.017,i===0?brass:0xae301e,1,true);
  g.sconce(start,x,y,z);
  B.solid('tea lantern',x,low,.36,.47,top+.082-low,.72);
  return true;
}
