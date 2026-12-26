// Load inside the local QA page (tools/midtown/verify.py) once the scene is ready.
// Deliberately do NOT sample the collision grid to choose points to test. Cast
// against the triangles that are rendered, then ask the physics system.
async ({angleCount=12,levels=7}={})=>{
  const g=window.__game,{THREE:T,study,player:s,xmas,recorder}=g, F=s.colliders.contacts;
  if(!recorder.busy)recorder.playStart({width:960,height:540,dark:true});
  await study.prepare();
  if(!xmas.gifts.running)xmas.gifts.begin(s.colliders,s.pos);
  s.active=true;
  recorder.playTick(1/30,null,true);
  const bodies=[...F.models,...F.chimneys.filter(o=>o.owner.visible)];
  const ray=new T.Raycaster(),v=new T.Vector3(),L=new T.Vector3(),dm=new T.MeshBasicMaterial({side:T.DoubleSide});
  const data=[],fail=[],gaps=[];
  for(const o of bodies){
    const one=new F.constructor();one._add(o);
    const mesh=new T.Mesh(o.node.geometry,dm);
    o.node.updateWorldMatrix(true,false);
    mesh.matrixWorld.copy(o.node.matrixWorld);
    if(o.id>=0){const m=new T.Matrix4();o.node.getMatrixAt(o.id,m);mesh.matrixWorld.multiply(m);}
    const box=new T.Box3(),pt=new T.Vector3(),positions=o.node.geometry.attributes.position;
    for(let i=0;i<positions.count;i++)box.expandByPoint(pt.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld));
    const c=box.getCenter(new T.Vector3()),span=box.getSize(new T.Vector3()),r=Math.max(1,span.length());
    let total=0,misses=0,cam=0,padded=0;
    for(let i=0;i<angleCount;i++){
      const phi=2*Math.PI*i/angleCount,cs=Math.cos(phi),sn=Math.sin(phi);
      for(let j=0;j<levels;j++){
        v.set(c.x+cs*r,box.min.y+span.y*(.065+.861*j/(levels-1)),c.z+sn*r);
        const offset=j%3-1;
        if(offset){const d=Math.min(span.x,span.z)*.181*offset;v.x+=sn*d;v.z-=cs*d;}
        L.set(-cs,0,-sn);ray.set(v,L);
        const q=ray.intersectObject(mesh,false)[0];
        if(!q)continue;
        const {x,y,z}=q.point;total++;
        if(!one.hit(x,z,y-.13,y+.13,.34)){
          misses++;fail.push([o.name,o.id,'player',+x.toFixed(3),+y.toFixed(3),+z.toFixed(3)]);
        }
        if(!one.hit(x,z,y-.101,y+.101,.101)){
          cam++;fail.push([o.name,o.id,'camera',+x.toFixed(3),+y.toFixed(3),+z.toFixed(3)]);
        }
        // A radius of 0.34 m should be held clear at non-tangent hits.
        if(!one.hit(x+cs*.153,z+sn*.153,y-.12,y+.12,.34))padded++;
      }
    }
    if(!total)gaps.push(o.name);
    data.push({name:o.name,id:o.id,total,misses,cam,padded});
    if(data.length%9===0)await new Promise(r=>setTimeout(r,0));
  }
  dm.dispose();
  const sum=field=>data.reduce((t,o)=>t+o[field],0);
  return {instances:data.length,regular:F.models.length,chimneys:bodies.length-F.models.length,
    types:[...new Set(F.models.map(o=>o.name))].length,checks:sum('total'),missedBody:sum('misses'),missedCamera:sum('cam'),halfRadiusMisses:sum('padded'),fail,gaps,data};
}
