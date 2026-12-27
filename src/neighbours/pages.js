import {L} from '../lang.js';
import {edition} from './editions.js';
import {souvenir} from './souvenir.js';

const activities={
  court:['看篮球从地面弹起来，停在指尖上。','Watch the dribble turn into a finger spin.'],
  lens:['留意相机吐出的照片。','Watch the little print slide out.'],
  foam:['试着骑过前面这串肥皂泡。','Try riding through the trail of bubbles.'],
  wash:['留意画布上新添的颜色。','Look for the new brushstrokes on the canvas.'],
  sweep:['看看扫帚边的叶子会飘到哪里。','Follow the leaves at the tip of the broom.'],
  bunch:['抬头看看手里那束气球。','Look up at the balloons tugging on their strings.'],
  toss:['看看三个橘子是怎么换手的。','Watch the three tangerines change hands.'],
  paper:['跟着纸飞机看看它能飞多远。','See how far the paper plane glides.']
};
export const isLocal=o=>o?.placeType==='neighbour';
export const peopleView=v=>v==='people'||v==='portraits';
export function directions(o,touch){
  return (touch?L('骑近时轻点车铃留影。','Tap the bell for a portrait as you ride up. '):
    L('骑近时按 L 响铃留影。','Press L for a portrait as you ride up. '))+L(...activities[o.kind]);
}

const title=s=>L(s.zh,s.n);
const pad=x=>String(x).padStart(2,'0');
function download(s,url){
  const a=document.createElement('a');
  a.href=url;
  const ext=url.startsWith('data:image/webp')?'webp':url.startsWith('data:image/jpeg')?'jpg':'png';
  a.download=`Manhattan-${pad(s.index+1)}-${s.key}.${ext}`;
  a.click();
}

// A photo is only taken from the rendered game. The full-size view and
// the download both use exactly the frame the player kept on this device.
export function openPrint(host,list,album,site){
  const pages=list.filter(s=>album.taken.has(s.id)&&album.saved(s.id));
  let i=pages.indexOf(site);
  if(i<0)return;
  const dialog=document.createElement('dialog');
  dialog.className='mh-lightbox';
  dialog.setAttribute('aria-label',L('街坊相册','Street album'));
  const node=(tag,parent=dialog,cl='')=>{
    const e=document.createElement(tag);e.className=cl;parent.appendChild(e);return e;
  };
  function action(label,fn,cl=''){
    const b=node('button',bar,cl);b.type='button';b.textContent=label;b.onclick=fn;
    return b;
  }
  const header=node('div',dialog,'mh-printhead');
  const index=node('small',header),caption=node('strong',header);
  const book=node('button',header,'mh-volume');
  book.type='button';
  const image=node('img');
  const location=node('div',dialog,'mh-printfoot');
  const street=node('small',location),bar=node('div',location);
  let current,card=null,generation=0;
  const photo=L('保存照片','Save photo');
  function display(shift){
    generation++;
    card=null;
    save.textContent=photo;
    i=(i+shift+pages.length)%pages.length;
    const page=pages[i];
    image.src=album.saved(page.id);
    index.textContent=`${pad(i+1)} / ${pad(pages.length)}`;
    caption.textContent=image.alt=title(page);
    street.textContent=page.street+' · '+title(page.district);
    current=edition(page,album);
    book.hidden=!current;
    if(current){
      book.disabled=!current.complete;
      book.textContent=current.complete?L('查看纪念卡','View print'):L('纪念卡 ','Print ')+current.count+'/5';
      book.title=title(current);
    }
  }
  if(pages.length>1){
    action('‹',()=>display(-1)).setAttribute('aria-label',L('上一张','Previous photo'));
    action('›',()=>display(1)).setAttribute('aria-label',L('下一张','Next photo'));
  }
  const save=action(photo,()=>{
    download(card?{index:Number(current.no)-1,key:'neighbours'}:pages[i],image.src);
  },'mh-save');
  book.onclick=async()=>{
    if(card){display(0);return;}
    if(!current?.complete)return;
    const id=++generation;
    book.disabled=true;
    try{
      const proof=await souvenir(current,list,album);
      if(id!==generation||!dialog.open)return;
      card=proof;
      image.src=card;
      index.textContent='Nº '+current.no;
      caption.textContent=image.alt=title(current);
      street.textContent=L('街坊相册 · 五张留影','Five street portraits');
      save.textContent=L('保存纪念卡','Save print');
      book.disabled=false;
      book.textContent=L('单张照片','Single photo');
    }catch{
      if(id!==generation)return;
      book.textContent=L('重新加载','Retry print');
      book.disabled=false;
    }
  };
  const close=action(L('返回','Back'),()=>dialog.close());
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();display(e.key==='ArrowLeft'?-1:1);
    }
  });
  dialog.onclose=()=>dialog.remove();
  host.appendChild(dialog);
  display(0);dialog.showModal();close.focus({preventScroll:true});
}
