import {CanvasTexture,DoubleSide,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {frame} from '../midtown/batch.js';

const ink='#132f40',brick='#b33924',cream='#ffe8b6',gold='#db9841';
export function drawSeats(print,serial){
  // Two consecutive balcony seats for the usher and the full-size print.
  print.width=1776;print.height=1124;
  const c=print.getContext('2d');
  const dot=(x,y,r,col)=>{
    c.beginPath();c.fillStyle=col;c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  function words(text,x,y,h,col,w,font='Georgia',thick=800){
    c.font=thick+' '+h+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;
    c.fillText(text,x,y,w);
  }
  for(let n=0;n<2;n++){
    c.save();c.translate(18,22+n*556);
    c.beginPath();c.roundRect(0,0,1740,520,21);
    c.clip();
    const bg=c.createLinearGradient(0,0,1600,480);
    bg.addColorStop(0,'#ffefc7');bg.addColorStop(.54,'#f7d89f');bg.addColorStop(1,'#fff5d9');
    c.fillStyle=bg;c.fillRect(0,0,1740,520);
    const shade=n?ink:brick,contrast=n?brick:ink;
    c.fillStyle=shade;c.fillRect(24,24,1692,472);
    c.fillStyle=bg;c.fillRect(34,34,1328,452);
    c.save();
    c.beginPath();c.rect(47,47,398,426);c.clip();
    c.fillStyle=contrast;c.fillRect(47,47,398,426);
    dot(246,234,158,gold);dot(246,234,144,cream);
    for(let j=0;j<15;j++){
      const y=(j===1||j===13?212:j===0||j===14?152:342+14*Math.cos(4*j));
      c.fillStyle=ink;c.fillRect(42+j*28,y,28,490-y);
      for(let k=0;k<3;k++){
        c.fillStyle=cream;c.fillRect(48+j*28,y+10+k*23,5,9);c.fillRect(58+j*28,y+14+k*23,4,9);
      }
    }
    c.lineWidth=13;c.strokeStyle=ink;c.lineCap='round';
    if(!n){
      for(const j of [215,245,275]){
        c.beginPath();c.moveTo(j,178);c.bezierCurveTo(j+28,151,j-22,140,j,118);c.stroke();
      }
      dot(312,246,35,brick);dot(312,246,19,cream);
      c.fillStyle=brick;c.beginPath();c.moveTo(165,202);c.lineTo(320,202);
      c.bezierCurveTo(320,343,165,343,165,202);c.fill();
      words('42',243,251,66,cream,97);
      c.fillRect(149,314,194,10);
    }else{
      for(const a of [166,327]){
        dot(a,303,73,ink);dot(a,303,61,cream);dot(a,303,9,brick);
      }
      c.strokeStyle=brick;c.lineJoin='round';
      c.beginPath();c.moveTo(166,303);c.lineTo(207,211);c.lineTo(303,211);c.lineTo(232,303);
      c.lineTo(166,303);c.moveTo(232,303);c.lineTo(195,177);c.moveTo(327,303);
      c.lineTo(291,162);c.lineTo(320,161);c.stroke();
      c.strokeStyle=ink;c.beginPath();c.moveTo(180,179);c.lineTo(212,179);c.stroke();
    }
    words('N E W   Y O R K',246,425,32,cream,320,'Helvetica');c.restore();
    words('E L M   T H E A T R E',899,119,57,shade,790);
    c.fillStyle=shade;c.fillRect(512,174,776,3);
    c.fillRect(512,346,776,3);
    words('THE LAST CUP',900,274,132,ink,832);
    words('W   4 2 N D   S T    /    8   P M',900,413,39,shade,747,'Helvetica');
    words('BALCONY',1548,114,49,cream,268,'Helvetica');
    words('B'+(7+n),1548,253,149,cream,226);
    words('ADMIT  ONE',1548,375,34,cream,246,'Helvetica');
    words('№ 42-'+String(serial).padStart(4,'0'),1548,438,32,cream,250,'monospace');
    c.globalCompositeOperation='destination-out';
    for(const x of [0,1740]){
      for(let i=0;i<9;i++)dot(x,44+i*54,17,ink);
    }
    for(let y=0;y<=520;y+=20)dot(1370,y,4.4,ink);
    dot(1370,0,24,ink);dot(1370,520,24,ink);
    c.restore();
  }
}

// Printed from the same art as the collectible. Keep the large export in
// system memory only while printing. These two props share a small atlas.
export function fan(root){
  const plane=frame(root,0,0,0);
  const half=document.createElement('canvas');
  half.width=768;half.height=486;
  const high=document.createElement('canvas');
  const map=new CanvasTexture(half);
  map.colorSpace=SRGBColorSpace;
  const material=new MeshBasicMaterial({map,side:DoubleSide,alphaTest:.5,toneMapped:false});
  for(const i of [0,1]){
    const geo=new PlaneGeometry(.195,.058,5,1),{position,uv}=geo.attributes;
    for(let j=0;j<position.count;j++){
      const u=uv.getX(j),v=uv.getY(j);
      uv.setXY(j,(18+1740*u)/1776,1-(22+i*556+520*(1-v))/1124);
      position.setZ(j,-.012*u*(1-u));
    }
    geo.computeVertexNormals();
    const card=new Mesh(geo,material);
    card.name=i?'Balcony B8':'Balcony B7';
    card.position.set(.049,.007-.029*i,.069+i*.0021);
    card.rotation.z=.202-i*.344;
    plane.add(card);
  }
  let last=0;
  plane.name='Tickets from Dani';
  plane.visible=false;
  return (hand,reach,serial)=>{
    plane.visible=reach>.05;
    if(!plane.visible)return;
    if(last!==serial){
      last=serial;
      drawSeats(high,last);
      const c=half.getContext('2d');
      c.clearRect(0,0,half.width,half.height);
      c.drawImage(high,0,0,half.width,half.height);
      high.width=high.height=1;map.needsUpdate=true;
    }
    plane.position.copy(hand);
    plane.rotation.set(-.214,.41,.105+.315*(1-reach),'YXZ');
  };
}
