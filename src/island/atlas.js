import {openPass} from './spray-card.js';
import {openBoat} from './circle-card.js';
import {openTicket} from '../matinee/ticket.js';
import {L,EN} from '../lang.js';
import {doorLink} from './shop-link.js';
import {shopIndex} from './shop-search.js';
import {titles} from '../trades/titles.js';
import {districtAt,districtHere,shopKinds,distance,metres} from './boroughs.js';
import {courses,timeLabel} from './courses.js';
import {streetMap} from './cartography.js';
import {themes} from './journal.js';
import {inkBadge,inkCaption,fieldCard} from './ink.js';
import {keyOf} from './passport.js';
import {directions,isLocal,openPrint,peopleView} from '../neighbours/pages.js';
import {voice} from '../neighbours/voices.js';
import {edition,totals} from '../neighbours/editions.js';
import './atlas.css';
import {openPaper} from '../neighbours/gazette.js';

const name=a=>L(a.zh||a.n,a.n);
const pad=x=>String(x).padStart(2,'0');
const label=s=>L(...(shopKinds[s.kind]||['店铺','Shop']));
const element=(tag,host,classes='',caption)=>{
  const e=document.createElement(tag);
  if(classes)e.className=classes;
  if(caption!=null)e.textContent=caption;
  host.appendChild(e);return e;
};
function button(host,cl,text,handle,title){
  const b=element('button',host,cl,text);b.type='button';b.onclick=handle;
  if(title){b.title=title;b.setAttribute('aria-label',title);}
  return b;
}

const tabs=[
  ['areas','街区','Districts'],['shops','进店','Shops'],['jobs','委托','Errands'],
  ['rides','骑行','Rides'],['events','发现','Discover'],['landmarks','地标','Sights']
];
const initials={areas:'M',shops:'+',jobs:'↗',rides:'R',events:'✦',landmarks:'◆'};

export function createAtlas(ctx,api){
  const {player,nav,pause,start}=ctx;
  const {book,stories,landmarks}=api,events=stories.entries;
  const {list:locals,album}=api.locals;
  const dlg=element('dialog',document.body,'mh-atlas');
  dlg.id='island-map';dlg.setAttribute('aria-labelledby','island-title');
  const head=element('header',dlg);
  const mast=element('div',head,'mh-name');
  element('b',mast,'','M');
  element('h2',mast,'',L('曼哈顿','Manhattan')).id='island-title';
  element('small',mast,'','CITY GUIDE');
  const progress=element('div',head,'mh-counts');
  const closeButton=button(head,'mh-close','×',()=>close(),L('返回游戏','Back to game'));
  const left=element('section',dlg,'mh-side');
  const bar=element('nav',left,'mh-tabs');
  const tools=element('div',left,'mh-filter');
  const search=element('input',tools);
  search.type='search';search.setAttribute('aria-label',L('筛选地点','Filter places'));
  const types=element('select',tools);
  types.setAttribute('aria-label',L('店面类型','Shop type'));
  for(const [k,v] of [['',L('全部类型','All types')],...Object.entries(shopKinds).map(([k,v])=>[k,L(...v)])]){
    types.add(new Option(v,k));
  }
  const gallery=element('select',tools,'mh-format');gallery.hidden=true;
  gallery.setAttribute('aria-label',L('骑行发现','Ride discoveries'));
  const prints=book.prints,isPrint=o=>o.placeType==='print';
  function galleryChoices(){
    const value=gallery.value;
    gallery.replaceChildren();
    for(const [k,v] of [['artworks',L('动态街景','Kinetic art')+' '+events.length],
      ['people',L('街坊','People')+' '+album.taken.size+'/'+locals.length],
      ['portraits',L('我的相册','My photos')+' '+album.taken.size],
      ['pages',L('骑行图鉴','Field notes')+' '+prints.length],
      ['saved',L('已收集','Collected')+' '+book.ink.size],['new',L('未收集','Uncollected')],
      ...Object.entries(themes).map(([key,val])=>[key,L(...val)])]){
      gallery.add(new Option(v,k));
    }
    gallery.value=value||'artworks';
  }
  const info=element('div',left,'mh-meta');
  const results=element('div',left,'mh-results');
  const end=element('div',left,'mh-footer');
  const pane=element('div',dlg,'mh-pane');
  const canvas=element('canvas',pane);
  canvas.tabIndex=0;canvas.setAttribute('aria-label',L('拖动地图，点选街道。方向键移动，回车选点。','Pan or tap a street. Arrow keys to pan. Enter to select.'));
  const deck=element('div',pane,'mh-zoom');
  const legend=element('div',pane,'mh-legend');
  const filters=element('div',pane,'mh-shop-filter');
  const area=element('select',filters,'mh-district');
  area.setAttribute('aria-label',L('按街区查找门店','Filter shops by neighborhood'));
  filters.hidden=area.hidden=true;
  const missing=button(filters,'mh-missing',L('未盖章','Unstamped'),()=>{
    missing.setAttribute('aria-pressed',String(missing.getAttribute('aria-pressed')!=='true'));
    search.oninput();
  },L('只看未盖章的门店','Only show unstamped shops'));
  missing.setAttribute('aria-pressed','false');
  const postcard=['雪夜明信片','Postcard quest'];
  const activity=o=>o.mission?postcard:titles[o.kind];
  const queryShops=shopIndex(o=>activity(o).join(' '));
  function refreshDistricts(){
    area.replaceChildren(new Option(L('全岛门店','All shops')+' · '+book.locations.length,''));
    for(const d of book.districts){
      const earned=d.shops.filter(s=>book.wins.has(keyOf(s))).length;
      area.add(new Option(name(d)+' · '+earned+'/'+d.shops.length,d.id));
    }
  }
  const note=element('div',pane,'mh-credits','© OpenStreetMap contributors');
  const detail=element('section',dlg,'mh-detail');
  detail.setAttribute('aria-live','polite');
  const quick=element('div',dlg,'mh-quick');
  const map=streetMap(canvas,ctx,book,()=>{
    return {tab,matches,events:tab==='events'?matches:events,album,landmarks,plan,job,point};
  },select);
  const markers=new Map();
  const byTab={areas:book.districts,shops:book.locations,jobs:book.jobs,rides:courses,events:[...events,...locals,...prints],landmarks};
  const inputLabel={
    areas:L('查找街区','Find a neighborhood'),shops:L('店名、街道、玩法','Shop, street, game'),
    jobs:L('委托或街区','Errand or district'),rides:L('路线名称','Route name'),
    events:L('作品、街坊或街区','Art, people or place'),landmarks:L('查找地标','Find a sight')
  };
  let tab='areas',selected=null,selectedTab=null,job=null,plan=null,point=null,matches=[],limit=48,origin,wasOpen=false;
  for(const [key,zh,en] of tabs){
    const b=button(bar,'',L(zh,en),()=>switchTab(key));
    b.dataset.view=key;markers.set(key,b);
  }
  function crosshair(){map.focus(player.vehicle||player.pos,.93);}
  button(deck,'','+',()=>map.zoom(1.72),L('放大','Zoom in'));
  button(deck,'','−',()=>map.zoom(.58),L('缩小','Zoom out'));
  button(deck,'','◎',crosshair,L('我的位置','Locate me'));
  button(deck,'mh-wide',L('全岛','All'),()=>map.all());
  button(legend,'',L('蓝点 · 我','Blue · me'),crosshair);
  element('span',legend,'',L('绿线 · 自行车道','Green · cycleway'));
  const clean=s=>(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
  const address=(type,o)=>type==='jobs'?o.from.spawn:o.spawn||o;
  const nearest=(type,o)=>{
    const site=address(type,o);
    return o.district||districtAt(site.x,site.z);
  };
  function describe(type,o) {
    if(type==='jobs')return name(o.district)+'  ·  '+label(o.from)+' → '+label(o.to);
    if(type==='areas')return L(o.shops.length+' 处可进',o.shops.length+' open doors')+'  ·  '+o.n;
    if(type==='rides'){
      const best=book.record.get(o.id);
      const p=api.planFor(o);
      return (p?metres(p.length):'')+'  ·  '+(best?L('最佳 ','Best ')+timeLabel(best):L((o.points.length-1)+' 个计时点',(o.points.length-1)+' checkpoints'));
    }
    const d=nearest(type,o);
    if(isLocal(o))return o.street+'  ·  '+metres(distance(origin,o));
    if(isPrint(o))return name(d)+'  ·  '+L(...themes[o.kind])+'  ·  '+metres(distance(origin,o));
    if(type==='shops')return label(o)+'  ·  '+metres(distance(origin,o.spawn))+'  ·  '+L(...activity(o));
    return name(d)+'  ·  '+metres(distance(origin,address(type,o)));
  }
  function won(type,o){
    if(isLocal(o))return album.taken.has(o.id);
    return type==='areas'?book.stops.has(o.id):
      type==='shops'?book.wins.has(keyOf(o)):type==='jobs'?book.done.has(o.id):
      type==='rides'?book.record.has(o.id):type==='events'?(isPrint(o)?book.ink:book.found).has(o.id):false;
  }
  function makeRow(o){
    const b=button(results,'mh-place',null,()=>select(tab,o));
    b.classList.toggle('chosen',selected===o);
    const icon=tab==='areas'||tab==='rides'?pad(o.index+1):isPrint(o)?'◈':initials[tab];
    const photo=isLocal(o)&&album.saved(o.id);
    if(photo){
      const img=element('img',b,'mh-thumb');img.alt=L('已留影','Saved');img.src=photo;
    }else element('i',b,won(tab,o)?'mh-won':'',won(tab,o)?'✓':isLocal(o)?'◇':icon);
    const col=element('div',b);
    element('b',col,'',tab==='shops'?o.name:name(o));
    element('small',col,'',describe(tab,o));
    element('em',b,'','›');
    b.site=o;
  }
  function readPaper(direct=false,edition=album.cover){
    if(edition)openPaper(dlg,locals,album,api.meet,api.guide,close,direct,api.route.active?null:api.post,edition);
  }
  function batch(reset=true){
    if(reset){
      results.replaceChildren();results.scrollTop=0;limit=0;
      if(tab==='events'&&gallery.value==='people'&&!search.value&&
        !book.task&&!api.route.active&&!api.trial&&!api.hunt){
        if(api.news?.available)button(results,'mh-read mh-question',L('到报亭问路 · 东 36 街','Ask the news seller · East 36th'),()=>{
          if(api.kiosk())close();
        });
        if(api.coffee)button(results,'mh-read mh-coffee',L('送咖啡 · 西 42 街','The Last Cup · West 42nd'),()=>{
          if(api.matinee())close();
        });
        if(api.spray)button(results,'mh-read mh-spray',L('穿过水拱 · 佩里街','Under the Spray · Perry Street'),()=>{
          if(api.splash())close();
        });
        if(api.sail)button(results,'mh-read mh-sail',L('借一圈风 · 哥伦布环岛','A Little Wind · Columbus Circle'),()=>{
          if(api.regatta())close();
        });
        if(api.clock)button(results,'mh-read mh-hour',L('给橱窗上发条 · 东 23 街','Wind the clock · East 23rd'),()=>{
          if(api.hour())close();
        });
        if(api.railway)button(results,'mh-read mh-train',L('拍高架列车 · 西 125 街','Photograph the El · West 125th'),()=>{
          if(api.express())close();
        });
      }
      if(tab==='events'&&peopleView(gallery.value)&&!search.value){
        if(api.spray?.shows)button(results,'mh-read mh-season',L('我的水拱纪念票','My splash pass'),()=>{
          openPass(dlg,api,close,false);
        });
        if(api.sail?.shows)button(results,'mh-read mh-postcard',L('西奥的明信片','Theo’s postcard'),()=>{
          openBoat(dlg,api,close,false);
        });
        if(api.coffee?.shows)button(results,'mh-read mh-seats',L('榆树剧院的戏票','Elm Theatre tickets'),()=>{
          openTicket(dlg,api.coffee,close,false);
        });
        const edition=(item,text)=>{
          const read=button(results,item===album.train?'mh-read mh-special':'mh-read',null,()=>readPaper(false,item));
          const photo=element('img',read);photo.alt='';photo.src=item.data;
          element('span',read,'',text);
        };
        if(album.cover)edition(album.cover,L('读早报','Read the paper'));
        for(const h of album.hours||[])if(h&&h!==album.cover)
          edition(h,name(h.site));
        if(album.train&&album.train!==album.cover)
          edition(album.train,L('高架桥特刊','125 Street special'));
      }
    }
    results.querySelector('.mh-more')?.remove();
    const next=Math.min(limit+48,matches.length);
    for(;limit<next;limit++)makeRow(matches[limit]);
    if(limit<matches.length)button(results,'mh-more',L('加载更多','More places'),()=>batch(false));
  }
  function refresh(){
    const q=clean(search.value),kind=tab==='shops'?types.value:'';
    const moreStamps=tab==='shops'&&missing.getAttribute('aria-pressed')==='true';
    const shops=tab==='shops'&&queryShops(q);
    const items=byTab[tab].filter(o=>{
      if(kind&&o.kind!==kind)return false;
      if(tab==='shops'){
        if(area.value&&o.district.id!==area.value)return false;
        if(moreStamps&&book.wins.has(keyOf(o)))return false;
        return !shops||shops.matches(o);
      }
      if(tab==='events'){
        const cat=gallery.value;
        if(peopleView(cat)){
          if(!isLocal(o)||cat==='portraits'&&!album.taken.has(o.id))return false;
        }else{
          if(isLocal(o)||(cat==='artworks')===isPrint(o))return false;
          if(cat==='saved'&&!book.ink.has(o.id)||cat==='new'&&book.ink.has(o.id))return false;
          if(themes[cat]&&o.kind!==cat)return false;
        }
      }
      if(!q)return true;
      const d=nearest(tab,o);
      return clean([o.zh,o.n,d.n,d.zh,o.street,o.name,o.streetName,o.kind,o.author,o.alias,o.year].join(' ')).includes(q);
    });
    const metric=tab==='shops'||tab==='landmarks'||tab==='jobs'||tab==='events';
    if(metric)items.sort((a,b)=>(shops&&Number(shops.exact(b))-Number(shops.exact(a)))||
      distance(origin,address(tab,a))-distance(origin,address(tab,b)));
    const exact=shops&&items.length&&shops.exact(items[0]);
    matches=items;batch();
    info.textContent=L('找到 '+items.length+' 项',items.length+' results')+
      (exact?L('　同名优先','  ·  Exact name first'):metric?L('　按距离排列','  ·  Nearest first'):tab==='areas'?L('　从南到北','  ·  South to north'):L('　可重试','  ·  Replayable'));
    if(tab==='events'&&peopleView(gallery.value)){
      info.textContent=L('纪念卡 ','Prints ')+totals(album).join('/')+'  ·  '+L('每人保留最近一张','Latest photo per person');
    }else if(tab==='events'&&gallery.value!=='artworks')info.textContent=L('骑行图鉴 ','Field notes  ')+book.ink.size+'/'+prints.length+'   ·   '+L('街区 ','Districts  ')+book.printed.size+'/'+book.districts.length;
    if(!matches.length)element('p',results,'mh-empty',tab==='events'&&gallery.value==='portraits'&&!album.taken.size?
      L('先选择「街坊」，骑近时响铃，就能拍下第一张照片。','Select People. Ride up and ring your bell to take a photo.'):
      tab==='events'&&gallery.value==='saved'&&!book.ink.size?
      L('选择骑行图鉴，骑过紫色圆章就能收集。','Choose Field notes and ride through a violet stamp.'):
      moreStamps?L('这里没有符合条件的未盖章门店。取消「未盖章」或换个街区。','No unstamped shops match. Turn off Unstamped or change the search.'):
      L('没有匹配项。试试街区名或英文街名。','Try another neighborhood or street name.'));
    map.queue();
  }
  function highlight(){
    for(const b of results.children)b.classList.toggle('chosen',b.site===selected);
  }
  function switchTab(key,pick=true){
    tab=key;
    for(const [id,b] of markers)b.setAttribute('aria-pressed',id===key?'true':'false');
    dlg.dataset.view=key;
    filters.hidden=area.hidden=key!=='shops';area.value='';
    missing.setAttribute('aria-pressed','false');
    legend.hidden=!area.hidden;
    search.value='';types.value='';types.hidden=key!=='shops';search.placeholder=inputLabel[key];
    gallery.hidden=key!=='events'||!prints.length;
    gallery.value='artworks';
    refresh();bar.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    if(pick)select(tab,tab==='areas'?book.districts[districtHere(origin.x,origin.z).index]:matches[0]);
  }
  function act(text,fn,primary=false){
    return button(quick,primary?'mh-primary':'',text,()=>{
      if(fn()!==false)close();
      else {const alert=detail.querySelector('p');if(alert)alert.textContent=L('附近没有安全落点，请停车或换一条街试试。','Stop the car or pick another nearby street.');}
    });
  }
  const byBike=()=>L('从这里骑行','Ride here');
  const navigate=()=>L('导航过去','Directions');
  const guideTo=p=>act(navigate(),()=>api.guide(p));
  function trailButton(district,entry){
    const unclaimed=prints.filter(t=>t.district.id===district.id&&!book.ink.has(t.id));
    if(!unclaimed.length)return;
    const count=Math.min(5,unclaimed.length);
    act(L('漫骑集章 · '+count+' 站',count+'-stop trail'),()=>api.beginHunt(district,entry));
  }
  function select(type,o,keep=false){
    if(!o)return;
    if(tab!==type&&type!=='point')switchTab(type,false);
    selected=o;selectedTab=type;plan=job=point=null;highlight();
    detail.replaceChildren();quick.replaceChildren();
    let title=name(o),subtitle='',line='',titleNumber='';
    if(type==='areas'){
      point=o;titleNumber=pad(o.index+1);
      const doors=o.shops.length;
      subtitle=doors+' '+L('处开放','open doors')+'  /  '+o.n;
      line=L(o.line,o.hint);
      act(byBike(),()=>api.travel(o,true),true);
      if(api.spray?.stops.has(o.id)&&!book.task&&!api.route.active&&!api.trial&&!api.hunt)
        act((api.spray.stamps.has(o.id)?'✓ ':'')+L('穿过水拱','Under the Spray'),()=>api.splash(o.id));
      const j=book.jobs.find(j=>j.id===o.id);
      if(j)button(quick,'',L('看看委托','Errand'),()=>select('jobs',j));
      button(quick,'',L('附近店铺','Shops'),()=>{
        switchTab('shops',false);area.value=o.id;refresh();
        const s=matches.find(s=>s.district.id===o.id);if(s)select('shops',s);
      });
      trailButton(o);
      if(!keep)map.focus(o,.39);
    }else if(type==='shops'){
      point=o.spawn;title=o.name;subtitle=name(o.district)+' / '+label(o);
      line=(o.mission?L('雪夜明信片任务','Postcard quest'):
        ctx.useTouch?L('走到柜台，点按「挑战」','Walk to the counter and tap Play'):L('走进店里，在柜台按 Q','Walk to the counter and press Q'))+
        '  ·  '+o.street;
      act(L('前往门口','Go to door'),()=>api.visit(o),true);
      guideTo(o);
      act(byBike(),()=>api.travel(o.spawn,true));
      if(!keep)map.focus(o.spawn,1.08);
    }else if(type==='jobs'){
      job=o;titleNumber=pad(o.district.index+1);
      subtitle=name(o.district)+'  /  '+o.from.name+' → '+o.to.name;
      line=L(o.blurb,o.detail);
      if(book.task===o){
        line=L('第 '+(book.stage+1)+' 站 · ','Stop '+(book.stage+1)+' · ')+book.target.name+'   '+line;
        act(L('导航过去','Directions'),()=>api.guide(book.target),true);
        act(L('前往门口','Go to door'),()=>api.visit(book.target));
        act(L('放下委托','Leave errand'),()=>api.abandon());
      }else{
        act(book.task?L('切换委托并出发','Switch errand'):L('从第一家店开始','Start at door'),()=>api.begin(o,true),true);
        act(book.task?L('换单后自行前往','Switch & navigate'):L('自行前往','Start nearby'),()=>api.begin(o,false));
      }
      if(!keep)map.fit([o.to.spawn,o.from.spawn]);
    }else if(type==='rides'){
      plan=api.planFor(o);titleNumber='R'+pad(o.index+1);
      subtitle=describe(type,o);
      line=L(o.line,o.hint);
      if(plan){
        act(api.trial?.plan===plan&&!api.trial.coach?L('重新计时','Restart'):L('开始计时','Time trial'),()=>api.race(o),true);
        act(L('轻松跟骑','Guided ride'),()=>api.race(o,true));
        act(L('自由骑行','Free ride'),()=>api.travel(plan.gates[0],true));
        if(o.id==='perry'&&!api.route.active)act(L('沿街送报','Paper route'),api.post);
        if(!keep)map.fit(plan.gates);
      }
    }else if(type==='events'&&isLocal(o)){
      point=o;titleNumber=pad(o.index+1);
      const run=edition(o,album);
      subtitle=o.street+'  ·  '+(run.complete?name(run)+L('纪念卡 ✓',' print ✓'):
        name(run)+L('纪念卡 ',' print ')+run.count+'/5');
      const photo=album.saved(o.id);
      const artist=o.kind==='wash';
      line=artist&&album.negative&&!album.saved(o.id,true)?
        L('骑到画架前响铃，画家会把你的骑行照画成版画。','Ring at the easel to turn your last ride photo into a print.'):
        photo?voice(o):directions(o,ctx.useTouch);
      if(photo){
        const hang=api.lab?page=>api.exhibit(page,true):null;
        const view=()=>openPrint(dlg,locals,album,o,false,hang,close);
        const thumb=button(detail,'mh-print',null,view,L('放大照片','Enlarge photo'));
        const image=element('img',thumb);image.alt=title;image.src=photo;
        button(quick,'mh-primary',L('查看照片','View photo'),view);
        if((artist||o.kind==='lens')&&album.saved(o.id,true)){
          button(quick,'mh-rider-print',artist?L('看画作','My print'):L('看骑行照','My ride'),()=>openPrint(dlg,locals,album,o,true,hang,close));
        }
        if(api.lab)act(L('去照相馆看展','Show in photo lab'),()=>api.exhibit(o));
      }
      act(L('骑去看看','Ride there'),()=>api.meet(o),!photo);
      if(o.key==='wall'&&locals.lantern)act(L('华尔街露天影院','Wall Street Cinema'),api.cinema);
      guideTo(o);
      if(!keep)map.focus(o,.82);
    }else if(type==='events'&&isPrint(o)){
      point=o;titleNumber='Nº '+String(o.index+1).padStart(3,'0');
      subtitle=name(o.district)+(o.street?'  /  '+o.street:'');
      const owned=won(type,o);
      line=inkCaption(o)+'   ·   '+(owned?L('已收藏图鉴 ','In your book ')+book.ink.size+'/'+prints.length:
        L('骑过紫色圆章，收集这处地点的图鉴。','Ride through the violet stamp to collect this field note.'));
      if(owned)button(quick,'mh-primary',L('保存骑行卡','Save ride card'),()=>fieldCard(book,o,ctx.city.island.shore));
      act(L('骑去看看','Ride to it'),()=>api.approach(o),!owned);
      guideTo(o);
      if(!owned)trailButton(o.district,o);
      if(!keep)map.focus(o,.74);
    }else if(type==='events'){
      point=o;subtitle=name(nearest(type,o))+'  /  '+L('街头装置','Kinetic art');
      line=won(type,o)?L(o.detail,o.description):ctx.useTouch?
        L('骑近装置，点按「响铃」，看看会发生什么。','Ride up and tap Bell to see what happens.'):
        L('骑近装置，观察它的变化。按 L 响铃。','Approach by bike. Ring the bell with L.');
      act(L('骑去看看','Ride to it'),()=>api.approach(o),true);
      guideTo(o);
      if(!keep)map.focus(o,.64);
    }else{
      point=o;
      const spot=type==='point'?api.point(o):o;
      if(type==='point'){
        title=spot?.n||L('地图落点','Dropped pin');
        subtitle=name(districtAt(o.x,o.z));
        line=spot?L('就近选择连通的地面道路。','Starts on a nearby connected street.'):L('这处离道路较远，请在岛内重新选点。','Choose a point closer to the street network.');
      }else{
        subtitle=name(nearest(type,o))+'  /  '+L('明信片','Postcard');
        line=L('在地标附近按 P，拍张明信片。','Press P near the site to take a postcard.');
      }
      if(spot){act(byBike(),()=>api.travel(spot,true),true);act(L('在这里步行','Walk here'),()=>api.travel(spot,false));guideTo(spot);}
      if(!keep&&(type!=='point'||!spot))map.focus(o,type==='point'?undefined:.66);
    }
    if(type==='events'&&isPrint(o)&&won(type,o))inkBadge(element('canvas',detail,'mh-ticket'),o);
    const block=element('div',detail,'mh-copy');
    const heading=element('div',block,'mh-heading');
    if(titleNumber)element('span',heading,'',titleNumber);
    element('h3',heading,'',title);
    element('small',heading,'',subtitle);
    if(type==='shops')doorLink(heading,o,EN);
    element('p',block,'',line);
    map.queue();
  }
  function footer(){
    end.replaceChildren();
    if(api.trial||nav.dest)button(end,'mh-stop',api.trial?.coach?L('结束跟骑','End tour'):api.trial?L('结束计时','End race'):L('停止导航','Stop route'),()=>{api.cancel();footer();select(selectedTab,selected,true);});
    button(end,'',L('昼夜','Day/night'),e=>{api.daylight(!ctx.nightNow());e.currentTarget.textContent=ctx.nightNow()?L('切换白天','Go to day'):L('切换夜晚','Go to night');});
    const season=()=>ctx.env.uSnow.value?L('换到秋日','Autumn'):ctx.env.uAutumn.value?L('换到夏日','Summer'):L('换到冬雪','Winter');
    button(end,'',season(),e=>{
      api.weather(!ctx.env.uSnow.value&&!ctx.env.uAutumn.value,!!ctx.env.uSnow.value);
      e.currentTarget.textContent=season();
    });
  }
  function close(){
    if(!dlg.open)return;
    dlg.close();
    dlg.classList.remove('mh-reading');
    if(wasOpen)start();
  }
  function open(key){
    if(dlg.open)return;
    wasOpen=player.active;pause();
    const p=player.vehicle||player.pos;
    origin={x:p.x,z:p.z};
    album.finish();
    // The street shortcut exits straight back to the rider. Keep one pause /
    // focus owner, without building the concealed map or decoding the album.
    const paper=key==='morning'&&!!album.cover;
    const ticket=key==='ticket'&&!!api.coffee?.shows;
    const boat=key==='boat'&&!!api.sail?.shows;
    const spray=key==='spray'&&!!api.spray?.last;
    dlg.classList.toggle('mh-reading',!!(paper||ticket||boat||spray));
    dlg.showModal();
    if(spray){openPass(dlg,api,close,true);return;}
    if(boat){openBoat(dlg,api,close,true);return;}
    if(ticket){openTicket(dlg,api.coffee,close,true);return;}
    if(paper){readPaper(true);return;}
    galleryChoices();refreshDistricts();
    progress.replaceChildren();
    for(const [text,total] of [
      [L('街区','Districts'),book.stops.size+'/'+book.districts.length],
      [L('店内印章','Stamps'),book.wins.size+'/'+book.locations.length],
      [L('委托','Jobs'),book.done.size+'/'+book.jobs.length],
      [L('街景','Art'),book.found.size+'/'+events.length],
      [L('骑行','Ridden'),metres(book.total)]]){
      const p=element('span',progress);
      element('b',p,'',total);element('small',p,'',text);
    }
    const browse=()=>{
      switchTab('events',false);
      gallery.value='people';gallery.onchange();
    };
    const people=button(progress,'mh-people',null,browse,L('街坊相册','Street album'));
    element('b',people,'',album.taken.size+'/'+locals.length);
    element('small',people,'',L('街坊 ›','People ›'));
    if(!book.saved)element('small',progress,'',L('仅本次','Session only'));
    footer();map.resize();
    if(key==='people'||key==='morning')browse();
    else if(key)switchTab(key);
    else if(api.trial)select('rides',api.trial.plan.course);
    else if(book.task)select('jobs',book.task);
    else {
      switchTab('areas',false);
      select('areas',book.districts[districtHere(p.x,p.z).index],true);
      map.focus(p,.26);
    }
    closeButton.focus({preventScroll:true});
  }
  dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  dlg.addEventListener('keydown',e=>{
    if(e.target!==search&&e.code==='KeyI'&&!e.repeat){e.preventDefault();close();}
    e.stopPropagation();
  });
  area.onchange=search.oninput=types.onchange=()=>{refresh();if(matches.length)select(tab,matches[0]);else{quick.replaceChildren();detail.replaceChildren();plan=job=point=null;}};
  gallery.onchange=()=>{search.value='';search.oninput();};
  search.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&matches.length){select(tab,matches[0]);search.blur();}};
  window.addEventListener('resize',()=>{if(dlg.open&&!dlg.classList.contains('mh-reading')){map.resize();map.queue();}});
  return {open,close,get active(){return dlg.open;},get current(){return selected;}};
}
