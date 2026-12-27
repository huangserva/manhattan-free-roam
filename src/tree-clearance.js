// A pruned crown should still spread over the pavement, but must turn
// away from the building. Use the existing wall grid, only for trees that
// enter the local drawing or shadow batches. Keep the planting list fixed.
export function streetClearance(world, x, z, height) {
  const radius = Math.min(15, height * .72);
  let best = radius * radius, bx = 0, bz = 0;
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
        if (dd < radius * radius) edges.push(qx, qz, dx, dz);
        if (dd < best) {best = dd; bx = qx; bz = qz;}
      }
    }
  }
  if (best < .0001 || best >= radius * radius) return null;
  const distance = Math.sqrt(best);
  const nx = bx / distance, nz = bz / distance;
  // A projecting townhouse next door may be closer to the kerb than the
  // nearest facade. Also respect that setback along the row.
  let depth = distance;
  for (let i = 0; i < edges.length; i += 4) {
    const dx = edges[i + 2], dz = edges[i + 3];
    if ((nx * dx + nz * dz) ** 2 > .04 * (dx * dx + dz * dz)) continue;
    const offset = nx * edges[i] + nz * edges[i + 1];
    if (offset > .36) depth = Math.min(depth, offset);
  }
  return [nx, nz, Math.max(.35, depth - .34)];
}
