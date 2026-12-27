import {keyOf} from './passport.js';

// Build a separate entrance per venue. No search text, save data, camera
// parameters or arbitrary coordinates are accepted as spawn instructions.
export function shareDoor(base, shop, en) {
  const target=new URL(base);
  target.search='';
  target.hash='';
  target.searchParams.set('start','shop');
  target.searchParams.set('door',keyOf(shop));
  target.searchParams.set('lang',en?'en':'zh');
  return target.href;
}

export function resolveDoor(book,id){
  if(id!=null)return book.sites.get(id)??null;
  // A bookshop on Hudson Street, within walking distance of Perry.
  return book.locations.find(s=>s.kind==='books'&&s.name==='Fountain Dock')
    ??book.locations.find(s=>s.kind==='books'&&s.district.id==='village')??null;
}

export function doorLink(parent,site,en){
  const a=document.createElement('a');
  a.href=shareDoor(location.href,site,en);
  a.className='mh-share';
  a.textContent=en?'Copy link':'复制链接';
  a.setAttribute('aria-label',(en?'Copy link to ':'复制门店链接 · ')+site.name);
  a.addEventListener('click',async ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey||ev.button!==0)return;
    ev.preventDefault();
    try{
      await navigator.clipboard.writeText(a.href);
      a.textContent=en?'Copied':'已复制';
      a.setAttribute('aria-label',a.textContent);
    }catch{
      // Users in embedded or private tabs can still select the URL.
      if(!a.isConnected||!a.closest('dialog[open]'))return;
      const input=document.createElement('input');
      input.className='mh-door-url';
      input.readOnly=true;
      input.setAttribute('aria-label',en?'Shop link':'门店链接');
      input.value=a.href;
      a.replaceWith(input);
      input.focus();
      input.select();
      input.onfocus=()=>input.select();
    }
  });
  parent.appendChild(a);
}

export function shopEntrance(island,mode,options,en,touch){
  const {book,atlas}=island;
  const get=id=>document.getElementById(id);
  const browse=get('browse-shops');
  const tr=(a,b)=>en?b:a;
  const total=book.locations.length.toLocaleString(en?'en-US':'zh-CN');
  if(atlas)browse.textContent=tr('逛全岛 · '+total+' 处','Browse '+total+' doors');
  if(!mode||!atlas)return false;
  const site=resolveDoor(book,mode==='shop'?options.get('door'):null);
  const line=document.querySelector('.quarter-script');
  if(!site||!island.visit(site)){
    get('overlay-title').textContent=tr('选择一家店','Choose a shop');
    line.textContent=tr('这个门牌已不在地图上，请从全岛门店中重新选择。','This door is no longer on the map. Pick another shop to visit.');
    document.body.dataset.shop='shops';
    return true;
  }
  if(!site.mission){
    island.weather(false,true);
    island.daylight(0);
  }
  if(mode==='shops'){
    line.textContent=tr('从 '+book.districts.length+' 个街区的 '+total+' 处门店里挑一家。走到柜台完成挑战，收集店内印章。',
      'Choose from '+total+' doors in '+book.districts.length+' neighborhoods. Take on a challenge at the counter to earn a stamp.');
    return true;
  }
  get('district-name').textContent=site.district.n.toUpperCase()+'   /   '+site.street.toUpperCase();
  get('overlay-title').textContent=site.name;
  const enter=touch?tr('向上推住左侧摇杆走进店里。','Push the stick forward to walk in. '):
    tr('按住 W 走进店里。','Hold W to step inside. ');
  line.textContent=enter+(site.mission?tr('到柜台参加雪夜明信片任务。','Join the postcard quest at the counter.'):
    touch?tr('到柜台点按「挑战」，完成后可获得这家店的印章。','Tap Play at the counter to earn a stamp.'):
    tr('到柜台按 Q 参加挑战，完成后可获得这家店的印章。','Press Q at the counter. Finish the challenge for a stamp.'));
  return false;
}
