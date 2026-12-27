// Frontage coordinates: X to the right as seen from the street, Z out
// from the door. Fitting a sign never moves a shop, a tree or the street.
export const ELM='i1l441az',RIVER='i1e6pthy';

function reaches(s,ring,half,reach){
  let u=s.u(ring.at(-2),ring.at(-1)),d=s.d(ring.at(-2),ring.at(-1));
  for(let i=0;i<ring.length;i+=2){
    const x=s.u(ring[i],ring[i+1]),z=s.d(ring[i],ring[i+1]);
    if(!((u>half&&x>half)||(u< -half&&x< -half)||(d<.076&&z<.076)||(d>reach&&z>reach))){
      const a=(reach+.076)*.5;
      // Axis-aligned box versus a finite segment, in this shop's frame.
      if(Math.abs(u*(z-d)-(d-a)*(x-u))<=half*Math.abs(z-d)+(reach-a)*Math.abs(x-u))return true;
    }
    u=x;d=z;
  }
  return false;
}

export function canProject(site,world,half,reach,y){
  const p=site.along(0,reach*.5);
  for(const id of world.nearbyBuildings(p.x,p.z,Math.hypot(half,reach*.5))){
    const b=world.items[id];
    if(b.y1<3.984||b.y0>y)continue;
    if(world._inside(b,p.x,p.z)||reaches(site,b.p,half,reach)||
       b.o?.some(r=>reaches(site,r,half,reach)))return false;
  }
  return true;
}

// No long blade beneath a low roof or projecting into the next building.
// Reserve the trunk and lower boughs, using a local index of candidate
// theatres instead of revisiting the full planting list for each one.
export function playbills(city,world){
  const slots=[],cells=new Map();
  for(const b of city.buildings){
    const s=b.gameShop;
    if(s?.kind!=='theatre'||b.h<6.18)continue;
    const elm=s.id===ELM, tall=b.h>=9.93;
    const style=elm?0:(1+((s.seed>>>8)%5));
    const deep=elm?2.94:style===1||style===3?2.34:1.89;
    const top=tall?9.91:5.948;
    const w=elm?4.92:3.59;
    if(!canProject(s,world,w+.05,deep+.13,top+.05))continue;
    const cell={s,tall,style,deep,top,w};
    slots.push(cell);
    for(let i=Math.floor((s.x-8)/18);i<=Math.floor((s.x+8)/18);i++)
      for(let j=Math.floor((s.z-8)/18);j<=Math.floor((s.z+8)/18);j++){
        const k=i*8192+j;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(cell);
      }
  }
  const trees=city.trees;
  for(let i=0;i<trees.length;i+=3){
    const x=trees[i],z=trees[i+1];
    const group=cells.get(Math.floor(x/18)*8192+Math.floor(z/18));
    if(!group||trees[i+2]<=0)continue;
    for(const item of group){
      const {s,w,deep}=item;
      if(Math.abs(s.u(x,z))>w+1.58)continue;
      const d=s.d(x,z);
      if(d>-.49&&d<deep+1.35)item.tree=true;
    }
  }
  return slots.filter(o=>!o.tree);
}

export function mount(site,contacts){
  const {s,tall,w,deep}=site;
  const box=(name,u,y,v,a,h,d)=>{
    const p=s.along(u,v);
    return contacts.box(name,p.x,y,p.z,a,h,d,s.yaw);
  };
  const parts=[box('theatre canopy',0,4.13,deep*.5,2*w,1.455,deep)];
  if(tall)parts.push(box('theatre blade',0,5.58,deep*.5+.08,.446,4.32,deep-.16));
  return parts;
}
