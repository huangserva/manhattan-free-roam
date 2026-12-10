// A round of delivering presents, flown through the player's own controls (for tools/xmas-capture.mjs):
// the mouse's aim (player.yaw, player.pitch) and the keys W S Space Q R X, pressed as key events.
// It starts over Fifth Avenue looking down the Channel Gardens at the tree, takes the reins, then goes
// from chimney to chimney: nearest first (those ahead before those behind), round the towers it cannot
// climb over in time, a little above each roof, letting a present go at a different distance each time.
// When the round is won it turns back towards the tree while the city lights up, and ends.
(() => {
  const g = window.__game, p = g.player, X = g.xmas.gifts, C = p.colliders;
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
  let target = null, sent = 0, lastDrop = -999, wonAt = -1, side = 0, seen = 0;
  // the highest roof along a corridor 20 m wide from (x, z) on a heading, out to `far` metres
  const ridge = (x, z, heading, far) => {
    const sx = Math.sin(heading), sz = -Math.cos(heading);
    let top = 0;
    for (let s = 20; s <= far; s += 20) for (const w of [-10, 0, 10]) top = Math.max(top, C.floor(x + sx * s - sz * w, z + sz * s + sx * w, 1e5));
    return top;
  };
  const pick = (r) => {
    let best = null, least = Infinity;
    for (const t of X.targets) {
      if (!t.live || t.claimed) continue;
      const d = Math.hypot(t.x - r.pos.x, t.z - r.pos.z), turn = Math.abs(wrap(Math.atan2(t.x - r.pos.x, -(t.z - r.pos.z)) - r.yaw));
      const cost = d + 240 * (turn / Math.PI) + (d < 90 && turn > 1 ? 400 : 0); // (one just behind is a long way round)
      if (cost < least) { least = cost; best = t; }
    }
    return best;
  };
  window.__capture = {
    frame(i) {
      if (p.mode !== 'sleigh') {
        if (i < 55) return '';
        tap('KeyR');
        return p.mode === 'sleigh' ? `took the reins: ${X.total} chimneys` : 'could not take the reins';
      }
      const r = p.ride, s = X.status();
      let said = '';
      if (s.delivered !== seen) said = `delivered ${(seen = s.delivered)} of ${s.total}` + (s.won ? `: won in ${s.seconds.toFixed(1)} s, ${s.perfect} perfect` : '');
      if (s.won && wonAt < 0) wonAt = i;
      if (wonAt >= 0 && i - wonAt > 9.5 * 60) return 'done';
      if (wonAt < 0 && (!target || !target.live || target.claimed)) target = pick(r);
      // where to: the chimney, a little above its mouth; after the round, high over the tree
      const goal = wonAt >= 0 || !target ? { x: TREE.x, z: TREE.z, y: 230 } : { x: target.x, z: target.z, y: target.top + 6.5 + 24 };
      const dx = goal.x - r.pos.x, dz = goal.z - r.pos.z, d = Math.hypot(dx, dz), bearing = Math.atan2(dx, -dz);
      // straight there if the roofs on the way can be cleared with a gentle climb, else round the side that can
      const far = clamp(d - 15, 25, 190), clear = (off) => ridge(r.pos.x, r.pos.z, bearing + off, off ? Math.min(far, 150) : far);
      let top = clear(0);
      const over = r.pos.y + 14 + Math.min(far, 120) * 0.3; // (what it can be above by the time it gets there)
      if (top + 20 <= over) side = 0;
      else {
        const tries = side ? [side, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95] : [0.3, -0.3, 0.6, -0.6, 0.95, -0.95];
        const way = tries.find((off) => clear(off) + 20 <= over);
        side = way ?? 0;
        if (way !== undefined) top = clear(way);
      }
      // the mouse: the aim comes round at a hand's pace, and looks up or down at the height wanted
      p.yaw += clamp(wrap(bearing + side - p.yaw) * 3, -1.15, 1.15) * DT;
      const want = Math.max(top + 22, goal.y);
      p.pitch += (clamp((want - r.pos.y) / 60, -0.42, 0.55) - p.pitch) * Math.min(1, 3.5 * DT);
      // the keys
      hold('Space', want - r.pos.y > 35);
      hold('KeyQ', r.pos.y - want > 70);
      hold('KeyW', d > 320 && Math.abs(wrap(bearing + side - r.yaw)) < 0.4 && r.pace < 82);
      hold('KeyS', d < 230 && r.pace > 50);
      if (wonAt < 0 && target && d < drops[sent % drops.length] && r.pos.y > target.top + 4.5 && i - lastDrop > 25) {
        tap('KeyX');
        lastDrop = i;
        sent++;
        said += (said ? '; ' : '') + `present ${sent} let go at ${d.toFixed(0)} m`;
      }
      return said;
    },
  };
})();
