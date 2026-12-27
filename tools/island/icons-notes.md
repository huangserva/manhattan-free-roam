# The Battery to Fort Tryon Park

All twelve structures use local geometry generated in the browser. They are game interpretations of real exteriors. The reference pages below supplied architectural context. This module ships no photographs, extracted meshes, third-party fonts or remote textures. Entrances, paving, typography and reliefs are stylised. The Apollo playbill is fictional.

## Locations and references

The centres and bearings in `icons-sites.js` come from the island's local [OpenStreetMap](https://www.openstreetmap.org/copyright) extract, © OpenStreetMap contributors (ODbL). The numeric key is the OSM area identifier, twice the way ID or twice the relation ID plus one. The original Midtown catalogue has no overlap with these keys. Twelve sites replace thirteen generic prisms, including the separately mapped Fuentidueña Chapel (area 571801342) at The Met Cloisters.

| Game site | Reference | Feature |
| --- | --- | --- |
| clinton | [National Park Service](https://www.nps.gov/cacl/learn/historyculture/southwest-battery-castle-clinton-1807-1823.htm) | Curved fort wall and open transverse path |
| exchange | [NYC Landmarks Preservation Commission](https://s-media.nyc.gov/agencies/lpc/lp/1529.pdf) | Broad Street colonnade, glass trading hall and stepped annex |
| oculus | [Santiago Calatrava](https://calatrava.com/projects/world-trade-center-transportation-hub-new-york.html?image=8&view_mode=overview) | Twin ranks of cantilevered ribs and central skylight |
| oneWorld | [Skidmore, Owings & Merrill](https://www.som.com/projects/one-world-trade-center/) | Eight triangular glass facets, observation roof and illuminated spire |
| arch | [NYC Parks](https://nycgovparks.org/parks/washington-square-park/monuments/1657) | Walkable barrel vault with relief panels |
| jefferson | [NYC Community Board 2](https://www.nyc.gov/html/mancb2/downloads/pdf/newsflash/LNCA10JMB_Jefferson%20Market%20Library_2019_03_05_CB%20Presentation%20Final.pdf) | Red masonry clock tower and copper detailing |
| spiral | [Guggenheim](https://www.guggenheim.org/articles/checklist/shine-on-the-history-and-vision-behind-the-guggenheims-iconic-skylight) | Continuous tapering spiral, clerestory strip and radial skylight |
| low | [Columbia University](https://eventmanagement.columbia.edu/content/low-library) | Ionic portico, terraced steps and ribbed dome |
| apollo | [Apollo Theater](https://www.apollotheater.org/posts/the-apollo-theater-marks-a-new-chapter-with-the-relighting-of-its-iconic-marquee) | Blade sign, lighted marquee and auditorium behind the lobby |
| grant | [National Park Service](https://www.nps.gov/places/the-rotunda-of-grant-s-tomb.htm) | Granite podium, upper colonnade and tiered cap |
| beacon | [NYC Parks](https://nycgovparks.org/parks/fort-washington-park/highlights/11044) | Tapered red shell, lantern gallery and rotating highlight |
| cloisters | [The Met](https://www.metmuseum.org/press-releases/the-met-cloisters-2016-general-information) | Bell tower and barrel-tile galleries around four open courts |

## Verification

Run `node tools/island/icons-check.mjs` after generating `public/island/island.json`. The script uses the game's real Player, Colliders and SolidField, the island roads and both building lists. It covers standing still, first-person movement, swept camera contact, boosted flight with a 50 ms timestep, and landing. It compares roof support with downward triangle hits and tests the traversable passages. The route scan samples road and footway centrelines at intervals of at most 0.5 m. It checks clearance using a 0.97 m traffic radius and 0.34 m pedestrian radius. It does not guarantee every curb or vehicle configuration.

Start the development server and open `/tools/island/icons-preview.html`. Select a landmark, time of day and viewpoint. This lightweight review scene reuses the game's city generator, tree atlas, shadows, materials, sky and post-processing. It crops nearby OSM polygons and omits traffic, gameplay UI, procedural street fittings and shop interiors. The locations are tested in game coordinates. Scripted views do not certify a full campaign, handheld performance or UE5.

Shell, near-detail and lettering share the same transform, at most three draw calls for a nearby landmark. Static contacts remain active when decoration is hidden. Boxes, cylindrical posts and stepped cross-sections approximate curves. Thin finials, window trim and individual rods are cosmetic. The glass does not represent enterable interiors. The model provides passable outdoor courtyards, gates and stairways at Columbia University and Grant’s Tomb. The game registers shops separately.
