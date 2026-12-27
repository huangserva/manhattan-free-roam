// Two independent depth views occupy one texture unit. The bottom square
// tracks the bike, the top covers one nearby pavement performance. Neither
// has to invalidate the city's 4096px map as feet, pedals and props move.
import * as T from 'three';

const SIZE = 320;
const castScene=()=>{
  const scene=new T.Scene();
  scene.matrixWorldAutoUpdate=false;
  return scene;
};
function populate(root,scene,material){
  const list=[];
  root?.traverse(o=>{
    if(!o.isMesh||o.material.transparent||o.isInstancedMesh)return;
    const proxy=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,material):new T.Mesh(o.geometry,material);
    if(o.isSkinnedMesh){
      proxy.bind(o.skeleton,o.bindMatrix);
      proxy.bindMode=o.bindMode;
    }
    // The matrices already include the source hierarchy. Asking Three
    // to update this proxy rig would recompute its skin inverse.
    proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=proxy.frustumCulled=false;
    list.push([o,proxy]);
    scene.add(proxy);
  });
  return list;
}
function copyPose(root,pairs,whole){
  root.updateMatrixWorld(true);
  for(const [o,proxy] of pairs){
    // The helmet and sleeves must cast even when the first person camera
    // hides them. Props can disappear during a handoff and must not.
    if(!whole){
      let obj=o;
      while(obj&&obj!==root&&obj.visible)obj=obj.parent;
      proxy.visible=obj===root;
      if(!proxy.visible)continue;
    }
    proxy.matrixWorld.copy(o.matrixWorld);
    if(o.isSkinnedMesh)proxy.bindMatrixInverse.copy(o.bindMatrixInverse);
  }
}

export class RiderShadow {
  constructor(rig,env) {
    this.info=env.uRiderInfo.value;
    this.matrix=env.uRiderMatrix.value;
    this.stageInfo=env.uStageInfo.value;
    this.stageMatrix=env.uStageMatrix.value;
    const depth = new T.DepthTexture(SIZE,2*SIZE);
    depth.compareFunction=T.LessEqualCompare;
    depth.magFilter=depth.minFilter=T.LinearFilter;
    this.target=new T.WebGLRenderTarget(SIZE,2*SIZE,{
      depthTexture:depth,format:T.RedFormat,type:T.UnsignedByteType
    });
    this.target.scissorTest=true;
    env.uRiderMap.value=depth;
    this.source=rig?.root;
    this.centre=new T.Vector3();
    this.scene=castScene();
    this.stage=castScene();
    this.camera=new T.OrthographicCamera(-2,2,2,-2,.5,10);
    this.wide=new T.OrthographicCamera(-3.67,3.67,3.67,-3.67,.28,13);
    this.toUv=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
    this.material=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
    this.casters=populate(this.source,this.scene,this.material);
  }
  dispose() {
    // Geometry and the skeleton belong to the live rigs.
    this.cast(null);
    this.material.dispose();
    this.target.dispose();
  }
  cast(troupe){
    if(this.current===troupe)return;
    this.current=troupe;
    this.stage.clear();
    this.neighbours=populate(troupe,this.stage,this.material);
  }
  view(renderer,sun,source,camera,matrix,scene,second){
    const c=this.centre.copy(source.position);
    c.y+=second?1.27:.82;
    (second?this.stageInfo:this.info).set(c.x,c.y,c.z,1);
    camera.position.copy(c).addScaledVector(sun,second?6.5:5);
    camera.lookAt(c);
    camera.updateMatrixWorld();
    matrix.copy(this.toUv).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const target=this.target;
    target.viewport.set(0,second?SIZE:0,SIZE,SIZE);
    target.scissor.copy(target.viewport);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene,camera);
  }
  draw(renderer,sun,ride=true,group=null) {
    const previous=renderer.getRenderTarget();
    try {
      if(ride){
        copyPose(this.source,this.casters,true);
        this.view(renderer,sun,this.source,this.camera,this.matrix,this.scene,false);
      }
      this.cast(group);
      if(group){
        copyPose(group,this.neighbours,false);
        this.view(renderer,sun,group,this.wide,this.stageMatrix,this.stage,true);
      }
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
}
