// Up to the cast-iron "sleigh stop" sign north of the gate of the Channel Gardens (for tools/xmas-capture.mjs),
// the third prop made as a baked low-poly model: in from the kerb to its raised lettering. A 40 degree lens
// from the north-east, so that the gate's nutcracker guards stay outside the picture.
//   node tools/xmas-capture.mjs tools/capture/stop-sign.page.js <out.mp4> --seconds 8
// Places are on the gardens' own grid: metres east and north of the tree along the streets, then height.
(() => {
  const g = window.__game, p = g.player, THREE = g.THREE;
  document.querySelector('#help').style.display = 'none';
  const FOV = 40;
  const TREE = [465, -239.5], E = [0.8746, 0.4848], N = [0.4848, -0.8746];
  const world = ([e, n, h]) => new THREE.Vector3(TREE[0] + e * E[0] + n * N[0], h, TREE[1] + e * E[1] + n * N[1]);
  // seconds, camera, what it looks at. Two keys at (nearly) the same second are a cut.
  const KEYS = [
    [0, [95.5, 26.2, 2.7], [89, 23, 2.2]],
    [5, [92.6, 24.4, 2.6], [89, 23, 2.4]],
    [7.5, [92.2, 24.2, 2.6], [89, 23, 2.45]],
  ].map(([t, from, at]) => [t, world(from), world(at)]);
  const ease = (t) => t * t * (3 - 2 * t);
  const from = new THREE.Vector3(), at = new THREE.Vector3(), size = new THREE.Vector2();
  const place = (s) => {
    let k = 0;
    while (k < KEYS.length - 2 && s >= KEYS[k + 1][0]) k++;
    const [t0, f0, a0] = KEYS[k], [t1, f1, a1] = KEYS[k + 1];
    const t = ease(Math.max(0, Math.min(1, (s - t0) / (t1 - t0))));
    from.lerpVectors(f0, f1, t);
    at.lerpVectors(a0, a1, t).sub(from);
    p.mode = 'fly';
    p.pos.copy(from);
    p.vel.set(0, 0, 0);
    p.yaw = Math.atan2(at.x, -at.z);
    p.pitch = Math.atan2(at.y, Math.hypot(at.x, at.z));
    // the lens, and with it the size the city's points of light are drawn at
    if (g.camera.fov !== FOV) {
      g.camera.fov = FOV;
      g.camera.updateProjectionMatrix();
    }
    g.world.lights.material.uniforms.uScale.value = (g.renderer.getDrawingBufferSize(size).y * g.post.scale) / (2 * Math.tan((FOV * Math.PI) / 360));
  };
  place(0);
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the new place)
  window.__capture = {
    frame(i) {
      const s = i / 60;
      place(s);
      return s >= KEYS[KEYS.length - 1][0] ? 'done' : '';
    },
  };
})();
