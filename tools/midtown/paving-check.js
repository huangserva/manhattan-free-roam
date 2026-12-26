// Check that the 60 km base plane never punches through the wet crossing.
// Hold world state and camera constant between each pair. Only the underlying
// plane's depth write changes in the reference draw. Also render with the road
// hidden as a positive control so that an all-black buffer cannot pass.
async ()=>{
  const g=window.__game,T=g.THREE;
  const bed=g.scene.children.find(o=>o.renderOrder===-50);
  const road=g.scene.getObjectByName('West 50th • wet asphalt and granite');
  if(!road||!bed)throw Error('Missing crossing surfaces');
  const gl=g.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
  const size=Math.round(w*.46),height=Math.round(h*.08),total=size*height;
  const buffers=Array.from({length:3},()=>new Uint8Array(total*4));
  const image=(id)=>{
    g.post.render();
    gl.readPixels(Math.round(.269*w),3,size,height,gl.RGBA,gl.UNSIGNED_BYTE,buffers[id]);
  };
  const diff=(u,v)=>{
    let sum=0,moved=0;
    for(let j=1;j<buffers[u].length;j+=4){
      const a=Math.abs(buffers[u][j]-buffers[v][j]);
      sum+=a;
      if(a>16)moved++;
    }
    return [+(sum/total).toFixed(3),moved];
  };
  const ground=(e,n,y)=>[465+.8746*e+.4848*n,y,-239.5+.4848*e-.8746*n];
  const ease=t=>.5-.5*Math.cos(Math.PI*t);
  const pose=i=>{
    const l=ease(i/660),q=ease(Math.max(0,Math.min(1,(i/30-4)/15)));
    const pos=ground(108.74-1.06*l,51.82-.98*l,1.75);
    const cam=new T.PerspectiveCamera();
    cam.position.fromArray(pos);cam.lookAt(...ground(102.84-4.9*q,38.56,2.36));
    return {pos,quat:cam.quaternion.toArray(),fov:65};
  };
  const prior=[bed.material.depthWrite,road.visible];
  const rows=[],errors=[];
  try{
    g.setNight(false);
    for(let i=0;i<67;i++)g.recorder.playTick(1/30,pose(325),i%4!==0);
    for(let i=325;i<=392;i++){
      g.recorder.playTick(1/30,pose(i));
      bed.material.depthWrite=true;
      image(0);
      bed.material.depthWrite=false;
      image(1);
      bed.material.depthWrite=prior[0];
      let control=null;
      if((i-325)%9===0){
        road.visible=false;image(2);road.visible=prior[1];
        control=diff(2,1);
      }
      const err=gl.getError();
      if(err!==gl.NO_ERROR)errors.push([i,err]);
      rows.push({frame:i,actual:diff(0,1),control});
    }
  }finally{
    bed.material.depthWrite=prior[0];
    road.visible=prior[1];
  }
  return {w,h,total,rows,errors,maxMean:Math.max(...rows.map(a=>a.actual[0])),
    worst:Math.max(...rows.map(a=>a.actual[1])),control:Math.max(...rows.map(a=>a.control?.[1]||0))};
}
