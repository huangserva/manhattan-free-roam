// Complete a timed tour through normal movement, steering and X presses.
// No writes to poses, target positions, scores or clocks. Called by round.py.
async ({fps=30}={})=>{
  const g=window.__game, s=g.player, gifts=g.xmas.gifts,rec=g.recorder;
  const change=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
  const press=code=>{change(code,true);change(code,false);};
  const dt=1/fps, trace=[], drops=[], checkpoints=[], faults=[];
  const controls=new Set();
  const set=(code,on)=>{
    if(controls.has(code)===on)return;
    change(code,on);
    if(on)controls.add(code);else controls.delete(code);
  };
  g.audio.setMuted(true);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  rec.playStart({width:960,height:540,dark:true});
  press('Digit5');
  for(let i=0;i<28;i++)rec.playTick(dt);
  press('KeyR');
  if(s.mode!=='sleigh')throw Error('Cannot launch from the rooftop');
  const start=gifts.status();
  const round=start.round;
  let route=0,duration=0,lastCount=0;
  const blocked=s._sleighBlocked(s.ride.sleigh);
  for(let frame=0;frame<fps*(start.limit+16);frame++){
    const r=s.ride, p=r.pos, status=gifts.status();
    if(status.won||status.lost||status.round!==round)break;
    const next=gifts.targets.find(t=>t.live&&!t.claimed);
    if(next){
      const heading=Math.atan2(next.x-p.x,p.z-next.z);
      const distance=Math.hypot(next.x-p.x,next.z-p.z);
      const elevation=p.y<410?Math.min(.59,(410-p.y)/45):0;
      s.look(wrap(heading-s.yaw)/.0022,(s.pitch-elevation)/.0022);
      const swing=Math.abs(wrap(heading-r.yaw));
      set('KeyW',swing<.65 && distance>85);
      set('KeyS',swing>.94||distance<38);
      set('Space',p.y<360);
      const flight=gifts.guidance(r,next);
      if(!flight.pending&&!flight.climb&&flight.distance<22){
        press('KeyX');
        drops.push({frame,target:gifts.targets.indexOf(next)+1,d:flight.distance,y:p.y,claimed:next.claimed});
      }
    }else{
      set('KeyW',false);set('KeyS',true);set('Space',false);
    }
    const pos=p.clone();
    rec.playTick(dt,null,frame%4!==0);
    if(blocked(p.x,p.y,p.z))faults.push([frame,'body']);
    const k=g.camera.position;
    if(s.colliders.contacts.hit(k.x,k.z,k.y-.055,k.y+.055,.05))faults.push([frame,'camera']);
    route+=pos.distanceTo(p);duration+=dt;
    if(frame%fps===0)trace.push([frame,Math.round(p.x),Math.round(p.y),Math.round(p.z),status.delivered]);
    if(status.delivered>lastCount){
      lastCount=status.delivered;
      checkpoints.push({frame,count:lastCount});
      g.post.render();
      await new Promise(requestAnimationFrame);
    }
    if(drops.length>19 || faults.length>50)break;
  }
  for(const code of controls)change(code,false);
  const result=gifts.status();
  const error=g.renderer.getContext().getError();
  rec.playEnd();
  return {fps,start,result,drops,checkpoints,trace,route,duration,faults,error};
}
