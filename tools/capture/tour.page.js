// The round of presents as a tour of the sights (src/xmas-tour.js), flown through the player's own
// controls (for tools/xmas-capture.mjs): the mouse's aim (player.yaw, player.pitch) and the keys W S
// Space Q R X, pressed as key events. It starts over Fifth Avenue looking down the Channel Gardens at the
// tree, takes the reins, then follows the tour's own way: through each ring of light along its bearing,
// a little above each chimney, letting a present go at a different distance each time. When the round is
// won it climbs back over the tree while the fireworks go up and the city lights, and ends.
(() => {
  const g = window.__game, p = g.player, X = g.xmas.gifts, T = g.xmas.tour, C = p.colliders;
  const DT = 1 / 60, TREE = { x: 465, z: -239.5 };
  const wrap = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const tap = (code) => (key(code, true), key(code, false));
  const hold = (code, on) => on !== p.keys.has(code) && key(code, on);
  document.querySelector('#help').style.display = 'none'; // (the list of keys would cover a third of the picture)

  // over Fifth Avenue 100 m east of the tree, 82 m up, looking west down the gardens at it
  p.mode = 'fly';
  p.pos.set(465 + 100 * 0.8746, 82, -239.5 + 100 * 0.4848);
  p.yaw = Math.atan2(-0.8746, 0.4848);
  p.pitch = -0.2;
  p.vel.set(0, 0, 0);
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the new place, and the panels fill in)

  const drops = [52, 38, 64, 41, 57, 36, 60, 44, 55, 40, 62, 39]; // how far from each chimney the present is let go (m)
  let at = 0, sent = 0, lastDrop = -999, wonAt = -1, side = 0, seen = 0, rings = 0, lined = false, run = 150, miss = '', near = false;
  // the highest roof along a corridor 20 m wide from (x, z) on a heading, out to `far` metres
  const ridge = (x, z, heading, far) => {
    const sx = Math.sin(heading), sz = -Math.cos(heading);
    let top = 0;
    for (let s = 20; s <= far; s += 20) for (const w of [-10, 0, 10]) top = Math.max(top, C.floor(x + sx * s - sz * w, z + sz * s + sx * w, 1e5));
    return top;
  };
  // the stop the tour has come to: { ring } or { chimney }, skipping what is done (or was never there)
  const stop = () => {
    for (; at < T.route.length; at++) {
      const code = T.route[at], it = code[0] === 'r' ? T.rings[+code.slice(1)] : X.targets[+code.slice(1)];
      if (it && it.live && !it.claimed) return code[0] === 'r' ? { ring: it } : { chimney: it };
      lined = false;
    }
    // (anything left over, nearest first)
    const left = X.targets.filter((t) => t.live && !t.claimed);
    return left.length ? { chimney: left[0] } : null;
  };
  window.__capture = {
    frame(i) {
      if (p.mode !== 'sleigh') {
        if (i < 55) return '';
        tap('KeyR');
        return p.mode === 'sleigh' ? `took the reins: ${X.total} chimneys, ${T.total} rings` : 'could not take the reins';
      }
      const r = p.ride, s = X.status();
      let said = '';
      if (s.delivered !== seen) said = `delivered ${(seen = s.delivered)} of ${s.total}` + (s.won ? `: won in ${s.seconds.toFixed(1)} s, ${s.perfect} perfect, ${T.passed} of ${T.total} rings` : '');
      if (T.passed !== rings) said += (said ? '; ' : '') + `ring ${(rings = T.passed)} of ${T.total}`;
      if (s.won && wonAt < 0) wonAt = i;
      if (s.lost) return 'done';
      if (wonAt >= 0 && i - wonAt > 11 * 60) return 'done';
      const now = wonAt < 0 ? stop() : null;
      // where to. A chimney: a little above its mouth. A ring: first a point on its bearing 110 m short of
      // it, then straight through it and on. After the round: high over the tree.
      let goal, low = false;
      if (!now) goal = { x: TREE.x, z: TREE.z, y: 230 };
      else if (now.chimney) goal = { x: now.chimney.x, z: now.chimney.z, y: now.chimney.top + 6.5 + 24 };
      else {
        const q = now.ring, back = (r.pos.x - q.x) * q.nx + (r.pos.z - q.z) * q.nz, off = Math.hypot(r.pos.x - q.x - q.nx * back, r.pos.z - q.z - q.nz * back);
        // Short of it, it makes for a point on the ring's line, further back the more height there is to lose;
        // near that line it steers at a point on the line a little ahead of itself, which brings it onto the
        // line and through the middle.
        if (!lined) run = clamp(150 + Math.abs(r.pos.y - q.y) * 2.7, 150, 460);
        if (back < 0 && back > -run - 160 && off < 45) lined = true;
        if (lined && back > 8) { // (past it without going through)
          said += (said ? '; ' : '') + `missed ${q.sight.id}${q.index}: ${miss}`;
          at++;
          lined = false;
          return said;
        }
        const ahead = lined ? Math.min(back + clamp(r.speed * 0.9, 60, 150), 60) : -run;
        goal = { x: q.x + q.nx * ahead, z: q.z + q.nz * ahead, y: q.y, ring: q };
        low = true;
        near = off < 30;
        miss = `${off.toFixed(0)} m to the side, ${(r.pos.y - q.y).toFixed(0)} m high`;
      }
      const dx = goal.x - r.pos.x, dz = goal.z - r.pos.z, d = Math.hypot(dx, dz), bearing = Math.atan2(dx, -dz);
      // straight there if the roofs on the way can be cleared with a gentle climb, else round the side that can
      const far = clamp(d - 15, 25, 190), clear = (off) => ridge(r.pos.x, r.pos.z, bearing + off, off ? Math.min(far, 150) : far);
      let top = clear(0);
      const over = r.pos.y + 14 + Math.min(far, 120) * 0.3; // (what it can be above by the time it gets there)
      if (top + 20 <= over || (low && lined && near)) side = 0;
      else {
        const tries = side ? [side, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95] : [0.3, -0.3, 0.6, -0.6, 0.95, -0.95];
        const way = tries.find((off) => clear(off) + 20 <= over);
        side = way ?? 0;
        if (way !== undefined) top = clear(way);
      }
      // the mouse: the aim comes round at a hand's pace, and looks up or down at the height wanted
      p.yaw += clamp(wrap(bearing + side - p.yaw) * 3, -1.15, 1.15) * DT;
      // (down a street to a ring that hangs below the roofs: the ring's own height, whatever stands beside)
      const want = low && lined ? (near ? goal.y : Math.max(goal.y, top + 16)) : Math.max(top + 22, goal.y);
      const steep = low && lined ? 22 : 60;
      p.pitch += (clamp((want - r.pos.y) / steep, -0.42, 0.55) - p.pitch) * Math.min(1, 3.5 * DT);
      // the keys
      hold('Space', want - r.pos.y > 35);
      hold('KeyQ', r.pos.y - want > (low && lined ? 22 : 70));
      hold('KeyW', (low && lined ? near : d > 260) && Math.abs(wrap(bearing + side - r.yaw)) < 0.4 && r.pace < 100);
      hold('KeyS', (low ? lined && !near : d < 200) && r.pace > 62);
      if (now && now.chimney && d < drops[sent % drops.length] && r.pos.y > now.chimney.top + 4.5 && i - lastDrop > 25) {
        tap('KeyX');
        lastDrop = i;
        sent++;
        said += (said ? '; ' : '') + `present ${sent} let go at ${d.toFixed(0)} m`;
      }
      return said;
    },
  };
})();
