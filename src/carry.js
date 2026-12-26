// What the player carries on foot: a red sack over the shoulder with the last present of the night
// showing at its mouth. It is why they are out in the snow: the present is on its way to the sleigh.
// (Drawn behind the player's own figure, which is seen from behind: main.js calls update each frame.)
import * as THREE from 'three';
import { flatMaterial, carMaterial } from './shaders.js';

// Use the same Meshy parcel as the presents under the tree. The two leather
// loops are fittings; there is no second copy of the texture or model data.
export function createCarry(scene, props) {
  const parcel=props?.get('xmas_gift_box_hd.glb');
  if (parcel) {
    const mesh=new THREE.Group();
    const gift=new THREE.Mesh(parcel.geo,carMaterial(parcel.map,.21,.49,0,parcel.bump));
    gift.scale.setScalar(.433/parcel.size.y);
    gift.position.set(0,1.046,.242);
    gift.rotation.x=-.087;
    gift.name='Meshy • parcel for the last delivery';
    gift.layers.enable(6);
    mesh.add(gift);
    const mat=new THREE.MeshBasicMaterial({color:0x49312a});
    for(const sign of [-1,1]){
      const x=.155*sign;
      const strap=new THREE.CatmullRomCurve3([[x,1.093,.274],[x,1.166,.097],[x,1.391,-.124],[x,1.471,.011],[x,1.393,.272]].map(p=>new THREE.Vector3(...p)));
      mesh.add(new THREE.Mesh(new THREE.TubeGeometry(strap,16,.017,6,false),mat));
    }
    mesh.visible=false;scene.add(mesh);
    return {mesh,update(fig){
      mesh.visible=!!fig;
      if(!fig)return;
      const swing=Math.min(1,fig.speed/2.44);
      mesh.position.set(fig.x,fig.y+Math.abs(Math.sin(fig.phase))*.037*swing,fig.z);
      mesh.rotation.set(0,-fig.h+.038*Math.sin(fig.phase)*swing,.012*Math.cos(fig.phase)*swing,'YXZ');
      mesh.scale.setScalar(fig.scale||1);
    }};
  }
  const pos = [], nor = [], col = [];
  const tri = (a, b, c, colour) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) pos.push(...p), nor.push(n[0] / l, n[1] / l, n[2] / l), col.push(...colour);
  };
  const quad = (a, b, c, d, colour) => (tri(a, b, c, colour), tri(a, c, d, colour));
  // rings of a rounded shape, bottom to top: [height, radius, lean back]
  const rings = (cx, cz, list, seg, colour, shade) => {
    const at = ([y, r, back], i) => [cx + Math.cos((i / seg) * Math.PI * 2) * r, y, cz + back + Math.sin((i / seg) * Math.PI * 2) * r * 0.86];
    for (let k = 0; k < list.length - 1; k++)
      for (let i = 0; i < seg; i++) quad(at(list[k], i), at(list[k + 1], i), at(list[k + 1], i + 1), at(list[k], i + 1), (i + k) % 2 ? colour : shade);
    for (let i = 0; i < seg; i++) tri([cx, list[0][0], cz + list[0][2]], at(list[0], i), at(list[0], i + 1), shade);
    const top = list[list.length - 1];
    for (let i = 0; i < seg; i++) tri([cx, top[0], cz + top[2]], at(top, i + 1), at(top, i), colour);
  };
  const box = (x, y, z, sx, sy, sz, colour) => {
    const x0 = x - sx / 2, x1 = x + sx / 2, y1 = y + sy, z0 = z - sz / 2, z1 = z + sz / 2;
    quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], colour);
    quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], colour);
    quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], colour);
    quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], colour);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], colour);
  };
  const RED = [176, 24, 30], DEEP = [150, 18, 26], FUR = [240, 238, 232], GREEN = [28, 120, 62], GOLD = [236, 196, 88];
  // (the figure faces -z, so its back is +z)
  rings(0.05, 0.27, [[0.86, 0.1, 0.02], [0.93, 0.2, 0.03], [1.08, 0.255, 0.04], [1.24, 0.235, 0.03], [1.36, 0.16, 0.0], [1.42, 0.115, -0.03]], 8, RED, DEEP);
  rings(0.05, 0.27, [[1.42, 0.125, -0.03], [1.47, 0.135, -0.04]], 8, FUR, FUR);
  // the present at the mouth of the sack, and its ribbon
  box(0.05, 1.45, 0.23, 0.19, 0.17, 0.17, GREEN);
  box(0.05, 1.449, 0.23, 0.05, 0.176, 0.176, GOLD);
  box(0.05, 1.449, 0.23, 0.196, 0.176, 0.045, GOLD);
  box(0.0, 1.62, 0.23, 0.07, 0.05, 0.05, GOLD);
  box(0.1, 1.62, 0.23, 0.07, 0.05, 0.05, GOLD);
  // the cord over the shoulder
  box(0.13, 1.3, 0.08, 0.035, 0.2, 0.035, FUR);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(new Uint8Array(col), 3, true));
  const mesh = new THREE.Mesh(geo, flatMaterial({ doubleSide: true }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  return {
    mesh,
    // fig: the player's figure when it is drawn (player.visibleFigure), else null
    update(fig) {
      mesh.visible = !!fig;
      if (!fig) return;
      const s = fig.scale || 1, swing = Math.min(1, (fig.speed || 0) / 1.6);
      mesh.position.set(fig.x, fig.y + Math.abs(Math.sin(fig.phase)) * 0.03 * swing, fig.z);
      mesh.rotation.set(0, -fig.h + Math.sin(fig.phase) * 0.05 * swing, 0);
      mesh.scale.setScalar(s);
    },
  };
}
