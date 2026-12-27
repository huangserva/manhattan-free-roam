import * as T from 'three';
import {themes} from './journal.js';
import {L} from '../lang.js';

// Engraved, one-colour marks. Draw the same plate on the toast, in the
// guide and in the optional, locally made field card.
const plates={
  arch:'M-39 14H39 M-25 19V-14H-17V19M17 19V-14H25V19 M-39 5Q-28 -3 -25 -14M-17 -14Q0 15 17 -14M25 -14Q28 -3 39 5 M-11 -6V13M-5 1V13M5 1V13M11 -6V13 M-29 25q6 -5 13 0t14 0t14 0t14 0',
  stage:'M-30 19V-20H30V19M-25 23H25M-20 27H20 M-30 -18Q-14 0 0 -18Q14 0 30 -18 M-19 -7Q-18 2 -28 9L-19 18H-27 M19 -7Q18 2 28 9L19 18H27 M0 -5l2 6 7 1 -5 4 1 7 -5 -3 -5 3 1 -7 -5 -4 7 -1Z',
  art:'M-19 -20L8 -30L30 -1L7 24L-18 19L-27 4ZM-19 -20L-4 -4L30 -1M-4 -4L7 24M-27 4L-4 -4L8 -30M-18 19L-4 -4M-14 28H16',
  garden:'M-26 20H25M0 20V-18 M-2 13L-18 -2M0 9L15 -6M-8 11Q-38 9 -22 -10Q-25 -21 -11 -21Q-2 -39 10 -23Q26 -23 22 -8Q36 6 6 11 M-22 26H15M-14 31H9',
  hall:'M-32 -11L0 -27L32 -11H-32ZM-24 -5H24 M-27 19H27M-23 -4V19 M-16 -4V19M-4 -4V19 M4 -4V19M16 -4V19 M23 -4V19M-30 24H30M-17 29H17 M-8 -15L0 -20L8 -15',
  time:'M0 -25A25 25 0 1 1 -.1 -25 M0 -24V-19 M0 19V24M-24 0H-19 M24 0H19 M-11 -11L0 0L14 -13M-20 25H20M-12 30H12'
};
export function drawInk(c,x,y,r,s,paper='#fff6dc',color=themes[s.kind][2]){
  c.save();c.translate(x,y);c.scale(r/50,r/50);c.rotate(-.13);
  c.fillStyle=paper;c.strokeStyle=color;c.lineWidth=3;c.lineCap='round';c.lineJoin='round';
  const circle=(r,fill=false)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);if(fill)c.fill();c.stroke();};
  circle(48,true);
  c.lineWidth=1.5;circle(43);
  c.fillStyle=color;
  for(let i=0;i<24;i++){c.rotate(Math.PI/12);c.fillRect(-.9,38,1.8,3.5);}
  c.lineWidth=3.3;c.stroke(new Path2D(plates[s.kind]));
  c.restore();
}
export function inkBadge(canvas,s) {
  canvas.width=canvas.height=132;
  drawInk(canvas.getContext('2d'),66,66,65,s);
}
export function inkCaption(s){
  return [L(...themes[s.kind]),s.year||'',s.author].filter(Boolean).join('  ·  ');
}

// A personal souvenir. Pure canvas drawing; no uploads or remote fonts.
export function fieldCard(book,s,shore){
  const paper='#fff6df',sea='#113f48',accent='#e4ae54',dark='#16424a';
  const tile=document.createElement('canvas');
  tile.width=1280;tile.height=804;
  const c=tile.getContext('2d');
  c.fillStyle=sea;c.fillRect(0,0,1280,804);
  const line=(x,y,r,s)=>{c.beginPath();c.moveTo(x,y);c.lineTo(r,s);c.stroke();};
  c.strokeStyle='#21545c';c.lineWidth=1;
  for(let i=0;i<28;i++)line(i*36-200,0,i*36-550,804);
  for(let i=0;i<28;i++)line(0,i*36-260,680,i*36+36);
  const a=.42,ca=Math.cos(a),sa=Math.sin(a);
  const project=(x,z)=>[288+(ca*(x-1130)+sa*(z+3500))*.029,393+(ca*(z+3500)-sa*(x-1130))*.029];
  c.beginPath();
  for(let i=0;i<shore.length;i+=2)c.lineTo(...project(shore[i],shore[i+1]));
  c.closePath();c.fillStyle='#87bba8';c.fill();
  c.strokeStyle='#b5deca';c.lineWidth=2;c.stroke();
  for(const pt of book.prints)if(book.ink.has(pt.id)){
    c.fillStyle=sea;c.beginPath();c.arc(...project(pt.x,pt.z),3,0,2*Math.PI);c.fill();
  }
  const [X,Y]=project(s.x,s.z);
  c.beginPath();c.arc(X,Y,10,0,Math.PI*2);c.lineWidth=5;c.strokeStyle=sea;c.stroke();c.fillStyle=accent;c.fill();
  const text=(t,x,y,size,weight,col,w=700)=>{
    c.font=weight+' '+size+'px system-ui,sans-serif';c.fillStyle=col;c.fillText(t,x,y,w);
  };
  text('M    /    MANHATTAN',48,72,28,700,paper);
  text('© OpenStreetMap contributors',48,755,18,500,paper);
  c.fillStyle=paper;c.fillRect(524,0,756,804);
  c.fillStyle=sea;
  for(let y=0;y<=804;y+=29){c.beginPath();c.arc(524,y,7,0,Math.PI*2);c.fill();}
  drawInk(c,1122,150,92,s);
  const district=s.district;
  text('NYC    /    FIELD NOTES',588,95,22,750,dark);
  text('Nº  '+String(s.index+1).padStart(3,'0'),584,189,64,720,dark);
  text(inkCaption(s),588,253,24,580,themes[s.kind][2],620);
  c.strokeStyle='#d4c39d';c.lineWidth=2;line(588,283,1207,283);
  const words=s.n.split(' ');let first='',last='';
  c.font='700 44px system-ui';
  for(const w of words){
    if(last||c.measureText(first+' '+w).width>613&&first)last+=(last?' ':'')+w;
    else first+=(first?' ':'')+w;
  }
  text(first,586,359,44,700,dark,616);if(last)text(last,586,415,44,700,dark,616);
  text([s.street,district.n].filter(Boolean).join('   /   '),588,485,29,530,dark,613);
  line(588,525,1207,525);
  const stats=[book.total<1000?[Math.round(book.total),'M']:[(book.total/1000).toFixed(1),'KM'],[book.printed.size+' / '+book.districts.length,'DISTRICTS'],[book.ink.size,'PRINTS']];
  stats.forEach(([v,t],i)=>{text(v,588+i*215,610,44,650,dark,194);text(t,588+i*215,651,21,720,dark);});
  text('MANHATTAN FREE ROAM    •    CYCLE JOURNAL',588,750,21,700,dark,614);
  const aLink=document.createElement('a');
  aLink.download='Manhattan-'+s.id+'.png';aLink.href=tile.toDataURL('image/png');aLink.click();
}

// Paint only the nearest uncollected field mark, and only for cyclists.
// A fixed-size texture is allocated lazily the first time a mark is near.
export function streetInk(scene,journal,owned){
  let sheet,c,mark,last;
  const paper='#7955ad',light='#fff9ec';
  function prepare(){
    sheet=document.createElement('canvas');sheet.width=sheet.height=256;c=sheet.getContext('2d');
    const map=new T.CanvasTexture(sheet);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    mark=new T.Mesh(new T.PlaneGeometry(2.92,2.92),material);
    mark.name='City field note';mark.rotation.order='YXZ';mark.rotation.x=-Math.PI/2;
    scene.add(mark);
  }
  function paint(s){
    c.clearRect(0,0,256,256);
    c.beginPath();c.arc(128,128,123,0,2*Math.PI);c.lineWidth=5;
    c.strokeStyle=light;c.stroke();
    drawInk(c,128,128,109,s,paper,light);
    mark.material.map.needsUpdate=true;
    mark.position.set(s.x,.114,s.z);
  }
  return function(p,active){
    if(mark)mark.visible=false;
    if(!active||p.y>3.2)return;
    let near=null,d=88;
    journal.grid.around(p.x,p.z,d,s=>{
      if(owned.has(s.id))return;
      const gap=Math.hypot(p.x-s.x,p.z-s.z);
      if(gap<d){near=s;d=gap;}
    });
    if(!near)return;
    if(!mark)prepare();
    if(last!==near){last=near;paint(near);}
    mark.rotation.y=Math.atan2(p.x-near.x,p.z-near.z);
    mark.material.opacity=.92*Math.min(1,(88-d)/29);
    mark.visible=true;
  };
}
