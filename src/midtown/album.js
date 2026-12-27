// The souvenir is drawn from the game's own WebGL canvas. There is no
// browser camera or location permission, upload, external image or service.
import {L} from '../lang.js';
import {albumPlaces,destinations} from './album-places.js';
import './album.css';

const prefix='manhattan.photo.v1.';
const two=v=>String(v).padStart(2,'0');
const title=site=>site?L(site.zh,site.n):L('曼哈顿','Manhattan');
const jpg='data:image/jpeg;base64,';
const city=L('曼哈顿随行相册','Manhattan photo album');

function capture(source){
  const canvas=document.createElement('canvas');
  // Cap high-DPI displays to control memory during JPEG encoding.
  const scale=Math.min(1,2400/Math.max(source.width,source.height));
  canvas.width=Math.round(source.width*scale);
  canvas.height=Math.round(source.height*scale);
  canvas.getContext('2d',{alpha:false}).drawImage(source,0,0,canvas.width,canvas.height);
  return canvas;
}

function postcard(shot,site,number){
  const card=document.createElement('canvas');
  const w=shot.width,h=shot.height;
  const edge=Math.max(8,Math.round(w*.014));
  const bar=Math.max(64,Math.round(w*.084));
  card.width=w+edge*2;
  card.height=h+edge+bar;
  const c=card.getContext('2d',{alpha:false});
  c.fillStyle='#f7eed9';
  c.fillRect(0,0,card.width,card.height);
  c.drawImage(shot,edge,edge);
  const y=edge+h;
  c.textBaseline='middle';
  c.fillStyle='#132832';
  c.font='600 '+Math.round(bar*.39)+'px Georgia, "Songti SC", serif';
  c.fillText(title(site),edge*1.58,y+bar*.42,w*.62);
  c.fillStyle='#5f6d69';
  c.font='500 '+Math.round(bar*.15)+'px system-ui, sans-serif';
  c.fillText('MANHATTAN  /  NEW YORK    ·    © OpenStreetMap contributors',edge*1.62,y+bar*.782,w*.68);
  c.translate(w+edge-1.3*bar,y+bar*.5);
  c.rotate(-.072);
  c.strokeStyle=c.fillStyle='#ac4034';
  c.lineWidth=Math.max(1,bar/82);
  for(const r of [.39,.34]) {
    c.beginPath(); c.arc(0,0,r*bar,0,2*Math.PI); c.stroke();
  }
  c.textAlign='center';
  c.font='bold '+Math.round(bar*.14)+'px Georgia, serif';
  c.fillText('N Y',0,-bar*.121);
  c.font='bold '+Math.round(bar*.23)+'px Georgia, serif';
  c.fillText(site?two(number):'✴',0,bar*.101);
  for(const side of [-1,1])for(const level of [-.11,0,.11]){
    c.beginPath();
    for(let k=0;k<=40;k++){
      const x=side*bar*(.42+.018*k), z=bar*(level+.036*Math.sin(k*.18));
      if(!k)c.moveTo(x,z);else c.lineTo(x,z);
    }
    c.stroke();
  }
  return card;
}

export function souvenirAlbum({landmarks,icons,source,post,nav,player,leave,follow}) {
  const places=albumPlaces(landmarks,icons);
  const entries=new Map();
  let nearby=[], pick=null, shot=null, card=null, goal=null;
  const dialog=document.createElement('dialog');
  dialog.className='souvenir';
  dialog.setAttribute('aria-label',city);
  dialog.innerHTML=`
    <header><div><small>MANHATTAN　/　NEW YORK</small><h2></h2></div>
      <button type="button" data-action="back"></button>
      <button type="button" data-action="close"></button></header>
    <div class="film">
      <div class="image"></div>
      <section>
        <p class="instructions"></p>
        <select aria-label="${L('附近地点','Nearby location')}"></select>
        <p class="message" role="status"></p>
        <button type="button" class="paper" data-action="save"></button>
        <a download></a>
      </section>
    </div>
    <div class="collection" hidden>
      <p></p>
      <div class="contact-sheet"></div>
    </div>`;
  document.body.append(dialog);
  const el=s=>dialog.querySelector(s), action=a=>el('[data-action="'+a+'"]');
  const film=el('.film'),gallery=el('.collection'),list=el('.contact-sheet');
  const select=el('select'),message=el('.message'),link=el('a'),save=action('save');
  const toggle=action('back'),exit=action('close');
  const name=el('h2'),image=el('.image');
  name.textContent=city;
  exit.textContent=L('继续游戏','Resume');
  select.onchange=()=>{pick=places.find(site=>site.id===select.value);preview();};
  function load(){
    for(const s of places){
      try {
        const value=localStorage.getItem(prefix+s.id);
        if(value?.startsWith(jpg))entries.set(s.id,value);
      } catch { break; }
    }
  }
  function count(){return entries.size+' / '+places.length;}
  function preview(){
    gallery.hidden=true;
    film.hidden=false;
    toggle.textContent=L('相册 ','Album ')+count();
    card=postcard(shot,pick,places.indexOf(pick)+1);
    image.replaceChildren(card);
    link.textContent=L('下载明信片 JPG','Download postcard JPG');
    link.download='Manhattan-'+(pick?.id??'midtown')+'.jpg';
    // A real click is required for download, including on a phone.
    link.removeAttribute('href');
    link.tabIndex=0;
    link.setAttribute('role','link');
    link.onclick=()=>{link.href=card.toDataURL('image/jpeg',.95);};
    link.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();link.click();}};
    message.textContent='';
    select.hidden=!pick;
    if(pick)select.value=pick.id;
    save.hidden=!pick;
    save.disabled=false;
    el('.instructions').textContent=pick?
      L('这里可以留影。每个地点收藏一张缩略图，仅保存在这个浏览器里。','Take a souvenir here. One thumbnail per site, stored only in this browser.'):
      L('这里可以自由拍照。打开相册，选择有纪念邮戳的地点。','Free photo. Open the album to find a nearby postmark.');
    if(pick)save.textContent=entries.has(pick.id)?L('替换这里的照片','Replace this photo'):L('收进相册','Add to album');
    save.onclick=()=>{
      const thumb=document.createElement('canvas');
      const scale=Math.min(1,460/Math.max(card.width,card.height));
      thumb.width=Math.max(1,Math.round(card.width*scale));
      thumb.height=Math.max(1,Math.round(card.height*scale));
      thumb.getContext('2d').drawImage(card,0,0,thumb.width,thumb.height);
      const data=thumb.toDataURL('image/jpeg',.84);
      entries.set(pick.id,data);
      try {
        localStorage.setItem(prefix+pick.id,data);
        message.textContent=entries.size===places.length?L('已集齐整本相册。','Your album is complete.'):L('已经收进相册。','Added to the album.');
      } catch {
        message.textContent=L('浏览器没有可用空间。这张照片只保留到页面关闭或刷新。','Browser storage is unavailable. This photo will last until you reload.');
      }
      toggle.textContent=L('相册 ','Album ')+count();
      save.disabled=true;
      save.textContent=L('已收藏','Collected')+'  ✓';
    };
  }
  function openGallery(){
    film.hidden=true;
    gallery.hidden=false;
    toggle.textContent=L('返回照片','Back to photo');
    const scenes=places.filter(site=>site.special).length;
    const towers=places.length-scenes;
    el('.collection p').textContent=count()+'  ·  '+
      L('到访 '+towers+' 座地标和 '+scenes+' 处街景，在附近拍一张。选择远处的地点可以开启导航。',
      'Visit '+towers+' landmarks and '+scenes+' winter scenes. Pick a distant spot for directions.');
    list.replaceChildren();
    for(const {site,near,distance} of nearby){
      const row=document.createElement('article');
      const tag=document.createElement('div');
      const label=document.createElement('b');
      label.textContent=title(site);
      const cached=entries.get(site.id);
      if(cached){
        const im=new Image();
        im.src=cached;
        im.alt=label.textContent;
        tag.append(im);
      }else{
        tag.textContent=two(places.indexOf(site)+1);
      }
      const go=document.createElement('button');
      go.type='button';
      go.dataset.site=site.id;
      go.textContent=near ? L('在这里留影','Use this spot') :
        L('导航','Route')+'  ·  '+(distance>999?(distance/1000).toFixed(1)+' km':distance+' m');
      go.onclick=()=>{
        if(near){
          pick=site;
          preview();
        }else{
          goal=site;
          follow(site);
          dialog.close();
        }
      };
      row.append(tag,label,go);
      list.append(row);
    }
    gallery.scrollTop=0;
  }
  toggle.onclick=()=>gallery.hidden?openGallery():preview();
  exit.onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>{
    if(e.code==='KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey)dialog.close();
    e.stopPropagation();
  });
  dialog.addEventListener('close',()=>{
    image.replaceChildren();
    list.replaceChildren();
    link.removeAttribute('href');
    card=shot=null;
    leave();
  });
  return { places, get open(){return dialog.open;},
    show(){
      load();
      const pos=player.vehicle ?? player.ride?.pos ?? player.pos;
      nearby=destinations(places,pos);
      const options=nearby.filter(o=>o.near).map(o=>o.site);
      pick=options.includes(goal)?goal:options.find(s=>!entries.has(s.id))??options[0];
      select.replaceChildren(...options.map(s=>new Option(title(s)+(entries.has(s.id)?'  ✓':''),s.id)));
      // A WebGL drawing buffer is only valid in the same task as the draw.
      const marker=nav.beacon.visible;
      try {
        nav.beacon.visible=false;
        post.render();
        shot=capture(source);
      } finally {
        nav.beacon.visible=marker;
      }
      preview();
      dialog.showModal();
      exit.focus({preventScroll:true});
    }
  };
}
