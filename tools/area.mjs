// The play area. Change the bbox (and spawn point) to build a different city or district,
// then re-run:  npm run data
export const AREA = {
  name: 'Midtown Manhattan',
  // Roughly 23rd St to 72nd St, Hudson River to East River.
  bbox: { south: 40.738, west: -74.013, north: 40.775, east: -73.955 },
  // Where the player starts: above the Flatiron district, looking up the avenues
  // (yaw in degrees clockwise from north) with the Empire State Building dead ahead.
  spawn: { lat: 40.7425, lon: -73.9895, alt: 260, yaw: 28 },
};
