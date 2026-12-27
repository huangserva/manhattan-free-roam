import {L} from '../lang.js';

const label=s=>L(s.zh,s.n);
const paper='#f9f5e9',accent='#ffcf78';
const read=async uri=>{
  if(!uri)throw new Error('Photo missing');
  const img=new Image();
  img.src=uri;
  await img.decode();
  return img;
};

function engraving(c,run){
  c.fillStyle=run.ink;c.fillRect(0,0,520,358);
  c.strokeStyle=paper;c.lineWidth=2.4;c.lineJoin='round';
  const path=(...p)=>{
    c.beginPath();
    for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    c.stroke();
  };
  const disc=(x,y,r,fill=false)=>{
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);
    if(fill)c.fill();else c.stroke();
  };
  c.fillStyle=accent;
  c.font='bold 23px monospace';
  c.fillText('NYC    /    '+run.no+'         FIVE FACES',28,41);
  c.fillStyle=paper;c.font='bold 50px Georgia,serif';c.fillText(label(run),25,110,470);
  // A line engraving of a stoop, a roof tank and a parked bicycle.
  c.save();c.beginPath();c.rect(0,131,520,227);c.clip();
  path(0,320,520,320);
  path(-2,169,139,169,139,197,300,197,300,321);
  path(-2,180,139,180,139,320);path(139,206,300,206);
  path(217,197,217,184,254,184,254,197);
  path(206,158,236,140,266,158,206,158,212,158,212,184,260,184,260,158);
  for(let i=0;i<6;i++)path(216+i*8,159,216+i*8,184);
  for(const x of [15,57,100,160,208,256]){
    const y=x>140?218:194;
    c.strokeRect(x,y,22,34);path(x,y+14,x+22,y+14);
    path(x-4,y+34,x+26,y+34);
    if((x+Number(run.no))%3===0){c.fillStyle=accent;c.fillRect(x+4,y+18,14,12);}
    if(x!==57){
      c.strokeRect(x,273,22,34);path(x,286,x+22,286);path(x-4,307,x+26,307);
    }
  }
  c.beginPath();c.arc(68,260,16,Math.PI,2*Math.PI);c.stroke();
  c.strokeRect(52,260,32,44);
  for(let i=0;i<4;i++)path(49-3*i,305+4*i,87+3*i,305+4*i);
  c.lineWidth=4;
  disc(357,291,29);disc(464,291,29);
  path(357,291,387,246,407,291,357,291,387,246,449,242,407,291);
  path(464,291,441,223,462,219);path(372,232,395,232);path(381,232,388,247);
  c.strokeStyle=accent;disc(407,291,6);path(407,291,414,304,422,304);
  c.restore();
}

// Draw on demand. The album stores only the five original photos, so a new
// print can include a retake without consuming another localStorage slot.
export async function souvenir(run,list,album){
  const sites=run.keys.map(k=>list.find(s=>s.key===k));
  const shots=await Promise.all(sites.map(s=>read(album.saved(s.id))));
  const page=document.createElement('canvas');
  page.width=1728;page.height=1152;
  const c=page.getContext('2d',{alpha:false});
  c.imageSmoothingQuality='high';
  c.fillStyle=paper;c.fillRect(0,0,page.width,page.height);
  c.fillStyle=run.ink;
  c.font='bold 96px Georgia,serif';c.fillText('Manhattan',58,122,568);
  c.font='italic 43px Georgia,serif';c.fillText('By bicycle',656,121);
  c.textAlign='right';
  c.font='bold 27px monospace';c.fillText(L('街坊相册    /    第 '+run.no+' 辑','NEIGHBOURS    /    VOL. '+run.no),1664,84);
  c.font='24px monospace';c.fillText('NEW YORK     /     FIVE STOPS',1664,124);
  c.fillRect(64,156,1600,4);c.textAlign='left';
  for(let i=0;i<6;i++){
    const x=64+(i%3)*540,y=187+(i>2?439:0);
    if(!i){
      c.save();c.translate(x,y);engraving(c,run);c.restore();
      c.fillStyle=run.ink;c.font='bold 23px monospace';c.fillText('01 — 05   /   '+run.n.toUpperCase(),x,y+394,518);
      continue;
    }
    c.drawImage(shots[i-1],x,y,520,358);
    c.fillStyle=run.ink;c.font='bold 23px monospace';c.fillText('0'+i,x,y+394);
    c.font='bold 26px Georgia,serif';c.fillText(label(sites[i-1]),x+51,y+395,463);
  }
  c.fillRect(64,1057,1600,2);
  c.font='bold 22px monospace';c.fillText('MANHATTAN FREE ROAM     /     STREET PORTRAITS',64,1109);
  c.textAlign='right';c.font='italic 25px Georgia,serif';
  c.fillText(L('骑行中取景   ·   街坊留影','Five faces along the ride'),1664,1109);
  return page.toDataURL('image/jpeg',.943);
}
