import {EN,L} from '../lang.js';
import {nextPortrait} from './editions.js';
import {voice} from './voices.js';
import './gazette.css';

const title=o=>L(o.zh,o.n);
const quote=o=>o.kind==='reader'?
  L('报纸上这个人是我？那我得再留一份。','That’s me? I’ll take a second copy.'):voice(o);

// A single sheet. The same canvas the player reads is what gets printed.
// The masthead and cover also appear in the subscriber's hands (daily.js).
function typeset(sheet,site,photo,count){
  sheet.width=864;sheet.height=1032;
  const c=sheet.getContext('2d'),ink='#152e32',seal='#9d3a29';
  const serif='Georgia,"Songti SC","Noto Serif CJK SC",serif';
  const body='Helvetica,Arial,system-ui,sans-serif';
  const bar=(y,h=1,color=ink)=>{
    c.fillStyle=color;c.fillRect(48,y,768,h);
  };
  const type=(word,x,y,font,width,color=ink,align='left')=>{
    c.fillStyle=color;c.font=font;c.textAlign=align;c.fillText(word,x,y,width);
  };
  c.fillStyle='#fcf5e4';c.fillRect(0,0,sheet.width,sheet.height);
  bar(37,3);
  type('S U N D A Y',48,73,'bold 20px '+body,155,seal);
  type('MANHATTAN  /  NEW YORK',432,73,'bold 19px '+body,396,ink,'center');
  type('NO.  01',816,73,'bold 20px '+body,155,seal,'right');
  bar(89);
  type('The Manhattan Post',432,181,'bold 94px '+serif,768,ink,'center');
  bar(205,5);bar(215);
  type(site.street||'Manhattan',48,257,'italic 32px '+serif,543);
  type('STREET  EDITION',816,256,'bold 21px '+body,210,seal,'right');
  c.drawImage(photo,48,280,768,528);
  type(title(site),48,880,'bold '+(EN?'58':'53')+'px '+serif,768);
  type('“'+quote(site)+'”',48,932,'italic 35px '+serif,768);
  bar(961,2);
  type('S T R E E T S   &   P E O P L E',48,997,'bold 19px '+body,422,seal);
  type(L('街坊相册','Street portraits')+'    '+count,816,997,'bold 22px '+body,318,ink,'right');
}

export function openPaper(host,list,album,meet,guide,leave,direct){
  const {site,data,session}=album.cover;
  const next=nextPortrait(list,album,site);
  const add=(tag,parent,cls,caption)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(caption!=null)e.textContent=caption;
    parent.appendChild(e);
    return e;
  };
  const label='The Manhattan Post';
  const box=add('dialog',host,'mh-news');
  box.setAttribute('aria-label',label);
  function dismiss(exit){
    box.close();box.remove();
    if(exit||direct)leave();
  }
  const back=add('button',box,'mh-news-back','×');
  back.setAttribute('aria-label',direct?L('回到街上','Back to the street'):L('返回相册','Back to album'));
  back.onclick=()=>dismiss(false);
  const front=add('div',box,'mh-front');
  const sheet=add('canvas',front);
  sheet.setAttribute('role','img');
  sheet.setAttribute('aria-label',[label,site.street,title(site),quote(site)].join(' · '));
  const side=add('div',box,'mh-news-side');
  const file=add('a',side,'mh-news-save',L('保存头版','Save front page')+'  ↓');
  file.hidden=true;
  const status=add('small',side,'',session?L('本期仅在这次游玩时保留','This edition lasts for this session'):'');
  status.setAttribute('role','status');
  function missing(){
    front.hidden=true;
    status.textContent=L('这张照片未能冲印。下次遇见街坊时，再按一次车铃。','Print unavailable. Ring again when you pass a neighbour.');
  }
  const photo=new Image();
  photo.onload=()=>{
    if(!box.isConnected)return;
    try{
      typeset(sheet,site,photo,album.taken.size+' / '+list.length);
      file.download='The-Manhattan-Post-'+site.key+'.jpg';
      file.href=sheet.toDataURL('image/jpeg',.95);
      file.hidden=false;
    }catch{missing();}
  };
  photo.onerror=missing;photo.src=data;
  if(next){
    const lead=add('div',side,'mh-news-stop');
    add('small',lead,'',L('下一站','NEXT STOP')+'   /   '+next.street);
    add('b',lead,'',title(next));
    add('span',lead,'',L('骑到身边，按车铃拍照。','Ring your bell as you pass for a photo.'));
    const travel=fn=>()=>{
      if(fn(next)!==false)dismiss(true);
      else status.textContent=L('暂时无法出发，请选择导航。','Unable to travel. Try directions.');
    };
    add('button',side,'mh-news-guide',L('导航过去','Directions')).onclick=travel(guide);
    add('button',side,'mh-news-visit',L('直接去街口','Go to the corner')).onclick=travel(meet);
  }
  box.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();dismiss(false);});
  box.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.code==='KeyI'&&!e.repeat){e.preventDefault();dismiss(false);}
  });
  box.addEventListener('click',e=>{if(e.target===box)dismiss(false);});
  box.showModal();
  back.focus({preventScroll:true});
}
