"""Collect named, publicly mapped places of interest into a small geographic index.
This contains real place names, never copies of the artwork or the production.
Run after extract.py. All data subject to ODbL, OpenStreetMap contributors.
"""
import json, sys, osmium as osm, shapely as shp
from pathlib import Path
from collections import Counter
from shapely.geometry import Polygon, LineString
from shapely import wkb
from shapely.affinity import affine_transform

p=Path(sys.argv[2])
meta=json.loads(Path('public/city.json').read_text())["meta"]
mx,mz=meta["mx"],meta["mz"]
shore=Polygon(json.loads((p/'shore.json').read_text()))
shp.prepare(shore)
def project(x,y):
 return ((x-meta['lon0'])*mx,(meta['lat0']-y)*mz)
def inside(n):
 return n.valid() and -74.0254<n.lon<-73.897 and 40.692<n.lat<40.885 and shp.contains_xy(shore,*project(n.lon,n.lat))
fac=osm.geom.WKBFactory()
categories={
 'tourism':dict(artwork='art',museum='museum',gallery='gallery',viewpoint='view',attraction='sight',aquarium='museum',zoo='park'),
 'leisure':dict(park='park',garden='garden',stadium='sport',nature_reserve='park',ice_rink='sport',sports_centre='sport',marina='quay',pitch='sport',playground='yard'),
 'historic':dict(memorial='memory',monument='monument',fort='monument',ship='quay',ruins='monument',building='history',tomb='monument',yes='history',archaeological_site='history',aircraft='history'),
 'amenity':dict(arts_centre='arts',theatre='stage',music_venue='music',cinema='cinema',community_centre='arts',library='library',college='campus',university='campus',fountain='fountain',ferry_terminal='quay',marketplace='market',planetarium='museum',townhall='history'),
 'man_made':dict(pier='quay',tower='tower',lighthouse='tower',bridge='bridge',obelisk='monument'),
 'place':dict(square='square'),
 'building':dict(theatre='stage',museum='museum',train_station='station',stadium='sport',university='campus',library='library',bridge='bridge')
}
a={}
filter1=osm.filter.TagFilter(*[(k,v) for k,vs in categories.items() for v in vs])
data=osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_areas().with_filter(filter1)
for e in data:
 if not (e.is_area() or e.is_node()):continue
 ts=e.tags; name=(ts.get('name:en') or ts.get('name') or '').strip()
 if not (3<len(name)<74) or ts.get('access') in ('private','no') or ts.get('indoor')=='yes' or ts.get('level') not in (None,'0') or 'disused' in ts:continue
 kind=next((vs.get(ts.get(k)) for k,vs in categories.items() if ts.get(k) in vs),None)
 if not kind:continue
 if e.is_area():
  r=next(e.outer_rings(),None)
  if r is None or not inside(r[0].location):continue
  try:
   raw=wkb.loads(fac.create_multipolygon(e),hex=True)
   poly=affine_transform(raw,[mx,0,0,-mz,-meta['lon0']*mx,meta['lat0']*mz])
   pt=poly.representative_point()
   x,z=pt.x,pt.y
   size=round(poly.area)
  except Exception:continue
  uid=('w' if e.from_way() else 'r')+str(e.orig_id())
 else:
  if not inside(e.location):continue
  x,z=project(e.location.lon,e.location.lat)
  size=0
  uid='n'+str(e.id)
 a[uid]=[kind,name,ts.get('name:zh') or '',round(x,2),round(z,2),size,
  ts.get('start_date') or '',ts.get('artist_name') or '',ts.get('artwork_type') or '',ts.get('architect') or '',ts.get('wikidata') or '']
(p/'prints.json').write_text(json.dumps(a,ensure_ascii=False,separators=(',',':')))
print(len(a),Counter(r[0] for r in a.values()))
