// Santa's circuit of Midtown, as points the sleigh flies through.
//
// Midtown's grid lies 29 degrees off north, so the points are given on the grid: metres east of the
// Rockefeller tree along the streets, metres north of it along the avenues, and height. (Fifth Avenue
// is the line 100 m east; Sixth Avenue 200 m west; 49th and 50th Streets 40 m south and north.)
// tools/xmas-path-check.mjs checks the whole circuit against every roof.
const TREE = [465, -239.5], E = [0.8746, 0.4848], N = [0.4848, -0.8746];
export const grid = (e, n, y) => [TREE[0] + E[0] * e + N[0] * n, y, TREE[1] + E[1] * e + N[1] * n];
export const toGrid = (x, z) => [(x - TREE[0]) * E[0] + (z - TREE[1]) * E[1], (x - TREE[0]) * N[0] + (z - TREE[1]) * N[1]];

// At Christmas the Channel Gardens are cleared for the heralds: no street tree stands in the walk from
// the plaza to Fifth Avenue, nor at its gate. (tools/blender_scene.py clears the same strip.)
export const GARDENS = { e: [25, 94], n: 9.5 };
// And a clearing is kept round each of the large pieces that stand among trees: [east, north, radius].
export const CLEARINGS = [
  [8, 905, 30], // the snowmen on the lawn east of the Pond
  [-116, 968, 12], // the bears
  [-503, -250, 13], // the tower of presents in Duffy Square
];
// The lettered pieces on Fifth Avenue's west pavement (xmas.js PIECES: the two mailboxes, the "reindeer
// parking" sign, the "sleigh stop" sign) face the roadway, grid east: [east, north, half their width].
// In front of each, out to the roadway, nothing tall may stand between their lettering and someone
// looking at it from the road side, straight on or up to 30 degrees either way: a wedge that starts
// half a metre wider than the piece each side and widens as it goes. No street tree stands in it
// (clearGardens), nor anything that street.js puts up (sightBlocked).
export const SIGHTLINES = [[89, 11, 1.08], [89, -11, 1.08], [89, -18, 1.83], [89, 23, 1.06]];
const SIGHT_DEPTH = 7, SIGHT_SPREAD = Math.tan(Math.PI / 6);
const inSightline = (e, n, r) => SIGHTLINES.some(([se, sn, half]) => {
  const d = e - se;
  return d > -1 && d < SIGHT_DEPTH && Math.abs(n - sn) < half + 0.5 + Math.max(d, 0) * SIGHT_SPREAD + r;
});
// (x, z, r in the world: does a thing r metres across there stand in the way of the lettering?)
export const sightBlocked = (x, z, r = 0) => inSightline(...toGrid(x, z), r);

export function clearGardens(trees) {
  const kept = [];
  for (let i = 0; i < trees.length; i += 3) {
    const [e, n] = toGrid(trees[i], trees[i + 1]);
    if (e > GARDENS.e[0] && e < GARDENS.e[1] && Math.abs(n) < GARDENS.n) continue;
    if (CLEARINGS.some(([ce, cn, r]) => Math.hypot(e - ce, n - cn) < r)) continue;
    if (inSightline(e, n, 0.4)) continue; // (a trunk is about this thick)
    kept.push(trees[i], trees[i + 1], trees[i + 2]);
  }
  return kept;
}

export const CIRCUIT = [
  // in over Central Park, and down into Fifth Avenue at 59th Street
  [-60, 1180, 240], [50, 930, 180], [100, 745, 112],
  // down Fifth Avenue between the towers
  [100, 520, 92], [100, 310, 86], [100, 150, 84],
  // right, over the Channel Gardens, and low across the plaza: over the tree
  [84, 64, 78], [52, 16, 66], [8, -5, 55],
  // out by 49th Street, under the south wall of 30 Rock, climbing
  [-26, -24, 58], [-66, -40, 66], [-135, -40, 82], [-205, -40, 108], [-330, -40, 140],
  // left into Times Square, over the screens
  [-450, -70, 150], [-494, -200, 132], [-488, -380, 124], [-482, -510, 185], [-440, -660, 255],
  // up and round the Empire State Building
  [-330, -900, 300], [-170, -1120, 370], [-95, -1283, 400], [19, -1400, 412], [135, -1283, 405],
  // past the Chrysler Building and back up the east side to the park
  [330, -1000, 345], [500, -640, 315], [470, -300, 275], [405, 120, 265], [400, 560, 270], [300, 860, 265], [120, 1080, 250],
].map((p) => grid(...p));
export const SPEED = 46; // metres a second
