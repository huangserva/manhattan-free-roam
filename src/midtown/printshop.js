import * as T from 'three';
import {GLINT} from './winter-light.js';

// Working artwork made for the individual tenants. The lettering on the
// glass stays on the pane as it moves; opaque panels hide the wall behind.
const cream='#ffeac0',gold='#d7a55c',blue='#102430',ruby='#811a22',ink='#161c26';
function text(c,s,x,y,size,font='Georgia',colour=cream,spacing=0,maxW=1000){
  c.save();
  c.fillStyle=colour;c.textAlign='center';c.textBaseline='middle';
  c.font=size+'px '+font;
  const lengths=Array.from(s,ch=>c.measureText(ch).width),w=lengths.reduce((a,b)=>a+b,0)+spacing*(s.length-1);
  c.translate(x,y);c.scale(Math.min(1,maxW/w),1);
  let t=-w/2;
  Array.from(s,(ch,i)=>{c.fillText(ch,t+lengths[i]/2,0);t+=lengths[i]+spacing;});
  c.restore();
}
function star(c,x,y,r,colour){
  c.beginPath();c.fillStyle=colour;
  for(let i=0;i<16;i++){
    const a=Math.PI*i/8,d=i%2?.17:i%4?.47:1;
    c.lineTo(x+Math.cos(a)*r*d,y+Math.sin(a)*r*d);
  }
  c.closePath();c.fill();
}
function border(c,x,y,w,h,line=3,colour=gold){
  c.strokeStyle=colour;c.lineWidth=line;c.strokeRect(x,y,w,h);
}
function city(c,w,h,style=0,roxy=false){
  c.save();
  c.fillStyle=style?'#3d1c29':blue;c.fillRect(0,0,w,h);
  const grad=c.createLinearGradient(0,h*.13,0,h*.79);
  grad.addColorStop(0,style?'#49111e':'#152a41');grad.addColorStop(.53,style?'#d45c3d':'#2b7168');grad.addColorStop(1,'#f6b668');
  c.fillStyle=grad;c.fillRect(14,14,w-28,h-28);
  const x=style?w*.35:w*.64,y=h*.414;
  c.fillStyle=cream;c.beginPath();c.arc(x,y,w*.184,0,Math.PI*2);c.fill();
  for(let i=0;i<46;i++)star(c,22+(i*251)%(w-44),h*.248+(i*71)%(h*.32),3+(i*17)%8,cream);
  for(let k=0;k<3;k++){
    for(let i=0;i<11;i++){
      const dx=w*(i-.3)/10,top=h*(.49+.088*k+(i*17%9)*.015);
      c.fillStyle=k===0?'#cc7945':k===1?'#583241':ink;
      c.fillRect(dx,top,w*.115,h-top);
      c.fillRect(dx+w*.023,top-20,w*.069,22);
      if(i%4===1)c.fillRect(dx+w*.05,top-66,4,70);
      c.fillStyle='#ffd086';
      for(let j=0;j<11;j++)if((j*3+i+k)%5>2)c.fillRect(dx+10+j%3*12,top+16*Math.floor(j/3)+6,6,8);
    }
  }
  c.fillStyle=ink;c.fillRect(0,h*.825,w,h*.175);
  text(c,style?'DECEMBER':'SNOWFALL',w*.5,h*.113,64,'Georgia',cream,6,w*.826);
  text(c,style?'THE FINAL SHOW':'A WINTER BALLET',w*.5,h*.19,20,'Arial',cream,7,w*.794);
  text(c,style?'24   •   25':roxy?'THE ROXY':'MERCURY',w*.5,h*.875,32,'Georgia',cream,8,w*.75);
  text(c,style?(roxy?'AT THE ROXY':'AT THE MERCURY'):'CURTAIN   AT   EIGHT',w*.5,h*.936,15,'Arial',gold,4,w*.73);
  border(c,12,12,w-24,h-24);border(c,19,19,w-38,h-38,1);c.restore();
}
// The framed plan in Pine & Co. is printed once from this game's OSM data.
function postalChart(c,city){
  const w=c.canvas.width,h=c.canvas.height;
  const map=(e,n)=>[w*.5+(e+36)*3.27,h*.52-(n-18)*3.27];
  const pin=(x,z)=>map((x-465)*.8746+(z+239.5)*.4848,(x-465)*.4848-(z+239.5)*.8746);
  c.fillStyle='#0d2a30';c.fillRect(0,0,w,h);
  border(c,13,13,w-26,h-26,4);border(c,21,21,w-42,h-42,2);
  c.save();
  c.beginPath();c.rect(30,135,w-60,h-211);c.clip();
  c.fillStyle='#143943';c.fillRect(30,135,w-60,h-211);
  const shape=({p},build)=>{
    if(p.length<4)return;
    const x=p[0]-465,z=p[1]+239.5;
    if(x*x+z*z>360*360)return;
    c.beginPath();
    c.moveTo(...pin(p[0],p[1]));
    for(let i=2;i<p.length;i+=2)c.lineTo(...pin(p[i],p[i+1]));
    if(build){c.closePath();c.fill();}
    c.stroke();
  };
  c.fillStyle='#255562';c.strokeStyle='#6b928e';c.lineWidth=2;
  for(const lot of city.buildings)shape(lot,true);
  c.lineJoin='round';
  for(const road of city.roads){
    c.lineWidth=road.k===0?road.w*1.46:2.25;
    c.strokeStyle=road.k===0?'#476269':'#3a6870';shape(road,false);
  }
  c.strokeStyle='#94a493';c.lineWidth=1.7;
  for(const road of city.roads)if(road.k===0)shape(road,false);
  const path=[[-144,47.2], [88.67,47.2], [88.67,11]];
  for(const [size,color] of [[16,'#462825'],[9,'#f59455'],[2.4,cream]]){
    c.beginPath();for(const v of path)c.lineTo(...map(...v));
    c.strokeStyle=color;c.lineWidth=size;c.stroke();
  }
  const badge=(xx,yy,label,sz,italic=false)=>{
    c.fillStyle='#0e3036';c.fillRect(xx-sz*.5,yy-19,sz,38);
    text(c,label,xx,yy,italic?24:21,italic?'Georgia':'Arial',italic?'#efca84':cream,2,sz-19);
  };
  for(const [i,[e,n,name,sz]] of [[-140.214,47.2,'HART & HILL',185],[-107.539,47.2,'MILO',100],[-48.27,47.2,'PINE & CO.',168],[88.67,11,'POST',115]].entries()){
    const [x,y]=map(e,n), dx=[-56,36,0,0][i],dy=i===3?75:-84;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.strokeStyle=gold;c.lineWidth=3;c.stroke();
    c.beginPath();c.arc(x,y,23,0,Math.PI*2);c.fillStyle='#8a2925';c.fill();c.strokeStyle=cream;c.stroke();
    if(i<3)text(c,String(i+1),x,y+2,30,'Georgia',cream);
    else star(c,x,y,19,cream);
    badge(x+dx,y+dy,name,sz);
  }
  badge(...map(0,-1),'ROCKEFELLER PLAZA',355,true);
  badge(...map(20,47.2),'WEST  50TH  ST',250,true);
  badge(...map(-46,-42),'WEST  49TH  ST',250,true);
  const [x,y]=map(-169,-24);
  c.beginPath();c.arc(x,y,49,0,Math.PI*2);c.fillStyle='#102b32';c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  c.save();c.translate(x,y);c.rotate(-.506);
  star(c,0,0,42,gold);star(c,0,0,24,cream);text(c,'N',0,-61,19,'Georgia',cream);
  c.restore();c.restore();
  border(c,29,134,w-58,h-209,2);
  text(c,'MANHATTAN',w*.5,84,78,'Georgia',cream,11,w*.51);
  text(c,'PINE   &   CO.',183,83,24,'Georgia',gold,4,238);
  text(c,'EDITION   24',w-184,83,24,'Georgia',gold,4,238);
  for(const x of [309,w-309])star(c,x,81,20,gold);
  text(c,'THE   CHRISTMAS   POST      /      WEST   50TH   STREET',w*.5,h-48,21,'Arial',cream,4,w*.77);
}
// One small repeatable print per trade. The projected full-width graphic is
// about 340 pixels wide from the door, with no image or network dependency.
function frieze(c,id,w,h){
  const day=id==='alpine',rail=id==='railmap',sky=id==='skyline';
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,day?'#1b4252':rail?'#512737':sky?'#162642':'#0e3736');
  grad.addColorStop(1,day?'#95a8ae':rail?'#b06431':sky?'#41748b':'#1f5854');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  if(id==='herbarium'){
    for(let i=0;i<17;i++){
      const x=w*(i+.55)/17,h0=h*.28+(i*37)%51;
      c.beginPath();c.moveTo(x-6,h-14);c.bezierCurveTo(x+24,h*.69,x-10,h*.65,x,h0);
      c.lineWidth=3;c.strokeStyle='#93a877';c.stroke();
      for(const d of [1,-1]){
        c.fillStyle=d===1?'#488d68':'#83a684';c.beginPath();
        c.ellipse(x+d*13,h*.77-d*14,21,5,-d*.63,0,Math.PI*2);c.fill();
      }
      for(let j=0;j<8;j++){
        const a=j*Math.PI*.25;
        c.fillStyle=['#ffcf70','#c64740','#efe3cc'][i%3];c.beginPath();
        c.ellipse(x+11*Math.cos(a),h0+11*Math.sin(a),13,i%3===1?9:5,a,0,Math.PI*2);c.fill();
      }
      c.beginPath();c.fillStyle='#b7792c';c.arc(x,h0,6,0,Math.PI*2);c.fill();
    }
  }else{
    for(let i=0;i<47;i++)star(c,16+(i*173)%(w-32),11+(i*31)%74,2+i%5,cream);
    c.fillStyle=cream;c.beginPath();c.arc(w*.73,h*.385,43,0,Math.PI*2);c.fill();
    if(day||rail){
      for(let j=0;j<11;j++){
        const x=j*.1*w,y=.125*h+(j*47)%72;
        c.beginPath();c.moveTo(x-207,h);c.lineTo(x,y);c.lineTo(x+126,h);
        c.fillStyle=j%2?'#385b69':'#2b464c';c.fill();
        c.beginPath();c.moveTo(x-51,y+(h-y)*.246);c.lineTo(x,y);c.lineTo(x+31,y+(h-y)*.246);
        c.lineTo(x-4,y+(h-y)*.146);c.lineTo(x-19,y+(h-y)*.219);
        c.fillStyle='#ceddd2';c.fill();
      }
    }else for(let j=0;j<36;j++){
      const x=w*j/36,y=h*.472+(j*19)%50-(j%7===4?52:0);
      c.fillStyle=j%2?'#1d2d42':'#362733';c.fillRect(x,y,34,h-y);c.fillRect(x+7,y-11,18,12);
      if(j%7===4)c.fillRect(x+14,y-34,3,38);
      c.fillStyle=gold;
      for(let k=0;k<16;k++)if((k+j)%5>1)c.fillRect(x+5+(k%3)*7,y+11+Math.floor(k/3)*9,3,5);
    }
    if(rail){
      for(let i=0;i<9;i++){
        const x=104+i*86,y=h*.633;
        c.fillStyle='#bf3b2f';c.fillRect(x,y,81,28);
        c.fillStyle=cream;c.fillRect(x,y,81,4);
        for(let j=0;j<5;j++)c.fillRect(x+6+j*15,y+8,10,9);
        for(const a of [13,69]){
          c.beginPath();c.fillStyle=ink;c.arc(x+a,y+28,8,0,Math.PI*2);c.fill();
        }
      }
      c.fillStyle=ink;c.fillRect(16,h*.828,w-32,9);
    }
  }
  border(c,6,6,w-12,h-12,3);border(c,12,12,w-24,h-24,1);
}
function design(c,id,w,h,kit){
  if(['skyline','herbarium','alpine','railmap'].includes(id))return frieze(c,id,w,h);
  if(id==='mail-tags'){
    for(let j=0;j<3;j++)for(let i=0;i<2;i++){
      const x=(i+.5)*w/2,y=(j+.5)*h/3;
      c.fillStyle='#efe1be';c.fillRect(x-33,y-16,66,30);
      border(c,x-33,y-16,66,30,2,'#995e32');
      text(c,(3-j)+(i?'B':'A'),x,y,23,'Georgia',ink,1,61);
    }
    return;
  }
  if(id==='subway'){
    // Painted lobby poster for the projectionist's reel.
    const grad=c.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#101e32');grad.addColorStop(.65,'#226270');grad.addColorStop(1,'#271c25');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    const cx=w*.5,cy=h*.48;
    for(const d of [-1,1])for(let i=0;i<5;i++){
      c.lineWidth=2;c.strokeStyle='#8db5ba';c.beginPath();c.moveTo(cx,cy);
      c.lineTo(cx+d*(w*.42-i*w*.069),h*.816);c.stroke();
    }
    const train=(dx,body,glow)=>{
      const x=cx+dx;
      c.fillStyle=body;c.beginPath();c.roundRect(x-w*.168,h*.305,w*.336,h*.377,15);c.fill();
      c.fillStyle=blue;c.fillRect(x-w*.147,h*.349,w*.294,h*.134);
      c.fillStyle=body;c.fillRect(x-5,h*.334,10,h*.173);
      for(let i=0;i<6;i++){
        c.fillStyle=ink;c.fillRect(x-w*.149,h*(.51+.014*i),w*.298,2);
      }
      for(const d of [-1,1]){
        c.fillStyle=glow;c.beginPath();c.arc(x+d*.105*w,h*.613,h*.029,0,Math.PI*2);c.fill();
      }
    };
    train(w*.026,'#943634','#e88371');train(-w*.026,'#638e93','#94feff');train(0,'#d3b493',cream);
    text(c,'NEW YORK',cx,.132*h,.119*h,'Georgia',cream,4,w*.752);
    text(c,'THE  LAST  TRAIN',cx,.861*h,.078*h,'Georgia',cream,5,w*.785);
    border(c,7,7,w-14,h-14,3);border(c,14,14,w-28,h-28,1);
    return;
  }
  if(id==='postal-plate')return postalChart(c,kit.city);
  if(id.startsWith('stamp-')){
    const idx=['stamp-1','stamp-4','stamp-10'].indexOf(id);
    const hue=['#71252c','#1d493d','#17425a'][idx];
    c.fillStyle='#f6e0b8';c.fillRect(0,0,w,h);
    for(const i of [9,17])border(c,i,i,w-i*2,h-i*2,i===9?4:2,hue);
    for(const i of [-1,1])star(c,w/2+i*w*.354,h*.182,16,hue);
    text(c,'W E S T   5 0 T H',w/2,h*.184,20,'Arial',hue,2,w*.513);
    text(c,['Hart & Hill','MILO','Pine & Co.'][idx],w/2,h*.421,63,'Georgia',hue,1,w*.811);
    c.fillStyle=hue;c.fillRect(.141*w,.591*h,w*.718,.24*h);
    text(c,'Q    /    S T A M P',w/2,h*.714,23,'Arial',cream,3,w*.569);
    return;
  }
  if(id==='plaza'){
    c.fillStyle='#122528';c.fillRect(0,0,w,h);
    for(const i of [5,13])border(c,i,i,w-i*2,h-i*2,i===5?4:2);
    text(c,'30   ROCKEFELLER   PLAZA',w*.5,h*.546,59,'Georgia',cream,9,w*.837);
    for(const x of [56,w-56])star(c,x,h*.5,21,gold);
    return;
  }
  if(id==='poster'||id==='holiday'||id==='roxy-poster'||id==='roxy-holiday')return city(c,w,h,Number(id.endsWith('holiday')),id.startsWith('roxy-'));
  if(id==='cinema'||id==='roxy'||id==='hotel'){
    const cinema=id!=='hotel',s=id==='roxy'?'ROXY':cinema?'MERCURY':'ASTER';
    c.fillStyle=cinema?ruby:blue;c.fillRect(0,0,w,h);
    for(const i of [7,19,24])border(c,i,i,w-i*2,h-i*2,i===19?4:2,i===19?cream:gold);
    star(c,w/2,75,37,gold);star(c,w/2,h-76,37,gold);
    for(let i=0;i<s.length;i++){
      let y=118+(h-236)*(i+.5)/s.length;
      const font=cinema?'Arial Black, Arial':'Georgia',size=cinema?121:146;
      text(c,s[i],w/2+5,y+5,size,font,'#2e1313',0,w*.65);
      c.shadowBlur=18;c.shadowColor=cinema?'#ff7232':'#f7b347';
      text(c,s[i],w/2,y,size,font,cream,0,w*.65);c.shadowBlur=0;
    }
    return;
  }
  if(id==='board'){
    c.fillStyle='#f9e7c2';c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){c.fillStyle='#baa787';c.fillRect(0,h*i/3,w,1);}
    text(c,'SNOWFALL      ★      THE  WINTER  BALLET',w/2,h*.39,43,'Arial Black, Arial',ink,6,w*.925);
    text(c,'DECEMBER   24         •         TONIGHT   AT   8',w/2,h*.787,25,'Arial',ruby,5,w*.85);return;
  }
  if(id==='lobby'){
    c.fillStyle=blue;c.fillRect(0,0,w,h);
    for(const d of [8,14])border(c,d,d,w-d*2,h-d*2,2);
    text(c,'A S T E R',w/2,h*.54,68,'Georgia',cream,12,w*.73);star(c,118,h*.5,20,gold);star(c,w-118,h*.5,20,gold);return;
  }
  if(id==='menu'){
    c.fillStyle='#14201f';c.fillRect(0,0,w,h);
    border(c,10,10,w-20,h-20,2);
    text(c,'Café',w/2,h*.21,88,'Georgia',cream,2,w*.85);
    text(c,'W I N T E R   M E N U',w/2,h*.357,17,'Arial',gold,2,w*.83);
    for(const [i,line] of ['Spiced cocoa','Café au lait','Pear tart','Brioche'].entries())
      text(c,line,w/2,h*(.48+i*.118),33,'Georgia',cream,0,w*.85);
    return;
  }
  if(id==='reading'||id==='railway'){
    const reading=id==='reading';
    text(c,reading?'H & H':'MILO',w/2,h*.33,81,'Georgia',cream,8,w*.81);
    text(c,reading?'RARE    BOOKS':'TOY    MAKERS',w/2,h*.61,27,'Georgia',cream,4,w*.83);
    text(c,reading?'EST.    1924':'SINCE    1936',w/2,h*.817,16,'Arial',cream,5,w*.8);
    for(const x of [51,w-51])star(c,x,h*.356,16,gold);return;
  }
  if(id==='open'){
    c.fillStyle='#23382f';c.fillRect(0,0,w,h);border(c,8,8,w-16,h-16,4);
    text(c,'OPEN',w/2,h*.528,75,'Georgia',cream,7,w*.83);return;
  }
  if(id==='ticket'){
    c.fillStyle=ruby;c.fillRect(0,0,w,h);
    border(c,6,6,w-12,h-12,3);text(c,'BOX   OFFICE',w/2,h*.53,52,'Arial',cream,3,w*.89);
  }
}
export function print(kit,parent,id,x,y,z,w,h,yaw=0,glow=0,shape=[512,256],transparent=false){
  const stock=kit.stock||=new Map();
  const key=id+'-'+glow;
  if(!stock.has(key)){
    const page=document.createElement('canvas');[page.width,page.height]=shape;
    design(page.getContext('2d'),id,page.width,page.height,kit);
    const ink=new T.CanvasTexture(page);ink.anisotropy=8;
    const mat=new T.ShaderMaterial({
      transparent,depthWrite:!transparent,
      uniforms:{map:{value:ink},light:{value:glow},night:kit.uniforms.night},
      vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D map;uniform float light,night;varying vec2 st;
        void main(){
          vec4 col=texture2D(map,st);
          if(col.a<.01)discard;
          float value=max(col.r,max(col.g,col.b));
          vec3 pigment=col.rgb*(.9+light*.16+.09*cos(st.x*3.14));
          pigment+=col.rgb*(light*smoothstep(.29,.78,value)-.168)*night;
          gl_FragColor=vec4(pigment,col.a);
        }`});
    stock.set(key,mat);
  }
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),stock.get(key));
  parent.add(sign);sign.position.set(x,y,z);sign.rotation.y=yaw;sign.name='Printed • '+id;
  if(transparent)sign.renderOrder=6;
  sign.layers.enable(GLINT);return sign;
}
