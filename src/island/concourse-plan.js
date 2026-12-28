// 200 Park Avenue. Work in the same surveyed street coordinates as
// the arch on the opposite side of 45th. Positive v points downtown.
import {place,local} from './park-arch-plan.js';

export const street=52.42,axis=7.1,bay=9.85,half=bay*4.5;
export const wall=58.79,soffit=6.68,postDepth=53.25;
export const piers=Array.from({length:10},(_,i)=>axis+(i-4.5)*bay);

export function planLobby(city){
  if(!city?.island)return;
  const index=city.landmarks?.findIndex(l=>l.id==='metlife');
  if(!(index>=0))return;
  const lm=city.landmarks[index];
  if(lm.x!==619.1||lm.z!==331.1||lm.h!==246||lm.L!==112.9||lm.W!==90.8||lm.a!==2.078)return;
  const parts=city.buildings.filter(b=>b.lm===index);
  if(parts.length!==3||parts.some(b=>b.gameShop))return;
  const podium=parts.find(b=>!b.m&&b.h===30);
  const tower=parts.find(b=>b.m===38&&b.h===246);
  const deck=parts.find(b=>b.m===30&&b.h===38);
  if(!podium||!tower||!deck||podium.p.length!==48||tower.p.length!==24)return;
  const ring=b=>{
    const pts=[];
    for(let i=0;i<b.p.length;i+=2)pts.push(local(b.p[i],b.p[i+1]));
    return pts;
  };
  const foot=ring(podium);
  if(Math.abs(foot[0][1]-52.29)>.05||Math.abs(foot[2][0]+38.18)>.05||
     Math.abs(foot[19][0]-52.51)>.05||Math.abs(foot[21][1]-52.53)>.05)return;
  if(city.island.shops?.some(d=>{
    const [u,v]=local(d.x,d.z);
    return Math.abs(u-axis)<49&&v>51&&v<62;
  }))return;
  const sides=foot.slice(3,20);
  const base=[[-38.18,wall],...sides,[52.42,wall]];
  const solids=[];
  const block=(x0,x1,z0,z1,m,h)=>solids.push({
    p:[...place(x0,z0),...place(x0,z1),...place(x1,z1),...place(x1,z0)],m,h
  });
  // The unbroken glazed wall is recessed. A bike can cross the full
  // block behind the ten columns. Keep the canopy above the footpath.
  block(-38.18,52.42,street,wall+.01,soffit,30);
  block(-9.1,23.3,49.96,street,5.48,5.96);
  for(const x of piers)block(x-.82,x+.82,postDepth-.75,postDepth+.75,0,soffit);
  return {index,podium,base,solids,deck:ring(deck),tower:ring(tower)};
}

export function lobbyBodies(out,plan){
  const i=out.indexOf(plan.podium);
  if(i<0)return;
  out[i]={...plan.podium,p:plan.base.flatMap(([x,z])=>place(x,z))};
  out.push(...plan.solids);
}
