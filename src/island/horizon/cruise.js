// Optional guided flight, in world metres. Each pass is a continuous
// player move. Only the marked cuts can change neighbourhood instantly.
import {CatmullRomCurve3,Vector3} from 'three';
import {spans,frame} from './spans.js';
import {overlooks,placeOverlook} from './flights.js';

const brooklyn=frame(spans.find(s=>s.id==='Brooklyn'));
function arch(distance,y,aim,level,lens){
  // The northbound opening, midway between the central pier and the
  // suspension rods. Both the heading and the position use the span axis.
  const p=brooklyn.at(distance,9.7),q=brooklyn.at(aim,9.7);
  return [p.x,y,p.z,q.x,level,q.z,lens];
}
const start=i=>[...overlooks[i].eye,...overlooks[i].target,overlooks[i].fov];
function pass(at,seconds,stops){
  const curve=offset=>new CatmullRomCurve3(
    stops.map(p=>new Vector3().fromArray(p,offset)),false,'catmullrom',.5);
  return {at,seconds,eye:curve(0),target:curve(3),lenses:stops.map(p=>p[6])};
}

export const passages=[
  pass(0,12,[
    start(0),[-3338,358,5320,-1950,71,3368,49],
    [-3148,316,4880,-2080,117,3680,52],[-2982,259,4440,-2177,87,3407,55],
    [-2849,189,3998,-2234,49,2939,56],[-2712,117,3560,-2237,37,2607,53]
  ]),
  pass(1,7,[
    start(1),[-1466,173,6077,-801,43,5604,50],
    [-1297,147,6087,-743,49,5656,54],[-1114,111,6066,-878,47,5656,59],
    [-966,88,6032,-1064,41,5647,63]
  ]),
  pass(1,10,[
    arch(624,58,429,40,66),arch(488,43,332,37,66),
    arch(351,33,165,30,63),arch(216,30,47,32,60),
    arch(82,36,-74,42,61),arch(-51,54,-262,67,61),
    arch(-177,114,-517,98,56)
  ]),
  pass(2,7,[
    start(2),[-1883,111,2390,-1732,29,2249,60],
    [-1790,91,2305,-1663,31,2133,60],[-1711,88,2208,-1552,30,1985,58],
    [-1649,117,2090,-1423,46,1798,54]
  ]),
  pass(3,12,[
    [-149,109,1022,-103,10,961,63],[-220,230,1166,76,56,510,60],
    [-399,348,1309,145,77,202,55],[-585,454,1503,270,94,179,49],
    [-787,525,1680,357,115,45,48],[-988,589,1861,456,146,-105,46],
    [-1134,642,2004,539,180,-224,45]
  ])
];
export const duration=passages.reduce((s,p)=>s+p.seconds,0);
const begins=passages.map((_,i)=>passages.slice(0,i).reduce((s,p)=>s+p.seconds,0));

export function samplePass(path,t,out){
  const k=Math.max(0,Math.min(1,t/path.seconds));
  path.eye.getPoint(k,out.eye);
  path.target.getPoint(k,out.target);
  const n=path.lenses.length-1;
  const i=Math.min(n-1,Math.floor(k*n)),u=k*n-i;
  out.fov=path.lenses[i]+(path.lenses[i+1]-path.lenses[i])*u*u*(3-2*u);
  return out;
}

const moveKeys=new Set(['KeyW','KeyA','KeyS','KeyD','Space','KeyQ','KeyE','KeyC',
  'ArrowUp','ArrowLeft','ArrowDown','ArrowRight']);
export function cruise(select){
  let shot=0,time=0,yaw=0,pitch=0,resume=false;
  const view={eye:new Vector3(),target:new Vector3(),fov:46};
  const stop={eye:[],target:[],fov:46},prior=new Vector3();
  const tour={
    active:false,get shot(){return shot;},get time(){return time;},
    get progress(){return (begins[shot]+time)/duration;},
    get ahead(){
      // The next cut already has a known location. Resolve at most one
      // pavement square per frame before we get there, never a second city.
      return tour.active&&passages[shot].seconds-time<2.6
        ? passages[shot+1]?.eye.points[0]??null : null;
    },
    stop(){tour.active=false;resume=false;},
    toggle(player){
      if(player.mode!=='fly')return;
      if(tour.active){tour.active=false;resume=true;return;}
      if(resume&&player.pos.distanceToSquared(view.eye)<.01&&
          Math.abs(player.yaw-yaw)+Math.abs(player.pitch-pitch)<.002){
        tour.active=true;resume=false;
      }else tour.start(player);
    },
    interrupt(key){if(moveKeys.has(key)||key==='KeyV')tour.stop();},
    start(player,index=0){
      if(player.mode!=='fly')return;
      shot=Math.max(0,passages.findIndex(p=>p.at===index));
      time=0;
      tour.active=true;resume=false;
      move(player,true,0);
    },
    tick(player,dt){
      if(!tour.active||!player.active)return null;
      // Keyboard, pointer and touch take over exactly where the player is.
      if(player.mode!=='fly'||Math.abs(player.pitch-pitch)+Math.abs(player.yaw-yaw)>.001||
          [...player.keys].some(k=>moveKeys.has(k))){
        tour.stop();
        return null;
      }
      const step=passages[shot];
      time+=dt;
      let cut=false;
      if(time+1e-8>=step.seconds){
        if(shot===passages.length-1){
          time=step.seconds;
          tour.stop();
        }else{
          time=Math.max(0,time-step.seconds);shot++;cut=true;
        }
      }
      return move(player,cut,dt);
    }
  };
  function move(player,cut,dt){
    const track=passages[shot];
    samplePass(track,time,view);
    // Same clearance as active flight, also checking between frames if a
    // slow phone advances a whole bridge arch in only a few updates.
    const a=player.pos,c=player.colliders;
    const count=cut?1:Math.max(1,Math.ceil(a.distanceTo(view.eye)/.6));
    for(let j=1;j<=count;j++){
      const {x,y,z}=prior.lerpVectors(a,view.eye,j/count);
      if((y>48&&player.tops?.hit(x,z,y-.9,.4))||c.hit(x,z,y-.9,y+.4,.4)||
          c.contacts?.hit(x,z,y-.9,y+.4,.4)){
        tour.stop();
        return null;
      }
    }
    const speed=cut||!dt?0:a.distanceTo(view.eye)/dt;
    view.eye.toArray(stop.eye);view.target.toArray(stop.target);stop.fov=view.fov;
    placeOverlook(player,stop);
    player.speed=speed;
    yaw=player.yaw;pitch=player.pitch;
    if(cut)select(track.at);
    return stop;
  }
  return tour;
}
