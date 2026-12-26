// An animated person can have a working collider and even be drawn by the GPU,
// but disappear when an interpolator in a fragment discard is uninitialised.
// Compare actual output pixels with only the pedestrian meshes toggled.
async ()=>{
  const g=window.__game,T=g.THREE;
  const actors=[...g.people.models.values()].filter(o=>o.mesh.material.defines.CROWD_NEAR);
  const eyes=(e,n,y)=>new T.Vector3(465+.8746*e+.4848*n,y,-239.5+.4848*e-.8746*n);
  const gl=g.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const pixels=()=>{
    g.post.render();
    const buf=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    return buf;
  };
  const results=[];
  for(const night of [true,false]){
    g.setNight(night);
    const view=new T.PerspectiveCamera();
    view.position.copy(eyes(-142,47.28,1.71));view.lookAt(eyes(-117,47.35,2.53));
    const pose={pos:view.position.toArray(),quat:view.quaternion.toArray(),fov:64};
    for(let i=0;i<48;i++)g.recorder.playTick(1/24,pose,i<47);
    const states=actors.map(o=>o.mesh.visible);
    const present=pixels();
    const visible=actors.reduce((n,o)=>n+(o.mesh.visible?o.mesh.count:0),0);
    let background;
    try {
      for(const o of actors)o.mesh.visible=false;
      background=pixels();
    } finally {
      actors.forEach((o,i)=>o.mesh.visible=states[i]);
    }
    const restored=pixels();
    let changed=0,noise=0;
    for(let i=0;i<present.length;i+=4){
      const delta=buf=>Math.max(Math.abs(buf[i]-present[i]),Math.abs(buf[i+1]-present[i+1]),Math.abs(buf[i+2]-present[i+2]));
      if(delta(background)>12)changed++;
      if(delta(restored)>12)noise++;
    }
    results.push({night,w,h,actors:actors.length,visible,changed,noise});
  }
  return results;
}
