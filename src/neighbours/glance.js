// Nearby walkers briefly acknowledge a bell. Their footfall, route and
// right of way stay with the pedestrian system. Never steer the player.
import {runningTime} from './lantern-art.js';
const unit=x=>Math.min(1,Math.max(0,x));
const ease=t=>{const x=unit(t);return x*x*(3-2*x);};
const relative=(p,q)=>{
  const delta=Math.atan2(q.x-p.x,p.z-q.z)-p.h;
  return Math.atan2(Math.sin(delta),Math.cos(delta));
};
const clamp=x=>Math.min(.97,Math.max(-.97,x));

// The camera, brakes, steering and pedal stroke always belong to the rider.
// Only a stationary portrait can take one hand off a grip.
export function riderGlance(cycle,player,site,age,dt){
  if(!cycle)return;
  let gaze=0,nod=0,wave=0;
  if(site&&age>=0&&age<1.49){
    const dx=site.x-player.pos.x,dz=site.z-player.pos.z;
    const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
    const angle=Math.atan2(dx*c+dz*s,dx*s-dz*c);
    const attention=ease((age-.044)/.29)*ease((1.49-age)/.66)*
      ease((1.66-Math.abs(angle))/.52)*(1-.41*ease((Math.abs(cycle.speed)-2)/7));
    gaze=attention*(.78*cycle.steer-.84*clamp(angle));
    nod=attention*(.095-.173*ease((age-.58)/.18)*ease((1.17-age)/.26));
    if(site.kind==='lens'&&!cycle.brake&&!cycle.wait&&Math.abs(cycle.speed)<.35&&
       Math.abs(cycle.steer)<.26&&Math.abs(angle)<1.45&&age>.085&&age<1.233){
      // L keeps working as a bell at speed. At rest one hand answers
      // the photographer before the actual second camera fires at .505 s.
      if(!cycle.wave)cycle.waveSide=angle>.016?1:-1;
      wave=ease((age-.085)/.328)*ease((1.233-age)/.39);
      cycle.waveAge=age;
    }
  }
  // Bring the hand back by the next pedal stroke, even on interruption.
  cycle.wave=wave||Math.max(0,(cycle.wave||0)-dt*6.9);
  const mix=1-Math.exp(-dt*12);
  cycle.glance=(cycle.glance||0)*(1-mix)+gaze*mix;
  cycle.nod=(cycle.nod||0)*(1-mix)+nod*mix;
}

// A glimpse of the portico above the steps. Only turn the head of a
// passer-by with the light in their field of view. Foot traffic, road
// crossings and the collision solver retain control of the actual body.
function audience(){
  const watching=new Set();
  function clear(){
    for(const p of watching){p.headTurn=0;p.headNod=0;}
    watching.clear();
  }
  function look(people,echo,show,point){
    if(!people||!point||!show||show.t<.54)return;
    const {t,age}=show,{a,tx:x,tz:z}=point;
    const c=Math.cos(a),s=Math.sin(a);
    for(const p of people){
      if(p.crossing||p.state==='down'||p.tilt>0||p.y>3||echo.has(p))continue;
      const dx=p.x-x,dz=p.z-z;
      if(Math.abs(dx)>27||Math.abs(dz)>28)continue;
      const u=dx*c+dz*s,d=dz*c-dx*s;
      if(d<4.85||d>24.7||Math.abs(u)>15.9)continue;
      const yaw=relative(p,point.focus);
      if(Math.abs(yaw)>2.27)continue;
      // Different reaction times at each act. The bell brings eyes up
      // to the sky before they return to the street.
      const h=.5+.5*Math.sin(17.31*(p.scale??1)+3.9*(p.kind||0));
      const q=t<7.37?t-.62:t<16.68?t-7.37:t-16.68;
      const gaze=Math.max(ease((q-h*1.1)/.57)*(1-ease((q-1.19-h)/1.38)),
        ease((age-h*.42)/.34)*(1-ease((age-1.2)/1.42)));
      const w=gaze*ease((2.27-Math.abs(yaw))/.88)*ease((d-4.85)/2)*
        ease((24.7-d)/2)*ease((15.9-Math.abs(u))/3)*ease((runningTime-t)/.81);
      if(w<=.001)continue;
      p.headTurn=clamp(yaw)*w;
      const lift=Math.max(ease((t-16.77)/.65),1-ease((age-1.46)/.47));
      p.headNod=-w*Math.min(.5,Math.atan2(6+8*lift,d));
      watching.add(p);
    }
  }
  return {clear,look,watching};
}
export function glances(peds,player){
  const responses=new Map(),house=audience();
  let age=0;
  function clear(p){
    p.headTurn=0;p.headNod=0;
    responses.delete(p);
  }
  function update(dt,on,lantern){
    age+=dt;
    house.clear();
    for(const [p,h] of responses){
      const t=age-h.start,pos=player.pos;
      if(!on||t>1.72||p.state==='down'||p.tilt>0||!peds.people.includes(p)||
        Math.hypot(p.x-pos.x,p.z-pos.z)>19){
        clear(p);continue;
      }
      if(t<=0)continue;
      const w=ease(t/.34)*(1-ease((t-.92)/.78));
      const a=relative(p,pos);
      if(Math.abs(a)<2.33)h.turn+=(clamp(a)-h.turn)*(1-Math.exp(-dt*7.9));
      p.headTurn=h.turn*w;
      p.headNod=w*.138*Math.sin(Math.PI*unit((t-.29)/.43));
    }
    if(lantern?.cart)house.look(peds?.people,responses,lantern.cart.show,lantern.point);
  }
  function hear(){
    if(!peds?.people)return;
    const q=player.pos;
    const spots=[];
    for(const p of peds.people){
      if(p.state==='down'||p.tilt>0||p.crossing||Math.abs(p.y-q.y+1.7)>1.49||responses.has(p))continue;
      const x=p.x-q.x,z=p.z-q.z,d=Math.hypot(x,z);
      if(d>12.3||d<1.23)continue;
      const a=relative(p,q);
      if(Math.abs(a)>2.08)continue;
      let clear=true;
      for(let s=.68;s<d-.37;s+=.745){
        if(player.colliders.hitPoint(q.x+x*s/d,q.z+z*s/d,p.y+1.31,p.y+1.61)){clear=false;break;}
      }
      if(clear)spots.push({p,a,d});
    }
    spots.sort((a,b)=>a.d-b.d);
    for(const {p,a,d} of spots.slice(0,Math.max(0,3-responses.size))){
      responses.set(p,{turn:clamp(a),start:age+.095+.016*d+.063*Math.abs(Math.sin(p.x))});
    }
  }
  return {hear,update,get audience(){return house.watching.size;},get count(){return responses.size;}};
}
