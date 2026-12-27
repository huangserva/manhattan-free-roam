// Evaluated in a running winter district by verify.py. No visitors, props,
// wall collisions or physical doors are disabled for any of the test paths.
()=>{
  const {player:s,study,env,camera,scene,street,THREE:T}=__game;
  const F=s.colliders.contacts,R=study.avenue.mesh.userData;
  const failures=[],routes=[];
  const fail=(id,what,data)=>failures.push({id,what,data});
  const round=x=>+x.toFixed(4);
  const point=(o,u,d,y=1.7)=>{
    const a=Math.sin(o.heading),b=Math.cos(o.heading);
    return new T.Vector3(o.x+b*u+a*d,y,o.z-a*u+b*d);
  };
  const depth=(o,p)=>(p.x-o.x)*Math.sin(o.heading)+(p.z-o.z)*Math.cos(o.heading);
  const body=p=>F.query(p.x,p.z,p.y-1.687,p.y+.135,.329)?.name||
    (s.colliders.hit(p.x,p.z,p.y-1,p.y+.15,.329)?'city':'');
  const camHit=()=>{const p=camera.position;
    return F.query(p.x,p.z,p.y-.06,p.y+.06,.052)?.name||
      (s.colliders.hitPoint(p.x,p.z,p.y-.04,p.y+.04)?'city':'');
  };
  const windows=[],layouts=[];
  const walls=new Set(study.avenue.faces.map(f=>f.geometry));
  const meshes=[];
  scene.updateMatrixWorld(true);
  scene.traverseVisible(t=>{if(t.isMesh&&walls.has(t.geometry))meshes.push(t);});
  const names=new Map();
  for(const row of F.grid.values())for(const o of row){
    if(o.owner!==study.avenue.mesh||!['stool','cafe table','service desk','lobby seat','display plinth','reading table'].includes(o.name))continue;
    if(names.has(o))continue;
    const contact=F.query(o.x,o.z,o.y0+.032,o.y1-.023,.05);
    if(!contact)fail(-1,'furniture collider',o.name);
    names.set(o,o.name);
  }
  // A streetlight on a footpath used to sit *behind* several frontages.
  // Checking the street geometry catches this even if a future change
  // removes just the pole collision and leaves it in the room.
  const streetVertices=o=>{
    if(!street)return 0;
    const a=Math.sin(o.heading),b=Math.cos(o.heading);
    street.update(new T.Vector3(o.spawn.x,1.7,o.spawn.z));
    let tested=0;
    street.group.traverseVisible(t=>{
      if(!t.isMesh)return;
      const P=t.geometry.attributes.position,sphere=t.geometry.boundingSphere;
      if(sphere&&Math.hypot(sphere.center.x-o.x,sphere.center.z-o.z)>sphere.radius+14)return;
      tested+=P.count;
      for(let k=0;k<P.count;k++){
        const dx=P.getX(k)-o.x,dz=P.getZ(k)-o.z,u=dx*b-dz*a,d=dx*a+dz*b,y=P.getY(k);
        if(y>=3.5||y<-.01||d>-.18||d<-o.depth||Math.abs(u)>o.width*.5-.133)continue;
        fail(o.id,'street fixture through wall',{u:round(u),d:round(d),y:round(y)});
        break;
      }
    });
    return tested;
  };
  let rays=0,sideRays=0,streetChecks=0,sightLines=0;
  for(const o of [...R.sites].sort((a,b)=>a.id-b.id)){
    const {id,name,kind,door,spawn,counter}=o;
    const motion=R.doors.find(d=>d.room.id===id),r=motion.room;
    if(!o.enterable||o.mission!==[1,4,10].includes(id))fail(id,'station');
    if(R.inside(spawn)||R.inside(counter)!==o||R.inside(counter,true)!==o||body(counter)||body(spawn))
      fail(id,'entry positions',{spawn:body(spawn),counter:body(counter)});
    const normal=new T.Vector3(-Math.sin(o.heading),0,-Math.cos(o.heading));
    for(const u of [o.doorX,-o.width*.34,o.width*.34]){
      for(const y of [1.76,2.16,3.061]){
        const p=point(o,u,-.19,y);
        const cast=new T.Raycaster(p,normal,.015,o.depth-.365);
        const wall=cast.intersectObjects(meshes,false)[0];
        if(wall)fail(id,'hidden city facade',{u,y,d:round(wall.distance)});
        rays++;
      }
    }
    for(const sign of [-1,1]){
      // Perpendicular volume joints can run parallel to all entrance rays.
      // Test laterally too, within the line of the finished party walls.
      const side=new T.Vector3(-sign*Math.cos(o.heading),0,sign*Math.sin(o.heading));
      for(const y of [1.72,2.187,3.136]){
        const p=point(o,sign*(o.width*.5-.276),.105-o.depth,y);
        const wall=new T.Raycaster(p,side,.012,o.width-.552).intersectObjects(meshes,false)[0];
        if(wall)fail(id,'sideways wall through stock',{sign,y,d:round(wall.distance)});
        sideRays++;
      }
      for(const [u,d] of [[sign*(o.width*.5-.087),-o.depth*.67],[o.doorX+sign*(o.doorW*.5+.57),.02],[sign*o.width*.33,-o.depth+.045]]){
        const v=point(o,u,d);
        if(!F.hit(v.x,v.z,.726,1.854,.037))fail(id,'missing wall',{u,d});
        windows.push(id);
      }
    }
    layouts.push({id,name,kind,mission:o.mission,door,spawn,counter});
    streetChecks+=streetVertices(o);
    for(const [third,run,dt] of [[false,false,1/30],[true,true,1/20]]){
      s.mode='walk';s.active=true;s.thirdPerson=third;s._follow=null;s.keys.clear();
      s.pitch=third?-.102:-.179;s.yaw=s.figure.h=spawn.yaw;
      s.vel.set(0,0,0);s.onGround=true;
      s.pos.copy(point(o,o.doorX,6));
      for(let i=0;i<8;i++){env.uTime.value+=.05;motion.update();}
      if(r.progress!==0||r.open(door.x,door.z))fail(id,'did not close');
      s.pos.copy(spawn);study.update(s.pos);
      let reached=false,inside=false,exited=false,frames=0,low=20,hits=0,clip=0,high=0,open=0;
      const step=()=>{
        env.uTime.value+=dt;s.update(dt);study.update(camera.position);
        const p=s.pos,d=depth(o,p);
        low=Math.min(low,d);high=Math.max(high,p.y);open=Math.max(open,r.progress);
        const b=body(p),c=camHit();
        if(b&&++hits===1)fail(id,'player contact',{b,d,third,frames});
        if(c&&++clip===1)fail(id,'camera contact',{c,d,third,frames});
        if(R.inside(p)===o)inside=true;
        if(R.inside(p,true)===o)reached=true;
        frames++;return d;
      };
      s.keys.add('KeyW');if(run)s.keys.add('ShiftLeft');
      for(let i=0;i<3/dt;i++){
        const d=step();
        if(reached&&d<depth(o,counter)-.076)break;
      }
      s.keys.clear();
      for(let i=0;i<.26/dt;i++)step();
      if(R.inside(s.pos,true)!==o)fail(id,'stopped outside service range',{third,low});
      if(low<depth(o,counter)-.566)fail(id,'passed through desk',{low,third});
      s.yaw+=Math.PI;s.keys.add('KeyW');
      for(let i=0;i<3/dt;i++){
        if(step()>1.112){exited=true;break;}
      }
      s.keys.clear();
      if(!inside||!reached||!exited||R.inside(s.pos)||open<.96||hits||clip)fail(id,'round trip',{third,inside,reached,exited,open,hits,clip});
      if(kind==='stoop'&&high<2.284)fail(id,'stairs',{high});
      routes.push({id,third,run,inside,reached,exited,hits,clip,frames,high:round(high),low:round(low)});
    }
    // Verify the actual boom segment against rendered triangles in three
    // pitch bands, not only the camera's final position. The opaque trim,
    // counter fittings and merchandise batches include the ceiling lamps.
    s.pos.copy(counter);s.yaw=s.figure.h=counter.yaw;s.onGround=true;s.vel.set(0,0,0);
    s.thirdPerson=true;s._follow=null;study.update(s.pos);
    for(let i=0;i<12;i++){env.uTime.value+=1/30;s.update(1/30);study.update(s.pos);}
    o.root.updateWorldMatrix(true,true);
    const solids=o.root.children.filter(m=>m.visible&&m.isMesh&&
      /Counter fittings|merchandise and garlands|casing and lights/.test(m.name));
    if(!solids.length)fail(id,'missing fittings');
    for(const pitch of [0,.3,-.4])for(let j=0;j<24;j++){
      s.yaw=counter.yaw+j*Math.PI/12;s.pitch=pitch;s._follow=null;
      env.uTime.value+=1/30;s.update(1/30);study.update(camera.position);
      const view=camera.position.clone().sub(s.pos);
      const cast=new T.Raycaster(s.pos,view.clone().normalize(),.03,view.length()+.026);
      const hit=cast.intersectObjects(solids,false)[0],c=camHit();
      if(hit||c)fail(id,'blocked orbit',{pitch,j,hit:hit?.object.name||c});
      sightLines++;
    }
  }
  const furniture={};
  for(const name of names.values())furniture[name]=(furniture[name]||0)+1;
  return {sites:layouts.length,layouts,doors:R.doors.length,missions:layouts.filter(q=>q.mission).length,wallChecks:windows.length,
    rays,sideRays,sightLines,streetChecks,cityMeshes:meshes.length,furniture,routes,failures};
}
