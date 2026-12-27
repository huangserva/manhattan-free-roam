// Section plans, in metres from the left end of the south street wall.
// Simplified from © OpenStreetMap contributors (ODbL). The island shard
// contains the building footprints, but omits nested building:part ways.
// Keep the street outline, every shop index and each room's opening.
// Stepped wings are actual collision prisms, not just a painted skyline.
const plans = new Map([
  // 90 Church. Light courts open both to Church and the opposite street.
  // OSM ways 277904718, 157367378, 157367380 and 157367387.
  [555809436, ['church','Church Street Station',-2313,4835.3,36,[
    ['court',36,72,[12.9,-56.5,4.1,-5.1,36.1,-5.2,36.2,-19.2,74.6,-19.1,74.5,-5.3,
      108.1,-5.4,108.7,-56,74.8,-56.2,74.7,-43,36.3,-43.1,36.4,-56.4]],
    ['plant',72,78,[20.2,-36.1,30.4,-36,30.3,-21.7,20.1,-21.7]],
    ['plant',72,78,[61,-40.3,61,-21.8,83.6,-21.8,83.5,-16.3,97.7,-16.3,98,-46.3,83.7,-46.3,83.7,-40.3]]
  ]]],
  // 140 West. The wings follow the oblique lot, while the narrow tower
  // and its shoulders are perpendicular. OSM ways 293269233–293269259.
  [555781008, ['west','Barclay–Vesey Building',-2479.1,4736,48,[
    ['wing',48,60,[.8,-2.7,74.3,-2.8,66.4,-24.1,41.9,-24.2,41.8,-37.7,60.8,-37.6,53.2,-59,
      -21.1,-58.1,-12.7,-37,9.9,-37.4,10,-22.7,-7.1,-22.8]],
    ['wing',60,80,[-.5,-5.8,10,-5.6,10,-2.6,42,-3,42,-5.7,73.4,-5.4,66.4,-24.1,
      41.9,-24.2,41.8,-37.7,60.8,-37.6,54.8,-54.3,41.8,-54,41.8,-58.7,9.2,-58.4,
      9.2,-54.3,-19.6,-54.3,-12.7,-37,9.9,-37.4,10,-22.7,-7.1,-22.8]],
    ['shoulder',80,91,[10.2,-11.6,15.6,-11.7,15.7,-4.8,36.6,-5.1,36.5,-12,42,-12.1,
      41.6,-48.6,36.2,-48.5,36.1,-55.4,15.2,-55.1,15.3,-48.2,9.8,-48.1]],
    ['shaft',91,132,[9.8,-48.1,41.6,-48.6,42,-12.1,10.2,-11.6]],
    ['summit',132,145,[11,-45.6,40,-46,40.3,-14.7,11.3,-14.2]],
    ['diadem',145,152,[12.5,-44.1,38.5,-44.5,38.8,-16.1,12.8,-15.7]]
  ]]],
  // The public room on Fulton stays under the suspended stone box.
  // Perelman Performing Arts Center, OSM way 1124499584.
  [556067200, ['pac','Perelman Performing Arts Center',-2414.7,4869,8.4,[
    ['lantern',8.4,42,[0,0,.1,-47,47.9,-47.1,47.7,0]]
  ]]],
  // 4 World Trade Center. 274285829–831, simplified western chamfer,
  // crown height from the architect (298 m, not the 310 m OSM estimate).
  [556067174, ['four','4 World Trade Center',-2402.8,5118.7,25,[
    ['silver',25,220,[-13.38,-55.45,42.8,-55.4,42.7,-50.6,47.1,-51.7,59.9,0,3,0,2.9,-6.2,-1.35,-5.6]],
    ['pivot',220,298,[16,-55.42,42.8,-55.4,42.7,-50.6,47.1,-51.7,59.9,0,3,0,2.9,-6.2,-1.35,-5.6]]
  ]]]
]);

// Rings walk counter-clockwise in (east, south) coordinates. The street
// looks at each edge from the right, from the end vertex toward the start.
function ring(p){
  let area=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];
  if(area>0)return p;
  const q=[];
  for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);
  return q;
}

export function prepareTradeCenter(buildings){
  const sites=[],parts=[];
  for(const b of buildings){
    const plan=plans.get(b.osm);
    if(!plan)continue;
    const [id,n,x,z,base,floors]=plan;
    const p=b.p;
    // A different city export should get its generic building, never
    // a detached tower or a mesh covering a newly assigned shop portal.
    if(b.o?.length||b.m||Math.hypot(x-p[0],z-p[1])>.3||
      (b.gameShop&&id!=='pac'&&id!=='four'))continue;
    const angle=Math.atan2(p.at(-1)-z,p.at(-2)-x);
    const c=Math.cos(angle),s=Math.sin(angle);
    const ground=[];
    for(let i=0;i<p.length;i+=2){
      const dx=p[i]-x,dz=p[i+1]-z;
      ground.push(dx*c+dz*s,dz*c-dx*s);
    }
    const shop=b.gameShop;
    let opening=-1;
    if(shop){
      for(let i=0;i<p.length;i+=2){
        const j=(i+2)%p.length;
        if(shop.matches(p[i],p[i+1],p[j],p[j+1]))opening=i;
      }
      if(opening<0||ring(ground)!==ground)continue;
    }
    const levels=[{kind:'street',lo:0,hi:base,p:ring(ground),opening}];
    b.nr=1;
    b.wtc=id;
    b.h=base;
    for(const [kind,lo,hi,footprint] of floors){
      const r=ring(footprint),world=[];
      for(let i=0;i<r.length;i+=2)
        world.push(x+c*r[i]-s*r[i+1],z+s*r[i]+c*r[i+1]);
      parts.push({p:world,h:hi,m:lo,nr:1,wtc:id,s:b.s,st:b.st,c:b.c});
      levels.push({kind,lo,hi,p:r,opening:-1});
    }
    sites.push({id,n,x,z,angle,h:levels.at(-1).hi,levels,osm:b.osm});
  }
  buildings.push(...parts);
  return sites;
}
