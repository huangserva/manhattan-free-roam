// A glance at a busker while parked. Stay in the rider's eyes, never
// displace either wheel or switch the street into a separate cut scene.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const controls=['KeyW','KeyA','KeyS','KeyD'];

export function streetView({player:p,cycle:b}){
  const lens=p.camera;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const parked=()=>Math.abs(b.speed)<.035&&!controls.some(k=>p.keys.has(k));
  const allowed=()=>p.cycling&&!p.thirdPerson&&!reduced?.matches;
  let shot;
  function zoom(v){
    if(v===lens.zoom)return;
    lens.zoom=v;lens.updateProjectionMatrix();
  }
  function turned(s){
    return Math.abs(b.orbit-s.prev)>.0001||Math.abs(b.pitch-s.head)>.0001||Math.abs(wrap(p.yaw-s.yaw))>.002;
  }
  function cancel(){
    const s=shot;
    if(!s)return;
    if(!s.manual&&!turned(s)){
      b.orbit=s.orbit;b.pitch=s.pitch;
    }
    zoom(s.base);
    shot=null;
  }
  function watch(site){
    if(!site||!allowed()||!parked())return;
    if(shot){
      // An encore extends a take without using the zoomed view as
      // the new home position. The user's own look always wins.
      if(shot.site===site&&!shot.out)shot.end=Math.max(shot.end,shot.age+3.03);
      return;
    }
    const {x,y,z}=lens.position;
    const d=Math.hypot(site.x-x,z-site.z);
    const yaw=wrap(Math.atan2(site.x-x,z-site.z)-p.yaw);
    if(d<2.55||d>21.2||Math.abs(yaw)>1.447||Math.abs(yaw-b.orbit)>1.21)return;
    const centre=site.centre??(site.kind==='diabolo'?1.398:site.kind==='bunch'?1.54:1.135);
    const span=Math.max(site.kind==='chess'?2.02:3.51,(site.poseHeight||2.04)*1.48,(site.poseWidth||0)/Math.max(lens.aspect,.72));
    shot={site,d,span,age:0,end:site.hold||3.22,base:lens.zoom,yaw:p.yaw,orbit:b.orbit,pitch:b.pitch,
      prev:b.orbit,head:b.pitch,h:yaw,v:Math.atan2(y-centre,d)-.039+b.slope};
  }
  function update(dt,valid){
    const s=shot;
    if(!s)return;
    if(!valid||!allowed())return cancel();
    const manual=turned(s),riding=!parked();
    if(manual)s.manual=true;
    if(!s.out&&(s.manual||riding||s.age>=s.end)){
      s.out=true;s.age=0;s.from=lens.zoom;s.prev=b.orbit;s.head=b.pitch;
      s.a=b.orbit;s.b=b.pitch;s.exit=.57;
    }
    if(s.out){
      if(riding||s.manual)s.exit=.227;
      const t=ease((s.age+=dt)/s.exit);
      if(!s.manual){
        b.lookAge=0;
        b.orbit=s.prev=mix(s.a,s.orbit,t);
        b.pitch=s.head=mix(s.b,s.pitch,t);
      }
      zoom(mix(s.from,s.base,t));
      if(t>=1)cancel();
      return;
    }
    s.age+=dt;
    const turn=ease(s.age/.407);
    b.lookAge=0;
    b.orbit=s.prev=mix(s.orbit,s.h,turn);
    b.pitch=s.head=mix(s.pitch,s.v,turn);
    // Turn first, then tighten the lens. Leave room for the highest
    // throw and for the two outstretched arms on a portrait display.
    const goal=2*Math.tan(lens.fov*Math.PI/360)*s.d/s.span*Math.min(1,lens.aspect/.72);
    zoom(mix(s.base,Math.max(s.base,Math.min(6.35,goal)),ease((s.age-.122)/.503)));
  }
  return {watch,cancel,update,get busy(){return !!shot;}};
}
