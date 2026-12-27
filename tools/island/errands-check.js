// Called by the Playwright driver. This probe only reads public game and UI
// state. It never moves the player, starts a quest, calls a game action,
// edits localStorage, pauses the simulation or changes traffic.
({kind, job, leg = 'from'}) => {
  const {island,rooms,player,nav,cycle}=window.__game;
  const book=island.book;
  const {x,y,z}=player.pos;
  const entry=book.jobs.find(j=>j.id===job);
  const shop=entry?.[leg];
  const text=sel=>document.querySelector(sel)?.innerText||'';
  const modal=sel=>document.querySelector(sel)?.open??false;
  const wrap=a=>a-Math.round(a/(Math.PI*2))*Math.PI*2;
  const fmt=a=>Math.round(a*1e3)/1e3;
  if(kind==='catalog'){
    const place=s=>({
      id:s.id,kind:s.kind,name:s.name,seed:s.seed,district:s.district.id,
      street:s.street,spawn:s.spawn,door:s.door,
      live:!!(s.host!=null&&s.enterable&&s.face&&s.counter&&!s.mission&&book.sites.get(s.id)===s),
    });
    return {bundle:document.querySelector('script[type="module"]')?.getAttribute('src'),
      touch:!!document.querySelector('#pad'),lang:document.documentElement.lang,
      shops:island.shops.length,all:book.locations.length,
      jobs:book.jobs.map(j=>({id:j.id,zh:j.zh,n:j.n,blurb:j.blurb,detail:j.detail,
        from:place(j.from),to:place(j.to),gap:fmt(Math.hypot(j.to.spawn.x-j.from.spawn.x,j.to.spawn.z-j.from.spawn.z))}))};
  }
  if(kind==='ledger'){
    return {wins:[...book.wins],visits:[...book.visits],done:[...book.done],
      stops:[...book.stops],total:book.total,saved:book.saved,
      stage:book.stage,task:book.task?.id??'',target:book.target?.id??'',
      current:island.atlas?.current?.id??'',stamp:text('.mh-counts')};
  }
  if(kind==='menu'){
    const rows=[...document.querySelectorAll('.mh-place')];
    const ui=[...document.querySelectorAll('.mh-quick button,.mh-tabs button,.mh-close,.mh-detail h3,.mh-detail p')];
    const crop=ui.map(el=>{
      const r=el.getBoundingClientRect();
      return {text:el.innerText,clip:el.clientWidth+2<el.scrollWidth||el.clientHeight+2<el.scrollHeight,
        off:r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1};
    }).filter(m=>m.clip||m.off);
    return {tab:document.querySelector('#island-map').dataset.view,
      title:text('.mh-detail h3'),details:text('.mh-detail'),counts:text('.mh-counts'),
      buttons:[...document.querySelectorAll('.mh-quick button')].map(b=>b.textContent),
      current:island.atlas.current?.id??'',finished:rows.filter(b=>b.querySelector('.mh-won')).map(b=>b.site?.id),
      ids:rows.map(b=>b.site?.id),crop};
  }
  const u=shop?shop.u(x,z):0,d=shop?shop.d(x,z):0;
  const basic={x:fmt(x),z:fmt(z),y:fmt(y),yaw:fmt(player.yaw),mode:player.mode,active:player.active,
    u:fmt(u),d:fmt(d),gap:shop?fmt(Math.hypot(x-shop.spawn.x,z-shop.spawn.z)):null,
    face:shop?fmt(wrap(shop.spawn.yaw-player.yaw)):null,
    desk:rooms.desk?.id??'',shop:rooms.inside?.id??'',ground:player.onGround,
    ride:player.cycling,why:cycle.reason,speed:fmt(player.speed),bike:fmt(cycle.distance)};
  if(kind==='pos')return basic;
  return {...basic,task:book.task?.id??'',stage:book.stage,target:book.target?.id??'',
    stamp:book.wins.has(shop?.id),visited:book.visits.has(shop?.id),done:book.done.has(job),
    route:nav.dest?.key??'',legs:nav.route?.legs?.length||0,points:nav.route?.pts?.length||0,
    reached:!!nav.route,guide:text('.mh-turn:not([hidden])'),hud:text('.mh-street:not([hidden])'),
    doneCount:book.done.size,wins:book.wins.size,saved:book.saved,
    atlas:modal('#island-map'),puzzle:modal('.market-trade'),won:!!document.querySelector('.trade-complete[open]'),
    feedback:text('.trade-feedback'),toast:text('#toast.show')};
}
