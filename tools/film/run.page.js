// The round of presents, flown through the player's own controls (as tools/capture/gift-run.page.js) and
// filmed as a film would be: the shots are listed in window.__shots by the script loaded after this one
// (tools/film/run-shots.js); with none, it reports where the sleigh is twice a second, for planning them.
(() => {
  const g = window.__game, p = g.player, X = g.xmas.gifts, C = p.colliders, L = window.__lib;
  const DT = 1 / 60, TREE = { x: 465, z: -239.5 }, { wrap, clamp, tap, hold } = L;
  // over Fifth Avenue 100 m east of the tree, 82 m up, looking west down the gardens at it
  p.mode = 'fly';
  p.pos.set(465 + 100 * 0.8746, 82, -239.5 + 100 * 0.4848);
  p.yaw = Math.atan2(-0.8746, 0.4848);
  p.pitch = -0.2;
  p.vel.set(0, 0, 0);
  g.recorder.playStep(1.5, { picture: false }); // (the city settles round the new place, and the panels fill in)

  const drops = [52, 38, 64, 41, 57, 36, 60, 44, 55, 40, 62, 39]; // how far from each chimney the present is let go (m)
  let target = null, sent = 0, lastDrop = -999, wonAt = -1, side = 0, seen = 0, lit = false;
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
      const cost = d + 240 * (turn / Math.PI) + (d < 90 && turn > 1 ? 400 : 0);
      if (cost < least) { least = cost; best = t; }
    }
    return best;
  };
  const scout = !window.__shots;
  window.__run = { get target() { return target; }, get wonAt() { return wonAt < 0 ? -1 : wonAt / 60; } };
  window.__capture = {
    shots: window.__shots || [{ name: 'scout', from: 104, frames: 1 }],
    frame(i) {
      if (p.mode !== 'sleigh') {
        if (i < 55) return '';
        tap('KeyR');
        return p.mode === 'sleigh' ? `took the reins: ${X.total} chimneys ` + JSON.stringify(X.targets.map((t) => [Math.round(t.x), Math.round(t.top), Math.round(t.z)])) : 'could not take the reins';
      }
      const r = p.ride, s = X.status();
      let said = '';
      if (s.delivered !== seen) said = `delivered ${(seen = s.delivered)} of ${s.total}` + (s.won ? `: won in ${s.seconds.toFixed(1)} s, ${s.perfect} perfect` : '');
      if (s.won && wonAt < 0) wonAt = i;
      if (wonAt >= 0 && i - wonAt > 13.7 * 60) return 'done';
      // the round won: a ball of light fired down over Midtown (as G does), and the drones go up to write
      // over the city where the sleigh is heading (the game puts the word a kilometre ahead of whoever fired)
      if (wonAt >= 0 && !lit && i - wonAt >= 18) {
        lit = true;
        g.lightShow.fire(r.pos.clone(), new g.THREE.Vector3(-0.94, -0.25, 0.23).normalize());
        g.lightShow.startDrones({ centre: [-250, 430, -250], yaw: -90, width: 900, from: [-250, -250] }, g.env.uTime.value + 2.2);
        said += (said ? '; ' : '') + 'fired a light';
      }
      if (wonAt < 0 && (!target || !target.live || target.claimed)) target = pick(r);
      const goal = wonAt >= 0 || !target ? { x: TREE.x, z: TREE.z, y: 230 } : { x: target.x, z: target.z, y: target.top + 6.5 + 24 };
      const dx = goal.x - r.pos.x, dz = goal.z - r.pos.z, d = Math.hypot(dx, dz), bearing = Math.atan2(dx, -dz);
      const far = clamp(d - 15, 25, 190), clear = (off) => ridge(r.pos.x, r.pos.z, bearing + off, off ? Math.min(far, 150) : far);
      let top = clear(0);
      const over = r.pos.y + 14 + Math.min(far, 120) * 0.3;
      if (top + 20 <= over) side = 0;
      else {
        const tries = side ? [side, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95] : [0.3, -0.3, 0.6, -0.6, 0.95, -0.95];
        const way = tries.find((off) => clear(off) + 20 <= over);
        side = way ?? 0;
        if (way !== undefined) top = clear(way);
      }
      p.yaw += clamp(wrap(bearing + side - p.yaw) * 3, -1.15, 1.15) * DT;
      const want = Math.max(top + 22, goal.y);
      p.pitch += (clamp((want - r.pos.y) / 60, -0.42, 0.55) - p.pitch) * Math.min(1, 3.5 * DT);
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
      if (scout && i % 6 === 0) said += (said ? '; ' : '') + `at ${[r.pos.x, r.pos.y, r.pos.z, (r.yaw * 180) / Math.PI, (r.pitch * 180) / Math.PI, p.speed].map((v) => v.toFixed(1))}`;
      return said;
    },
  };
})();
