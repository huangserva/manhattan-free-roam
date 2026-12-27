// DevTools/Playwright probe. Resolve the shipped Tripo skin, not a stick
// estimate. Sweep a full revolution synchronously before returning the pose.
() => {
  const {player:p,THREE:T}=window.__game;
  const k=p.cycle,v=k.rig;
  const V=new T.Vector3(),M=new T.Matrix4(),joint=new T.Vector3();
  const bike={meshes:0,triangles:0};
  let skin;
  v.root.traverse(o=>{
    if(o.isSkinnedMesh)skin=o;
    if(o.isMesh){
      bike.meshes++;
      bike.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    }
  });
  if(!skin)throw new Error('Cycling skin not found');
  const points=skin.geometry.attributes.position;
  const shoes=[[],[]];
  for(let i=0;i<points.count;i++)if(points.getY(i)<.087)
    shoes[points.getX(i)<0?1:0].push(i);
  const mm=value=>Math.round(value*10000)/10;
  let lo=Infinity,hi=-Infinity,patch=0,reach=0,caliper=0;
  const local=bone=>v.bank.worldToLocal(v.rider.bones[bone].bone.getWorldPosition(joint));
  const samples=48;
  try{
    for(let i=0;i<samples;i++){
      const a=i*Math.PI*2/samples;
      v.pose({...k,first:false,phase:a,frontRoll:a*3,roll:a*2.85,
        speed:6,rolling:true,parked:0,slope:.07*Math.sin(a),
        steer:.58*Math.sin(a),lean:.362*Math.sin(a)},p,1);
      v.root.updateMatrixWorld(true);
      skin.skeleton.update();
      M.copy(v.bank.matrixWorld).invert().multiply(skin.matrixWorld);
      for(const [j,name] of ['Left','Right'].entries()){
        const foot=v.feet[j],grip=v.grips[j];
        let level=Infinity;
        for(const id of shoes[j]){
          skin.getVertexPosition(id,V).applyMatrix4(M);
          if(Math.abs(V.x-foot.x)<.05&&Math.abs(V.z-foot.z)<.041)
            level=Math.min(level,V.y-foot.y-.0085);
        }
        lo=Math.min(lo,level);hi=Math.max(hi,level);
        const palm=local(name+'Hand').clone().lerp(local(name+'HandMiddle1'),.8);
        reach=Math.max(reach,palm.distanceTo(grip));
      }
      for(const wheel of [v.front,v.rear]){
        const pos=wheel.geometry.attributes.position;
        M.copy(v.deck.matrixWorld).invert().multiply(wheel.matrixWorld);
        let low=Infinity;
        for(let j=0;j<pos.count;j++)low=Math.min(low,V.fromBufferAttribute(pos,j).applyMatrix4(M).y);
        patch=Math.max(patch,Math.abs(low));
      }
      // The stationary fork rotates about the steering axis, never the axle.
      const rel=v.lower.getWorldQuaternion(new T.Quaternion()).invert()
        .multiply(v.front.getWorldQuaternion(new T.Quaternion()));
      caliper=Math.max(caliper,Math.abs(rel.y),Math.abs(rel.z));
    }
    return {samples,skin:points.count,bike,tyreErrorMm:mm(patch),palmCentreToBarMm:mm(reach),
      soleToPedalMm:[mm(lo),mm(hi)],rotorOffAxis:caliper};
  }finally{
    v.pose(k,p,k.wet??window.__game.env.uSnow.value);
    v.root.updateMatrixWorld(true);
  }
}
