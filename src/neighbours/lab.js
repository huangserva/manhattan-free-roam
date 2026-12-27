import {CanvasTexture} from 'three';
import {edition} from './editions.js';

// One sheet shared by all the loaded photo labs. A change of the featured
// portrait stores only its identifier. Image pixels stay in the local album.
const hasBack=s=>s?.kind==='lens'||s?.kind==='wash';
const key='manhattan/darkroom/v1';
export function hangingOrder(site,album,riding=false){
  const run=edition(site,album);
  if(!run||!album.taken.has(site.id))return [];
  return [site.key,...run.keys.filter(k=>k!==site.key)].map(k=>{
    const id='local-'+k;
    const other=riding&&hasBack(site)&&k===site.key&&album.saved(id,true);
    return {id,no:run.keys.indexOf(k)+1,photo:other||album.saved(id)};
  });
}
export function nearestLab(shops,from){
  let found=null,best=Infinity;
  for(const s of shops){
    if(s.kind!=='photo'||!s.face||!s.enterable)continue;
    const d=(s.x-from.x)**2+(s.z-from.z)**2;
    if(d<best){found=s;best=d;}
  }
  return found;
}

// Stand beside the entrance so a visitor can see their own print and
// turn right into the shop. Fall back to the shop's usual arrival spot.
export function windowView(site,tall,free){
  const panel=site.along(-2.474,-.45);
  // Keep the automatic door shut while the player is viewing the prints.
  // Within 2.03 m of the door centre its brass return covers the subject.
  const spot=[tall?[-2.413,2.29]:[-2.346,1.285],[-2.65,1.83],[-2.22,1.176],[-2.27,2.47],[-1.5,3.18]]
    .map(([u,d])=>site.along(u,d)).find(free)||site.spawn;
  const x=panel.x-spot.x,z=spot.z-panel.z;
  return {...spot,yaw:Math.atan2(x,z),pitch:Math.atan2(-.218,Math.hypot(x,z))};
}

// The same coordinates are used by the front light box and the real
// paper clips on the rear two lines. Leave a gutter at every crop.
export const panels=[[0,0,736,510],...[0,1,2,3].map(i=>[736,i*128,185,128])];
export const strip=[928,0,96,512];

function mount(c,rect,label,hero,ink,photo){
  const [x,y,w,h]=rect;
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  c.fillStyle=ink;c.fillRect(0,0,w,h);
  if(photo){
    // Contain a 16:11 exposure without stretching the people in it.
    const scale=Math.max(w/photo.naturalWidth,h/photo.naturalHeight);
    const a=photo.naturalWidth*scale,b=photo.naturalHeight*scale;
    c.drawImage(photo,(w-a)/2,(h-b)/2,a,b);
  }else{
    // A screen-printed shop mark and unexposed film numbers. No stand-in
    // photos: each numbered space fills only after the player rings.
    c.strokeStyle='#e8c481';c.lineWidth=hero?3:1.3;
    const gap=hero?23:8;
    c.strokeRect(gap,gap,w-2*gap,h-2*gap);
    c.fillStyle='#ffedc5';c.textAlign='center';c.textBaseline='middle';
    if(hero){
      c.font='bold 21px Helvetica';c.fillText('M A N H A T T A N    /    3 5   M M',w/2,70);
      c.lineWidth=4;
      for(const r of [85,78,36]){
        c.beginPath();c.arc(w/2,215,r,0,2*Math.PI);c.stroke();
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=a+.971;
        c.beginPath();c.moveTo(w/2+36*Math.cos(a),215+36*Math.sin(a));
        c.lineTo(w/2+78*Math.cos(b),215+78*Math.sin(b));c.stroke();
      }
      c.font='italic bold 72px Georgia';c.fillText('Street Portraits',w/2,371);
      c.font='21px Helvetica';c.fillText('P R I N T S     •     D E V E L O P I N G',w/2,437);
    }else{
      c.font='bold 53px Georgia';c.fillText(label,w/2,54);
      c.font='bold 12px Helvetica';c.fillText('F R A M E',w/2,96);
    }
  }
  c.restore();
}
function lettering(c,title){
  const [x,y,w,h]=strip;
  c.save();c.translate(x+w/2,y+h/2);c.rotate(-Math.PI/2);
  c.fillStyle='#132c2c';c.fillRect(-h/2,-w/2,h,w);
  c.font='bold 43px Helvetica';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#ffe2a4';c.fillText(title.toUpperCase(),0,2,h-32);
  c.restore();
}

export function streetLab({list,album},storage){
  let chosen;
  try{chosen=storage?.getItem(key);}catch{/* A session-only roll is fine. */}
  const owns=s=>s&&album.taken.has(s.id);
  const featured=chosen?.startsWith('ride:')?chosen.slice(5):chosen;
  let lead=list.find(s=>s.id===featured&&owns(s))||list.find(owns);
  const available=s=>hasBack(s)&&!!album.saved(s.id,true);
  let riding=!!(lead&&chosen==='ride:'+lead.id&&available(lead));
  let texture=null,generation=0,clients=0;
  function paint(){
    if(!texture)return;
    const job=++generation;
    const run=lead&&edition(lead,album),roll=lead?hangingOrder(lead,album,riding):[];
    const c=texture.image.getContext('2d'),ink=run?.ink||'#173a39';
    c.fillStyle='#142325';c.fillRect(0,0,1024,512);
    lettering(c,lead?'Nº '+run.no+'   /   '+lead.street:'OPEN   /   PHOTO LAB');
    const prints=[];
    panels.forEach((p,i)=>{
      const slot=roll[i];
      mount(c,p,String(slot?.no||i+1).padStart(2,'0'),i===0,ink);
      if(!slot?.photo)return;
      const picture=new Image();
      picture.src=slot.photo;
      prints.push(picture.decode().then(()=>({p,picture}),()=>null));
    });
    texture.needsUpdate=true;
    if(prints.length)Promise.all(prints).then(images=>{
      if(job!==generation||!texture)return;
      for(const item of images)if(item)mount(c,item.p,'',false,ink,item.picture);
      texture.needsUpdate=true;
    });
  }
  function select(site,reverse=false){
    // The lens targets a copy at the actor's feet. Gallery entries use
    // the navigation position. They share an ID, not an object reference.
    const entry=list.find(s=>s.id===site?.id&&s.key===site.key);
    if(!owns(entry)||(reverse&&!available(entry)))return false;
    lead=entry;riding=!!reverse;
    try{storage?.setItem(key,riding?'ride:'+entry.id:entry.id);}catch{/* Photos still work until the tab closes. */}
    paint();
    return true;
  }
  function acquire(){
    if(!texture){
      const el=document.createElement('canvas');el.width=1024;el.height=512;
      texture=new CanvasTexture(el);texture.anisotropy=4;
      texture.name='Window prints • Manhattan';
      paint();
    }
    clients++;return texture;
  }
  function release(){
    if(!clients||--clients)return;
    generation++;texture.dispose();texture=null;
  }
  return {select,acquire,release,get clients(){return clients;},get featured(){return lead?.key||null;},get riding(){return riding;}};
}
