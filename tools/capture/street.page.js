// Down into the winter city and through it three ways (for tools/xmas-capture.mjs): flying in from high
// over Fifth Avenue down to its west pavement north of the Channel Gardens, on foot from there (V), into a
// car parked at the kerb (E), then south down the avenue past the gate of the gardens. On foot and at the
// wheel it is played through the player's own controls: the mouse's aim is player.yaw, and the keys
// V W A D E are pressed as key events. The flight in is a path through the points below.
//   node tools/xmas-capture.mjs tools/capture/street.page.js <out.mp4> --seconds 27
// Places are on the gardens' own grid: metres east and north of the tree along the streets.
(() => {
  const g = window.__game, p = g.player;
  const TREE = [465, -239.5], E = [0.8746, 0.4848], N = [0.4848, -0.8746], SOUTH = Math.atan2(-N[0], N[1]);
  const world = (e, n) => [TREE[0] + e * E[0] + n * N[0], TREE[1] + e * E[1] + n * N[1]];
  const grid = (x, z) => [(x - TREE[0]) * E[0] + (z - TREE[1]) * E[1], (x - TREE[0]) * N[0] + (z - TREE[1]) * N[1]];
  const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const tap = (code) => (key(code, true), key(code, false));
  const hold = (code, on) => on !== p.keys.has(code) && key(code, on);
  document.querySelector('#help').style.display = 'none';

  const START = [91.4, 96], CAR = [94.6, 75.6], LANE = 99.4, DRIVE_SECONDS = 8.5;
  const [sx, sz] = world(...START), ground = p.colliders.floor(sx, sz, 1e5);
  // the flight in: seconds, [east, north, metres above the pavement], pitch (degrees)
  const DIVE = [
    // (over the heads of the two parade balloons tethered above the avenue, 57 m up at north 430 and 236)
    [0, [101, 800, 215], -17],
    [3.0, [101, 560, 150], -18],
    [5.4, [100.5, 380, 98], -21],
    [7.2, [100, 236, 72], -25],
    [9.0, [97, 140, 20], -14],
    [10.4, [START[0], START[1], 2.6], -3.5],
  ];
  const DIVE_FRAMES = Math.round(DIVE[DIVE.length - 1][0] * 60);
  // (a smooth line through the points: Catmull-Rom on each coordinate, time taken evenly)
  const through = (get, s) => {
    let k = 0;
    while (k < DIVE.length - 2 && s >= DIVE[k + 1][0]) k++;
    const a = get(DIVE[Math.max(0, k - 1)]), b = get(DIVE[k]), c = get(DIVE[k + 1]), d = get(DIVE[Math.min(DIVE.length - 1, k + 2)]);
    const t = clamp((s - DIVE[k][0]) / (DIVE[k + 1][0] - DIVE[k][0]), 0, 1);
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  };
  const fly = (s) => {
    const [x, z] = world(through((k) => k[1][0], s), through((k) => k[1][1], s));
    p.mode = 'fly';
    p.pos.set(x, ground + Math.max(2.6, through((k) => k[1][2], s)), z);
    p.vel.set(0, 0, 0);
    p.yaw = SOUTH;
    p.pitch = (through((k) => k[2], s) * Math.PI) / 180;
  };
  p.thirdPerson = true;
  fly(0);
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the new place)

  const [cx, cz] = world(...CAR);
  let car = null; // (found on landing: parked cars are only there once the city round them is)
  let stage = 'dive', since = 0, droveAt = -1, landed = -1;
  window.__capture = {
    frame(i) {
      let said = '';
      if (stage === 'dive') {
        if (i < DIVE_FRAMES) return fly(i / 60), '';
        fly(DIVE[DIVE.length - 1][0]);
        tap('KeyV'); // down onto the pavement
        stage = 'walk';
        landed = i;
        const c = g.cars.parkedNear(cx, cz, 6, []).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
        car = c;
        return `on foot (${p.mode}) at ${(i / 60).toFixed(2)} s; ` + (car ? `car parked at ${grid(car.x, car.z).map((v) => v.toFixed(1))}` : 'no car there');
      }
      if (stage === 'walk') {
        if (!car) return 'done';
        if (i - landed < 40) return said; // (a breath before setting off)
        const d = Math.hypot(car.x - p.pos.x, car.z - p.pos.z);
        // down the pavement, then across to the car's door once it is close
        const [e, n] = grid(p.pos.x, p.pos.z), [ce, cn] = grid(car.x, car.z);
        const aim = n - cn > 7 ? world(START[0], cn + 5) : [car.x, car.z];
        p.yaw += clamp(wrap(Math.atan2(aim[0] - p.pos.x, -(aim[1] - p.pos.z)) - p.yaw) * 4, -1.6, 1.6) / 60;
        hold('KeyW', d > 2.3);
        if (d <= 2.3 && ++since > 14) {
          tap('KeyE');
          stage = p.mode === 'drive' ? 'drive' : 'stuck';
          since = 0;
          droveAt = i;
          return said + (stage === 'drive' ? `in the car at ${(i / 60).toFixed(2)} s` : 'could not get in');
        }
        return said;
      }
      if (stage === 'stuck') return 'done';
      const v = p.vehicle, [e, n] = grid(v.x, v.z), t = (i - droveAt) / 60;
      if (t > DRIVE_SECONDS) return 'done';
      // out from the kerb into the lane, then straight down the avenue
      const want = SOUTH - clamp((LANE - e) * 0.075, -0.3, 0.3), off = wrap(want - v.h);
      hold('KeyD', t > 0.5 && off > 0.02);
      hold('KeyA', t > 0.5 && off < -0.02);
      // someone ahead in the lane: ease off
      const ahead = g.traffic.cars.some((c) => { const [ce, cn] = grid(c.x, c.z); return Math.abs(ce - e) < 2.2 && n - cn > 2 && n - cn < 9 + Math.abs(v.speed) * 1.3; });
      hold('KeyW', t > 0.5 && !ahead && Math.abs(v.speed) < 17);
      hold('KeyS', ahead && Math.abs(v.speed) > 5);
      return i % 60 === 0 ? `${t.toFixed(1)} s: at ${e.toFixed(1)}, ${n.toFixed(1)}, ${Math.abs(v.speed).toFixed(1)} m/s${ahead ? ', traffic ahead' : ''}` : '';
    },
  };
})();
