# Four street corners around the World Trade Center

The city export keeps a building outline even when separate OSM building parts describe the upper floors. Four large examples had a shop or an entire roof at the podium height. Their street edges now use the same metre coordinates for sight lines, collisions and rendering.

## Sources and interpretation

* Footprint, orientation and setbacks use simplified [OpenStreetMap](https://www.openstreetmap.org/copyright) polygons, © OpenStreetMap contributors, ODbL. Source way IDs are alongside the local floor plans in [trade-plans.js](../../src/island/trade-plans.js). Area IDs for ways are twice the source way ID. The street and the upper levels share the original shop host.
* [Church Street Station](https://www.thorntontomasetti.com/project/united-states-post-office-church-street-station) has a limestone base with an H-shaped tower above it. The game uses two courts, paneled spandrels, metal screens, bronze doors and a band of shields. The illustrative flags and lettering are original.
* [The Barclay–Vesey Building](https://s-media.nyc.gov/agencies/lpc/lp/1745.pdf) has a parallelogram site. The game uses a simplified sequence of terrace setbacks with brick piers carrying up to the crown.
* [Perelman Performing Arts Center](https://rex-ny.com/project/perelman-wtc/) has a stone veil above a dark public base. A procedural pattern mirrors the grain across neighbouring cuts. The game simulates night transmission in a shader.
* [4 World Trade Center](https://www.maki-and-associates.co.jp/projects/WTC?lang=en) changes plan above the lower floors. The model uses the [published 298 m height](https://wtc.com/work-place/4wtc/). Its panes sample the game's cloud field. Near the ground, a local street probe supplies tree and building reflections. Distant reflections approximate the city.

These are interpretations for the game. No photograph, outside model, signage texture or architectural drawing is in the package. The cafe on Greenwich and repair shop on Fulton are fictional. Only those two shop portals open. Material changes, lighting and fine trim have no independent collision.

## Verification

Run `node --test tools/island/trade.test.mjs` against the checked-in maps. The test constructs the four meshes, compares roof ray heights with collision floors, checks the height intervals above/below terraces and probes both shop openings. `node tools/island/icons-check.mjs` covers the original twelve landmarks separately.

For the browser pass start a ride near the [Greenwich Street photographer](https://huangserva.github.io/manhattan-free-roam/?start=ride&lang=en&neighbour=wtc). Ring with L, turn toward the stone wall across Fulton and toggle T. Try the two shops on foot. See [the shop check](shops-check.md) for automated door traversal, window contacts and the camera checks. The photographic print, parked vehicles and incidental passers-by can differ between runs.
