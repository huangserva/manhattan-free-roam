() => {
  const g=__game, s=g.player, field=s.colliders.contacts, fps=30;
  const axis=.5059889;
  const dir={e:axis+Math.PI/2,n:axis,s:axis+Math.PI,w:axis-Math.PI/2};
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  let held=new Set(),state='Entrance',frame=0;
  function event(k,down){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:k,key:k.slice(-1).toLowerCase(),bubbles:true,cancelable:true}));}
  const press=k=>{event(k,true);event(k,false)};
  const keys=(...codes)=>{
    const wanted=new Set(codes);
    for(const k of held)if(!wanted.has(k))event(k,false);
    for(const k of codes)if(!held.has(k))event(k,true);
    held=wanted;
  };
  function map(p){
    const x=p.x-465,z=p.z+239.5;
    return [x*.8746+z*.4848,x*.4848-z*.8746,p.y];
  }
  const turn=(yaw,pitch)=>{
    s.look(wrap(yaw-s.yaw)/.0022,(s.pitch-pitch)/.0022);
  };
  function* look(yaw,pitch,n=19){
    keys();
    const a=wrap(yaw-s.yaw), b=pitch-s.pitch,h=s.yaw,t=s.pitch;
    for(let i=1;i<=n;i++){
      const k=(1-Math.cos(i*Math.PI/n))*.5;turn(h+k*a,t+k*b);yield 1;
    }
  }
  function* wait(n){keys();for(let i=0;i<n;i++)yield 1;}
  function* leg(label,x,z,run=false,pitch=.04,back=false,after=10){
    state=label;
    const [u,v]=map(s.pos);
    const dx=x-u,dz=z-v,span=Math.hypot(dx,dz);
    const heading=axis+Math.atan2(dx,dz)+(back?Math.PI:0);
    const sweep=Math.abs(wrap(heading-s.yaw));
    yield* look(heading,pitch,Math.max(6,Math.round(sweep*12)));
    const limit=Math.ceil(fps*(span/(run?8.5:4.2)+2.3));
    const sign=back?Math.PI:0;
    keys(back?'KeyS':'KeyW',...(run?['ShiftLeft']:[]));
    let i=0;
    for(;i<limit;i++){
      const [e,n]=map(s.pos),left=((x-e)*dx+(z-n)*dz)/span;
      const b=Math.hypot(x-e,z-n);
      if(left<s.speed*.068+.052||b<.06)break;
      const aim=axis+Math.atan2(x-e,z-n)+sign;
      const delta=Math.max(-.031,Math.min(.031,wrap(aim-s.yaw)));
      turn(s.yaw+delta,pitch+.004*Math.sin(.316*i));
      yield 1;
    }
    keys();yield* wait(after);
    const [e,n]=map(s.pos);
    if(i>=limit||Math.hypot(x-e,z-n)>.56)throw new Error([label,'blocked',i,x,z,e,n].join(' '));
  }
  function* stamp(index,e,n){
    yield* leg('Door '+index,e,n+1.596,false,-.129,false,8);
    yield* look(dir.n,-.227,7);
    state='Stamp '+index;
    const strip=document.getElementById('winter-action');
    if(!strip || strip.hidden || +strip.dataset.shop!==[1,4,10][index-1])
      throw new Error('counter not available '+index);
    if(index===1)press('ArrowRight');
    if(index===2)keys('KeyQ');
    for(let i=0;strip.dataset.ready!=='true';i++){
      if(i>=fps*6)throw new Error('counter timeout '+index);
      yield 1;
    }
    if(index===2)keys();
    else press('KeyQ');
    yield* wait(22);
    if(g.winter.count!==index)throw new Error('no ink '+index);
    yield* leg('Exit '+index,e,47.26,false,-.072,true,6);
  }
  function* go(){
    keys();
    if(s.thirdPerson)press('KeyC');
    yield* wait(12);
    yield* leg('Hart and Hill',-140.214,47.26,false,.082);
    yield* stamp(1,-140.214,48.719);
    yield* leg('Milo',-107.539,47.26,true,.1);
    yield* stamp(2,-107.539,48.801);
    yield* leg('Marquee',-84.1,47.26,true,.034);
    yield* look(dir.e-.68,.34,13);
    yield* wait(10);
    yield* leg('Pine',-48.271,47.26,true,.061);
    yield* stamp(3,-48.271,48.904);
    yield* leg('Cross',-27.6,47.26,true,.076);
    yield* leg('Court',22,47.32,true,.057);
    // Walk around the front of the parked SUV at (86,44.7). Cross toward
    // the shop side, leaving the sleigh stop at (89,23) on the left.
    yield* leg('East',89.399,47.32,true,.075);
    yield* leg('Crosswalk',87.44,28.9,true,.073,false,4);
    yield* leg('Avenue',87.44,12.79,true,.069);
    yield* look(dir.s-.71,.178,11);yield* wait(11);
    press('KeyQ');state='Posted';yield* wait(196);
    if(!g.winter.posted)throw new Error('letter was not mailed');
  }
  let walk=go(),prev='';
  window.stepWalk=(draw=false)=>{
    let q;
    try{q=walk.next();}catch(e){return {error:e.message,here:state};}
    if(q.done)return {done:true};
    g.recorder.playTick(1/fps,null,!draw);
    if(draw)g.post.render();
    const [e,n,y]=map(s.pos), k=g.camera.position;
    const a=field.query(s.pos.x,s.pos.z,y-1.691,y+.13,.327)?.name||null;
    const b=field.query(k.x,k.z,k.y-.074,k.y+.074,.068)?.name||s.colliders.hitPoint(k.x,k.z,k.y-.061,k.y+.065)||s._carTest(k.x,k.z,k.y-.01,k.y+.025);
    const change=prev!==state;prev=state;
    return {r:[frame++,state,...[e,n,y,s.speed].map(n=>+n.toFixed(3)),s.mode,a,b,g.winter.count,g.winter.posted],change};
  };
}
