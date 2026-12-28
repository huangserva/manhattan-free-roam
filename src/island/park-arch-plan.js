// Park Avenue / 46th St. The road, tower, service passages and wings have
// different centre lines in the city file. X points along 46th; positive Z
// points toward Grand Central. Keep the street elevations used by this map.
export const site={x:665.9,z:233,angle:.512};
const a=Math.cos(site.angle),b=Math.sin(site.angle);
export const place=(u,v)=>[site.x+a*u-b*v,site.z+b*u+a*v];
export function local(x,z){
  const u=x-site.x,v=z-site.z;
  return [a*u+b*v,a*v-b*u];
}
export const south=30.02,north=-25.88,end=16.64;
export const ranges=[[-52,-16.91],[-12.97,-12.11],[-1.49,13.72],[24.36,25.4],[30.6,52]];
export const back=ranges.map(([l,r])=>[Math.max(-37.90,l),Math.min(35.56,r)]);
export const openings=ranges.slice(1).map(([right],i)=>{
  const left=ranges[i][1];
  return {x:(left+right)*.5,r:(right-left)*.5,road:i===1||i===2,spring:i===1||i===2?8.13:4.8};
});

function prism(x0,x1,z0,z1,m,h){
  return {p:[...place(x0,z0),...place(x0,z1),...place(x1,z1),...place(x1,z0)],m,h};
}

// In this block both walks run under the building. Wall lights replace
// the standard freestanding posts without reseeding the rest of the city.
export function sconce(X,Z){
  if(Math.abs(X-site.x)>51||Math.abs(Z-site.z)>47)return;
  const [x,z]=local(X,Z);
  if(z<north-.2||z>south)return;
  for(const q of openings)if(Math.abs(x-q.x)<=q.r+.1){
    const u=q.x+(x<q.x?-1:1)*(q.r-.214);
    const [x1,z1]=place(u,z>23?29.52:-23+6*Math.max(0,Math.min(6,Math.round((z+23)/6))));
    return [x1,q.road?4.52:3.09,z1];
  }
}

// A small street tree is retained in front of the clock instead of
// obscuring the moving installation. All other planting stays in place.
export function clearClock(trees){
  for(let i=0;i<trees.length;i+=3){
    if(Math.abs(trees[i]-site.x)>28||Math.abs(trees[i+1]-site.z)>30)continue;
    const [x,z]=local(trees[i],trees[i+1]);
    if(Math.abs(x-8.5)<.29&&Math.abs(z+30.9)<.33)
      trees[i+2]=Math.min(trees[i+2],.54);
  }
}

// A faster rider can otherwise be stuck behind a walker for the entire
// length of the gallery. Offer a short lateral step within the same walk.
// steerWalker still checks the swept step against walls, cars and tyres.
export function makeRoom(player,person,step,x,z){
  const bike=player.cycle;
  if(!(bike.rolling||bike.speed>.5||bike.wait>0||bike.ring>0)||bike.speed<-.12||
    Math.abs(player.pos.x-site.x)>61||Math.abs(player.pos.z-site.z)>61||
    Math.abs(person.y-player.pos.y+1.7)>1.24)return;
  const [px,pz]=local(player.pos.x,player.pos.z),[u,v]=local(person.x,person.z);
  const dz=-Math.cos(player.yaw-site.angle);
  if(Math.abs(dz)<.94||v<north-2.9||v>south+.1)return;
  const ahead=(v-pz)/dz;
  if(ahead< -1.5||ahead>Math.min(12,5+bike.speed*.87))return;
  const bay=u<0?openings[0]:openings[3];
  if(Math.max(Math.abs(px-bay.x),Math.abs(u-bay.x))>bay.r)return;
  const line=px+Math.sin(player.yaw-site.angle)*ahead;
  const side=u-line,sign=Math.sign(side||bay.x-line||1),margin=1.059;
  if(Math.abs(side)<margin){
    const shift=sign*Math.min(step,margin-Math.abs(side));
    return {x:person.x+a*shift,z:person.z+b*shift};
  }
  // When the rider catches up, stop the route steering from immediately
  // pulling the walker across the front wheel again.
  const into=margin-Math.abs(side)-sign*((x-person.x)*a+(z-person.z)*b);
  if(into>0)return {x:x+a*sign*into,z:z+b*sign*into};
}

export function archPlan(city){
  if(!city?.island)return;
  const index=city.landmarks?.findIndex(l=>l.id==='helmsley');
  if(!(index>=0))return;
  const lm=city.landmarks[index];
  if(lm.x!==site.x||lm.z!==site.z||lm.a!==site.angle||lm.L!==104.5||lm.W!==60.3||lm.h!==172)return;
  const group=city.buildings.filter(b=>b.lm===index),street=group.filter(b=>!b.m);
  if(group.length!==11||street.length!==10||street[0].p[0]!==674.7||
     !group.some(b=>b.m===151&&b.h===157)||group.some(b=>b.gameShop))return;
  if(city.island.shops?.some(d=>{
    const [u,v]=local(d.x,d.z);
    return Math.abs(u)<52.3&&Math.abs(v)<30.2;
  }))return;
  const supports=[],upper=[];
  // The two traffic lanes turn out to the sides beneath the southern
  // concourse. No low cross-wall can span this 12-metre turning space.
  for(const [i,[l,r]] of ranges.entries()){
    supports.push(prism(l,r,i===0||i===4?-south:north,end,0,15.8));
    supports.push(prism(...back[i],29.20,south,0,15.8));
  }
  // Body above the portals. Approximate each soffit by eight chords
  // for flying and jumping; bike and foot probes see actual openings.
  for(const {x,r,spring} of openings){
    for(let i=0;i<8;i++){
      const x0=r*(i/4-1),x1=x0+r*.25;
      const y=spring+Math.sqrt(Math.max(0,r*r-(x0+x1)**2*.25));
      upper.push(prism(x+x0,x+x1,north,south,y,15.8));
    }
  }
  upper.push(
    prism(-52,52,end,29.20,10.87,15.8),
    prism(-52,back[0][0],29.20,south,7.86,15.8),
    prism(back[4][1],52,29.20,south,7.86,15.8),
    prism(-52,-16.91,-south,south,15.8,64.96),
    prism(30.60,52,-south,south,15.8,64.96),
    prism(-16.91,30.60,north,south,15.8,64.96),
    prism(-12.65,24.89,north,18.09,64.96,129.98),
    prism(-11.97,24.21,-25.17,17.38,129.98,134.13),
    prism(-10.25,22.49,-23.7,15.91,134.13,139.72),
    prism(-5.40,17.64,-18.88,11.09,139.72,145),
    prism(.34,11.90,-10.24,2.45,145,150),
    prism(2.3,9.94,-7.7,-.09,150,160),
    prism(4.85,7.39,-5.14,-2.64,160,172.2)
  );
  return {index,street,supports,upper};
}
export function archBodies(out,plan){
  for(const [i,body] of plan.street.entries()){
    const slot=out.indexOf(body);
    if(slot<0)throw new Error('Park Avenue must share its map with the collider');
    out[slot]={...body,...plan.supports[i]};
  }
  out.push(...plan.upper);
}

// The curb at the bend and the public gallery exits are throughways.
// Discard only parked spaces in the underpass, after the fleet RNG runs.
export function atBend(car){
  if(Math.abs(car.x-site.x)>74||Math.abs(car.z-site.z)>68)return false;
  const [x,z]=local(car.x,car.z);
  // No parking across a portal. A sedan here blocked the west walk
  // even though its body was outside the building.
  if(z>=32.45&&z<38.3&&openings.some(q=>Math.abs(x-q.x)<q.r+2.5))return true;
  return Math.abs(x)<55&&((z>14.1&&z<32.45)||(x>-18&&x<31.56&&z>-34&&z<15));
}
