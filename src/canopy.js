// Street-level shadows for autumn. The city-wide shadow map has about
// 34 cm per texel. A small second depth map uses the actual branches and
// leaf cutouts, including trees immediately behind the rider.
import * as THREE from 'three';
import { sprayGrowth } from './tree-season.js';
import { TREE_SPECIES, SPRAY_COLUMNS } from './tree-geometry.js';

const SIZE = 1024, WIDTH = 128;
const step = 16; // whole texels, so a moving camera never drags the shadow
export function patchCentre(p) {
  return step * Math.round(p / step);
}

export class Canopy {
  constructor(renderer, trees, env, sun) {
    this.renderer = renderer;
    this.trees = trees;
    this.info = env.uLeafInfo.value;
    const depth = new THREE.DepthTexture(SIZE, SIZE);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(SIZE, SIZE, {
      format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: depth
    });
    env.uLeafMap.value = depth;
    env.uLeafSlope.value.set(sun.x / sun.y, sun.z / sun.y);
    // Light rays are vertical in the projected frame. gl_FragCoord.z
    // stores 1 minus the height above sea level divided by 64 metres.
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uLeafSlope: env.uLeafSlope, uLeafInfo: env.uLeafInfo, uSprays: {value: trees.sprays}
      },
      side: THREE.DoubleSide, colorWrite: false,
      vertexShader: `
        attribute vec4 aPlace, aTone;
        attribute vec3 aSurface, aAnchor;
        ${sprayGrowth}
        uniform vec4 uLeafInfo;
        uniform vec2 uLeafSlope;
        varying vec3 spray;
        void main() {
          vec2 rot = vec2(cos(aPlace.w), sin(aPlace.w));
          vec3 v = position;
          if (aSurface.x >= 0.) {
            float scale = autumnScale(sprayWeight(aAnchor, aTone.z), aTone);
            v = mix(aAnchor, v, scale);
          }
          v *= aPlace.z;
          vec2 root = aPlace.xy - uLeafInfo.xy;
          v.xz = mat2(rot.x,-rot.y,rot.y,rot.x)*v.xz;
          v = prune(v);
          vec2 p = root + v.xz;
          spray = vec3((vec2(aSurface.x,aTone.w)+vec2(uv.x,1.-uv.y))
            / vec2(${SPRAY_COLUMNS}.0,${TREE_SPECIES.length}.0),aSurface.x);
          gl_Position = vec4((p - uLeafSlope * v.y) * (2. * uLeafInfo.z), 1. - v.y/32., 1.);
        }`,
      fragmentShader: `
        varying vec3 spray;
        uniform sampler2D uSprays;
        void main() {
          if (spray.z >= 0. && texture2D(uSprays,spray.xy).a < .38) discard;
          gl_FragColor = vec4(1.);
        }`
    });
    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    this.collect = trees.shadowBatches(this.scene,material);
  }

  update(p) {
    const x=patchCentre(p.x), z=patchCentre(p.z);
    if (this.info.z && this.info.x===x && this.info.y===z) return;
    this.info.set(x,z,1/WIDTH,1);
    this.collect(x,z,WIDTH*.5+26);
    const r=this.renderer, before=r.getRenderTarget();
    r.setRenderTarget(this.target);
    try {
      r.clear();
      r.render(this.scene,this.camera);
    } finally {
      r.setRenderTarget(before);
    }
  }
}
