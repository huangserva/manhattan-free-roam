// The shots of the round of presents (tools/film/run.page.js flies it; this lists what is filmed):
// loaded after lib.js and track.js, before run.page.js. A beat is half a second of film (12 frames): the
// film is cut on a grid of 120 beats a minute. Times are game seconds of the round (see track.js and the
// planning pass's log for when each present is let go and lands).
(() => {
  const g = window.__game, p = g.player, L = window.__lib, X = g.xmas.gifts, C = p.colliders, TRACK = window.__track, BEAT = 12;
  const { mix, ease } = L;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], lerp = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  // where the sleigh is at a game second (from the planning pass)
  const where = (t) => {
    const i = Math.max(0, Math.min(TRACK.length - 2, Math.floor((t - TRACK[0][0]) * 10))), a = TRACK[i], b = TRACK[i + 1], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)];
  };
  // a camera flying with the sleigh: [right, above, ahead] of it, looking at a point [right, above, ahead] of it
  const rig = (a, b = a, fov = [50, 50], even = false) => (t, u) => {
    const s = L.sleigh(), k = even ? u : ease(u), o = a.map((v, i) => mix(v, b[i], k));
    return L.look(s.at(o[0], o[1], o[2]), s.at(o[3], o[4], o[5]), mix(fov[0], fov[1], k));
  };
  // a camera standing in the air (lifted clear of any roof under it), turning to keep the sleigh in view
  const fixed = (from, to = from, fov = [40, 40], lead = [0, 2, 8]) => {
    const up = (q) => [q[0], Math.max(q[1], C.floor(q[0], q[2], 1e5) + 4), q[2]];
    const A = up(from), B = up(to);
    return (t, u) => L.look(lerp(A, B, ease(u)), L.sleigh().at(...lead), mix(fov[0], fov[1], u));
  };
  // behind the sleigh on the line from a landmark through it, so the sleigh flies in front of the landmark
  const past = (mark, back, lift, fov, side = 0, weight = 0.5) => (t, u) => {
    const s = L.sleigh(), dx = s.pos[0] - mark[0], dz = s.pos[2] - mark[2], d = Math.hypot(dx, dz), b = mix(back[0], back[1], u);
    const from = [s.pos[0] + (dx / d) * b - (dz / d) * side, s.pos[1] + mix(lift[0], lift[1], u), s.pos[2] + (dz / d) * b + (dx / d) * side];
    return L.look(from, lerp(s.at(0, 2, 6), mark, weight), mix(fov[0], fov[1], u));
  };
  const present = () => X.presents.find((f) => f.busy && f.target);
  // with the present on its way down: behind and above it, looking past it at the chimney's mouth; before
  // it is let go, beside the sleigh; once it has landed the camera stays where it was
  const withGift = (fov = 42, back = 10, lift = 4, start = [9, 3.5, -7, 0, 1.5, 5]) => {
    let last = null, way = null;
    return (t, u, live) => {
      const f = live && present();
      if (f) {
        const P = f.mesh.position, T = f.to, far = Math.hypot(T.x - P.x, T.y - P.y, T.z - P.z);
        if (far > 7 || !way) way = [(T.x - P.x) / far, (T.y - P.y) / far, (T.z - P.z) / far];
        const h = Math.hypot(way[0], way[2]) || 1;
        last = L.look([P.x - (way[0] / h) * back, P.y + lift, P.z - (way[2] / h) * back], [mix(P.x, T.x, 0.3), mix(P.y, T.y, 0.3), mix(P.z, T.z, 0.3)], fov);
      } else if (!live || !way) {
        const s = L.sleigh();
        last = L.look(s.at(start[0], start[1], start[2]), s.at(start[3], start[4], start[5]), fov);
      }
      return last;
    };
  };
  // at the mouth of the chimney the sleigh is making for, looking up at what is coming
  const atMouth = (fov = 55, out = 9, lift = 2.5, share = 0.6) => {
    let c = null, side = null;
    return (t, u, live) => {
      const s = L.sleigh();
      if (!c || !live) {
        const f = present();
        c = (f ? f.target : window.__run.target) || c;
        side = [s.side[0], 0, s.side[2]];
        if (!c) return L.look(s.at(0, 8, -30), s.at(0, 2, 6), fov); // (nothing to make for yet)
      }
      const mouth = [c.x, c.top + 6.5, c.z], f = present(), seen = f && f.target === c ? [f.mesh.position.x, f.mesh.position.y, f.mesh.position.z] : X.targets.includes(c) && c.live ? s.at(0, 1, 4) : mouth;
      return L.look([c.x + side[0] * out, c.top + 6.5 + lift, c.z + side[2] * out], lerp(add(mouth, [0, 1, 0]), seen, c.live ? share : 0.1), fov);
    };
  };
  const slow = (from, to, at = 0.2) => (u) => (u < at ? mix(from, to, ease(u / at)) : to);
  const shot = (name, from, beats, cam, more = {}) => ({ name, from, frames: beats * BEAT, cam, ...more });
  const EMPIRE = [-140, 400, 891], CHRYSLER = [730, 280, 542], PARK432 = [1025, 380, -566], WORD = [-250, 430, -250];

  window.__shots = [
    // the reins taken, and the first chimney, as the player sees it (with the game's panels)
    shot('r01-reins', 0.6, 8, null, { hud: true }),
    shot('r02-first', 4.9, 3, null),
    shot('r03-gift1', 6.4, 6, withGift(42), { speed: slow(0.8, 0.34, 0.12) }),
    shot('r04-side', 9.0, 4, rig([30, 3, 16, 0, 1.5, 5], [26, 5, 2, 0, 1.5, 6], [38, 38])),
    shot('r05-front', 11.2, 4, rig([-5, 1, 34, 0, 1.5, 4], [5, 3, 46, 0, 1.5, 4], [34, 40])),
    shot('r06-mouth2', 14.22, 5, atMouth(58), { speed: () => 0.44 }),
    shot('r07-above', 20.6, 4, rig([0, 130, -40, 0, 0, 14], [0, 95, -20, 0, 0, 14], [40, 40])),
    shot('r08-third', 24.2, 4, null),
    shot('r09-flyby', 26.9, 4, fixed(add(where(28.4), [-46, -8, 10]), add(where(28.4), [-46, -5, 16]), [46, 40])),
    shot('r10-empire', 30.6, 4, past(EMPIRE, [44, 36], [-13, -11], [30, 30], 4, 0.5)),
    shot('r11-gift5', 36.8, 6, withGift(40, 11, 5), { speed: slow(0.9, 0.38, 0.12) }),
    shot('r12-under', 41.0, 4, rig([7, -5, -20, -1, 3, 24], [4, -4, -14, -1, 3, 24], [72, 66])),
    shot('r13-chrysler', 45.4, 8, fixed(add(where(46.9), [-30, 26, 105]), add(where(46.9), [-10, 30, 95]), [34, 30], [0, 2, 6])),
    shot('r14-side', 50.5, 4, rig([-34, 2, 20, 0, 1.5, 6], [-28, 5, 4, 0, 1.5, 6], [36, 36])),
    shot('r15-mouth7', 55.38, 4, atMouth(58, 10, 3), { speed: () => 0.55 }),
    shot('r16-low', 59.6, 3, null),
    shot('r17-toss8', 64.5, 2, rig([8, 2.5, 9, 0, 1.6, 0], [10, 3, 4, 0, 2, -2], [40, 40])),
    shot('r18-mouth9', 68.72, 2, atMouth(58, 9, 2.5), { speed: () => 0.62 }),
    shot('r19-third10', 72.45, 2, null),
    shot('r20-gift11', 76.08, 3, withGift(44, 9, 4), { speed: () => 0.72 }),
    shot('r21-front', 81.6, 4, rig([4, 2, 30, 0, 1.5, 4], [-6, 4, 52, 0, 1.5, 4], [36, 44])),
    shot('r22-skyline', 84.0, 4, rig([-40, 0, 16, 0, 2, 6], [-34, 2, 4, 0, 2, 6], [32, 32])),
    shot('r23-last', 86.6, 4, null, { hud: true }),
    shot('r24-gift12', 88.88, 8, withGift(40, 12, 5, [8, 3, -5, 0, 1.6, 4]), { speed: slow(0.6, 0.2, 0.15) }),
    // the city lit: the wave from the last chimney, the lasers, and the word the drones write
    shot('f1-wave', 89.85, 8, fixed([1960, 520, -250], [1900, 470, -270], [46, 46], [-200, -120, 300])),
    shot('f2-lasers', 93.9, 6, rig([10, 16, 50, 0, 2, 0], [-8, 24, 70, 0, 2, 0], [38, 44])),
    shot('f3-word', 96.9, 16, (t, u) => {
      const s = L.sleigh(), k = ease(u);
      return L.look(s.at(mix(10, 5, k), mix(1, 2, k), mix(-34, -48, k)), lerp(s.at(0, 6, 30), WORD, mix(0.55, 0.8, k)), mix(42, 36, k));
    }, { speed: () => 0.78 }),
    // ---- second cut (the film told as one evening's errand): other views of moments filmed above, in a second pass
    // the round set out: the lit chimneys standing over Midtown, seen from the south-west
    shot('o5-beams', 1.6, 8, (t, u) => L.look([mix(880, 930, u), mix(250, 262, u), mix(-150, -190, u)], [1400, 190, -640], 46), { pass: 2 }),
    // the last present again, with room before it to place its landing on the music
    shot('r24-last', 88.62, 12, withGift(40, 12, 5, [8, 3, -5, 0, 1.6, 4]), { speed: slow(0.45, 0.2, 0.1), pass: 2 }),
    // the wave reaching Fifth Avenue where the film first came down, from the roadway, rising
    shot('k2-street', 93.4, 6, (t, u) => {
      const k = ease(u), [x, z] = L.world(98.5, mix(88, 84, k));
      return L.aimed([x, mix(1.5, 7, k), z], L.SOUTH + Math.PI + 0.1, mix(0.16, 0.3, k), mix(62, 56, k));
    }, { speed: () => 0.75, pass: 2 }),
    // the fans of light opening on the crowns south of Rockefeller Center
    shot('k4-crowns', 95.7, 6, (t, u) => L.look([mix(150, 130, u), mix(330, 345, u), mix(-350, -400, u)], [200, 330, 700], mix(50, 46, u)), { pass: 2 }),
    // the whole lit city from the east, the drones' word over it: the title goes on this
    shot('k6-city', 99.1, 18, (t, u) => L.look([mix(1720, 1960, ease(u)), mix(500, 560, ease(u)), -250], [-250, 120, -250], 36), { speed: () => 0.47, pass: 2 }),
  ];
})();
