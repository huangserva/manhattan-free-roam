// The last present of Christmas Eve, in one take (for tools/xmas-capture.mjs). The player stands on the
// east pavement of Fifth Avenue north of 52nd Street with the sack on their back, walks down to a taxi at
// the kerb (E), rides south past the cathedral and three junctions to the gate of the Channel Gardens,
// gets out (E), walks through the gate towards the tree, and takes the reins of the sleigh (R), which
// lifts off over the tree. Everything is played through the player's own controls: the mouse's aim is
// player.yaw and player.pitch, and the keys V W A S D E R Space are pressed as key events.
//   node tools/xmas-capture.mjs tools/capture/story.page.js <out.mp4> --seconds 60
// Places are on the gardens' own grid: metres east and north of the tree along the streets.
(() => {
  const g = window.__game, p = g.player;
  const TREE = [465, -239.5], E = [0.8746, 0.4848], N = [0.4848, -0.8746], SOUTH = Math.atan2(-N[0], N[1]), WEST = Math.atan2(-E[0], E[1]);
  const world = (e, n) => [TREE[0] + e * E[0] + n * N[0], TREE[1] + e * E[1] + n * N[1]];
  const grid = (x, z) => [(x - TREE[0]) * E[0] + (z - TREE[1]) * E[1], (x - TREE[0]) * N[0] + (z - TREE[1]) * N[1]];
  const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const tap = (code) => (key(code, true), key(code, false));
  const hold = (code, on) => on !== p.keys.has(code) && key(code, on);
  const bearing = (x, z) => Math.atan2(x - p.pos.x, -(z - p.pos.z));
  const turnTo = (yaw, rate = 4, most = 1.6) => (p.yaw += clamp(wrap(yaw - p.yaw) * rate, -most, most) / 60);
  document.querySelector('#help').style.display = 'none';

  const START = [112.6, 252], TAXI = [107.8, 222.8], STOP = 13.6, CRUISE = 13.5;
  // the lane to keep, by how far north the car still is: out from the east kerb, then over to the west side
  const lane = (n) => (n > 170 ? 103.4 : n > 70 ? 98.3 + (5.1 * (n - 70)) / 100 : 98.3);
  // on foot from the car's door to the gate and up the gardens: round the bonnet, between two parked cars
  const WAY = [[100.3, 10.3], [96.3, 10.4], [94.4, 12.6], [91.2, 11], [88.2, 3.2], [83.5, 0], [61, 0]];

  const [sx, sz] = world(...START), ground = p.colliders.floor(sx, sz, 1e5);
  p.mode = 'fly';
  p.pos.set(sx, ground + 1.9, sz);
  p.vel.set(0, 0, 0);
  p.yaw = SOUTH - 0.5;
  p.pitch = 0.2;
  p.thirdPerson = true;
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the place)

  const [tx, tz] = world(...TAXI);
  let car = null, stage = 'land', at = 0, way = 0, still = 0;
  const next = (name, i) => ((stage = name), (at = i));
  window.__capture = {
    frame(i) {
      const t = (i - at) / 60;
      if (stage === 'land') {
        tap('KeyV'); // down onto the pavement
        car = g.cars.parkedNear(tx, tz, 6, []).filter((c) => c.type === 'taxi').sort((a, b) => Math.hypot(a.x - tx, a.z - tz) - Math.hypot(b.x - tx, b.z - tz))[0];
        next('stand', i);
        return `on foot (${p.mode}); ` + (car ? `taxi at ${grid(car.x, car.z).map((v) => v.toFixed(1))}` : 'no taxi there');
      }
      if (stage === 'stand') {
        if (!car) return 'done';
        // a look up at the lamps and the snow, then down the avenue
        turnTo(SOUTH, 1.6, 0.5);
        p.pitch += (-0.04 - p.pitch) * Math.min(1, 1.6 / 60);
        if (t > 2.2) next('walk', i);
        return '';
      }
      if (stage === 'walk') {
        const d = Math.hypot(car.x - p.pos.x, car.z - p.pos.z), [, n] = grid(p.pos.x, p.pos.z), [, cn] = grid(car.x, car.z);
        const aim = n - cn > 5 ? world(START[0], cn + 3.5) : [car.x, car.z];
        turnTo(bearing(...aim));
        p.pitch += (-0.05 - p.pitch) * Math.min(1, 2 / 60);
        hold('KeyW', d > 2.3);
        if (d <= 2.3 && ++still > 14) {
          tap('KeyE');
          still = 0;
          next(p.mode === 'drive' ? 'drive' : 'stuck', i);
          return stage === 'drive' ? `in the taxi at ${(i / 60).toFixed(2)} s` : 'could not get in';
        }
        return t > 25 ? 'done' : '';
      }
      if (stage === 'stuck') return 'done';
      if (stage === 'drive') {
        const v = p.vehicle, [e, n] = grid(v.x, v.z), speed = Math.abs(v.speed);
        const want = SOUTH - clamp((lane(n) - e) * 0.075, -0.3, 0.3), off = wrap(want - v.h);
        hold('KeyD', t > 0.5 && off > 0.02);
        hold('KeyA', t > 0.5 && off < -0.02);
        const ahead = g.traffic.cars.some((c) => { const [ce, cn] = grid(c.x, c.z); return Math.abs(ce - e) < 2.2 && n - cn > 2 && n - cn < 9 + speed * 1.3; });
        // slow for the gate: the pace falls with the distance left
        const pace = Math.min(CRUISE, Math.max(0, n - STOP) * 0.55 + 0.6);
        hold('KeyW', t > 0.5 && !ahead && n > STOP && speed < pace - 0.4);
        hold('KeyS', speed > 1.2 && (speed > pace + 1 || (ahead && speed > 5) || n <= STOP));
        if (n <= STOP + 0.4 && speed < 1.2) {
          hold('KeyW', false), hold('KeyS', false), hold('KeyA', false), hold('KeyD', false);
          if (++still > 30) {
            tap('KeyE');
            still = 0;
            if (p.mode === 'walk') return next('out', i), `out of the taxi at ${(i / 60).toFixed(2)} s, at ${grid(p.pos.x, p.pos.z).map((x) => x.toFixed(1))}`;
            return 'could not get out';
          }
        }
        if (t > 45) return 'done';
        return i % 60 === 0 ? `${t.toFixed(1)} s: at ${e.toFixed(1)}, ${n.toFixed(1)}, ${speed.toFixed(1)} m/s${ahead ? ', traffic ahead' : ''}` : '';
      }
      if (stage === 'out') {
        if (t < 0.5) return '';
        const [wx, wz] = world(...WAY[way]), d = Math.hypot(wx - p.pos.x, wz - p.pos.z);
        turnTo(bearing(wx, wz), 5, 2.4);
        hold('KeyW', true);
        if (d < 1.1 && ++way >= WAY.length) {
          hold('KeyW', false);
          return next('reins', i), `at the gardens at ${(i / 60).toFixed(2)} s`;
        }
        if (t > 30) return 'done';
        return i % 60 === 0 ? `on foot at ${grid(p.pos.x, p.pos.z).map((x) => x.toFixed(1))}, towards ${WAY[way]}` : '';
      }
      if (stage === 'reins') {
        // a look up the gardens at the tree, then the reins
        turnTo(WEST, 3, 1);
        p.pitch += (0.1 - p.pitch) * Math.min(1, 2 / 60);
        if (t > 1.6) {
          tap('KeyR');
          next(p.mode === 'sleigh' ? 'sleigh' : 'stuck', i);
          return stage === 'sleigh' ? `on the sleigh at ${(i / 60).toFixed(2)} s` : 'no sleigh';
        }
        return '';
      }
      // up and away over the tree
      hold('Space', t < 5);
      hold('KeyW', t > 1);
      p.pitch += (0.3 - p.pitch) * Math.min(1, 1.5 / 60);
      turnTo(WEST - 0.25 * Math.min(1, t / 5), 1, 0.4);
      return t > 8 ? 'done' : '';
    },
  };
})();
