import {L} from '../lang.js';
import './ticket.css';
import {drawSeats} from './stubs.js';

export function openTicket(host,run,leave,direct){
  run.read();
  function append(tag,parent,style,text){
    const node=document.createElement(tag);
    node.className=style;
    if(text)node.textContent=text;
    parent.append(node);
    return node;
  }
  const box=append('dialog',host,'mh-news mh-boxoffice');
  const close=append('button',box,'mh-news-back','×');
  const title=L('榆树剧院的两张票','Two seats at the Elm');
  close.setAttribute('aria-label',L('关闭','Close'));
  box.setAttribute('aria-label',title);
  const page=append('div',box,'mh-marquee');
  const sheet=append('canvas',page,'mh-pair');
  drawSeats(sheet,run.shows);
  sheet.setAttribute('role','img');
  sheet.setAttribute('aria-label',L('最后一杯，晚上八点，楼座 B7 和 B8','The Last Cup, 8 pm, balcony seats B7 and B8'));
  const side=append('div',box,'mh-balcony');
  append('small',side,'','NEW YORK    /    W 42ND ST');
  append('h2',side,'',title);
  append('p',side,'',L('“从开门到现在，我都没空离开检票口。谢谢你带来的咖啡。二楼中间两张，带个朋友来吧。”','“I haven’t left the door since we opened. Thanks for the coffee. I saved you two in the middle. Bring a friend.”'));
  append('b',side,'',L('丹尼  ·  检票员','Dani, usher'));
  const a=append('a',side,'mh-stubs',L('保存戏票','Save tickets')+'   ↓');
  a.href=sheet.toDataURL('image/png');
  a.download='Elm-Theatre-42nd-'+run.shows+'.png';
  const done=append('button',side,'mh-home',direct?L('继续骑行','Ride on'):L('返回地图','Back to guide'));
  function dismiss(){
    box.close();box.remove();
    if(direct)leave();
  }
  close.onclick=done.onclick=dismiss;
  box.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();dismiss();});
  box.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.code==='KeyI'&&!e.repeat){e.preventDefault();dismiss();}
  });
  box.addEventListener('click',e=>{if(e.target===box)dismiss();});
  box.showModal();done.focus({preventScroll:true});
}
