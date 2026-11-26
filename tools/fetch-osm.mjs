// Downloads raw OpenStreetMap data for the play area from the Overpass API.
// Usage: node tools/fetch-osm.mjs
// Output: data/raw/{buildings,roads,nature}.json  (© OpenStreetMap contributors, ODbL)

import { mkdir, writeFile, stat } from 'node:fs/promises';
import { AREA } from './area.mjs';

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const { south, west, north, east } = AREA.bbox;
const B = `(${south},${west},${north},${east})`;

const QUERIES = {
  buildings: `
    [out:json][timeout:240][maxsize:1073741824];
    (
      way["building"]${B};
      relation["building"]${B};
      way["building:part"]${B};
      relation["building:part"]${B};
    );
    out geom;`,
  roads: `
    [out:json][timeout:240];
    way["highway"]${B};
    out geom;`,
  nature: `
    [out:json][timeout:240][maxsize:1073741824];
    (
      way["leisure"~"^(park|garden|pitch|playground|dog_park)$"]${B};
      relation["leisure"~"^(park|garden)$"]${B};
      way["landuse"~"^(grass|forest|meadow|recreation_ground|village_green)$"]${B};
      way["natural"~"^(water|wood|scrub|coastline)$"]${B};
      relation["natural"="water"]${B};
      way["man_made"="pier"]${B};
      node["natural"="tree"]${B};
    );
    out geom;`,
};

async function run(name, query) {
  const out = `data/raw/${name}.json`;
  if (!process.argv.includes('--force')) {
    try {
      const s = await stat(out);
      if (s.size > 1000) {
        console.log(`${name}: already downloaded (${(s.size / 1e6).toFixed(1)} MB), skipping`);
        return;
      }
    } catch {}
  }
  let lastErr;
  for (let attempt = 0; attempt < ENDPOINTS.length * 2; attempt++) {
    const url = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      console.log(`${name}: requesting ${new URL(url).host} …`);
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'osm-city-prototype/0.1',
        },
        body: 'data=' + encodeURIComponent(query),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const json = JSON.parse(text);
      if (!Array.isArray(json.elements)) throw new Error('no elements in response');
      if (json.remark) console.log(`${name}: server remark: ${json.remark}`);
      await writeFile(out, text);
      console.log(`${name}: ${json.elements.length} elements, ${(text.length / 1e6).toFixed(1)} MB`);
      return;
    } catch (e) {
      lastErr = e;
      console.log(`${name}: failed (${e.message}), retrying`);
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
  throw new Error(`${name}: all endpoints failed: ${lastErr?.message}`);
}

await mkdir('data/raw', { recursive: true });
for (const [name, q] of Object.entries(QUERIES)) await run(name, q);
