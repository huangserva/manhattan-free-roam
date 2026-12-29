import * as THREE from 'three';
import { panelPositions } from './neighbours/wardrobe.js';
import { poseSampler } from './pose.js';

// ---------------------------------------------------------------- real models
// A rigged, animated glTF character is turned into "vertex animation textures": every frame of every
// clip is posed once at load time and each vertex position (and normal) is written into a texture.
// After that no skeleton is needed: the vertex shader just looks its position up, so hundreds of
// people can share one instanced mesh, each at their own point in the walk cycle.
export const VAT_WIDTH = 2048, VAT_FPS = 24, BODY_HEIGHT = 1.75;


export function sampleMotion(scene, clips, pedestrian) {
  const meshes = [];
  scene.traverse((o) => o.isSkinnedMesh && meshes.push(o));
  if (!meshes.length) throw new Error("no skinned mesh in the model");
  scene.updateMatrixWorld(true);
  let verts = 0;
  const offsets = meshes.map((m) => {
    const at = verts;
    verts += m.geometry.attributes.position.count;
    return at;
  });
  const uv = new Float32Array(verts * 2), index = [];
  const seams = pedestrian ? new Uint8Array(verts*3) : null;
  meshes.forEach((m, k) => {
    const g = m.geometry, n = g.attributes.position.count, o = offsets[k];
    if (seams) panelPositions(g.attributes.position, seams, o);
    if (g.attributes.uv) for (let i = 0; i < n; i++) uv.set([g.attributes.uv.getX(i), g.attributes.uv.getY(i)], (o + i) * 2);
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(g.index.getX(i) + o);
    else for (let i = 0; i < n; i++) index.push(i + o);
  });

  const poses = meshes.map(poseSampler);
  const bones = meshes[0].skeleton.bones;
  const hips = bones.find((b) => /hip|pelvis/i.test(b.name)) || bones[0];
  const counts = clips.map((c) => Math.max(8, Math.min(40, Math.round(c.clip.duration * VAT_FPS))));
  const frames = counts.reduce((a, b) => a + b, 0);
  const height = Math.ceil((frames * verts) / VAT_WIDTH);
  const pos = new Float32Array(VAT_WIDTH * height * 4), nor = new Uint8Array(VAT_WIDTH * height * 4);
  const mixer = new THREE.AnimationMixer(scene), v = new THREE.Vector3();
  const info = {};
  let row = 0, fit = null;
  const acc = new Float32Array(verts * 3);
  clips.forEach(({ name, clip }, ci) => {
    const action = mixer.clipAction(clip);
    action.reset().play();
    info[name] = { start: row, frames: counts[ci], duration: clip.duration };
    for (let f = 0; f < counts[ci]; f++) {
      mixer.setTime((clip.duration * f) / counts[ci]);
      scene.updateMatrixWorld(true);
      for (const pose of poses) pose.prepare();
      // keep the body over its own hips, so clips that travel forward play on the spot
      hips.getWorldPosition(v);
      const hx = v.x, hz = v.z, base = (row + f) * verts;
      if (!fit) {
        let y0 = Infinity, y1 = -Infinity;
        for (let k=0; k<meshes.length; k++)
          for (let i = 0; i < meshes[k].geometry.attributes.position.count; i++) {
            poses[k].sample(i, v);
            if (v.y < y0) y0 = v.y;
            if (v.y > y1) y1 = v.y;
          }
        fit = { y0, s: BODY_HEIGHT / Math.max(y1 - y0, 1e-3) };
      }
      meshes.forEach((m, k) => {
        const n = m.geometry.attributes.position.count;
        for (let i = 0; i < n; i++) {
          poses[k].sample(i, v);
          const t = (base + offsets[k] + i) * 4;
          // glTF characters face +z; the game wants -z, hence the two minus signs
          pos[t] = -(v.x - hx) * fit.s;
          pos[t + 1] = (v.y - fit.y0) * fit.s;
          pos[t + 2] = -(v.z - hz) * fit.s;
        }
      });
      // smooth normals for this pose, from the posed triangles
      acc.fill(0);
      for (let i = 0; i < index.length; i += 3) {
        const a = (base + index[i]) * 4, b = (base + index[i + 1]) * 4, c = (base + index[i + 2]) * 4;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
        const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        for (let corner = i; corner < i + 3; corner++) {
          const j = index[corner];
          acc[3 * j] += nx;
          acc[3 * j + 1] += ny;
          acc[3 * j + 2] += nz;
        }
      }
      for (let i = 0; i < verts; i++) {
        const l = Math.hypot(acc[3 * i], acc[3 * i + 1], acc[3 * i + 2]) || 1, t = (base + i) * 4;
        nor[t] = (acc[3 * i] / l) * 127.5 + 127.5;
        nor[t + 1] = (acc[3 * i + 1] / l) * 127.5 + 127.5;
        nor[t + 2] = (acc[3 * i + 2] / l) * 127.5 + 127.5;
      }
    }
    action.stop();
    // How much ground does one loop of this clip cover? Follow a foot: each time it swings back and
    // forth once is one stride cycle, and in a cycle the body advances about twice the foot's reach.
    {
      const first = row * verts, F = counts[ci];
      let foot = 0, low = Infinity;
      for (let i = 0; i < verts; i++) if (pos[(first + i) * 4 + 1] < low) { low = pos[(first + i) * 4 + 1]; foot = i; }
      let z0 = Infinity, z1 = -Infinity, turns = 0, dir = 0;
      for (let f = 0; f < F; f++) {
        const z = pos[((row + f) * verts + foot) * 4 + 2], zn = pos[((row + ((f + 1) % F)) * verts + foot) * 4 + 2];
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
        const s = Math.abs(zn - z) < 0.004 ? 0 : Math.sign(zn - z);
        if (s && dir && s !== dir) turns++;
        if (s) dir = s;
      }
      // running has a flight phase, so it covers more ground than the feet reach
      info[name].metres = Math.max(1, (turns / 2) * 2 * (z1 - z0) * (name === "run" ? 1.5 : 1));
    }
    row += counts[ci];
  });

  return {pos,nor,height,uv,seams,faces:verts>65535?new Uint32Array(index):new Uint16Array(index),verts,info};
}

export function bakeCharacter(scene,clips,pedestrian,sampled) {
  let map = null;
  scene.traverse(o=>{
    if(!o.isSkinnedMesh || map)return;
    const mat=Array.isArray(o.material)?o.material[0]:o.material;
    if(mat?.map)map=mat.map;
  });
  const {pos,nor,height,uv,seams,faces,verts,info}=sampled || sampleMotion(scene,clips,pedestrian);
  const geo = new THREE.BufferGeometry();
  if (seams) geo.setAttribute("aSeam", new THREE.BufferAttribute(seams,3,true));
  // The first sampled pose anchors neck turns and winter clothing.
  const rest = new Float32Array(verts * 3);
  for (let i = 0; i < verts; i++) rest.set([pos[i * 4], pos[i * 4 + 1], pos[i * 4 + 2]], i * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(rest, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(faces,1));
  const posTex = new THREE.DataTexture(pos, VAT_WIDTH, height, THREE.RGBAFormat, THREE.FloatType);
  const norTex = new THREE.DataTexture(nor, VAT_WIDTH, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  posTex.needsUpdate = norTex.needsUpdate = true;
  if (map) {
    map.colorSpace = THREE.NoColorSpace;
    map.needsUpdate = true;
  }
  return { geo, posTex, norTex, verts, clips: info, map, triangles: faces.length / 3 };
}
