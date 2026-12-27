// Five real gameplay portraits per print. Stable venue keys make the
// printed order independent of the distance sort in the map.
const runs=[
  ['佩里街','Perry Street','#18524c','village perry-west perry-snap perry-ink perry-east'],
  ['下城港湾','The Harbor','#205174','battery wall wtc seaport tribeca'],
  ['街巷漫游','Side Streets','#873f32','chinatown les soho east greenwich'],
  ['从花市到画廊','Market to Gallery','#765133','union flatiron chelsea yards korea'],
  ['中城街角','Midtown Corners','#4d3860','murray times kitchen fifty turtle'],
  ['中央公园两侧','Around the Park','#39553c','lincoln ues uws park mile'],
  ['一路向北','Going North','#315076','york valley spanish columbia harlem'],
  ['高地的风','The Heights','#863c37','hamilton sugar washington fort inwood'],
  ['街角搭档','Partners on the Block','#9a451e','seaport-wind chinatown-kick greenwich-chess east-pass harlem-rope']
].map(([zh,n,ink,keys],i)=>({zh,n,ink,keys:keys.split(' '),no:String(i+1).padStart(2,'0')}));
const byKey=new Map(runs.flatMap(r=>r.keys.map(k=>[k,r])));
export function edition(site,album){
  const r=byKey.get(site.key);
  if(!r)return null;
  const missing=r.keys.filter(k=>!album.taken.has('local-'+k));
  return {...r,count:r.keys.length-missing.length,next:missing[0],complete:missing.length===0};
}
export function totals(album){
  return [runs.filter(r=>r.keys.every(k=>album.taken.has('local-'+k))).length,runs.length];
}

// The paper sends you on to the missing people on the same sheet first.
// A doorstep greeting is a bonus photograph outside the numbered set.
export function nextPortrait(list,album,site){
  if(site.kind==='clock'){
    const rightTurn=list.find(s=>s.key==='flatiron');
    if(rightTurn)return rightTurn;
  }
  if(site.kind==='rail'){
    const corner=list.find(s=>s.key==='harlem-rope');
    if(corner)return corner;
  }
  const key=edition(site.kind==='reader'?{key:'village'}:site,album)?.next;
  return list.find(s=>s.key===key)||
    list.find(s=>!album.taken.has(s.id))||
    list.find(s=>s.key===(album.negative?'perry-ink':'perry-snap')&&s!==site)||
    list.find(s=>s.kind==='lens'&&s!==site);
}
