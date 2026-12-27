// Run via tools/island/shops-check.py in a local development or production build.
// Inputs are held on the game's Player. Scenery, traffic and crowds are
// frozen between frames; no physics queries or collisions are stubbed.
() => {
  const g=window.__game, {player:p,rooms:r,camera}=g;
  const f=p.colliders.contacts, round=v=>Math.round(v*1000)/1000;
  if(!r || !g.island?.shops?.length) throw new Error('The base city loaded without the island');
  g.audio.setMuted(true);
  g.recorder.playStart({width:960,height:540,dark:true});
  f.move();
  p.active=true;
  // Keep neighbouring addresses next to one another, exercising both
  // lease reuse and eviction, and avoid thrashing the geometry allocator.
  const shops=[...g.island.shops].sort((a,b)=>Math.floor(a.z/75)-Math.floor(b.z/75) || a.x-b.x);
  const meta=shops.map(o=>[o.id,o.kind,o.name,o.district.id,o.x,o.z]);
  const clear=()=>{p.keys.clear();p.vel.set(0,0,0);};
  function obstruction(o,depth,u){
    const {x,z}=o.along(u,depth), coll=p.colliders;
    const target=f.query(x,z,.001,1.85,.34,0,.255);
    const obstruction=[];
    if(target)obstruction.push({contact:target.name,x:round(target.x),z:round(target.z)});
    if(coll.hit(x,z,.7,1.85,.35)){
      const ids=new Set();
      for(const [u,v] of [[x,z],[x+.35,z],[x-.35,z],[x,z+.35],[x,z-.35]]){
        for(const idx of coll._cell(u,v)||[]){
          const it=coll.items[idx];
          if(it.y0<1.85&&it.y1>.7&&coll._inside(it,u,v)&&!it.venue?.open(u,v))ids.add(it.venue?.id||it.seed);
        }
      }
      obstruction.push({wall:[...ids]});
    }
    if(p._carTest(x,z,.255,1.85))obstruction.push({vehicle:true});
    if(p._crowdHit(x,0,z))obstruction.push({people:true});
    if(coll.water?.(x,z))obstruction.push({water:true});
    return obstruction.length?{u:round(u),depth:round(depth),obstruction}:null;
  }
  // Query the whole public centre aisle while the glass leaves are open.
  // 17 longitudinal cross-sections, with clearance for a walking capsule.
  function survey(site){
    const obstruction=[];
    for(let j=0;j<17;j++){
      const d=2.7-j*.4;
      for(const u of (d < -.78?[-1.13,0,1.13]:[-.612,0,.612])){
        const {x,z}=site.along(u,d),reason=f.query(x,z,.001,1.85,.34,0,.255);
        if(reason||p.colliders.hit(x,z,.7,1.85,.35)||p._carTest(x,z,.255,1.85)){
          obstruction.push({u,d:round(d),contact:reason?.name||'wall or car'});
        }
      }
    }
    return obstruction;
  }
  function runOne(index,third=false,offset=0,dt=1/20,tiles=0,scan=false){
    const site=shops[index];
    if(!site.face)return {index,id:site.id,fail:['No matching face']};
    clear();
    const spawn=offset?site.along(offset,2.72):site.spawn;
    const started=g.island.go(spawn);
    for(let j=0;j<tiles;j++)g.blocks?.update(camera.position,dt);
    p.thirdPerson=third;
    p.active=true;
    let low=1e4,drift=0,peakStep=0,peakHeight=0,entered=false,served=false,first=false;
    let open=0,hits=0,wall=0,camHit=0,cars=0;
    const depth=()=>site.d(p.pos.x,p.pos.z);
    const axis=()=>site.u(p.pos.x,p.pos.z);
    const d0=depth(),original=Math.hypot(p.pos.x-spawn.x,p.pos.z-spawn.z);
    const fail=[],path=[];
    if(!started || !site.room)return {index,id:site.id,fail:['Room not loaded']};
    function tick(){
      const x0=p.pos.x,z0=p.pos.z;
      g.env.uTime.value+=dt;
      r.update(dt,camera.position);
      p.update(dt);
      const {x,y,z}=p.pos;
      const d=depth(),u=axis(),t=site.room?.userData.openAmount;
      peakStep=Math.max(peakStep,Math.hypot(x-x0,z-z0));
      low=Math.min(low,d);
      drift=Math.max(drift,Math.abs(u-offset));
      peakHeight=Math.max(peakHeight,Math.abs(y-1.7));
      open=Math.max(open,t||0);
      entered||=r.inside===site;served||=r.desk===site;
      if(r.inside===site&&!p.thirdPerson)first=true;
      if(f.query(x,z,y-1.699,y+.15,.338,0,.255))hits++;
      if(p.colliders.hit(x,z,y-1,y+.15,.34))wall++;
      if(p._carTest(x,z,y-1.445,y+.15))cars++;
      if(third){
        const v=camera.position;
        if(f.hit(v.x,v.z,v.y-.055,v.y+.055,.052)||p.colliders.hitPoint(v.x,v.z,v.y-.043,v.y+.043))camHit++;
      }
      if(path.length===0||Math.abs(path.at(-1)[0]-d)>.38)path.push([round(d),round(u),round(y),round(t)]);
    }
    p.keys.add('KeyW');
    for(let i=0;i<Math.ceil(1.79/dt);i++)tick();
    const desk=r.desk===site;
    const blocked=scan?survey(site):[];
    const xIn=axis(),dIn=depth(),yIn=p.pos.y;
    const stuck=!desk || low> -3.5 || drift>.215 || peakHeight>.255 || original>.08;
    const probe=[];
    if(stuck){
      for(let i=-39;i<=29;i++){
        const result=obstruction(site,i*.1,offset);
        if(result)probe.push(result);
      }
    }
    p.keys.delete('KeyW');p.keys.add('KeyS');
    for(let i=0;i<Math.ceil(2.08/dt)&&depth()<2.25;i++)tick();
    r.update(0,camera.position);
    clear();
    if(blocked.length)fail.push('aisle');
    if(original>.08)fail.push('spawn');
    if(!entered||!first||open<.998)fail.push('enter');
    if(!served || !desk)fail.push('desk');
    if(low> -3.5 || low< -3.956)fail.push('counter');
    if(depth()<2.1||r.inside===site||p.thirdPerson!==third)fail.push('exit');
    if(drift>.215)fail.push('drift');
    if(peakStep>4.2*dt+.02||peakHeight>.2551)fail.push('step');
    if(hits||wall||cars||camHit)fail.push('clip');
    const result={index,id:site.id,entered,desk,fail,
      low:round(low),last:round(depth()),open:round(open),drift:round(drift),
      step:round(peakStep),lift:round(peakHeight),loaded:r.loaded.size};
    if(fail.length)Object.assign(result,{hits,wall,camHit,cars,d0,original,xIn,dIn,yIn,blocked,
      name:site.name,street:site.street,x:site.x,z:site.z,probe,path});
    return result;
  }
  function windows(index,dt){
    const site=shops[index],depths=[];
    for(const u of [-2.06,2.06]){
      clear();g.island.go(site.along(u,1.18));
      p.active=true;p.keys.add('KeyW');
      let min=Infinity;
      for(let j=0;j<Math.ceil(.65/dt);j++){
        r.update(dt,camera.position);p.update(dt);
        min=Math.min(min,site.d(p.pos.x,p.pos.z));
      }
      clear();depths.push(round(min));
    }
    return depths;
  }
  window.auditBatch=({indexes,third,offset,dt,budget,tiles,scan,paired})=>{
    const start=performance.now(),rows=[];
    for(const index of indexes){
      const row=runOne(index,third,offset,dt,tiles,scan);
      if(paired && shops[index].room){
        r.evict(shops[index]); // Start the return test with a closed door too.
        const other=runOne(index,third,-offset,dt,0,false);
        row.opposite=other;
        row.windows=windows(index,dt);
        if(row.windows.some(d=>d<.305))row.fail.push('window');
        if(other.fail.length)row.fail.push('opposite');
      }
      rows.push(row);
      if(performance.now()-start>budget)break;
    }
    return {rows,time:performance.now()-start,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1048576)};
  };
  window.auditView=({index,pose})=>{
    const site=shops[index];
    const [u,d,pitch]=pose==='street'?[.14,5.74,.046]:pose==='inside'?[0,-.39,-.101]:[0,-3.49,-.111];
    clear();g.island.go({...site.spawn,pitch});
    if(d<0){
      p.keys.add('KeyW');
      for(let k=0;k<65 && depthOf(site)>d;k++){
        r.update(1/30,camera.position);p.update(1/30);
      }
      clear();
    }
    for(let i=0;i<12;i++){r.update(1/30,camera.position);p.update(1/30);}
    g.recorder.playTick(1/60);
    if(d>0){
      const v=site.along(u,d);camera.position.set(v.x,1.7,v.z);
      camera.rotation.set(pitch,site.yaw,0,'YXZ');
    }
    g.post.render();
    return {id:site.id,kind:site.kind,name:site.name,pose,d:depthOf(site),desk:r.desk?.id};
  };
  const depthOf=o=>o.d(p.pos.x,p.pos.z);
  return {meta,build:document.querySelector('script[type=module][src]')?.src};
}
