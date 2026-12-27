import * as T from 'three';
import {project,sample} from './turns.js';

// Instanced, ground-level directions; keep the sightline through the
// street unobstructed. Never draw over a pedestrian, car or house.
export function markers(scene){
  const shape=new T.Shape();
  shape.moveTo(-.72,0);
  for(const [x,y] of [[0,.65],[.72,0],[.72,-.32],[0,.18],[-.72,-.32]])shape.lineTo(x,y);
  shape.closePath();
  const geo=new T.ShapeGeometry(shape);
  geo.rotateX(-Math.PI/2);
  const mat=new T.MeshBasicMaterial({color:0x68ffda,transparent:true,depthWrite:false,opacity:.9,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const obj=new T.InstancedMesh(geo,mat,22);
  obj.name='Road directions';
  obj.frustumCulled=false;obj.visible=false;obj.renderOrder=4;scene.add(obj);
  const gate=new T.Mesh(new T.RingGeometry(.858,1,48),mat.clone());
  gate.rotation.x=-Math.PI/2;
  gate.visible=false;scene.add(gate);
  const m=new T.Matrix4();
  return function({player,nav,env},on,trial){
    gate.visible=false;obj.visible=false;
    const r=nav.route;
    if(!on||!r?.legs?.length||player.flying)return;
    const p=player.pos,near=project(p,r),step=player.cycling?8:4;
    const clock=env.uTime.value;
    mat.color.setHex(trial?0xffd24f:0x62facf);
    let n=0,i=near.leg;
    const start=r.length-2-Math.floor((r.length-2-near.at-step*.49)/step)*step;
    for(let s=start;s<r.length&&s<near.at+103&&n<22;s+=step){
      const spot=sample(r,s,i);i=spot.leg;
      if(Math.abs(spot.y-p.y+1.7)>10)continue;
      const w=(player.cycling?.96:.59)*(.86+.12*Math.sin(clock*4-s*.41));
      m.makeRotationY(-spot.yaw).multiplyScalar(w);m.elements[15]=1;
      m.setPosition(spot.x,spot.y+.18,spot.z);
      obj.setMatrixAt(n++,m);
    }
    if(n){obj.count=n;obj.instanceMatrix.needsUpdate=true;obj.visible=true;}
    if(trial&&Math.hypot(p.x-trial.gate.x,p.z-trial.gate.z)<100){
      gate.visible=true;
      gate.position.set(trial.gate.x,.185,trial.gate.z);
      gate.material.color.copy(mat.color);
      gate.scale.setScalar(2.9+.28*Math.sin(clock*4.6));
    }
  };
}
