// Sun shadows: a city depth map, plus a local autumn foliage pass.
//
// The city and canopy are redrawn when the rider leaves their patches.
// Only the small foreground shadows follow every frame of animation.
// Layer 1 casts permanent structures, layer 11 the simplified tree crowns.

import * as THREE from 'three';
import { env, SUN_DIR, AUTUMN_SUN, setNight } from './shaders.js';
import { Canopy } from './canopy.js';
import { Afternoon } from './island/afternoon.js';
import { RiderShadow } from './cycle/sun.js';

const SIZE = 4096; // must match the texel size used in sunShadow()

export class SunShadow {
  constructor(renderer, scene, trees) {
    this.trees = trees;
    this.canopy = null;
    this.renderer = renderer;
    this.scene = scene;
    const depth = new THREE.DepthTexture(SIZE, SIZE);
    // let the GPU do the depth comparison with bilinear filtering: soft edges for free
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthTexture: depth, format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2);
    this.camera.layers.set(1);
    this.material = new THREE.MeshBasicMaterial({ colorWrite: false });
    this.centre = new THREE.Vector3(1e9, 0, 1e9);
    this.radius = 0;
    this.toUv = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    env.uTrimMap.value=depth;
    env.uTrimOn.value=0;
    env.uShadowMap.value = depth;
    env.uLeafMap.value = env.uRiderMap.value = depth;
    env.uRiderInfo.value.w = env.uStageInfo.value.w = 0;
    env.uLeafInfo.value.set(0,0,0,0);
  }

  // focus: the point to keep covered. altitude: how high the viewer is. night: 0 day .. 1 night.
  update(focus, altitude, night, rig, performances) {
    env.uShadowInfo.value.w = 0.92 * (1 - night);
    const autumn = !!env.uAutumn.value;
    const detail = autumn && !!this.trees?.local && altitude < 46;
    if(detail) {
      this.canopy ??= new Canopy(this.renderer, this.trees, env, AUTUMN_SUN);
      this.canopy.update(focus);
    }
    env.uLeafInfo.value.w = detail ? 1 : 0;
    if (this.autumn !== autumn || this.detail !== detail) {
      this.radius = 0;
      setNight(night);
      this.autumn = autumn;
      this.detail = detail;
      if(detail)this.camera.layers.disable(11);
      else this.camera.layers.enable(11);
    }
    env.uRiderInfo.value.w = env.uStageInfo.value.w = 0;
    let stage=null,d2=28**2;
    if(performances?.size&&night<.98&&altitude<11){
      for(const a of performances.values()){
        const dx=a.site.x-focus.x,dz=a.site.z-focus.z,d=dx*dx+dz*dz;
        if(d<d2&&a.group.visible){stage=a.group;d2=d;}
      }
    }
    const cycling=!!rig?.root?.visible;
    if((cycling||stage) && night < .98) {
      if (!this.rider||cycling&&this.rider.source!==rig.root) {
        this.rider?.dispose();
        this.rider = new RiderShadow(rig, env);
      }
      this.rider.draw(this.renderer,autumn ? AUTUMN_SUN : SUN_DIR,cycling,stage);
      if(stage)env.uStageInfo.value.w=1-THREE.MathUtils.smoothstep(d2,19**2,28**2);
    }else this.rider?.cast(null);
    const fine=this.scene.userData.trimShade && altitude<27 && night<.98;
    env.uTrimOn.value=fine?1:0;
    if(fine){
      this.trim ??= new Afternoon(env);
      this.trim.update(this.renderer,this.scene,focus,autumn?AUTUMN_SUN:SUN_DIR,this.scene.userData.trimEpoch);
    }
    const radius = altitude < 160 ? 700 : altitude < 520 ? 1300 : 2400;
    const drift = Math.max(Math.abs(focus.x - this.centre.x), Math.abs(focus.z - this.centre.z));
    if (radius === this.radius && drift < radius * 0.2) return;

    this.radius = radius;
    this.centre.set(Math.round(focus.x / 20) * 20, 0, Math.round(focus.z / 20) * 20);
    const cam = this.camera, back = radius * 1.5 + 500;
    cam.left = cam.bottom = -radius;
    cam.right = cam.top = radius;
    // near and far just bracket the city inside the square (towers up to ~500 m), to keep depth precise
    cam.near = radius * 0.5 + 100;
    cam.far = radius * 2.5 + 550;
    cam.position.copy(this.centre).addScaledVector(autumn ? AUTUMN_SUN : SUN_DIR, back);
    cam.lookAt(this.centre);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    env.uShadowMatrix.value.copy(this.toUv).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    env.uShadowInfo.value.set(this.centre.x, this.centre.z, radius, env.uShadowInfo.value.w);

    const r = this.renderer, before = r.getRenderTarget();
    const old = this.scene.overrideMaterial;
    this.scene.overrideMaterial = this.material;
    r.setRenderTarget(this.target);
    try {
      r.clear();
      r.render(this.scene, cam);
    } finally {
      r.setRenderTarget(before);
      this.scene.overrideMaterial = old;
    }
  }
}
