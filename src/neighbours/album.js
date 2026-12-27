import {hourKeys,hourFront,hourLens} from '../island/iron-lens.js';
import {railFront,bridgeLens,special} from '../valley/shutter.js';
import {riderPrint} from './keepsake.js';
import {readers,byReader} from './readers.js';
import {expose} from './occlusion.js';
import {PerspectiveCamera,Vector3} from 'three';

const key='manhattan/street-portraits/v1/';
const riderKey='manhattan/photographers/v1/';
const sketchKey='manhattan/linocuts/v1/';
const lastKey='manhattan/last-ride/v1';
const coverKey='manhattan/front-page/v1';
const hourKey='manhattan/23-street/v1/';
const railKey='manhattan/125-street/v1';
const passKey='manhattan/125-crossing/v1';
const readerKey='manhattan/stoop-portrait/v1';
const isImage=s=>typeof s==='string'&&s.length<228000&&/^data:image\/(webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(s);
export function portraitFrame(width,height,x,y,h){
  // The browser's GL canvas contains the street only, without menus.
  if(!(h>0)||x<0||x>width||y<0||y>height)return null;
  const H=Math.min(height,width*.6875,Math.max(h*1.62,height*.383));
  const W=H/.6875;
  const a=Math.min(width-W,Math.max(0,x-W*.5));
  const b=Math.min(height-H,Math.max(0,y-H*.5));
  const dx=Math.abs(x-a-W*.5)/W,dy=Math.abs(y-b-H*.5)/H;
  if(dx>.396||dy>.45)return null;
  return [a,b,W,H,Math.min(1,h/H*1.7)-.76*dx-dy];
}

export function placeLens(lens,s,player,source,peds){
  lens.near=.065;
  const from=Math.atan2(player.pos.x-s.x,player.pos.z-s.z)-s.normal;
  const yawLimit=s.poseWidth?.124:.58;
  const angle=s.normal+Math.max(-yawLimit,Math.min(yawLimit,Math.atan2(Math.sin(from),Math.cos(from))));
  const span=s.poseWidth?s.poseWidth*11/16:s.kind==='reader'?2.07:s.kind==='bunch'?4.02:s.kind==='paper'?2.79:s.kind==='diabolo'?2.87:s.kind==='toss'?2.61:2.36;
  const x=s.x,z=s.z,eye=1.465,mid=s.centre??span*.46;
  const reach=span*1.29;
  // Never let the camera sit beyond a parked van, a tree or a wall.
  let distance=0,yaw=angle;
  const cars=player.nearVehicles?.(x,z,0,reach+3)||[];
  const people=peds?.people||[];
  function free(X,Z){
    for(const p of people)if(p.state!=='down'&&p.y<2&&(p.x-X)**2+(p.z-Z)**2<.54**2)return false;
    for(const v of cars){
      const dx=X-v.x,dz=Z-v.z,c=Math.cos(v.h),h=Math.sin(v.h);
      if(Math.abs(dx*c+dz*h)<1.17&&Math.abs(dx*h-dz*c)<2.53)return false;
    }
    return true;
  }
  const turn=s.poseWidth?.242:.55;
  for(const test of [angle,(s.normal+angle)*.5,s.normal,s.normal+turn,s.normal-turn]){
    // A turner's sweep or a café table occupies the space below the
    // first metre. Our own low posts must not shorten the whole lens.
    const start=s.poseWidth?1.78:.63;
    let clear=start-.16;
    for(let d=start;d<=reach+.31;d+=.17){
      const X=x+Math.sin(test)*d,Z=z+Math.cos(test)*d,w=player.colliders;
      if(!free(X,Z)||w.hitPoint(X,Z,.94,eye+.18)||w.contacts?.hit(X,Z,1.04,eye+.17,.23))break;
      clear=d;
    }
    if(clear>distance){distance=clear;yaw=test;}
    if(distance>=reach)break;
  }
  distance=Math.min(reach,Math.max(1.14,distance-.17));
  lens.position.set(x+Math.sin(yaw)*distance,eye,z+Math.cos(yaw)*distance);
  lens.far=source.far;
  lens.fov=Math.atan2(eye, distance)*180/Math.PI+Math.atan2(span-eye,distance)*180/Math.PI+1.6;
  if(s.poseWidth)lens.fov=2*Math.atan2(span*.5,distance)*180/Math.PI+1.6;
  const side=s.kind==='wash'?-.254:s.kind==='bunch'?-.438:0;
  lens.lookAt(x+Math.cos(yaw)*side,mid,z-Math.sin(yaw)*side);
  lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
}

// Keep the same storage budget and format fallbacks on slow phones. The
// encoder takes a snapshot of the canvas when toBlob is called. A newer
// portrait may own it by the time the callback runs.
function encodePrint(canvas,current,complete,fallback){
  const encode=(type,quality)=>{
    try{
      canvas.toBlob(blob=>{
        if(!current())return;
        if(!blob)return fallback();
        if(blob.type==='image/png'&&type==='image/webp')return encode('image/jpeg',.78);
        if(blob.size>80232&&quality>.68)return encode('image/jpeg',.68);
        try{
          const reader=new FileReader();
          reader.onload=()=>current()&&(isImage(reader.result)?complete(reader.result):fallback());
          reader.onabort=reader.onerror=()=>current()&&fallback();
          reader.readAsDataURL(blob);
        }catch{fallback();}
      },type,quality);
    }catch{fallback();}
  };
  encode('image/webp',.842);
}

function syncImage(canvas){
  let image=canvas.toDataURL('image/webp',.842);
  if(image.startsWith('data:image/png'))image=canvas.toDataURL('image/jpeg',.78);
  if(image.length>107000)image=canvas.toDataURL('image/jpeg',.68);
  return image;
}

// Ringing within sight records a small, local frame of the performance.
// Only the six photographers take a second shot. No use of a device camera,
// server, animation recorder, or browser screenshot API are involved.
export function portraits(entries,storage,show){
  const known=new Set(entries.map(e=>e.id)),taken=new Set(),memory=new Map();
  const photographers=new Set(entries.filter(e=>e.kind==='lens').map(e=>e.id));
  const painters=new Set(entries.filter(e=>e.kind==='wash').map(e=>e.id));
  const reverseKey=id=>photographers.has(id)?riderKey:painters.has(id)?sketchKey:null;
  let work=null,pending=null,cover=null,negative=null,train=null;
  const lens=new PerspectiveCamera(45,16/11,.065,7200);
  const saved=(id,rider=false)=>{
    const prefix=rider?reverseKey(id):key;
    if(!prefix||!known.has(id))return;
    const ref=prefix+id;
    if(memory.has(ref))return memory.get(ref);
    try{
      const jpg=storage?.getItem(ref);
      if(isImage(jpg))return jpg;
    }catch{/* Storage may not be available in an embedded tab. */}
  };
  for(const e of entries)if(saved(e.id))taken.add(e.id);
  // Keep each subscriber once, outside the numbered encounters.
  // The latest one already occupies the normal slot for the front page.
  const clippings=new Map();
  // Pre-newspaper saves have no byline. Reuse the first available print.
  let headline;
  try{
    headline=storage?.getItem(coverKey);
    const r=JSON.parse(storage?.getItem(readerKey)||'null');
    if(isImage(r?.data)){
      const site=byReader(r);
      for(const {no} of readers){
        const data=site.no===no?r.data:r.earlier?.[no];
        if(isImage(data))clippings.set(no,data);
      }
      if(headline==='front-stoop')cover={site,data:r.data};
    }
  }catch{/* A broken clipping must not hide the rest of the album. */}
  try{
    const r=JSON.parse(storage?.getItem(railKey)||'null');
    if(isImage(r?.data)){
      train={site:railFront(r.count),data:r.data};
      if(headline===special)cover=train;
    }
    if(train?.site.count!==2){
      const pass=storage?.getItem(passKey);
      if(isImage(pass))train={site:railFront(2),data:pass};
    }
  }catch{/* A partial railway print must not affect a street portrait. */}
  const hours=[null,null];
  for(const [i,id] of hourKeys.entries())try{
    const data=storage?.getItem(hourKey+id);
    if(isImage(data)){
      hours[i]={site:hourFront(i===1),data};
      if(headline===id)cover=hours[i];
    }
  }catch{/* One damaged print does not affect the second exposure. */}
  const old=entries.find(e=>e.id===headline&&taken.has(e.id))||entries.find(e=>taken.has(e.id));
  if(!cover&&old)cover={site:old,data:saved(old.id)};
  function latest(id){
    if(photographers.has(id)&&taken.has(id))negative=saved(id,true)||null;
  }
  try{latest(storage?.getItem(lastKey));}catch{/* Storage blocked. */}
  // Albums made before the painter arrived have no last-ride pointer.
  for(const id of photographers)if(!negative)latest(id);
  function store(ref,data){
    if(storage)try{storage.setItem(ref,data);memory.delete(ref);return true;}catch{/* Session only. */}
    memory.set(ref,data);
    return false;
  }
  function save(site,data,ride){
    if(!isImage(data))return;
    if(site.kind==='clock'&&site.id===hourKeys[Number(site.night)]){
      cover={site,data,session:true};
      hours[Number(site.night)]=cover;
      try{
        if(storage){
          storage.setItem(hourKey+site.id,data);
          storage.setItem(coverKey,site.id);
          cover.session=false;
        }
      }catch{/* The two photographs can be combined in memory. */}
      show?.(site,data,!cover.session,taken.size);
      return;
    }
    if(site.kind==='rail'&&site.id===special){
      // Preserve a successful meet when the next bell catches a single
      // train. Avoid storing the same print twice in limited local storage.
      const best=train?.site.count===2&&site.count<2;
      cover={site,data,session:true};
      if(!best)train=cover;
      try{
        if(storage){
          if(best)storage.setItem(passKey,train.data);
          storage.setItem(railKey,JSON.stringify({count:site.count,data}));
          storage.setItem(coverKey,special);
          cover.session=false;
          if(!best)storage.removeItem?.(passKey);
        }
      }catch{/* A private window can still display and download this print. */}
      show?.(site,data,!cover.session,taken.size);
      return;
    }
    if(site.kind==='reader'&&site.id==='front-stoop'){
      const byline=byReader(site);
      if(byline.no)clippings.set(byline.no,data);
      cover={site:byline,data,session:true};
      try{
        if(storage){
          const earlier=Object.fromEntries([...clippings].filter(([no])=>no!==byline.no));
          storage.setItem(readerKey,JSON.stringify({street:byline.street,no:byline.no,data,earlier}));
          storage.setItem(coverKey,byline.id);
          cover.session=false;
        }
      }catch{/* Keep the paper on screen even when storage is full. */}
      return;
    }
    if(!known.has(site.id))return;
    let durable=store(key+site.id,data);
    if(ride){
      const prefix=reverseKey(site.id);
      if(prefix&&isImage(ride)){
        const kept=store(prefix+site.id,ride);
        durable=kept&&durable;
        if(prefix===riderKey){
          negative=ride;
          if(kept)try{storage.setItem(lastKey,site.id);}catch{/* Still available on the roll. */}
        }
      }else ride=undefined;
    }
    taken.add(site.id);
    if(durable&&(taken.size>1||headline||cover?.site.kind==='reader'||cover?.site.kind==='rail'||cover?.site.kind==='clock')){
      try{storage.setItem(coverKey,site.id);}catch{/* The print itself is still saved. */}
    }
    cover={site,data,session:!durable};
    show?.(site,data,durable,taken.size,ride);
  }
  function commit(image){
    const {site,reverse}=pending;
    let ride=pending.sketch;
    if(reverse){
      try{const print=reverse.print(syncImage);if(isImage(print))ride=print;}catch{/* One-way exposure. */}
    }
    pending=null;
    save(site,image,ride);
  }
  // Map, change of district and pagehide can interrupt the async encoder.
  // Only in this case, or on unsupported browsers, finish synchronously.
  function finish(){
    if(!pending)return;
    pending.reverse?.drain();
    if(pending.read){
      try{pending.read.now();pending.best=2;}catch{/* Keep the view from the bike. */}
      pending.read=null;
    }
    if(pending.best>-1&&work){
      try{
        commit(syncImage(work));return;
      }catch{/* Keep the ride playable on a blocked canvas. */}
    }
    pending=null;
  }
  function develop(shot){
    shot.best=2;
    if(!work.toBlob||typeof FileReader==='undefined')return finish();
    shot.encoding=true;
    encodePrint(work,()=>pending===shot,commit,finish);
  }
  const top=new Vector3(),bottom=new Vector3();
  function recordReader(reader,time){
    const {x,z,run,s,c,street}=reader.entry;
    const d=reader.pose.seat??run;
    record({...byReader({street,no:reader.no}),x:x+d*s,z:z+d*c,normal:Math.atan2(s,c),poseHeight:1.69},time);
  }
  function record(site,time){
    if(pending?.site===site)return;
    finish();pending={site,time,best:-1,next:0};
  }
  function frame(time,canvas,camera,visible,capture,ctx,pose){
    if(!pending)return;
    const s=pending.site,t=time-pending.time;
    const limit=s.kind==='chess'?5.31:s.poseWidth?2.82:1.74;
    if(pending.read||pending.encoding){
      if(t>limit+1.45)finish();
      return;
    }
    if(!canvas||!camera||t>limit||!visible||t<0){
      finish();return;
    }
    if(s.kind==='lens'&&t>=.505&&capture&&ctx&&pose?.shutter&&!pending.tried&&!pending.reverse){
      if(t>=(pending.aim||0)){
        const shot=pending;
        shot.aim=t+.077;
        try{shot.reverse=riderPrint(ctx,pose,camera,capture,encodePrint,()=>pending===shot);}
        catch{shot.aim=Infinity;}
        if(shot.reverse)return;
      }
      if(t<1.12)return;
    }
    if(s.kind==='wash'){
      if(pose?.sketch)pending.sketch=pose.sketch;
      else if(pose?.preparing&&t>=.61&&t<1.28)return;
    }
    if(t<pending.next&&!(s.poseWidth&&pose?.shot))return;
    pending.next=t+.104;
    if(!work){
      work=document.createElement('canvas');
      work.width=768;work.height=528;
    }
    // Use the same instant and pose, with a second lens at the kerb.
    // A short, fast pass can end before the gesture. In that case keep
    // the best real frame seen so far instead of making up a later one.
    const delay=s.kind==='rail'||s.kind==='clock'?0:s.poseWidth?(pose?.shot?0:limit-.21):s.kind==='diabolo'?.806:s.kind==='paper'?.63:s.kind==='lens'?.7:s.kind==='court'&&pose?.spin<.95?1.357:.61;
    if(capture&&ctx&&t>=delay&&!pending.tried){
      pending.tried=true;
      pending.reverse?.drain();
      const root=ctx.cycle.rig?.root,wasVisible=root?.visible;
      try{
        if(root)root.visible=false;
        if(s.kind==='rail')bridgeLens(lens,camera);
        else if(s.kind==='clock')hourLens(lens,s,camera);
        else placeLens(lens,s,ctx.player,camera,ctx.peds);
        const shot=pending;
        const read=expose(lens,ctx,()=>capture(lens,work));
        if(read?.ready){
          shot.read=read;
          read.ready.then(paint=>{
            if(pending!==shot)return;
            paint();
            shot.read=null;
            develop(shot);
          }).catch(()=>{if(pending===shot)finish();});
        }else develop(shot);
        return;
      }catch{/* A limited device can still use the view from the bike. */}
      finally{if(root)root.visible=wasVisible;}
    }
    const x=s.x,z=s.z;
    top.set(x,s.poseHeight||2.09,z).project(camera);bottom.set(x,.02,z).project(camera);
    const w=canvas.width,h=canvas.height;
    if(top.z>1||top.z< -1||bottom.z>1)return;
    const f=portraitFrame(w,h,(.5+.25*(top.x+bottom.x))*w,(.5-.25*(top.y+bottom.y))*h,.5*h*(top.y-bottom.y));
    if(!f)return;
    const score=f[4]+Math.min(.31,.378*t)-Math.max(0,t-1.28)*.47;
    if(score<=pending.best+.024)return;
    const target=work.getContext('2d',{alpha:false});
    if(target){
      target.drawImage(canvas,f[0],f[1],f[2],f[3],0,0,work.width,work.height);
      pending.best=score;
    }
  }
  return {taken,saved,record,recordReader,clippings,hours,frame,finish,get negative(){return negative;},get cover(){return cover;},get train(){return train;},get active(){return !!pending;}};
}
