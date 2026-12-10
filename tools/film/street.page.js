// Down into the winter city and through it three ways, filmed as a film would be (tools/xmas-film.mjs,
// after lib.js): the flight in from high over Fifth Avenue to its west pavement, on foot from there (V),
// into a car parked at the kerb (E), then south down the avenue. On foot and at the wheel it is played
// through the player's own controls, as tools/capture/street.page.js; the shots are cut from that one take.
(() => {
  const g = window.__game, p = g.player, L = window.__lib, BEAT = 12;
  const { wrap, clamp, tap, hold, world, grid, SOUTH, mix, ease } = L;
  const START = [91.4, 96], CAR = [94.6, 75.6], LANE = 99.4, DRIVE_SECONDS = 9.5;
  const [sx, sz] = world(...START), ground = p.colliders.floor(sx, sz, 1e5);
  // the flight in: seconds, [east, north, metres above the pavement], pitch (degrees)
  // (over the heads of the two parade balloons tethered above the avenue, 57 m up at north 430 and 236)
  const DIVE = [
    [0, [101, 900, 260], -17],
    [3.0, [101, 560, 150], -18],
    [5.4, [100.5, 380, 98], -21],
    [7.2, [100, 236, 72], -25],
    [9.0, [97, 140, 20], -14],
    [10.4, [START[0], START[1], 2.6], -3.5],
  ];
  const LAND = DIVE[DIVE.length - 1][0], DIVE_FRAMES = Math.round(LAND * 60);
  const fly = (s) => {
    const [e, n, h] = L.through(DIVE.map((k) => [k[0], k[1]]), s), [x, z] = world(e, n);
    p.mode = 'fly';
    p.pos.set(x, ground + Math.max(2.6, h), z);
    p.vel.set(0, 0, 0);
    p.yaw = SOUTH;
    p.pitch = (L.through(DIVE.map((k) => [k[0], k[2]]), s) * Math.PI) / 180;
  };
  p.thirdPerson = true;
  fly(0);
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the new place)

  const [cx, cz] = world(...CAR);
  let car = null, stage = 'dive', since = 0, droveAt = -1, landed = -1;
  // the flight in gathers speed, and the lens opens with it; it ends as the feet touch the pavement
  const diveSpeed = (u) => 0.84 + 0.4 * u, DIVE_BEATS = 20;
  let covered = 0;
  for (let f = 0; f < DIVE_BEATS * BEAT; f++) covered += Math.max(1, Math.round(20 * diveSpeed(f / (DIVE_BEATS * BEAT)))) / 480;
  const shot = (name, from, beats, cam, more = {}) => ({ name, from, frames: beats * BEAT, cam, ...more });
  window.__capture = {
    shots: [
      shot('a3-dive', Math.max(0, LAND - covered), DIVE_BEATS, (t, u) => L.aimed([p.pos.x, p.pos.y, p.pos.z], p.yaw, p.pitch, mix(58, 80, ease(u))), { speed: diveSpeed }),
      shot('a4-walk', LAND + 0.72, 4, null),
      shot('a5-door', 14.45, 3, null),
      shot('a6-chase', 18.0, 3, null),
      // low over the snow ahead of the car, which comes up to the lens
      shot('a7-low', 20.3, 6, (t, u) => {
        const v = p.vehicle || { x: p.pos.x, y: ground, z: p.pos.z, h: SOUTH }, f = [Math.sin(v.h), -Math.cos(v.h)], k = ease(u);
        const ahead = mix(13, 6.5, k), aside = mix(-3.4, -2.6, k);
        return L.look([v.x + f[0] * ahead - f[1] * aside, v.y + mix(0.45, 0.7, k), v.z + f[1] * ahead + f[0] * aside], [v.x, v.y + 0.9, v.z], mix(34, 40, k));
      }),
    ],
    frame(i) {
      let said = '';
      if (stage === 'dive') {
        if (i < DIVE_FRAMES) return fly(i / 60), '';
        fly(LAND);
        tap('KeyV'); // down onto the pavement
        stage = 'walk';
        landed = i;
        car = g.cars.parkedNear(cx, cz, 6, []).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))[0];
        return `on foot (${p.mode}) at ${(i / 60).toFixed(2)} s; ` + (car ? `car parked at ${grid(car.x, car.z).map((v) => v.toFixed(1))}` : 'no car there');
      }
      if (stage === 'walk') {
        if (!car) return 'done';
        if (i - landed < 40) return said; // (a breath before setting off)
        const d = Math.hypot(car.x - p.pos.x, car.z - p.pos.z);
        const [, n] = grid(p.pos.x, p.pos.z), [, cn] = grid(car.x, car.z);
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
      const want = SOUTH - clamp((LANE - e) * 0.075, -0.3, 0.3), off = wrap(want - v.h);
      hold('KeyD', t > 0.5 && off > 0.02);
      hold('KeyA', t > 0.5 && off < -0.02);
      const ahead = g.traffic.cars.some((c) => { const [ce, cn] = grid(c.x, c.z); return Math.abs(ce - e) < 2.2 && n - cn > 2 && n - cn < 9 + Math.abs(v.speed) * 1.3; });
      hold('KeyW', t > 0.5 && !ahead && Math.abs(v.speed) < 17);
      hold('KeyS', ahead && Math.abs(v.speed) > 5);
      return i % 60 === 0 ? `${t.toFixed(1)} s: at ${e.toFixed(1)}, ${n.toFixed(1)}, ${Math.abs(v.speed).toFixed(1)} m/s${ahead ? ', traffic ahead' : ''}` : '';
    },
  };
})();
