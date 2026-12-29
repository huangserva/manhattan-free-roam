// A glance from the saddle, with no camera cut. Let go on manual look,
// a change of view, reduced motion or a moving bicycle.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function doorLens({player:p,cycle:b}){
  const lens=p.camera;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let view;
  function zoom(v){
    if(v===lens.zoom)return;
    lens.zoom=v;lens.updateProjectionMatrix();
  }
  function close(){
    if(view){
      zoom(view.base);
      if(view.restore){b.orbit=view.orbit;b.pitch=view.pitch;}
    }
    view=null;
  }
  function start(step){
    if(p.thirdPerson||reduced?.matches)return;
    close();
    view={step,age:0,base:lens.zoom,orbit:b.orbit,pitch:b.pitch,
      head:b.orbit,up:b.pitch,restore:true};
  }
  function update(dt,arc,t,reader,leaving){
    const v=view;
    if(!v)return;
    const manual=Math.abs(b.orbit-v.head)>.004||Math.abs(b.pitch-v.up)>.004;
    if(manual)v.restore=false;
    if(!p.cycling||p.thirdPerson||reduced?.matches){close();return;}
    v.age+=dt;
    if((manual||leaving||Math.abs(b.speed)>.185)&&!v.exit){
      v.exit={sec:0,head:b.orbit,up:b.pitch,z:lens.zoom};
    }
    b.lookAge=0;
    if(v.exit){
      const u=ease((v.exit.sec+=dt)/.482);
      if(v.restore){
        b.orbit=v.head=mix(v.exit.head,v.orbit,u);
        b.pitch=v.up=mix(v.exit.up,v.pitch,u);
      }
      zoom(mix(v.exit.z,v.base,u));
      if(u===1)close();
      return;
    }
    const step=v.step,e=step.entry;
    const {x:X,y:Y,z:Z}=lens.position;
    // Look just above the paper in flight. Pick up the arriving reader
    // at head height, then follow the actual descent to the first step.
    const a=reader?.elapsed??-.22;
    const out=reader?ease((a-.99)/(reader.walk.end-.84)):0;
    const h=reader?ease((a+.22)/.78):0;
    const goal=arc?.sample(t);
    const x=mix(step.x,e.x,h*(1-out)),z=mix(step.z,e.z,h*(1-out));
    const flightY=goal?mix(1.466,goal.y+.21,ease(t/.218)*.63):1.466;
    // Follow the dip to the first tread. Leave room for the raised palm
    // and both shoes once the reader has opened the paper.
    const dip=reader?ease((a-reader.walk.end-.07)/.84)*(1-(reader.pose?.lift||0)):0;
    const y=mix(flightY,mix(.171*e.n+1.19,.905-.191*dip,out),h);
    const d=Math.hypot(x-X,z-Z);
    const yaw=wrap(Math.atan2(x-X,Z-z)-p.yaw);
    const k=1-Math.exp(-12.8*dt*ease(v.age/.29));
    b.orbit=v.head=mix(b.orbit,Math.max(-1.445,Math.min(1.445,yaw)),k);
    b.pitch=v.up=mix(b.pitch,Math.atan2(Y-y,d)-.039+b.slope,k);
    const fill=reader?ease((a-1.47)/3.05):0;
    const target=d*(.326+.32*fill)*Math.min(1,lens.aspect/.714);
    const scale=mix(1+.32*ease(v.age/1.18),Math.max(1.22,Math.min(5.92,target)),h);
    zoom(mix(lens.zoom,v.base*scale,1-Math.exp(-6.2*dt)));
  }
  return {start,update,close};
}
