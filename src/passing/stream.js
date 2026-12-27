import {works} from './catalog.js';
import {spots,corners} from './sites.js';

const square=(a,b)=>a*a+b*b;
const cell=(a,b)=>a*65536+b;
const bin=v=>Math.floor(v/80);
const DEG=Math.PI/180;
const shifts=[0,.79,-.79,1.85,-1.85,3.52,-3.52,5.15,-5.15];
const depths=[0,.36,.59];

function anchors(){
  const grid=new Map(),entries=[];
  function add(site){
    const binId=cell(bin(site.x),bin(site.z));
    if(!grid.has(binId))grid.set(binId,[]);
    grid.get(binId).push(site);
  }
  for(const [key,kind,v,zh,n,detail,description] of works){
    const [x,z,degrees,margin]=spots[key],normal=degrees*DEG;
    // The destination for navigation is in the road, never inside the prop.
    const entry={id:'passing-'+key,n,zh,description,detail,
      x:x+margin*Math.sin(normal),z:z+margin*Math.cos(normal),kind};
    entries.push(entry);
    const angle=key==='village' ? -.623 : key==='perry' ? .588 : 0;
    add({x,z,key,kind,normal,yaw:normal+angle,v,entry});
  }
  for(const [x,z,degrees] of corners){
    const seed=Math.imul(Math.round(x*10),70991)^Math.imul(Math.round(z*10),98389);
    const normal=degrees*DEG;
    add({x,z,normal,yaw:normal+((seed&1) ? .404 : -.404),kind:'corner',v:seed>>>1});
  }
  return {entries,grid};
}

// City data is screened offline. At runtime a late-mounted display, bench,
// parked car or special event may still need this patch of pavement.
function touches(w,site,x,z,r,profile){
  if(!w.contacts?.hit(x,z,.041,4.5,r))return false;
  if(!profile)return true;
  // A waist-high areaway can sit below a vane. Cover each occupied
  // oriented box with overlapping test circles at its own height.
  const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
  for(const part of profile(site)){
    const u=Math.ceil(part.w/.34),v=Math.ceil(part.d/.34);
    const width=part.w/u,depth=part.d/v,radius=Math.hypot(width,depth)*.5+.018;
    for(let a=0;a<u;a++)for(let b=0;b<v;b++){
      const xx=part.x-part.w*.5+(a+.5)*width,zz=part.z-part.d*.5+(b+.5)*depth;
      if(w.contacts.hit(x+c*xx+s*zz,z+c*zz-s*xx,part.y,part.y+part.h,radius))return true;
    }
  }
  return false;
}
function locate(site,player,city,profile){
  const w=player.colliders,r=site.entry?1.32:.784;
  const c=Math.cos(site.normal),s=Math.sin(site.normal);
  for(const step of shifts)for(const depth of depths){
    // The screen leaves at least 1.54 m to the kerb at major stops.
    // Never shift the larger garden boxes towards the carriageway.
    if((step||depth)&&!site.entry)return null;
    if(depth&&site.kind!=='paper'&&site.kind!=='wind')continue;
    const x=site.x+step*c+depth*s,z=site.z-step*s+depth*c;
    if(w.water?.(x,z)||w.hit(x,z,.041,4.5,r)||city.island.grid?.reserved(x,z,r)||
       player.walkFurniture?.(x,0,z)||touches(w,site,x,z,r,profile))continue;
    let blocked=false;
    if(player.nearVehicles)for(const v of player.nearVehicles(x,z,0,3.4)){
      if(Math.abs(v.v||0)>1.2)continue;
      const u=x-v.x,t=z-v.z,h=v.h??v.yaw??0;
      if(Math.abs(u*Math.cos(h)+t*Math.sin(h))<.995+r &&
         Math.abs(u*Math.sin(h)-t*Math.cos(h))<2.265+r){blocked=true;break;}
    }
    if(!blocked)return {...site,x,z};
  }
  return null;
}

function clear(player,site){
  const p=player.pos,w=player.colliders;
  const count=Math.ceil(Math.hypot(p.x-site.x,p.z-site.z));
  for(let i=1;i<count;i++){
    const f=i/count,x=p.x+(site.x-p.x)*f,z=p.z+(site.z-p.z)*f;
    if(w.hitPoint(x,z,1.33,2.17))return false;
  }
  return true;
}

export function stream({city,player,rooms,found=new Set(),onFind},mount,profile){
  const live=new Map(),seen=new Set();
  const {entries,grid}=city?.island?anchors():{entries:[],grid:new Map()};
  let time=0,lastX=1e6,lastZ=1e6,high=false,paused=true,done=false;
  function unload(){
    for(const a of live.values())a.dispose();
    live.clear();
  }
  function sync({x,z}){
    lastX=x;lastZ=z;
    for(const [site,a] of live)if(square(x-site.x,z-site.z)>109**2){
      a.dispose();
      live.delete(site);
    }
    for(let i=bin(x-91);i<=bin(x+91);i++)for(let j=bin(z-91);j<=bin(z+91);j++){
      const choices=grid.get(cell(i,j));
      if(!choices)continue;
      for(const original of choices){
        if(live.has(original))continue;
        const d=square(x-original.x,z-original.z);
        if(d>91**2||d<1.89**2)continue;
        const s=locate(original,player,city,profile);
        if(!s||square(x-s.x,z-s.z)<1.89**2)continue;
        live.set(original,{...mount(s),site:s,age:-1,bell:0,armed:true});
      }
    }
  }
  function rider(){
    return !paused&&player.active!==false&&player.cycling&&!rooms?.inside&&player.pos.y<4.48;
  }
  function ring(){
    if(!rider()||done)return false;
    const {x,z}=player.pos;
    let near,d=33**2;
    for(const a of live.values()){
      const r=square(x-a.site.x,z-a.site.z);
      if(r<=d&&clear(player,a.site)){near=a;d=r;}
    }
    if(!near)return false;
    near.bell=1;near.armed=false;
    if(near.age<0||near.age>4.45)near.age=0;
    return true;
  }
  function update(dt,hidden){
    if(done||!grid.size)return;
    const p=player.pos;
    paused=!!hidden;
    if(p.y>62){
      if(!high)unload();
      high=true;return;
    }
    if(high||square(lastX-p.x,lastZ-p.z)>2.9**2){
      high=false;sync(p);
    }
    if(paused)return;
    time+=dt;
    const riding=rider();
    for(const a of live.values()){
      const s=a.site,e=s.entry;
      const d=square(p.x-s.x,p.z-s.z);
      if(d>44**2)a.armed=true;
      const reach=20+Math.min(12,1.1*Math.abs(player.speed??11));
      if(riding&&d<reach*reach){
        const fresh=e&&!seen.has(e.id)&&!found.has(e.id)&&d<=17.18**2;
        if((a.armed||fresh)&&clear(player,s)){
          if(a.armed||(fresh&&a.age>4.65)){a.armed=false;a.age=0;}
          if(fresh){seen.add(e.id);onFind?.(e);}
        }
      }
      if(a.age>=0&&a.age<8)a.age+=dt;
      a.bell=Math.max(0,a.bell-dt*1.4);
      if(d<76**2)a.animate(time,a.age,a.bell);
    }
  }
  return {entries,update,ring,dispose(){done=true;unload();grid.clear();}};
}
