# Check the island storefronts

Run from the game root. The runner drives the walking player in an isolated
browser, using the same room loader, sliding doors, furniture, street
collisions and camera logic as the game. It reads the current storefront
list from the loaded build. No separate address export is required.

## Setup

Keep `tools/island/shops-check.py` and `tools/island/shops-check.js` together.
Use the game's Node version and a Python 3.10+ environment with Playwright.
Chrome with WebGL 2 is the default. To use Playwright Chromium, run
`python3 -m playwright install chromium` and add `--channel chromium`
to both checks. Run the game with the normal island data and web assets.

```sh
npm ci
node --test tools/midtown/venues.test.mjs
npm run build
npm run preview
```

Keep the preview server running. In a second shell at the game root, set
`GAME_URL` to the full local URL printed by Vite, including the project
path if applicable. Use a fresh pair of output directories for a new build.

```sh
python3 -m pip install playwright
python3 tools/island/shops-check.py --url "$GAME_URL" --out renders/entries-center --tiles 10 --scan
python3 tools/island/shops-check.py --url "$GAME_URL" --out renders/entries-paired --paired --offset 0.55 --third
```

The first pass starts 2.72 m outside each address facing the door, runs
ten local detail streaming updates and walks the centre line to the
counter. It checks the open door, the room identity, the counter and the
return to the pavement. While the player stands at the desk, it also
queries 17 cross sections at three points each from 2.7 m outside to
3.7 m inside, checking contacts, building collisions and cars.

The second pass uses third person and approaches from 55 cm on either
side of the centre line. It unloads and reloads the room before the
mirrored approach. Both approaches must reach the same desk, switch
to first person inside and restore third person on exit. A further two
walks aim directly at the display windows, 2.06 m either side of the
door. The player's centre must stop at least 30.5 cm outside the wall.

## Read the results

Each directory contains the ordered addresses and build URL in
`sites.json`, one result per index in `steps.jsonl`, any failed walks
with diagnostics in `failures.json` and totals in `summary.json`.
For an island with N stores, check both sets of totals.

| Field | Centre | Paired |
| --- | ---: | ---: |
| available, n, reached | N | N |
| failed | 0 | 0 |
| probes | 51 × N | — |
| oppositeReached | — | N |
| windowsBlocked | — | 2 × N |

A failed check exits with code 1. Browser errors also fail the run.
For a local reproduction add `--indexes 4 13` with the failing indices
from the same build and a fresh `--out`. Indices start at zero and
depend on the current address list. Optional `--views books bikes`
records the first address of each specified category for visual inspection.
Reports and any captures stay under the selected output directory.

The runner closes and reopens the browser in batches. Repeat the same
command after an interruption to resume from recorded rows. A recorded
failure is also a completed row. Use fresh output after a fix. For a
shared POSIX machine, `--lock` accepts the path of a common lock file.
`--seconds` adjusts the approximate budget per browser session and
`--once` stops after one session with code 2 if further rows remain.

## Limits

Each approach starts with a teleport to the pavement. The player holds W
then S through the game's key state with fixed 20 Hz updates. Background
traffic and people are frozen between walks. Most steps skip rendering.
These checks cover the new island stores only. They do not measure frame
rate, route finding from another district, keyboard or touch event
delivery, challenge completion, moving traffic or the legacy quest shops.
