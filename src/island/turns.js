// Read ahead across small OSM joins. The street name alone is a poor
// instruction when the way across the junction has a different name.
export function bearing(dx,dz){return Math.atan2(dx,-dz);}
export function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a));}
export function project(p,route,range=70){
  const {pts,legs}=route;
  let best=Infinity,at=0,leg=0;
  for(let i=0;i<legs.length&&legs[i].at<=range;i++){
    const k=2*i,x=pts[k],z=pts[k+1],dx=pts[k+2]-x,dz=pts[k+3]-z;
    const t=Math.min(1,Math.max(0,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz)));
    const d=(x+t*dx-p.x)**2+(z+t*dz-p.z)**2;
    if(d<best){best=d;leg=i;at=legs[i].at+t*Math.hypot(dx,dz);}
  }
  return {at,leg,dist:Math.sqrt(best)};
}
export function sample(route,s,i=0){
  const {pts,legs}=route;
  while(i+1<legs.length&&legs[i+1].at<s)i++;
  const j=i*2,x=pts[j],z=pts[j+1],dx=pts[j+2]-x,dz=pts[j+3]-z;
  const t=Math.max(0,Math.min(1,(s-legs[i].at)/Math.hypot(dx,dz)));
  return {x:x+dx*t,z:z+dz*t,y:(legs[i].y||0)+(legs[i].dy||0)*t,yaw:bearing(dx,dz),leg:i};
}
export function nextTurn(p,heading,route){
  if(!route?.legs?.length)return;
  if(route.door){
    const dx=route.pts[2]-p.x,dz=route.pts[3]-p.z,angle=wrap(bearing(dx,dz)-heading);
    const remaining=Math.hypot(dx,dz);
    return {turn:remaining<1.3||Math.abs(angle)<.51?'end':Math.abs(angle)>2.36?'back':angle<0?'left':'right',remaining,in:remaining};
  }
  // A short perpendicular connector from the rider to the road centre
  // isn't a junction. Reading it as one gave a right turn into the rail
  // to anyone drifting out on the right-hand side of East Drive.
  const near=project(p,route);
  const first=route.legs[0].road===null&&route.legs[1]?.road?1:0;
  const leg=Math.max(near.leg,first),at=Math.max(near.at,route.legs[leg].at);
  const ahead=sample(route,at+14,leg),aim=wrap(bearing(ahead.x-p.x,ahead.z-p.z)-heading);
  const remaining=route.length-near.at;
  const direct=route.legs[ahead.leg].road?.n;
  if(Math.abs(aim)>2.23&&remaining>8)return {turn:'back',road:direct,in:0,remaining};
  const foot=sample(route,at,leg);
  const offset=Math.hypot(foot.x-p.x,foot.z-p.z);
  if(remaining>10&&offset>2.4&&Math.abs(aim)>.39){
    const side=wrap(bearing(foot.x-p.x,foot.z-p.z)-heading);
    if(side*aim>0)return {turn:aim<0?'left':'right',rejoin:true,road:direct,in:0,remaining};
  }
  const initial=sample(route,at+3,leg).yaw;
  for(let i=leg+1;i<route.legs.length;i++){
    const to=route.legs[i];
    const len=to.at-at;
    if(len>150||to.at>route.length-7)break;
    if(len<2)continue;
    const prev=sample(route,to.at-11,leg),now=sample(route,to.at,i),next=sample(route,to.at+14,i);
    const outgoing=bearing(next.x-now.x,next.z-now.z);
    const arriving=len<5?initial:bearing(now.x-prev.x,now.z-prev.z);
    const angle=wrap(outgoing-arriving);
    if(Math.abs(angle)>.65)return {
      turn:Math.abs(angle)>2.64?'back':angle<0?'left':'right',
      road:route.legs[next.leg].road?.n||to.road?.n,in:len,remaining};
  }
  return {turn:remaining<20?'end':aim>1?'right':aim< -1?'left':'forward',road:direct,in:remaining,remaining};
}

// The street graph ends on a centreline. On a clear pavement the last
// few metres lead directly to the door, without rejoining the traffic.
export function toDoor(from,goal,wall){
  if(!['shop','stamp'].includes(goal.placeType)||(from.y??0)>3.8)return null;
  const dx=goal.x-from.x,dz=goal.z-from.z,length=Math.hypot(dx,dz);
  if(length>22||length<.025)return null;
  if(wall)for(let s=.4;s<length;s+=.4){
    if(wall(from.x+dx*s/length,from.z+dz*s/length))return null;
  }
  return {pts:[from.x,from.z,goal.x,goal.z],length,legs:[{at:0,road:null}],door:true};
}
