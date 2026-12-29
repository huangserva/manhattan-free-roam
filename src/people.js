// Drawing people: passers-by and the player's own figure.
//
// Everyone is one instance of an instanced mesh. Until real character models are loaded, each person
// is a small blocky stand-in whose limbs swing in the vertex shader. draw() takes the simulation's
// people as they are (see pedestrians.js for the fields).

import * as THREE from 'three';
import { cut } from './neighbours/wardrobe.js';
import { bakeCharacter, VAT_WIDTH } from './actor-motion.js';
import { loadModel, modelManifest } from './web-models.js';
import { figureMaterial, vatMaterial } from './shaders.js';

const CAP = 420;
export const PLAYER_KIND = -1;
// clothing colours for the stand-ins, one per variety
const TOPS = [
  [0.2, 0.26, 0.42], [0.82, 0.75, 0.62], [0.72, 0.16, 0.14], [0.93, 0.5, 0.13], [0.45, 0.33, 0.25], [0.18, 0.5, 0.82],
  [0.3, 0.42, 0.3], [0.85, 0.85, 0.84], [0.25, 0.25, 0.28], [0.6, 0.38, 0.6],
];
const PLAYER_TOP = [0.36, 0.4, 0.24];

// A 1.75 m figure facing -z with its feet on y = 0, built from boxes.
function standInGeometry() {
  const pos = [], nor = [], col = [], part = [], idx = [];
  const box = (x0, x1, y0, y1, z0, z1, rgb, id, pivot, tinted) => {
    const faces = [
      [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1]],
      [[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [0, 0, 1]],
      [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0]],
      [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [1, 0, 0]],
      [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]],
      [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0]],
    ];
    for (const [a, b, c, d, n] of faces) {
      const v = pos.length / 3;
      pos.push(...a, ...b, ...c, ...d);
      for (let i = 0; i < 4; i++) {
        nor.push(...n);
        col.push(...rgb);
        part.push(id, pivot, tinted ? 1 : 0);
      }
      // wind each face so that it looks along its normal
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const dot = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
      if (dot > 0) idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      else idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
    }
  };
  const SKIN = [224, 180, 152], HAIR = [58, 44, 36], TROUSERS = [52, 56, 72], SHOE = [34, 32, 32], TOP = [240, 240, 240];
  box(-0.19, -0.03, 0.08, 0.9, -0.09, 0.09, TROUSERS, 1, 0.9, false); // left leg
  box(-0.2, -0.02, 0, 0.08, -0.16, 0.1, SHOE, 1, 0.9, false);
  box(0.03, 0.19, 0.08, 0.9, -0.09, 0.09, TROUSERS, 2, 0.9, false); // right leg
  box(0.02, 0.2, 0, 0.08, -0.16, 0.1, SHOE, 2, 0.9, false);
  box(-0.22, 0.22, 0.88, 1.46, -0.12, 0.12, TOP, 0, 0, true); // torso
  box(-0.33, -0.23, 0.86, 1.44, -0.07, 0.07, TOP, 3, 1.42, true); // left arm
  box(-0.32, -0.24, 0.78, 0.86, -0.05, 0.05, SKIN, 3, 1.42, false);
  box(0.23, 0.33, 0.86, 1.44, -0.07, 0.07, TOP, 4, 1.42, true); // right arm
  box(0.24, 0.32, 0.78, 0.86, -0.05, 0.05, SKIN, 4, 1.42, false);
  box(-0.06, 0.06, 1.46, 1.52, -0.05, 0.05, SKIN, 0, 0, false); // neck
  box(-0.105, 0.105, 1.5, 1.7, -0.115, 0.1, SKIN, 0, 0, false); // head
  box(-0.115, 0.115, 1.66, 1.76, -0.105, 0.125, HAIR, 0, 0, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(new Uint8Array(col), 3, true));
  geo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(part), 3));
  geo.setIndex(idx);
  return geo;
}

const DETAIL = 75; // metres within which passers-by are drawn as real models
const m4 = new THREE.Matrix4(), tip = new THREE.Matrix4(), size = new THREE.Matrix4(), tint = new THREE.Color();

export class People {
  constructor(scene) {
    this.kinds = TOPS.length;
    const geo = standInGeometry();
    this.anim = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    this.anim.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAnim', this.anim);
    this.standIn = new THREE.InstancedMesh(geo, figureMaterial(), CAP);
    this.standIn.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.standIn.setColorAt(0, tint.setRGB(1, 1, 1));
    this.standIn.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.standIn.count = 0;
    this.standIn.frustumCulled = false;
    scene.add(this.standIn);
    this.scene = scene;
    // Reuse the same six local Tripo rigs for street performances. The
    // walk-by crowd still uses the baked animation textures.
    this.locals = new Map();
    this.models = new Map(); // kind -> { mesh, anim, clips }
    this.time = 0;
  }

  // Real characters, if tools/build-models.mjs has produced any (public/models/people/manifest.json):
  //   { "<name>": { "base": "<file with the mesh>", "clips": { "walk": "<file>", "idle": "<file>", ... } } }
  // "player" becomes the player; the others become the varieties of passer-by, in manifest order.
  async loadModels(base = (import.meta.env?.BASE_URL ?? '/') + 'models/people/') {
    let manifest;
    try {
      manifest = await modelManifest(base);
    } catch {
      return [];
    }
    const loaded = [];
    let next = 0;
    for (const [name, cfg] of Object.entries(manifest)) {
      try {
        const gltf = await loadModel(base + cfg.base);
        const clips = [];
        for (const [clipName, file] of Object.entries(cfg.clips)) {
          // every export of one character shares its skeleton, so a clip from another file plays on this one
          const src = file === cfg.base ? gltf : await loadModel(base + file);
          const clip = src.animations.find((a) => a.name.toLowerCase().includes(clipName)) || src.animations[0];
          if (clip) clips.push({ name: clipName, clip });
        }
        if (!clips.length) throw new Error("no animation in the model");
        const baked = bakeCharacter(gltf.scene, clips, name!=="player", await gltf.motion);
        if (!baked.map) throw new Error("no colour texture in the model");
        const anim = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
        anim.setUsage(THREE.DynamicDrawUsage);
        baked.geo.setAttribute("aAnim", anim);
        const mesh = new THREE.InstancedMesh(baked.geo, vatMaterial(baked.map, baked.posTex, baked.norTex, baked.verts, VAT_WIDTH), CAP);
        let glance;
        if(name!=="player"){
          mesh.material.defines.CROWD_NEAR=1;
          mesh.material.uniforms.uCloth={value:cut[name]||0};
          glance=new THREE.InstancedBufferAttribute(new Float32Array(CAP*3),3);
          glance.setUsage(THREE.DynamicDrawUsage);
          baked.geo.setAttribute("aGlance",glance);
        }
        if(name==="jogger")mesh.material.defines.RUNNER_LAYER=1;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.setColorAt(0, tint.setRGB(1, 1, 1));
        mesh.count = 0;
        mesh.frustumCulled = false;
        this.scene.add(mesh);
        if (name === 'player') this.rider = gltf.scene;
        else this.locals.set(name,{rig:gltf.scene,clips});
        this.models.set(name === "player" ? PLAYER_KIND : next++, { mesh, anim, glance, clips: baked.clips, name });
        loaded.push(name);
      } catch (err) {
        console.warn(`character "${name}" not used:`, err.message);
      }
    }
    if (next > 0) this.kinds = next;
    return loaded;
  }

  // list: people to draw this frame. Each: { x, y, z, h, speed, phase, kind, scale, tilt }
  // cam: the camera position. Real models are used close up; further away the stand-in is plenty.
  draw(list, dt = 0, cam = null, visible = null) {
    this.time += dt;
    for (const model of this.models.values()) model.mesh.count = 0;
    const mesh = this.standIn, anim = this.anim.array;
    let n = 0;
    for (const p of list) {
      if(visible && !visible(p,2.73))continue;
      const model = this.models.get(p.kind);
      if (model && (p.kind === PLAYER_KIND || !cam || (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 < DETAIL * DETAIL)) {
        this._drawModel(model, p);
        continue;
      }
      if (n >= CAP) break;
      m4.makeRotationY(-p.h);
      // a knocked-down person tips over backwards and ends up lying on the ground
      if (p.tilt > 0) m4.multiply(tip.makeRotationX(p.tilt * Math.PI * 0.5));
      const s = p.scale || 1;
      m4.multiply(size.makeScale(s, s, s)).setPosition(p.x, p.y + (p.tilt > 0 ? p.tilt * 0.13 : 0), p.z);
      mesh.setMatrixAt(n, m4);
      const top = p.kind === PLAYER_KIND ? PLAYER_TOP : TOPS[((p.kind % TOPS.length) + TOPS.length) % TOPS.length];
      mesh.setColorAt(n, tint.setRGB(top[0], top[1], top[2]));
      anim[3 * n] = p.phase;
      // limbs swing wider the faster someone moves, and not at all when standing or lying
      anim[3 * n + 1] = p.tilt > 0 ? 0 : Math.min(1.25, p.speed / 1.6);
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    this.anim.needsUpdate = true;
    for (const model of this.models.values()) {
      model.mesh.instanceMatrix.needsUpdate = true;
      model.mesh.instanceColor.needsUpdate = true;
      model.anim.needsUpdate = true;
      if(model.glance)model.glance.needsUpdate=true;
    }
  }

  _drawModel(model, p) {
    const mesh = model.mesh, n = mesh.count;
    if (n >= CAP) return;
    // Keep the wardrobe flag per instance so the player, store staff and
    // other scripted visitors keep their own colours in the same draw.
    const jacket=p.jacket && cut[model.name] && !p.clothing ? p.jacket : null;
    model.glance?.setXYZ(n,p.headTurn||0,p.headNod||0,jacket?1:0);
    m4.makeRotationY(-p.h);
    if (p.tilt > 0) m4.multiply(tip.makeRotationX(p.tilt * Math.PI * 0.5));
    const s = p.scale || 1;
    m4.multiply(size.makeScale(s, s, s)).setPosition(p.x, p.y + (p.tilt > 0 ? p.tilt * 0.13 : 0), p.z);
    mesh.setMatrixAt(n, m4);
    if(jacket||p.clothing)tint.setRGB(...(jacket||p.clothing));else tint.setRGB(1,1,1);
    mesh.setColorAt(n,tint);
    // which clip, and how far through it: standing still idles on the clock, moving follows the distance walked
    const c = model.clips;
    // (phase is 2*pi per 1.4 m walked, so this is metres; each clip knows how many metres one loop covers)
    const walked = (p.phase / (2 * Math.PI)) * 1.4;
    let clip = c.walk || c.idle || c.run, at = walked / clip.metres;
    if (p.air > 0 && c.jump) {
      // off the ground: run the airborne part of the jump clip once, then hold its falling pose
      clip = c.jump;
      at = 0.27 + Math.min(p.air / 0.64, 1) * 0.3;
    } else if (p.speed < 0.25 || p.tilt > 0) {
      clip = c.idle || clip;
      at = c.idle ? this.time / c.idle.duration + p.x * 0.37 : 0;
    } else if (p.speed > 2.4 && c.run) {
      clip = c.run;
      at = walked / clip.metres;
    }
    const a = model.anim.array;
    a[3 * n] = clip.start;
    a[3 * n + 1] = clip.frames;
    a[3 * n + 2] = at - Math.floor(at);
    mesh.count = n + 1;
  }
}
