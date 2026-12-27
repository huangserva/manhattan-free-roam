// Optional glance while PARKED. Keep both tyres exactly where the
// rider stopped. Only adjust the lens and the same orbit used by look().
// Never steer or pedal the bicycle, even if traffic blocks a delivery.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function morning({player:p,cycle:b},carrier,subscriber){
  const lens=p.camera;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let arm=false,watch=null,issue=null;
  const parked=()=>p.cycling&&!p.thirdPerson&&Math.abs(b.speed)<.035&&
    !['KeyW','KeyS','KeyA','KeyD'].some(k=>p.keys.has(k));
  const offered=()=>arm&&parked()&&!watch&&carrier.mover&&!carrier.post?.delivery&&
    !reduced?.matches&&Math.abs(b.orbit)<.67;
  function lensAt(v){
    if(v===lens.zoom)return;
    lens.zoom=v;lens.updateProjectionMatrix();
  }
  function cancel(){
    arm=false;
    if(watch)lensAt(watch.base);
    watch=null;issue=null;
  }
  function invite(){
    if(!offered())return;
    watch={age:0,yaw:p.yaw,orbit:b.orbit,pitch:b.pitch,base:lens.zoom,
      prev:b.orbit,head:b.pitch,leaving:false};
  }
  // Keep the street in view when the resident answers. The player
  // opens the paper explicitly, or pedals away without a modal.
  function greeting(cover){
    if(subscriber.current)issue={cover,until:subscriber.current.elapsed+5.3};
  }
  // A rider with reduced motion can point the handlebars at the same
  // stoop. Offer the photograph without ever moving their view.
  function looking(){
    const h=subscriber.current;
    if(!h?.pose||h.pose.read<=.8||!parked())return false;
    const {x,z,s,c,run}=h.entry;
    const dx=lens.position.x-x,dz=lens.position.z-z;
    if(dx*s+dz*c<=run||dx*dx+dz*dz>16.5**2)return false;
    const azimuth=Math.atan2(s*run-dx,dz-c*run);
    return Math.abs(wrap(azimuth-p.yaw-b.orbit))<Math.min(.41,.36*lens.aspect);
  }
  function update(dt,valid){
    if(issue&&(!valid||!subscriber.current||subscriber.current.elapsed>issue.until||!parked()))issue=null;
    if(!watch){
      if(arm&&(!p.cycling||Math.abs(b.speed)>.09||carrier.post?.delivery))arm=false;
      return;
    }
    const s=watch;
    if(!valid||!p.cycling||p.thirdPerson||!carrier.mover||reduced?.matches){
      cancel();return;
    }
    if(!dt)return;
    s.age+=dt;
    const roll=carrier.post,arc=roll?.delivery,h=arc?.landing;
    if(!s.leaving){
      const turned=Math.abs(b.orbit-s.prev)>.0001||Math.abs(b.pitch-s.head)>.0001;
      if(!parked()||turned||Math.abs(wrap(p.yaw-s.yaw))>.002||(!h&&s.age>1.39)){
        // Leave the player's mouse or thumb in charge. Pedalling
        // recentres the camera; looking around alone keeps its direction.
        s.leaving=true;s.easing=!turned;s.age=0;
        s.exit=lens.zoom;s.prev=b.orbit;s.head=b.pitch;
      }
    }
    if(s.leaving){
      const t=ease(s.age/.438);
      if(s.easing&&Math.abs(b.orbit-s.prev)<.003&&Math.abs(b.pitch-s.head)<.003){
        s.exitOrbit??=b.orbit;s.exitPitch??=b.pitch;
        b.lookAge=0;
        b.orbit=s.prev=mix(s.exitOrbit,s.orbit,t);
        b.pitch=s.head=mix(s.exitPitch,s.pitch,t);
      }else s.easing=false;
      lensAt(mix(s.exit,s.base,t));
      if(t>=1){cancel();if(!h)arm=true;}
      return;
    }
    const e=h?.entry,r=carrier.mover,reader=arc?.collected&&subscriber.current;
    const {x:X,y:Y,z:Z}=lens.position;
    let x=r.x,y=1.673,z=r.z;
    if(h){
      const u=ease(roll.elapsed/arc.duration),q=arc.sample(roll.elapsed);
      x=mix(x,h.x,u);z=mix(z,h.z,u);
      y=mix(1.673,q.y+.193,.57);
      if(reader){
        const a=reader.elapsed;
        const exit=ease((a-1.442)/2.35);
        x=mix(e.x,h.x,exit);z=mix(e.z,h.z,exit);
        const focus=mix(e.n*.171+1.17,.907,exit);
        y=mix(y,focus,ease((a+.22)/.942));
      }
    }
    const dist=Math.hypot(x-X,z-Z);
    const yaw=wrap(Math.atan2(x-X,Z-z)-p.yaw);
    if(Math.abs(yaw)>1.447){cancel();return;}
    const k=1-Math.exp(-8.2*dt*ease(s.age/.51));
    b.orbit=s.prev=mix(b.orbit,yaw,k);
    b.pitch=s.head=mix(b.pitch,Math.atan2(Y-y,dist)-.039+b.slope,k);
    const close=reader?ease((reader.elapsed+.22)/1.34):0;
    const fill=reader?ease((reader.elapsed-1.36)/2.88):0;
    const target=Math.min(6.43,dist*(.361+.147*fill))*Math.min(1,lens.aspect/.689);
    const v=mix(1+.47*ease(s.age/1.154),Math.max(1.53,target),close);
    lensAt(mix(lens.zoom,s.base*v,1-Math.exp(-7*dt)));
    if((reader&&reader.elapsed>Math.max(9.664,issue?.until||0))||(!reader&&s.age>3.16)){
      s.leaving=true;s.easing=true;s.age=0;s.exit=lens.zoom;
    }
  }
  return {invite,cancel,update,greeting,arm(){cancel();arm=true;},
    issued(cover){
      return !!(issue&&!watch?.leaving&&cover?.site.kind==='reader'&&cover!==issue.cover&&(watch||looking()));
    },
    get busy(){return !!watch;},
    get stage(){
      if(!watch)return offered()?'offer':looking()?'hello':'';
      if(watch.leaving)return '';
      return subscriber.current?.pose?.read>.8?'hello':'look';
    }};
}
