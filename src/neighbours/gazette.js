import {EN,L} from '../lang.js';
import {nextPortrait} from './editions.js';
import {voice} from './voices.js';
import {readers} from './readers.js';
import './gazette.css';

const title=o=>L(o.zh,o.n);
const quote=o=>o.line?L(...o.line):o.kind==='reader'?
  L('报纸上这个人是我？那我得再留一份。','That’s me? I’ll take a second copy.'):voice(o);

// A single sheet. The same canvas the player reads is what gets printed.
// The masthead and cover also appear in the subscriber's hands (daily.js).
function typeset(sheet,site,photo,count,group){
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
  type(group||site.kind==='rail'||site.kind==='clock'?'SPECIAL':site.no?'NO.  '+site.no:'NO.  01',816,73,'bold 20px '+body,155,seal,'right');
  bar(89);
  type('The Manhattan Post',432,181,'bold 94px '+serif,768,ink,'center');
  bar(205,5);bar(215);
  type(site.street||'Manhattan',48,257,'italic 32px '+serif,543);
  type(site.kind==='clock'?'FLATIRON  EXTRA':group?'WEST  VILLAGE':site.kind==='rail'?'BROADWAY  EDITION':'STREET  EDITION',816,256,'bold 21px '+body,219,seal,'right');
  if(group&&site.kind==='clock'){
    // Stack a strip from each negative, keeping the same scale across
    // the gutter. The day and night prints can still be opened in full.
    for(let i=0;i<2;i++){
      const p=group[i],h=p.width*259/768,top=280+i*269;
      c.drawImage(p,0,(p.height-h)*.45,p.width,h,48,top,768,259);
      c.fillStyle=i?ink:'#fcf5e4';
      c.fillRect(60,top+212,93,35);
      type(i?'12 AM':'12 PM',106,top+236,'bold 20px '+body,74,i?'#fcf5e4':ink,'center');
    }
    type(L('同一扇橱窗的正午与午夜','Two turns of the clock'),48,880,'bold 54px '+serif,768);
    type(L('“你白天看见的太阳，夜里换成了月亮。”','“Two bells on Broadway, twelve hours apart.”'),48,932,'italic 35px '+serif,768);
  }else if(group){
    // Match the three front steps like a strip of contact prints. Centre
    // each developing plate on its own portrait without stretching it.
    for(let i=0;i<group.length;i++){
      const r=readers[i],im=group[i],x=48+260*i;
      // Leave room on the gesturing side of the sitter. The two
      // neighbours at the first doors wave with opposite hands.
      const mid=[.444,.556,.48][i];
      const w=im.height*248/433;
      c.drawImage(im,im.width*mid-w/2,0,w,im.height,x,280,248,433);
      type('Nº '+r.no,x,763,'bold 24px '+serif,76,seal);
      type(title(r),x+247,763,'bold 21px '+serif,168,ink,'right');
      c.fillStyle=ink;c.fillRect(x,800,248,1);
    }
    type(L('街坊的星期天','Sunday on Perry Street'),48,879,'bold 61px '+serif,768);
    type(L('“明早还在这儿等你。”　佩里街 83 号','“See you here tomorrow.”   No. 83, Perry Street'),48,931,'italic 33px '+serif,768);
  }else{
    c.drawImage(photo,48,280,768,528);
    type(title(site),48,880,'bold '+(EN?'58':'53')+'px '+serif,768);
    type('“'+quote(site)+'”',48,932,'italic 35px '+serif,768);
  }
  bar(961,2);
  type('S T R E E T S   &   P E O P L E',48,997,'bold 19px '+body,422,seal);
  const caption=site.kind==='clock'?(group?L('昼夜合刊','Double issue'):L('钟表特刊','On the hour')):site.kind==='rail'?L('高架桥特刊','The El'):(site.no?L('佩里街早班','Paper route'):L('街坊相册','Street portraits'))+'    '+count;
  type(caption,816,997,'bold 22px '+body,318,ink,'right');
}

export function openPaper(host,list,album,meet,guide,leave,direct,post,edition=album.cover){
  const {site,data,session}=edition;
  const onDuty=post===null;
  const next=!onDuty&&nextPortrait(list,album,site);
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
  const clock=site.kind==='clock';
  const complete=clock?album.hours.every(Boolean):site.no&&readers.every(r=>album.clippings.has(r.no));
  const count=site.no?album.clippings.size+' / '+readers.length:album.taken.size+' / '+list.length;
  function print(group){
    if(!box.isConnected)return;
    try{
      typeset(sheet,site,photo,count,group);
      file.download='The-Manhattan-Post-'+(group?(clock?'flatiron-duet':'perry'):site.no||site.key)+'.jpg';
      file.href=sheet.toDataURL('image/jpeg',.95);
      file.hidden=false;
    }catch{missing();}
  }
  photo.onload=async()=>{
    if(!box.isConnected)return;
    print();
    if(!complete)return;
    try{
      const group=await Promise.all((clock?album.hours:readers).map(async r=>{
        if(clock){
          if(r.site.id===site.id)return photo;
          const pic=new Image();pic.src=r.data;
          await pic.decode();
          return pic;
        }
        if(r.no===site.no)return photo;
        const pic=new Image();pic.src=album.clippings.get(r.no);
        await pic.decode();
        return pic;
      }));
      if(!box.isConnected)return;
      const toggle=add('button',side,'mh-news-switch');
      status.after(toggle);
      let special=false;
      (toggle.onclick=()=>{
        special=!special;
        print(special?group:null);
        if(clock){
          toggle.textContent=special?L('查看单张','Single exposure'):L('昼夜合刊','Double issue');
          sheet.setAttribute('aria-label',special?L('熨斗大厦的正午和午夜合刊','The clock at noon and midnight'):title(site));
          return;
        }
        toggle.textContent=special?L('单人头版','Single portrait'):L('三户合刊','Sunday special');
        sheet.setAttribute('aria-label',special?L('佩里街三位街坊合刊','Sunday on Perry Street, three portraits'):title(site));
      })();
    }catch{/* An older, damaged clipping must not hide today's paper. */}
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
  if(onDuty){
    const more=add('div',side,'mh-news-stop');
    add('small',more,'','PERRY STREET');
    add('b',more,'',complete?L('三户合刊已印好','Sunday special ready'):L('街坊留影  '+count,'Portraits  '+count));
    add('span',more,'',complete?L('点按上方按钮，保存这一期早报。','Save this edition with the button above.'):
      L('在三户门口分别留影，就能印一份三户合刊。','Take a portrait on each stoop to print all three together.'));
    add('button',side,'mh-news-guide',L('回到车上','Back to the bike')).onclick=()=>dismiss(true);
  }
  if(post){
    add('button',side,'mh-news-job',L('去佩里街送报','Ride the paper route')).onclick=()=>{
      if(post())dismiss(true);
      else status.textContent=L('请回到街道后再出发。','Return to the street first.');
    };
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
