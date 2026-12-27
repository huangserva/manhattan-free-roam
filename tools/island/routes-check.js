id => {
  // One isolated run per course. Borrow the loaded city's collision fields
  // and the real wheel controller, without advancing browsers' scenery or
  // awarding the player stamps. Moving traffic and pedestrians are omitted.
  const {player, cycle, traffic, island} = window.__game;
  const course = island.courses.find(c => c.id === id);
  const cars = traffic.cars;
  traffic.cars = [];
  try {
    if (!island.race(course, true)) return {id, error: 'start'};
    const trial = island.trial;
    const pose = {
      pos: player.pos.clone(), vel: player.vel.clone(), yaw: player.yaw,
      active: true, mode: 'walk', onGround: true, figure: {},
      _axes: () => ({f: 1, r: 0}), key: () => false,
      _carTest: player._carTest.bind(player),
      walkFurniture: player.walkFurniture?.bind(player),
      colliders: player.colliders, surfaces: player.surfaces
    };
    const bike = new cycle.constructor(pose);
    bike.camera = () => {};
    bike.door = cycle.door;
    bike.water = cycle.water;
    if (!bike.start()) return {id, error: 'mount'};
    bike.coach = (...args) => trial.coach(...args, trial.index);
    let status = '', steps = 0, maxHeight = 0, maxOffset = 0;
    const dt = 1 / 30;
    while (steps < trial.plan.length * 9) {
      const aim = bike.coach(pose.pos, pose.yaw, bike.speed);
      if (!aim) { status = 'off route'; break; }
      maxOffset = Math.max(maxOffset, aim.offset);
      bike.update(dt);
      steps++;
      status = trial.advance(pose.pos, cycle.distance + bike.distance, dt, true);
      maxHeight = Math.max(maxHeight, pose.pos.y - 1.7);
      if (status === 'done' || status === 'cancel' || bike.reason) break;
    }
    const result = {
      id, status, steps, meters: +bike.distance.toFixed(1),
      maxHeight: +maxHeight.toFixed(3), maxOffset: +maxOffset.toFixed(3)
    };
    if (status !== 'done') {
      const p = pose.pos, h = pose.yaw;
      const hit = pose.colliders.contacts.query(p.x + .6 * Math.sin(h),
        p.z - .6 * Math.cos(h), p.y - 1.65, p.y + .1, .4, 0, .19);
      result.failure = {gate: trial.index, position: p.toArray(), heading: h,
        kind: bike.reason, fixture: hit?.name};
    }
    return result;
  } finally {
    traffic.cars = cars;
    island.cancel();
  }
}
