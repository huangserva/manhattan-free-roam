// ---------------------------------------------------------------- the big pieces about the city
// Where each stands: metres east and north of the tree on the street grid, height above the ground,
// the way it faces (degrees from grid east towards grid north), and a size factor.
export const GARDEN_SNOWMAN=3.4;
export const PIECES = [
  // parade balloons, tethered above Fifth Avenue: the sleigh comes down the avenue over their heads
  { name: 'xmas_gingerbread_balloon_hd', height: 27, floats: 1, glow: 0.55, at: [[100, 236, 30, 270, 1]] },
  { name: 'xmas_teddy_balloon_hd', height: 25, floats: 1, glow: 0.55, at: [[100, 430, 32, 270, 1]] },
  // guards either side of the tree, and at the gardens' gate on Fifth Avenue
  { name: 'xmas_nutcracker_hd', height: 9.5, glow: 0.5, front: 45, at: [[12, 15, 0, 12, 1], [12, -15, 0, -12, 1], [84, 6.5, 0, -22, 0.62], [84, -6.5, 0, 22, 0.62]] },
  // the heralds of the Channel Gardens, a row down each walk, trumpets towards the tree
  // (clear of the walks' lamps, which stand at 34 and 66 m on the north side)
  { name: 'xmas_herald_angel_hd', height: 3.4, glow: 0.75, at: [...[29.5, 38.5, 47, 55.5, 61.5, 70.5].map((e) => [e, 4.2, 0, 322, 1]), ...[30, 38.5, 47, 55.5, 64, 72.5].map((e) => [e, -4.2, 0, 38, 1])] },
  { name: 'xmas_candy_cane_arch_hd', length: 13, glow: 0.5, at: [[80, 0, 0, 0, 1]] },
  // (the large heap inside the plaza's ring of paths, the small one on the kerb of Fifth Avenue: neither on a footpath)
  { name: 'xmas_ornaments_hd', length: 9, glow: 0.45, gloss: 0.6, at: [[-15, -12.5, 0, 60, 1], [91.3, 18, 0, 0, 0.32]] },
  { name: 'xmas_market_stall_hd', length: 5.2, glow: 0.6, at: [-3, 4, 11, 18].map((e) => [e, 24, 0, 270, 1]) },
  { name: 'xmas_gingerbread_house_hd', height: 6.5, glow: 0.6, at: [[-19, 9, 0, 36, 1]] },
  { name: 'xmas_toy_train_hd', length: 13, glow: 0.5, gloss: 0.45, at: [[1, -17, 0, 0, 1]] },
  // (a model to look at, not a car to drive: on show in the plaza's south-east corner, clear of the road and
  // of the parked cars, lengthwise along the avenues; main.js keeps "E: get in" from pointing past it)
  { name: 'xmas_taxi_hd', length: 4.9, glow: 0.3, gloss: 0.6, showpiece: true, at: [[17, -25.5, 0, 0, 1]] },
  // the low buildings of the gardens, tied up as presents: a bow on each front that faces the plaza
  { name: 'xmas_gift_bow_hd', height: 11, glow: 0.5, gloss: 0.45, at: [[24.0, 19.5, 17, 180, 1], [24.0, -19.5, 17, 180, 1]] },
  // North Pole mailboxes on the Fifth Avenue pavement, either side of the gardens' gate, and a carved
  // "reindeer parking" sign south of them. Meshy "baked low-poly" models (15,770 and 7,464 triangles): the
  // crisp edges of the raised and the cut lettering come from their normal maps (see carMaterial).
  { name: 'xmas_mailbox_lp', height: 4.2, glow: 0.7, gloss: 0.35, snow: 0.15, at: [[89, 11, 0, 0, 1], [89, -11, 0, 0, 1]] },
  { name: 'xmas_sign_lp', height: 2.8, glow: 0.7, gloss: 0.2, snow: 0.15, at: [[89, -18, 0, 0, 1]] },
  // a cast-iron "sleigh stop" sign north of the gate, made the same way (11,480 triangles, raised lettering)
  { name: 'xmas_stop_lp', height: 3.2, glow: 0.7, gloss: 0.3, snow: 0.15, at: [[89, 23, 0, 0, 1]] },
  // Liberty in her Christmas hat, in the forecourt of the International Building, looking out over Fifth Avenue
  { name: 'xmas_liberty_hd', height: 19, glow: 0.8, at: [[80.5, 80, 0, 0, 1]] },
  // ---- Central Park, where the sleigh comes in: an ice palace on the Pond, bears on a floe beside it,
  // snowmen on the lawn by Fifth Avenue, and balloons riding over the trees either side of the way in
  { name: 'xmas_ice_castle_hd', height: 36, glow: 0.9, at: [[-72, 932, 0, 60, 1]] },
  { name: 'xmas_polar_bears_hd', height: 13, glow: 0.7, at: [[-116, 968, 0, 70, 1]] },
  { name: 'xmas_snowman_hd', height: 20, glow: 0.7, at: [[8, 905, 0, 110, 1], [-6, 889, 0, 80, 0.62], [20, 893, 0, 130, 0.45]] },
  { name: 'xmas_hot_air_balloon_hd', height: 34, floats: 1, glow: 0.8, at: [[-135, 1050, 120, 90, 1], [78, 1040, 150, 90, 0.85], [-190, 900, 95, 90, 0.9], [-30, 800, 70, 90, 0.7]] },
  // ---- Times Square: balloons over Broadway facing the way the sleigh comes, presents piled in Duffy
  // Square, and the ball on One Times Square
  { name: 'xmas_santa_balloon_hd', height: 30, floats: 1, glow: 0.6, at: [[-487, -320, 58, 90, 1]] },
  { name: 'xmas_penguin_balloon_hd', height: 26, floats: 1, glow: 0.6, at: [[-474, -470, 70, 90, 1]] },
  { name: 'xmas_gift_tower_hd', height: 26, glow: 0.6, gloss: 0.4, at: [[-503, -250, 0, 90, 1]] },
  { name: 'xmas_star_ball_hd', height: 24, glow: 1.0, gloss: 0.6, at: [[-456, -564, 91, 90, 1]] },
  // ---- the Empire State Building: a hat on its mast, and a wreath on each wide face
  { name: 'xmas_santa_hat_hd', height: 58, glow: 0.8, at: [[17, -1281, 389, 0, 1]] },
  { name: 'xmas_wreath_hd', height: 30, glow: 0.8, at: [[15, -1262, 285, 90, 1], [15, -1302, 285, 270, 1]] },
];
