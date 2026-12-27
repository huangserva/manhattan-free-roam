// Game locations, not device locations. All positions come from the loaded
// city or the same metric grid as the winter route.
import {grid} from '../xmas-circuit.js';

const names = {
  chrysler:['克莱斯勒大厦','Chrysler Building'],
  grandcentral:['中央车站','Grand Central Terminal'],
  stpatricks:['圣帕特里克大教堂','St. Patrick’s Cathedral'],
  library:['纽约公共图书馆','New York Public Library'],
  flatiron:['熨斗大厦','Flatiron Building'],
  vessel:['哈德逊广场 · Vessel','Vessel'],
  intrepid:['无畏号','USS Intrepid'],
  empirestate:['帝国大厦','Empire State Building'],
  onevanderbilt:['范德比尔特一号','One Vanderbilt'],
  rockefeller30:['洛克菲勒广场 30 号','30 Rockefeller Plaza'],
  bankofamerica:['美国银行大厦','Bank of America Tower'],
  metlife:['大都会人寿大厦','MetLife Building'],
  citigroup:['花旗中心','Citigroup Center'],
  nytimes:['纽约时报大厦','The New York Times Building'],
  hudsonyards30:['哈德逊广场 30 号','30 Hudson Yards'],
  park432:['公园大道 432 号','432 Park Avenue'],
  centralparktower:['中央公园塔','Central Park Tower'],
  one57:['西 57 街 · One57','One57'],
  steinway111:['施坦威大厦','111 West 57th Street'],
  moma53:['西 53 街 53 号','53 West 53'],
  jpmorgan270:['公园大道 270 号','270 Park Avenue'],
  hearst:['赫斯特大厦','Hearst Tower'],
  helmsley:['赫尔姆斯利大厦','Helmsley Building'],
  metlifetower:['大都会人寿钟楼','Met Life Tower'],
  nylife:['纽约人寿大厦','New York Life Building'],
  deutschebank:['德意志银行中心','Deutsche Bank Center'],
  trump:['特朗普大厦','Trump Tower'],
  chanin:['查宁大厦','Chanin Building'],
  gebuilding:['通用电气大厦','General Electric Building'],
  waldorf:['华尔道夫酒店','Waldorf Astoria'],
  lipstick:['口红大厦','Lipstick Building'],
  madison550:['麦迪逊大道 550 号','550 Madison Avenue'],
  worldwide:['环球广场一号','One Worldwide Plaza'],
  cityspire:['城市之巅','CitySpire Center'],
  via57:['西 57 街 · VIA','VIA 57 West'],
  hudsonyards15:['哈德逊广场 15 号','15 Hudson Yards'],
  spiral:['螺旋大厦','The Spiral'],
  shed:['哈德逊广场 · 艺术中心','The Shed'],
  onetimessquare:['时代广场一号','One Times Square'],
  msg:['麦迪逊广场花园','Madison Square Garden'],
  unsecretariat:['联合国秘书处大楼','United Nations Secretariat'],
  plaza:['广场饭店','The Plaza'],
  carnegie:['卡内基音乐厅','Carnegie Hall'],
  metopera:['大都会歌剧院','Metropolitan Opera House'],
  grace:['格雷斯大厦','Grace Building']
};

// A mark records the vicinity, not whether a building is in the photograph.
// Several sites may qualify from the same viewpoint. Players pick the label.
export function albumPlaces(landmarks,icons=[]) {
  const list=[];
  const street = (id,zh,n,[x,y,z],reach) => list.push({
    id,zh,n,x,z,reach,placeType:'photo',special:true,
    ...(y>100 ? {altitude:y} : {})
  });
  street('west50','西 50 街','West 50th Street',grid(-138,47,0),34);
  street('mercury','水星剧院','Mercury Theatre',grid(-78.53,47,0),28);
  street('gardens','天使长廊','Channel Gardens',grid(56,0,0),43);
  street('market','冬季市集','Winter Market',grid(4,23,0),26);
  street('deck','烟囱屋顶','Chimney Rooftop',[655.74,192,-289.43],33);
  street('w48','西 48 街与百老汇','West 48th & Broadway',[-69.1,0,-399.5],43);
  for (const tower of landmarks) {
    if(!Object.hasOwn(names,tower.id))continue;
    const {x,z,id,h,L,W}=tower, [zh,n]=names[id];
    list.push({id,zh,n,x,z,h,reach:Math.hypot(L,W)/2+65,placeType:'photo'});
  }
  for(const {id,n,zh,x,z,h,view} of icons){
    list.push({id:'isle-'+id,n,zh,x,z,h,reach:Math.max(72,Math.hypot(view[0],view[2])+28),placeType:'photo'});
  }
  return list;
}

// A photo of the rooftop must be taken at rooftop height. The others may
// be taken anywhere from the ground to slightly above the local skyline.
export function photoHeightLimit(site) {
  return site.altitude!=null ? site.altitude+28 : site.special ? 42 : site.h+95;
}

export function inFrameArea(site,pos) {
  const y=pos.y??0;
  if(y>photoHeightLimit(site) || (site.altitude!=null && y<site.altitude-28))return false;
  return Math.hypot(pos.x-site.x,pos.z-site.z)<=site.reach;
}

export function destinations(list,pos) {
  return list.map(site=>({
    site, near:inFrameArea(site,pos),
    distance:Math.round(Math.hypot(site.x-pos.x,site.z-pos.z,(site.altitude??Math.min(pos.y??0,photoHeightLimit(site)))-(pos.y??0)))
  })).sort((a,b)=>b.near-a.near || (a.near ? Number(!!b.site.special)-Number(!!a.site.special) : 0) || a.distance-b.distance);
}
