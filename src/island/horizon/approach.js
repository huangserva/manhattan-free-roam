// The two river passes start in open water. Distribute the first-use
// shader work and buffer uploads before the cut to Lower Manhattan.
import {Frustum, Matrix4, Mesh, PerspectiveCamera} from 'three';
import {stoneUniforms} from '../masonry.js';
import {flightLens,riverViews} from './flights.js';

function nextFrustum(aspect){
  const spot=riverViews.find(v=>v.id==='brooklyn');
  const lens=new PerspectiveCamera(70,aspect,.4,4550);
  lens.position.fromArray(spot.eye);
  lens.lookAt(...spot.target);
  flightLens(lens,()=>{})(spot);
  lens.updateMatrixWorld();
  return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
}

export function approach({scene,camera,post,trees,street,parks}){
  const materials=new Set(), textures=new Set(), tasks=[];
  const tiles=[], staged=new Set();
  let nextView;
  // Only take static buffers in the next view. Street squares may be
  // retired while queued, so check the parent again before submitting.
  function tile(m){
    const g=m.geometry;
    if(!g?.boundingSphere||staged.has(g)||!nextView.intersectsObject(m))return;
    staged.add(g);
    tiles.push(m);
  }
  function upload(t){
    if(!t?.isTexture||t.isRenderTargetTexture||t.onUpdate||!t.image?.width||textures.has(t))return;
    textures.add(t);
    tasks.push(()=>post.prepare(t));
  }
  function prepare(mesh){
    const m=mesh?.material;
    if(!m||materials.has(m))return;
    materials.add(m);
    tasks.push(()=>post.prepare(mesh));
    upload(m.uniforms?.uPlaybills?.value);
    upload(m.uniforms?.uPlates?.value);
    upload(m.uniforms?.uStreetFacing?.value);
    upload(m.uniforms?.uMap?.value);
  }
  function begin(){
    street?.overheadSigns();
    for(const m of street?.flightMaterials||[])prepare(new Mesh(undefined,m));
    let suspension=false;
    for(const m of scene.children){
      const flags=m.material?.defines;
      if(m.userData.cluster||m.userData.plantType||flags?.GRANITE)prepare(m);
      else if(flags?.SUSPENSION&&!suspension){prepare(m);suspension=true;}
    }
    prepare(trees?.chunks?.[0]?.mesh);
    tasks.push(()=>parks?.anticipate?.(prepare));
  }
  function collect(){
    nextView=nextFrustum(camera.aspect);
    for(const m of scene.children){
      if(m.userData.cluster)tile(m);
      if(m.userData.shells||m.userData.quays)
        for(const child of m.children)tile(child);
    }
    for(const row of trees?.chunks||[])tile(row.mesh);
  }
  let began=false,next=.6,last=0;
  return function step(tour){
    if(!tour.active||tour.route!=='waterfront'||tour.shot>1)return;
    if(tour.time<last)next=.35;
    last=tour.time;
    if(tour.time>=next){
      next=tour.time+.16;
      if(!began){begin();began=true;}
      if(tour.shot===1&&!nextView)collect();
      if(nextView&&tour.ahead&&street)
        for(const m of street.group.children)if(!m.visible)tile(m);
      if(stoneUniforms.uWallDetail.value)
        for(const k of ['uBrickScan','uBrickNormal','uStoneScan','uStoneNormal'])
          upload(stoneUniforms[k].value);
      if(tasks.length){tasks.shift()();return;}
    }
    if(tiles.length){
      const m=tiles.pop();
      if(m.parent)post.primeGeometry(m.geometry);
    }
  };
}
