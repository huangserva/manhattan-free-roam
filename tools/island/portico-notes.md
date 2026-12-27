# 26 Wall Street and the windows at street level

## Federal Hall

The previous Pine Street block started 12 m above the pavement. Its map record described the upper piece. The game now replaces that piece with a single building that starts at the sidewalk on both streets.

- The plan and orientation come from [OpenStreetMap](https://www.openstreetmap.org/way/109337830) and adjoining building parts, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The original order of building records still determines each shop's address and display seed.
- The two approaches follow the [National Park Service site description](https://www.nps.gov/feha/learn/management/upload/GMP-Manhattan-Sites-Reduced.pdf#page=98) and the [Pine Street entrance](https://www.nps.gov/feha/planyourvisit/basicinfo.htm). Wall Street gets 18 risers. Pine Street gets three. Both meet a flat game pavement. The masonry proportions, 154 mm risers, tread depths, capitals, 20 flutes per column, lights, signage and 19.3 m ridge are model choices.
- Each portico has eight columns. A walker can climb the stairs, cross the landing, pass behind the columns and descend. The doors are solid. The rotunda, sculpture and an indoor visit are outside this model.
- The mesh, collision and lettering are generated locally in `src/island/federal-hall.js`. No third-party landmark mesh or new image download is needed.

## Shopfronts

The street layer gives some tall buildings a stone arcade, a bronze-grille lobby or a mullioned picture window. Each module checks its street clearance, neighbouring footprints, party walls and playable doors. Brick homes, named sites, reserved storefronts and the four Trade Center models keep their own treatments.

A single tile draw includes the frames, bases and lights. A ray from the riding camera intersects the room sides, floor, ceiling and a far wall. A closer plane carries one of four foreground arrangements, with an empty fifth option. The lamp hangs at a separate depth. The 16 original illustrations in `hall-prints.js` share the existing display sheet. These shallow interiors are scenery. The island shop list remains the guide to the doors that open.

## Reproduce

Run these from the repository root after installing dependencies.

```sh
node --test tools/island/arcades.test.mjs
node tools/island/icons-check.mjs
node tools/island/shared-fronts-check.mjs
npm test
```

The first check covers 324 bays including the narrowest frontage, packed dimensions, normal length, the 138 mm envelope, adjacent repeat patterns and the sign atlas with both sets of landmarks. The second exercises three aisles on both approaches at 20, 24, 30 and 60 Hz, walking and running, in addition to the street and sightline checks. The path samples on the Wall Street stairs follow the expected tread height. The roadway is still tested at ground level.

For the door sweep, build and preview on port 5317, install Playwright for Python and use a local Chrome.

```sh
python3 tools/island/shops-check.py --url http://127.0.0.1:5317/ --hz 24 --tiles 4 --scan --batch 42 --out renders/porches
python3 tools/island/routes-check.py --url http://127.0.0.1:5317/
```

The shop sweep starts near each mapped entrance. The route test runs without moving traffic. Neither measures frame rate on a phone or replaces a human ride on every block.
