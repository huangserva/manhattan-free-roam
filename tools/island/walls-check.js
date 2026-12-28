// Evaluate in a running island build after the world and all shop doors load.
// Exercise the same footprint index as the player, before the streaming
// layer of furniture and trim. This does not prove every approach is walkable.
()=>{
  const {city,player}=window.__game,c=player.colliders;
  if(!city.island||c.doors.length!==32)throw new Error('Load the full island and the avenue first');
  const tally=()=>({ground:0,checked:0,facets:0,solid:0,openings:0,unresolved:0,changed:0});
  const whole=tally(),midtown=tally(),unresolved=[],misses=[];
  const bay=new Map();
  for(const d of c.doors){
    if(!bay.has(d.seed))bay.set(d.seed,[]);
    bay.get(d.seed).push(d);
  }
  // The first outside part is inferred from the marker on the first
  // extended record. The world omits the old bridge towers at load.
  let insideBase=true;
  for(let i=0;i<city.buildings.length;i++){
    const b=city.buildings[i];
    if(b.osm!=null)insideBase=false;
    if(b.m)continue;
    const item=c.items[i],p=item.p;
    function add(k){whole[k]++;if(insideBase)midtown[k]++;}
    add('ground');
    if(p!==b.p||item.y0>0)add('changed');
    let solid=0,open=0;
    for(let a=0;a<p.length;a+=2){
      const j=(a+2)%p.length,dx=p[j]-p[a],dz=p[j+1]-p[a+1],len=Math.hypot(dx,dz);
      if(len<.05)continue;
      const r=Math.min(.12,.19*len)/len;
      let found=false;
      for(const t of [.23,.5,.77]){
        const X=p[a]+dx*t,Z=p[a+1]+dz*t;
        for(const side of [1,-1]){
          const x=X-side*r*dz,z=Z+side*r*dx;
          if(!c._inside(item,x,z))continue;
          found=true;
          if(item.venue?.open(x,z)||bay.get(item.seed)?.some(d=>d.open(x,z))){
            open++;add('openings');continue;
          }
          const own=c._cell(x,z)?.includes(i)&&item.y0<1.7&&item.y1>.08;
          if(!own||!c.hitPoint(x,z,.08,1.7)){
            misses.push({i,a,x,z,own,y:item.y0,top:item.y1});continue;
          }
          solid++;add('solid');
        }
      }
      if(found)add('facets');
    }
    if(solid)add('checked');
    else{
      add('unresolved');
      unresolved.push({i,open,corners:p.length/2,y:item.y0,h:item.y1,lm:b.lm,osm:b.osm});
    }
  }
  return {whole,midtown,unresolved,misses};
}
