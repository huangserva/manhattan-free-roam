// A pruned crown should still spread over the pavement, but must turn
// away from the building. Use the existing wall grid, only for trees that
// enter the local drawing or shadow batches. Keep the planting list fixed.
export function streetClearance(world, x, z, height) {
  const facade = Math.min(15, height * .72);
  // Allow mature upper branches to reach for light over an open lane.
  // Include the opposite row and the returns of corner buildings. Even
  // the widest species fits in .63h; allow for the wind at a twig tip.
  const spread = height * .65 + .42;
  const radius = Math.min(19.9, spread + Math.min(3.18, height * .268));
  let best = facade * facade, bx = 0, bz = 0;
  const near = new Set(), edges = [];
  // The full search width is less than a building cell (40 m).
  for (const u of [x - radius, x + radius])
    for (const v of [z - radius, z + radius]) {
      const items = world._cell(u, v);
      if (items) for (const id of items) near.add(id);
    }
  for (const id of near) {
    const b = world.items[id];
    if (b.y1 < height * .24 || b.y0 > height || b.x0 > x + radius || b.x1 < x - radius ||
        b.z0 > z + radius || b.z1 < z - radius) continue;
    for (const points of [b.p, ...(b.o || [])]) {
      for (let j = points.length - 2, i = 0; i < points.length; j = i, i += 2) {
        const dx = points[i] - points[j], dz = points[i + 1] - points[j + 1];
        const u = points[j] - x, v = points[j + 1] - z;
        const s = Math.max(0, Math.min(1, -(dx * u + dz * v) / Math.max(.0001, dx * dx + dz * dz)));
        const qx = u + dx * s, qz = v + dz * s, dd = qx * qx + qz * qz;
        if (dd < radius * radius) edges.push(u, v, dx, dz, qx, qz);
        if (dd < best) {best = dd; bx = qx; bz = qz;}
      }
    }
  }
  if (best < .0001 || best >= facade * facade) return null;
  const distance = Math.sqrt(best);
  const nx = bx / distance, nz = bz / distance;
  // A projecting townhouse next door may be closer to the kerb than the
  // nearest facade. Also respect that setback along the row.
  let depth = distance, open = radius;
  for (let i = 0; i < edges.length; i += 6) {
    const u = edges[i], v = edges[i + 1], dx = edges[i + 2], dz = edges[i + 3];
    const qx = edges[i + 4], qz = edges[i + 5], delta = nx * dx + nz * dz;
    const offset = nx * qx + nz * qz;
    const dist = Math.hypot(qx, qz);
    if (dist < facade && delta * delta <= .04 * (dx * dx + dz * dz) && offset > .36)
      depth = Math.min(depth, offset);
    // Clip each segment to the outward half-plane before taking its
    // distance. The closest point of a side wall may be behind the trunk.
    if (offset <= .42) open = Math.min(open, dist);
    else {
      const start = u * nx + v * nz;
      if (Math.min(start, start + delta) > .42) continue;
      const t = (.42 - start) / delta;
      open = Math.min(open, Math.hypot(u + dx * t, v + dz * t));
    }
  }
  return [nx, nz, Math.max(.35, depth - .34), Math.max(0, open - spread)];
}
