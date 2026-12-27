// Nearby walkers briefly acknowledge a bell. Their footfall, route and
// right of way stay with the pedestrian system. Never steer the player.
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

export function glances(peds,player){
  const responses=new Map();
  let age=0;
  function clear(p){
    p.headTurn=0;p.headNod=0;
    responses.delete(p);
  }
  function update(dt,on){
    age+=dt;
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
  return {hear,update,get count(){return responses.size;}};
}
