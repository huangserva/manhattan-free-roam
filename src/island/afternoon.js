import {filigree} from './filigree.js';
import {DepthTexture,LessEqualCompare,LinearFilter,WebGLRenderTarget,RedFormat,
  OrthographicCamera,ShaderMaterial,DoubleSide,Matrix4,Vector3} from 'three';

// Fine shadows for stoops, railings, fire escapes and shop awnings, in
// addition to the full-city sun. Tile centres snap to the LIGHT'S texels.
// Moving either diagonally or over a negative city coordinate leaves the
// samples on a given step in exactly the same place.
const side=48,size=1024;
export const detailLayer=18;
export function lightCentre(camera,focus,sun){
  const eye=new Vector3(focus.x,5,focus.z);
  camera.position.copy(eye).addScaledVector(sun,80);
  camera.lookAt(eye);
  camera.updateMatrixWorld();
  const m=camera.matrixWorld.elements;
  for(const i of [0,4]){
    const axis=new Vector3(m[i],m[i+1],m[i+2]);
    const d=camera.position.dot(axis),grid=side/size;
    camera.position.addScaledVector(axis,Math.round(d/grid)*grid-d);
  }
  camera.updateMatrixWorld();
}

export class Afternoon{
  constructor(env){
    this.env=env;
    const depth=new DepthTexture(size,size);
    depth.compareFunction=LessEqualCompare;
    depth.minFilter=depth.magFilter=LinearFilter;
    this.target=new WebGLRenderTarget(size,size,{depthTexture:depth,format:RedFormat});
    this.cam=new OrthographicCamera(-side/2,side/2,side/2,-side/2,.5,140.5);
    this.cam.layers.set(detailLayer);
    this.cam.updateProjectionMatrix();
    this.toUv=new Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
    this.material=new ShaderMaterial({
      side:DoubleSide,colorWrite:false,
      vertexShader:`
        attribute vec3 tile;
        varying vec3 panel;
        void main(){
          panel=tile;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 panel;
        ${filigree}
        void main(){
          float k=floor(panel.z+.5);
          if(k==14. || k==17. || (k>=108. && k<112.))discard;
          if((k==238.||k==239.||k==241.)&&casting(panel.xy,k)>0.)discard;
          if(k==12. && abs(fract(panel.x*8.)-.5)>.095)discard;
          gl_FragColor=vec4(1.);
        }`
    });
    // Plain street meshes share this pass. They are opaque and use
    // no cut-out tile. Avoid copying an all-zero attribute citywide.
    this.material.defaultAttributeValues.tile=[0,0,0];
    this.env.uTrimMap.value=depth;
  }
  update(renderer,scene,focus,sun,epoch){
    const x=focus.x,z=focus.z;
    if(this.sun===sun && this.epoch===epoch && Math.abs(x-this.x)<7 && Math.abs(z-this.z)<7)return;
    this.sun=sun;this.x=x;this.z=z;this.epoch=epoch;
    lightCentre(this.cam,focus,sun);
    this.env.uTrimMatrix.value.copy(this.toUv).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse);
    const target=renderer.getRenderTarget(),before=scene.overrideMaterial;
    try{
      scene.overrideMaterial=this.material;renderer.setRenderTarget(this.target);
      renderer.clear();renderer.render(scene,this.cam);
    }finally{
      scene.overrideMaterial=before;renderer.setRenderTarget(target);
    }
  }
}
