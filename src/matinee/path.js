// Metres along W 42nd and to a westbound rider's right. The first
// stop sits on the road 2.40 m past the front door of River Parlour.
// Both coordinates are checked against the island storefront catalogue.
const X=-874.130242584,Z=-298.97909696;
const yaw=Math.atan2(-.875181,.4837957);
const sin=Math.sin(yaw),cos=Math.cos(yaw);
export const CURTAIN=302.979,RECESS=1.220;
export const interval=[0,CURTAIN];
export const yaw42=yaw;
export function west(m,r=0){
  return {x:X+m*sin+r*cos,z:Z-m*cos+r*sin,yaw};
}
export function lane(pos){
  const x=pos.x-X,z=pos.z-Z;
  return {m:x*sin-z*cos,r:x*cos+z*sin};
}
export const stopAt=i=>west(interval[i],i*RECESS);
const curve=x=>x<0?0:x>1?1:x*x*(3-2*x);
// Gameplay overlay, not a change to the OSM source. On a 10 m wide way,
// two 2.25 m kerb strips leave room for two 2.75 m travel lanes. Four
// 1.375 m lanes would put passing traffic inside its neighbours' doors.
// The street direction in this extract is eastbound. Derive the painted
// side from the endpoints so an extract with reversed ways works too.
export function matineeStreet(roads){
  for(const way of roads){
    if(way.n!=='West 42nd Street'||way.k!==0||way.o||way.w<9.7||way.w>16)continue;
    const p=way.p;
    const a=lane({x:p[0],z:p[1]}),b=lane({x:p.at(-2),z:p.at(-1)});
    if(Math.min(a.m,b.m)<-45||Math.max(a.m,b.m)>375||
      Math.min(a.r,b.r)<-6||Math.max(a.r,b.r)>-2||Math.abs(a.m-b.m)<4)continue;
    if(way.w<11)way.l=2;
    way.bk=way.bk==='both'?'both':a.m<b.m?'right':'left';
  }
}

// Follow the kerb to both stops. Each merge is complete a metre before
// the mark, so the front wheel is straight when the barista reaches out.
export function approach(m){
  const merge=curve((Math.abs(m)-1.12)/15);
  const channel=-.426+.956*curve((m-97)/211);
  return channel*merge+(RECESS-channel)*curve((18.6-Math.abs(m-CURTAIN))/17.41);
}
export function loadingBays(){
  return [[-14,16],[CURTAIN-18,CURTAIN+20]].map(([a,b])=>{
    const p=west(a,a<0?-.31:RECESS-.32),q=west(b,b<50?-.31:RECESS-.32);
    return {p:[p.x,p.z,q.x,q.z],radius:1.21};
  });
}

export function opening42(){
  const m=-33.8;
  return {...west(m,approach(m)),opening:31};
}
export function measure(i,pos,h){
  const {m,r}=lane(pos),remaining=interval[i]-m;
  const across=r-approach(m);
  const angle=Math.atan2(Math.sin(yaw-h),Math.cos(yaw-h));
  return {m,r,remaining,across,angle,
    at:Math.abs(remaining)<.32&&Math.abs(r-i*RECESS)<.194&&Math.abs(angle)<.23,
    off:remaining<-.32||Math.abs(across)>3.8||Math.abs(angle)>1.01||m<-68};
}

// Assist follows the moving street tangent. Steering or reversing has
// priority in cycle/motion. Neither the bicycle nor the traffic is warped.
export function pilot(i,pos,h,speed,waiting=false){
  const {remaining,m,across,angle,off}=measure(i===2?1:i,pos,h);
  if(i===2){
    if(m<CURTAIN-.35||m>CURTAIN+26||Math.abs(across)>1.34||Math.abs(angle)>.81)return;
  }else if(off)return;
  const hold=waiting||i!==2&&remaining<=.078;
  const v=i===2?9.2:Math.min(10.87,Math.sqrt(8.15*Math.max(0,remaining-.027)));
  const look=Math.max(1.17,Math.min(3.13,.81+speed*.23));
  const slope=(approach(m+look)-approach(m))/look;
  const wish=angle+Math.atan(slope);
  const steer=wish*.687-across*(.231-.099*Math.min(1,speed/7.5));
  return {pace:hold?0:v,steer:hold?0:Math.max(-.386,Math.min(.386,steer)),hold};
}
