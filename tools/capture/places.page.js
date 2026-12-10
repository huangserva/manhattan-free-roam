// What the second season added, one place after another (for tools/xmas-capture.mjs): the snow on Fifth
// Avenue, the lights of the tree, then the installations along the sleigh's route. Each shot is a slow push
// along its own line of sight from a view that was scouted with tools/still.mjs; between shots the city is
// given a moment to settle round the new place (not filmed).
//   node tools/xmas-capture.mjs tools/capture/places.page.js <out.mp4> --seconds 30
(() => {
  const g = window.__game, p = g.player, THREE = g.THREE;
  document.querySelector('#help').style.display = 'none';
  // name, seconds, camera [x, y, z], yaw, pitch (degrees), lens (degrees), metres pushed forward over the shot
  const SHOTS = [
    ['avenue', 4.5, [594.74, 2.4, -259.05], 210.91, 2.19, 50, 9],
    ['tree', 4.5, [494.74, 2.5, -223.02], 299.0, 23.1, 30, 3],
    ['castle', 4, [945.43, 26, -1116.52], 253.58, -5.39, 50, 6],
    ['balloon', 3.5, [903.55, 135, -1236.92], 254, 2.31, 55, 6],
    ['tower', 4, [-55.84, 12, -285.82], 242.34, 1.26, 62, 3],
    ['ball', 3.5, [-182.66, 130, -61.14], 194.68, -17.18, 62, 6],
    ['hat', 4.5, [-259.94, 300, 387.66], 166.17, 8.71, 62, 14],
  ];
  const size = new THREE.Vector2();
  let t0 = 0;
  const plan = SHOTS.map(([name, seconds, pos, yaw, pitch, fov, push]) => {
    const y = (yaw * Math.PI) / 180, q = (pitch * Math.PI) / 180;
    const shot = { name, from: t0, seconds, pos: new THREE.Vector3(...pos), dir: new THREE.Vector3(Math.sin(y) * Math.cos(q), Math.sin(q), -Math.cos(y) * Math.cos(q)), yaw: y, pitch: q, fov, push };
    t0 += seconds;
    return shot;
  });
  const place = (shot, t) => {
    const k = t * t * (3 - 2 * t) * 0.5 + t * 0.5; // (mostly even, a little eased at both ends)
    p.mode = 'fly';
    p.pos.copy(shot.pos).addScaledVector(shot.dir, shot.push * k);
    p.vel.set(0, 0, 0);
    p.yaw = shot.yaw;
    p.pitch = shot.pitch;
    if (g.camera.fov !== shot.fov) {
      g.camera.fov = shot.fov;
      g.camera.updateProjectionMatrix();
    }
    g.world.lights.material.uniforms.uScale.value = (g.renderer.getDrawingBufferSize(size).y * g.post.scale) / (2 * Math.tan((shot.fov * Math.PI) / 360));
  };
  let at = -1;
  window.__capture = {
    frame(i) {
      const s = i / 60;
      const k = plan.findIndex((shot) => s < shot.from + shot.seconds);
      if (k < 0) return 'done';
      if (k !== at) {
        at = k;
        place(plan[k], 0);
        g.recorder.playStep(1.5, { picture: false });
      }
      place(plan[k], (s - plan[k].from) / plan[k].seconds);
      return '';
    },
  };
})();
