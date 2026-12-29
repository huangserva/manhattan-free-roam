// Places that only exist in this story. Keep these separate from OSM so
// they never leak into the source map, the film exporter or another city.
import {inFrameArea} from './album-places.js';
import {itinerary,within} from './encounters-route.js';

export function districtPlaces(sites = []) {
  const chinese = itinerary((zh,en)=>zh);
  const english = itinerary((zh,en)=>en);
  const entries = english.map(({x,y,z,id,air,title,district,r},i)=>({
    x,z,n:title,zh:chinese[i].title,placeType:'discovery',spot:english[i],
    alias:[district,chinese[i].district].join(' '),
    ...(air || id==='roof' ? {altitude:y} : {}),
    reach:Math.min(r*.8,32)
  }));
  for (const shop of sites) {
    const label = {1:'书店',4:'玩具店',10:'印刷品店'}[shop.id];
    if (!label) continue;
    // Goals are outside the door so a navigation beam never covers a game.
    const n=(shop.name||shop.root.name).replace(/\s+/g,' ');
    entries.push({
      n,zh:label,placeType:'stamp',alias:({1:'books bookshop bookstore',4:'toy toys train milo',10:'prints printshop stamp postcard 印刷店'})[shop.id],
      x:shop.x+Math.sin(shop.heading)*2.56,z:shop.z+Math.cos(shop.heading)*2.56,reach:3.8
    });
  }
  return entries;
}

// Searching for an activity should guide you to a position where it can
// start, including the right street, altitude and mode of travel.
export function hasArrived(place, pos, mode, d=Math.hypot(pos.x-place.x,pos.z-place.z)) {
  if(place.placeType==='photo')return inFrameArea(place,pos);
  const spot=place.spot;
  if (!spot) return d < (place.reach ?? 45) &&
    (place.placeType !== 'stamp' || (mode==='walk' && (pos.y ?? 0)<5));
  if (!within(spot,pos,mode)) return false;
  if (spot.id==='spire') return d>=30 && pos.y>=380 && pos.y<=490;
  if (spot.id==='post') return true;
  return d < (place.reach ?? 45);
}

export function placeMatches(places, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const hits = [];
  for (const p of places) {
    const en = p.n.toLowerCase(), zh = p.zh?.toLowerCase();
    let score = 0;
    if (en.startsWith(q) || zh?.startsWith(q)) score = 100;
    else if (zh?.includes(q)) score = 60;
    else if (en.includes(q)) score = 50;
    else if (p.alias?.toLowerCase().includes(q)) score = 37;
    if (!score) continue;
    if (p.placeType === 'stamp') score += 30;
    if (en===q || zh===q) score += 60;
    hits.push({p, score:score+(p.star||p.zh?45:0)+Math.min(p.h||0,450)/12-en.length*.15});
  }
  return hits.sort((a,b)=>b.score-a.score).slice(0,8).map(hit=>hit.p);
}
