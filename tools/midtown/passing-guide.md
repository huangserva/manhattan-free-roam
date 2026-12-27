# Riding through moving street displays

Start a bike ride on Perry Street and pedal along the block. Five birds made of newsprint fly out of a red news box and drift ahead of the bicycle. At the next corner, three paper wheels set one another spinning. Look for a ferry turning back for a passenger at the Battery, miniature stage curtains in Times Square, and the lanterns in Chinatown. Use the bicycle bell nearby to bring a display to life again.

The guide can record 37 named discoveries in 36 neighbourhoods. There are twelve different families of mechanical displays. The separate everyday layer includes fountain jets, pennants, a barber pole and five other repeating surprises. These have no save IDs and never increase the guide count.

## Runtime

Use `streetStories({scene,city,player,rooms,found,onFind})` once when initialising the island. The caller owns the set of found IDs. In `onFind(entry)`, record the entry ID, notify the rider and save. Feed the game loop to `update(dt, hidden)` with seconds as the time unit. Call `ring()` only after a successful bell input. Remove streamed contacts and release WebGL buffers with `dispose()`.

The coordinates in `entries` are destinations on the street. The display itself stands to one side of the road and may move a little along the pavement to clear a railing, tree or parked car. Only a cyclist near street level with a clear line past the buildings can collect a discovery. Walking, driving and flying do not give credit. A rider who returns can replay the effect without duplicating it. Passing at ordinary speed on an unobstructed road brings the two Perry discoveries at about 6 and 14 seconds. They depend on location, so yielding to traffic changes the times.

Every display is an original set of indexed mesh parts with rigid joint transforms. The map loads coordinates first and allocates geometry and physical contacts only when nearby. One material draws an entire display. Hinges, string, paper and reflected highlights are visual details. Solid bases and mechanical housings use simple collision boxes. No external media, sound files, new textures or network requests are needed.

## Reproduction

From a game checkout with dependencies installed, run

```sh
node --test tools/midtown/passing.test.mjs
node tools/midtown/passing-survey.mjs
node tools/midtown/passing-distance.mjs
```

The second command prints a JSON map survey. Use `--write` only to regenerate `src/passing/sites.js` after changes to the map. The generator samples 86 routes between neighbourhoods at six-metre intervals. Its 22-metre search radius approximates how often a nearby display might be encountered. Distances are geometric estimates. Real visibility and activation depend on speed, traffic, obstacles and placement.

The third command runs the same stream and trigger logic as the game, advancing a synthetic rider in three-metre steps. It includes the building grid, trees and the map's seeded parked cars. Its JSON output lists activations, the longest gap per route and the number of simultaneous displays. The sample follows the navigation centreline at street level. It does not draw the city or simulate active traffic, traffic lights, nearby pedestrians, streaming façades or evasive steering.

For browser checks, start `node tools/midtown/passing-server.mjs`. With Python Playwright and Chrome installed, in another terminal run

```sh
python3 tools/midtown/passing-live.py --dir /tmp/riding-tests --mode full
python3 tools/midtown/passing-live.py --dir /tmp/riding-tests --mode gallery
python3 tools/midtown/passing-live.py --dir /tmp/riding-tests --mode approaches
```

The full test mounts the bike on Perry Street and holds W for fifteen seconds, then individually checks the 37 locations. If a random car blocks the route, consult `ride.json` for actual distances. The gallery isolates the meshes under day and night lighting. The approaches test checks the guide's starting locations. The three runs have distinct purposes. None claims a continuous full-island player traversal.

Street positions derive from the game's OpenStreetMap data. Map data © OpenStreetMap contributors, ODbL. The named pieces and their stories are fictional.
