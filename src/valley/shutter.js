import {along,street,valley} from './alignment.js';
import {consists,half,spacing,timetable} from './timetable.js';

// The paper only credits a meet if two pieces of rolling stock can be
// seen side by side. A train on the near track masks the part of a
// distant train directly behind it, even though both are above the arch.
export function subjects(t,q){
  const width=half+spacing*(consists-1)/2;
  const hits=[],seen=[];
  for(const j of (q.z>0?[0,2,3,1]:[1,2,3,0])){
    const car=timetable(t,j),ratio=q.z/(q.z-car.z);
    const x=q.x+(car.x-q.x)*ratio;
    const a=Math.max(-18,x-width*ratio),b=Math.min(18,x+width*ratio);
    if(a>=b)continue;
    let span=b-a;
    for(const [l,r] of seen)span-=Math.max(0,Math.min(r,b)-Math.max(a,l));
    if(span>=6.6)hits.push(j);
    if(seen.length&&seen[0][1]>=a&&seen[0][0]<=b){
      seen[0]=[Math.min(a,seen[0][0]),Math.max(b,seen[0][1])];
    }else seen.push([a,b]);
  }
  return hits;
}
export const special='valley-interval';
export function railFront(count){
  const i=count===2?2:count===1?1:0;
  const [zh,n,a,b]=[
    ['桥下的西 125 街','Beneath the arch','下一班车来的时候，街上会先落下一道影子。','Watch for a shadow on the street before the next train.'],
    ['列车经过哈莱姆','Over Harlem','我在桥下按了一下车铃，桥上有人回应了。','I rang my bicycle bell. Someone on the bridge answered.'],
    ['两列车在桥上相遇','Two trains, one arch','两扇车窗交错的那一秒，刚好按下快门。','I caught the moment two trains passed over Broadway.']
  ][i];
  return {id:special,kind:'rail',key:'west-125-'+i,street:'West 125th Street',count:i,zh,n,line:[a,b],x:valley.x,z:valley.z,poseHeight:21};
}
export function readerSpot(player){
  if(!player.cycling||player.pos.y>3.68||player.thirdPerson)return null;
  const q=along(player.pos),d=Math.abs(q.z);
  // Keep the angle over the central span inside the aperture of 125th.
  if(d<27.5||d>68||Math.abs(q.x+.463*q.z)>7.53)return null;
  const theta=Math.atan2(valley.x-player.pos.x,player.pos.z-valley.z);
  if(Math.cos(theta-player.yaw)<.89)return null;
  return q;
}

export function bridgeLens(lens,camera){
  // This is a second exposure on the same tick. The riding camera and
  // rider controls do not move, even when the bike is still rolling.
  lens.position.copy(camera.position);
  lens.near=.31;
  lens.far=camera.far;
  const q=along(camera.position);
  const d=Math.hypot(q.x,q.z);
  const centre=street(-.09*Math.sign(q.z),0);
  lens.lookAt(centre.x,12.105,centre.z);
  lens.fov=360/Math.PI*Math.atan(16.84/(d+3.6));
  lens.updateProjectionMatrix();
  lens.updateMatrixWorld();
}
