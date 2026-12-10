// The end of the present's journey, filmed as a film would be (tools/xmas-film.mjs, after lib.js): from
// beside the taxi at the kerb of Fifth Avenue, on foot through the gate of the Channel Gardens, up between
// the angels to the tree, and the reins of the sleigh (R), which lifts off over the tree. It is a take of
// its own because what the taxi meets on the avenue is not the same twice (tools/film/story.page.js films
// the way there); on foot the times are. The shots keep the names of the shots they replace in the cut.
// AT: when things happen in the take (game seconds), from its own log.
(() => {
  const g = window.__game, p = g.player, L = window.__lib, BEAT = 12;
  const { wrap, clamp, tap, hold, world, grid, SOUTH } = L, WEST = Math.atan2(-0.8746, 0.4848);
  const AT = { walk: 1.22, gardens: 12.3, reins: 13.92 };
  const bearing = (x, z) => Math.atan2(x - p.pos.x, -(z - p.pos.z));
  const turnTo = (yaw, rate = 4, most = 1.6) => (p.yaw += clamp(wrap(yaw - p.yaw) * rate, -most, most) / 60);
  document.querySelector('#help').style.display = 'none';
  // from the road side of the taxi parked north of the gate: between two parked cars, over the pavement, in at the gate
  const START = [96.5, 19.2], WAY = [[96.4, 15], [94.4, 13.2], [91.2, 11], [88.2, 3.2], [83.5, 0], [61, 0]];
  const [sx, sz] = world(...START), ground = p.colliders.floor(sx, sz, 1e5);
  p.mode = 'fly';
  p.pos.set(sx, ground + 1.9, sz);
  p.vel.set(0, 0, 0);
  p.yaw = SOUTH + 0.25;
  p.pitch = -0.03;
  p.thirdPerson = true;
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the place)
  let stage = 'land', at = 0, way = 0;
  const next = (name, i) => ((stage = name), (at = i));
  const shot = (name, from, beats, cam, more = {}) => ({ name, from, frames: beats * BEAT, cam, ...more });
  window.__capture = {
    shots: [
      shot('b3-sign', AT.walk + 1.7, 4, null),
      shot('b4-stop', AT.gardens - 3.4, 4, null),
      shot('r01-reins', AT.reins - 0.6, 8, null, { hud: true }),
    ],
    frame(i) {
      const t = (i - at) / 60;
      if (stage === 'land') {
        tap('KeyV'); // down onto the road beside the taxi
        return next('stand', i), `on foot (${p.mode}) at ${grid(p.pos.x, p.pos.z).map((x) => x.toFixed(1))}`;
      }
      if (stage === 'stand') {
        if (t > 1.2) return next('out', i), `walking at ${(i / 60).toFixed(2)} s`;
        return '';
      }
      if (stage === 'out') {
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
      if (stage === 'stuck') return 'done';
      // up and away over the tree
      hold('Space', t < 5);
      hold('KeyW', t > 1);
      p.pitch += (0.3 - p.pitch) * Math.min(1, 1.5 / 60);
      turnTo(WEST - 0.25 * Math.min(1, t / 5), 1, 0.4);
      return t > 8 ? 'done' : '';
    },
  };
})();
