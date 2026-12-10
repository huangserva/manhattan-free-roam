// A slow walk-up to the gate of the Channel Gardens on Fifth Avenue (for tools/xmas-capture.mjs): from the
// roadway towards the two North Pole mailboxes, close to the lettering of the northern one, then along the
// kerb to the carved "reindeer parking" sign. The camera is the player's own (fly mode, no keys pressed):
// its place and aim are set before every frame along a path through the points below.
//   node tools/xmas-capture.mjs tools/capture/gate-walk.page.js <out.mp4> --seconds 21
(() => {
  const g = window.__game, p = g.player;
  document.querySelector('#help').style.display = 'none';
  // seconds, [x, y, z], yaw (degrees, clockwise from north), pitch (degrees)
  const KEYS = [
    [0, [588, 9.5, -174], 299, -7],
    [4, [572, 7, -183], 299, -6],
    [7.5, [562, 4.5, -193], 299, -3],
    [11, [550.5, 2.5, -203.7], 315, 0],
    [13, [550.2, 2.5, -204.0], 315, 0],
    [17.5, [538.2, 2.1, -178.3], 299, -2],
    [21, [537.4, 2.0, -178.8], 299, -2],
  ];
  const ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const place = (s) => {
    let k = 0;
    while (k < KEYS.length - 2 && s >= KEYS[k + 1][0]) k++;
    const [t0, a, yaw0, pitch0] = KEYS[k], [t1, b, yaw1, pitch1] = KEYS[k + 1];
    const t = ease(Math.max(0, Math.min(1, (s - t0) / (t1 - t0))));
    p.mode = 'fly';
    p.pos.set(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t));
    p.vel.set(0, 0, 0);
    p.yaw = (mix(yaw0, yaw1, t) * Math.PI) / 180;
    p.pitch = (mix(pitch0, pitch1, t) * Math.PI) / 180;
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
