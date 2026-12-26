// Check the registration faces on the same merged geometry rendered in game.
// The first hit must be a flat plate, from ahead AND across the nearest lane.
// The centre of the pad must reach into the original Tripo bumper / tailgate.
()=>{
  const {cars,THREE:T}=window.__game;
  const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const output={cars:[],cover:0,errors:[]};
  for(const type of ['sedan','suv','pickup','van','taxi']){
    const model=cars.models[type],body=model.hi;
    const {aPanel,position:pos,uv,normal}=body.attributes;
    if(!aPanel||!model.hiMaterial?.defines?.TRIMMED||cars.dynamic[type].hi.geometry!==body){
      output.errors.push([type,'missing']);continue;
    }
    const car=new T.Mesh(body,mat);
    for(const sign of [-1,1]){
      const box=new T.Box3(),housing=new T.Box3(),v=new T.Vector3();
      let flips=0;
      for(let j=0;j<pos.count;j++){
        if(!aPanel.getX(j)||pos.getZ(j)*sign<0)continue;
        v.fromBufferAttribute(pos,j);housing.expandByPoint(v);
        if(aPanel.getX(j)===2){
          box.expandByPoint(v);
          if(normal.getZ(j)!==sign||(uv.getX(j)-.5)*v.x*sign<0)flips++;
        }
      }
      const centre=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
      const depth=housing.getSize(new T.Vector3()).z;
      if(Math.abs(size.x-.348)>.001||Math.abs(size.y-.174)>.001||size.z>.001||flips)
        output.errors.push([type,sign,'size or UV',size.toArray(),flips]);
      let caught=0,seen=0,inset=-1;
      for(const angle of [0,-.57,.57]){
        const dir=new T.Vector3(angle,angle===0?0:-.17,-sign).normalize();
        for(const x of [-.164,-.088,0,.088,.164])for(const y of [-.078,0,.078]){
          const start=centre.clone().add(new T.Vector3(x,y,0)).addScaledVector(dir,-3);
          ray.set(start,dir);
          const list=ray.intersectObject(car,false);
          const contact=list[0];
          if(contact&&aPanel.getX(contact.face.a)===2&&Math.abs(contact.distance-3)<.001)caught++;
          if(angle===0&&x===0&&y===0){
            const bumper=list.find(k=>aPanel.getX(k.face.a)===0);
            if(bumper)inset=bumper.distance-3;
          }
          seen++;
        }
      }
      output.cover+=caught;
      const result={type,sign,caught,seen,depth,inset};
      output.cars.push(result);
      if(inset<=.001||inset>=depth||caught!==seen)output.errors.push(result);
    }
  }
  mat.dispose();
  return output;
}
