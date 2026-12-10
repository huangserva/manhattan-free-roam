// Helpers for the film scripts (tools/xmas-film.mjs): cameras as { pos, quat, fov }, the gardens' street
// grid, and the player's keys. Loaded before the scripts that use it.
window.__lib = (() => {
  const g = window.__game, p = g.player, THREE = g.THREE;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), roll = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const TREE = [465, -239.5], E = [0.8746, 0.4848], N = [0.4848, -0.8746];
  const lib = {
    TREE, SOUTH: Math.atan2(-N[0], N[1]),
    wrap: (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    mix: (a, b, k) => a + (b - a) * k,
    ease: (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); },
    // metres east and north of the tree along the streets <-> the game's x, z
    world: (e, n) => [TREE[0] + e * E[0] + n * N[0], TREE[1] + e * E[1] + n * N[1]],
    grid: (x, z) => [(x - TREE[0]) * E[0] + (z - TREE[1]) * E[1], (x - TREE[0]) * N[0] + (z - TREE[1]) * N[1]],
    key: (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })),
    tap: (code) => (lib.key(code, true), lib.key(code, false)),
    hold: (code, on) => on !== p.keys.has(code) && lib.key(code, on),
    // a camera at `from` looking at `at` ([x, y, z] each), leaning over by `lean` radians
    look(from, at, fov = 50, lean = 0) {
      eye.fromArray(from);
      aim.fromArray(at);
      q.setFromRotationMatrix(m.lookAt(eye, aim, up.set(0, 1, 0)));
      if (lean) q.multiply(roll.setFromAxisAngle(Z, lean));
      return { pos: [eye.x, eye.y, eye.z], quat: q.toArray(), fov };
    },
    // a camera at `from` looking along a compass bearing (radians; 0 north, clockwise) and a pitch
    aimed(from, yaw, pitch, fov = 50, lean = 0) {
      const c = Math.cos(pitch);
      return lib.look(from, [from[0] + Math.sin(yaw) * c * 100, from[1] + Math.sin(pitch) * 100, from[2] - Math.cos(yaw) * c * 100], fov, lean);
    },
    // a smooth line through keys [[time, value | [values]], ...] (Catmull-Rom, each stretch taken evenly)
    through(keys, t) {
      let k = 0;
      while (k < keys.length - 2 && t >= keys[k + 1][0]) k++;
      const A = keys[Math.max(0, k - 1)][1], B = keys[k][1], C = keys[k + 1][1], D = keys[Math.min(keys.length - 1, k + 2)][1];
      const w = Math.max(0, Math.min(1, (t - keys[k][0]) / (keys[k + 1][0] - keys[k][0])));
      const one = (a, b, c, d) => 0.5 * (2 * b + (c - a) * w + (2 * a - 5 * b + 4 * c - d) * w * w + (3 * b - a - 3 * c + d) * w * w * w);
      return Array.isArray(B) ? B.map((_, i) => one(A[i], B[i], C[i], D[i])) : one(A, B, C, D);
    },
    // the sleigh in flight: where it is, the way it heads, and a point `right`, `above`, `ahead` of it (m)
    sleigh() {
      const r = p.ride || { pos: p.pos, yaw: p.yaw, pitch: 0, lean: 0 }, cp = Math.cos(r.pitch), f = [Math.sin(r.yaw) * cp, Math.sin(r.pitch), -Math.cos(r.yaw) * cp], side = [Math.cos(r.yaw), 0, Math.sin(r.yaw)];
      return {
        r, f, side, pos: [r.pos.x, r.pos.y, r.pos.z],
        at: (right, above, ahead) => [r.pos.x + side[0] * right + Math.sin(r.yaw) * ahead, r.pos.y + above, r.pos.z + side[2] * right - Math.cos(r.yaw) * ahead],
      };
    },
  };
  return lib;
})();
