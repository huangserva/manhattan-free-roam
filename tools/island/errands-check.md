# Test two-shop errands

The browser check opens an isolated profile, picks a real commission on the
map, enters both stores on foot, plays the two counter games and checks the
progress displayed by the map. Input goes through Chrome. The page probe
only reads the game and the interface. A local Node process plans puzzle
moves from each real order. Nothing writes to an existing player's profile.

From the project root, use the project's Node version, Chrome with WebGL 2,
and Python with Playwright. To use Playwright Chromium, install it and add
`--channel chromium`. Keep both `errands-check` files together and include
`tools/midtown/trades-route.mjs`.

```sh
npm ci
python3 -m pip install playwright
npm run build
npm run preview
```

In another shell, set `GAME_URL` to the URL printed by the preview server.
The same tests accept a full public URL serving the same game bundle and
puzzle rules. For each new build use a fresh output directory.

```sh
node tools/island/errands-routes.mjs
python3 tools/island/errands-check.py --url "$GAME_URL" --jobs village 07-09 village --brisk --retry --replay --resume --reload --cancel --strict-ui --strict-guide --strict-awards --out renders/errands-repeat
python3 tools/island/errands-check.py --url "$GAME_URL" --jobs times --touch --size 844x390 --trace-taps --retry --replay --strict-ui --strict-guide --strict-awards --screens --out renders/errands-landscape
python3 tools/island/errands-check.py --url "$GAME_URL" --jobs wall wtc --touch --size 390x844 --trace-taps --reload --screens --out renders/errands-portrait
python3 tools/island/errands-check.py --url "$GAME_URL" --jobs mile --travel edge --screens --reload --out renders/errands-ride
python3 tools/island/errands-check.py --url "$GAME_URL" --jobs mile --approach --strict-guide --screens --out renders/errands-madison
```

## Coverage

- `--jobs 01-36` selects all commissions in district order. The runner also
  accepts names and mixed ranges. Every run checks the configuration and
  independent first-round and replay solutions for all 72 counters.
- In the default map mode, the player chooses *Start at door*, walks to
  the first counter and solves the puzzle. On leaving, the check verifies
  the current errand, second target and navigation polyline. The player
  selects *Go to door* to reach shop two, then walks and plays again.
- `--travel edge` uses the bicycle, brakes, dismounts and walks past
  obstacles on Madison Avenue. It skips the second map trip. Real moving
  traffic and pedestrians can block a particular run. The travel log and
  `bikeMetres` report the observed path. `--travel flight` covers the
  same continuous trip by in-game flight instead.
- `--approach` is a separate last-metre regression. After using the map
  to go to the second door, the player walks back along that pavement,
  asks for directions at about 12 m and 6 m, rides into the arrival radius
  and dismounts. The job must remain pending until the second puzzle is won.
- `--retry` leaves an unfinished counter before trying again. `--replay`
  wins a second round at each counter of the first errand. `--resume`
  reloads between those stores. `--reload` checks a final reload.
  `--switch`, `--cancel` and `--detour` exercise switching jobs, dropping
  one, and changing districts by bike between shops.
- `--touch` emulates a touchscreen in Chrome, with swipes on the joystick
  and real taps. `--trace-taps` adds passive event logs for unintended taps.
  This does not measure performance on a physical phone.
- The Node routing check builds the graph from the source map, then tests
  36 walking routes, 36 cycling routes and two replans per route. It also
  checks the last metres at two recorded positions by the Madison Avenue
  camera shop. It cannot establish physical rideability among pedestrians.

A successful browser run ends with `passed` and `closed` in `results.json`.
Look at `records` for the active shop, task, route, compass, stamp,
completion message and object IDs at every stop. `errors` holds page and
graphics errors. `layout` records clipped map controls. The `--strict-ui`
flag fails the run on those clips. `--screens` adds selected images and
failed steps always try to save a screenshot. Keep captures outside version
control. Each invocation starts a separate profile, so combine different
runs by unique job IDs when counting coverage.
