// A separate, small depth pass for the moving bicycle. It borrows the
// rider's live skeleton and the wheel transforms, without re-rendering the
// city's shadow map whenever a pedal moves. Re-use the full silhouette even
// when the camera hides the helmet or clips part of the rider's sleeves.
import * as T from 'three';

const SIZE = 320;
export class RiderShadow {
  constructor(rig,env) {
    this.info=env.uRiderInfo.value;
    this.matrix=env.uRiderMatrix.value;
    const depth = new T.DepthTexture(SIZE,SIZE);
    depth.compareFunction=T.LessEqualCompare;
    depth.magFilter=depth.minFilter=T.LinearFilter;
    this.target=new T.WebGLRenderTarget(SIZE,SIZE,{
      depthTexture:depth,format:T.RedFormat,type:T.UnsignedByteType
    });
    env.uRiderMap.value=depth;
    this.source=rig.root;
    this.centre=new T.Vector3();
    this.scene=new T.Scene();
    // The matrices below already include the source hierarchy. Asking
    // Three to update the proxy rig would recompute its skin inverse.
    this.scene.matrixWorldAutoUpdate=false;
    this.camera=new T.OrthographicCamera(-2,2,2,-2,.5,10);
    this.toUv=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
    this.casters=[];
    const material=this.material=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
    this.source.traverse(o=>{
      if(!o.isMesh||o.material.transparent||o.isInstancedMesh)return;
      const proxy=o.isSkinnedMesh?new T.SkinnedMesh(o.geometry,material):new T.Mesh(o.geometry,material);
      if(o.isSkinnedMesh) {
        proxy.bind(o.skeleton,o.bindMatrix);
        proxy.bindMode=o.bindMode;
      }
      proxy.matrixAutoUpdate=proxy.matrixWorldAutoUpdate=proxy.frustumCulled=false;
      this.casters.push([o,proxy]);
      this.scene.add(proxy);
    });
  }
  dispose() {
    // Geometry and the skeleton belong to the playable bike.
    this.material.dispose();
    this.target.dispose();
  }

  draw(renderer,sun) {
    this.source.updateMatrixWorld(true);
    for(const [o,proxy] of this.casters) {
      proxy.matrixWorld.copy(o.matrixWorld);
      if(o.isSkinnedMesh)proxy.bindMatrixInverse.copy(o.bindMatrixInverse);
    }
    const c=this.centre.copy(this.source.position);
    c.y+=.82;
    this.info.set(c.x,c.y,c.z,1);
    const cam=this.camera;
    cam.position.copy(c).addScaledVector(sun,5);
    cam.lookAt(c);
    cam.updateMatrixWorld();
    this.matrix.copy(this.toUv).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    try {
      renderer.clear();
      renderer.render(this.scene,cam);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
}
