// The city's places, one after another, each from a camera that moves (tools/xmas-film.mjs, after lib.js):
// the skyline and the snow on Fifth Avenue, the gate of the Channel Gardens and the three things made for
// its pavement, then the installations along the sleigh's route, slower at first and then in quick cuts.
// Nobody plays here: the player waits high over the park, and between shots the game runs on unfilmed
// with the camera already at the next place.
(() => {
  const g = window.__game, p = g.player, L = window.__lib, BEAT = 12, { world, mix, ease } = L;
  const rad = Math.PI / 180;
  p.mode = 'fly';
  p.pos.set(465, 700, -239.5);
  p.vel.set(0, 0, 0);
  // a push along its own line of sight: [x, y, z], yaw, pitch (degrees), lens, metres forward, metres up
  const push = (pos, yaw, pitch, fov, forward, up = 0, zoom = 0) => (t, u) => {
    const y = yaw * rad, q = pitch * rad, k = u * u * (3 - 2 * u) * 0.5 + u * 0.5, d = [Math.sin(y) * Math.cos(q), Math.sin(q), -Math.cos(y) * Math.cos(q)];
    return L.aimed([pos[0] + d[0] * forward * k, pos[1] + d[1] * forward * k + up * k, pos[2] + d[2] * forward * k], y, q, fov - zoom * k);
  };
  // past something on the gardens' grid: from and to [east, north, height], looking at [east, north, height]
  const pass = (from, to, at, fov) => (t, u) => {
    const k = u * u * (3 - 2 * u) * 0.4 + u * 0.6, e = mix(from[0], to[0], k), n = mix(from[1], to[1], k), [x, z] = world(e, n), [ax, az] = world(at[0], at[1]);
    return L.look([x, mix(from[2], to[2], k), z], [ax, at[2], az], fov);
  };
  const [nx, nz] = world(85, 1650), [sx, sz] = world(100, 420);
  const list = [
    // name, beats, camera, seconds of run-up
    ['a1-skyline', 8, (t, u) => L.look([nx, mix(470, 452, u), nz], [sx, mix(40, 60, u), sz], 31), 4],
    ['a2-avenue', 8, push([594.74, 2.4, -259.05], 210.91, 2.19, 50, 7), 6],
    ['b1-gate', 4, (t, u) => { const k = ease(u) * 0.5 + u * 0.5; return L.aimed([mix(574, 557, k), mix(7.4, 3.8, k), mix(-182, -197.5, k)], mix(299, 304, k) * rad, mix(-6, -2, k) * rad, 56); }, 6],
    ['b2-mailbox', 4, pass([95.6, 16.5, 2.7], [95.0, 7.5, 2.4], [89, 11, 2.25], 40), 5],
    ['b3-sign', 4, pass([94.3, -14.6, 2.0], [93.8, -21.0, 1.85], [89, -18, 1.5], 42), 5],
    ['b4-stop', 4, pass([95.2, 27.5, 2.7], [94.6, 19.5, 2.4], [89, 23, 1.95], 38), 5],
    ['b5-tree', 8, push([494.74, 2.5, -223.02], 299.0, 23.1, 30, 3, 2.5), 5],
    ['b6-castle', 6, push([945.43, 26, -1116.52], 253.58, -4.4, 40, 12), 4],
    ['b7-balloons', 6, push([903.55, 135, -1236.92], 254, 2.31, 55, 10), 3],
    ['b8-square', 4, push([-55.84, 12, -285.82], 242.34, 1.26, 62, 5), 5],
    ['b9-ball', 4, push([-182.66, 130, -61.14], 194.68, -15.5, 40, 14), 3],
    ['b10-hat', 4, push([-259.94, 300, 387.66], 166.17, 5.5, 36, 30), 3],
    // the same places again, closer and quicker
    ['c1-tree', 1, push([494.74, 4, -223.02], 299.0, 33, 22, 6, 0, 3), 3],
    ['c2-castle', 1, push([945.43, 26, -1116.52], 253.58, -3, 30, 14, 0, 3), 3],
    ['c3-balloon', 1, push([903.55, 135, -1236.92], 254, 2.31, 34, 14, 0, 3), 3],
    ['c4-hat', 1, push([-259.94, 300, 387.66], 166.17, 9.2, 23, 30, 0, 3), 3],
  ];
  let at = 0;
  window.__capture = {
    shots: list.map(([name, beats, cam, lead]) => {
      const from = at + lead;
      at = from + beats / 2 + 0.2;
      return { name, from, frames: beats * BEAT, cam };
    }),
    frame() {
      p.vel.set(0, 0, 0);
      return '';
    },
  };
})();
