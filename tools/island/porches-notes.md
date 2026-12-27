# Row houses on Manhattan side streets

The shape and orientation of every facade follow the project's [OpenStreetMap](https://www.openstreetmap.org/copyright) building and road data, © OpenStreetMap contributors, ODbL. The [NYC Landmarks Preservation Commission rowhouse manual](https://www.nyc.gov/assets/lpc/downloads/pdf/lp_rhmanual.pdf) and [8 Perry Street presentation](https://www.nyc.gov/assets/lpc/downloads/pdf/presentation-materials/20161025/8_Perry_Street.pdf) informed the architectural vocabulary. All 3D pieces, finishes, door panels, house numbers, wreaths and flowers in this module are original code. No photographs, meshes, font files or network resources were added.

## What the player sees

Perry Street is one of the streets where `building=yes` is common. Residential labels in the island extract are marked `home=1`. Untyped low buildings are marked `home=2`. In the second case the game infers a decorative row house only on selected minor streets with a close, street-parallel facade. Building height, area, type and frontage further constrain both groups. The inferred uses and decorative house numbers are fictional. These houses do not add playable interiors. The dedicated game shops retain their existing doors, signboards, approaches and rooms. Original Midtown buildings and civic landmarks are excluded.

Nearby facades receive sandstone or brick courses, a raised entrance with individual treads, painted doors, brass fittings, a translucent-looking transom, an enamel number plaque and lantern. Stoop depth depends on available pavement. Railings enclose the areaway. Paired window sashes sit in stone surrounds with variable curtains, parallax interiors and occasional planters. The upper floors, fire escapes, roof and outer footprint still belong to the host building. Generic shop awnings and distant retail signs are suppressed on these homes.

The city's existing 58 m tile builder batches the geometry. Details fade between 48 and 67 metres. The per-house seed is deterministic for the loaded map. One shared 512 × 256 canvas supplies the fine decorations. The doors have no interactive trigger. Lightweight collision boxes track plinths, treads, handrails, areaways and flower boxes. Railings use a continuous barrier and an enclosed areaway reserves its complete footprint. Small ornaments, the individual metal bars and lamp glass have no separate physics.

## Verification

Run `node tools/island/porches-check.mjs` from the repository root. It uses the actual island and shop data to enumerate potential frontages and sample their projected front edges against the nearest drivable road and shop entrance reservations. It also tests visibility-independent contact registration and removal, then uses the game's shoulder distances along mapped Perry Street footpaths. Enter `window.__game.island.perry()` in a local development build to check the cycling view. A night check uses `window.__game.setNight(1)`.

The map test omits parked cars, crowds, trees and other dynamic contacts. It measures potential decoration sites, not the number of homes instantiated at once. Dynamic obstacles can suppress a stair or planter. The sidewalk check measures available lateral clearance at sample points with the same forward probes as the pedestrian solver. It does not prove continuous traversal by every simulated pedestrian or every vehicle.
