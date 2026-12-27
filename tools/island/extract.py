"""Read a BBBike NYC OSM extract. No APIs, keys or other map sources.
    python extract.py NewYork.osm.pbf work
Uses the coordinate frame of public/city.json. Temporary GIS data stays outside
the published package. © OpenStreetMap contributors, Open Database License.
"""
import sys, json, time, pathlib, osmium as osm, shapely as shp
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import polygonize
from shapely.strtree import STRtree
from shapely import wkb
from shapely.affinity import affine_transform
from collections import defaultdict
start=time.monotonic()
fname=sys.argv[1]
dest=pathlib.Path(sys.argv[2])
dest.mkdir(parents=True,exist_ok=True)
BASE=pathlib.Path(__file__).resolve().parents[2]
meta=json.loads((BASE/'public/city.json').read_text())['meta']
mx,mz=meta['mx'],meta['mz']
def pos(x,y):return (round((x-meta['lon0'])*mx,2),round((meta['lat0']-y)*mz,2))
def note(*args):print(int(time.monotonic()-start),*args,flush=True)
def save(name,data):
 (dest/name).write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
def waypts(way):
 return [pos(n.lon,n.lat) for n in way.nodes if n.location.valid()]
def passWays():
 return osm.FileProcessor(fname).with_locations('flex_mem').with_filter(osm.filter.EntityFilter(osm.osm.WAY))
# Manhattan Island is the physical shoreline, distinct from borough boundaries over water.
outer=set()
for rel in osm.FileProcessor(fname,osm.osm.RELATION).with_filter(osm.filter.IdFilter([3954665])):
 outer={m.ref for m in rel.members if m.type=='w' and m.role=='outer'}
assert outer
note('island segments',len(outer))
coasts=[];lines=[]
for way in passWays().with_filter(osm.filter.TagFilter(('natural','coastline'))):
 pts=waypts(way)
 if len(pts)<2:continue
 coasts.append(pts)
 if way.id in outer: lines.append(pts)
if len(lines)!=len(outer):
 lines=[waypts(w) for w in passWays().with_filter(osm.filter.IdFilter(list(outer)))]
loops=list(polygonize(lines));assert loops, len(lines)
shore=max(loops,key=lambda s:s.area)
if not shore.is_valid: shore=shore.buffer(0)
note('Manhattan m²',round(shore.area),shore.bounds,'closed rings',len(loops),'coast ways',len(coasts))
assert 50e6<shore.area<70e6
save('shore.json',list(shore.exterior.coords))
save('coasts.json',coasts)
# Use spatial filtering before crossing the Python boundary for every node.
pad=shore.buffer(65)
buffer=shore.buffer(1700)
shp.prepare(pad);shp.prepare(buffer)
fac= osm.geom.WKBFactory()
def xy_ring(ring):
 return [pos(x,y) for x,y in ring.coords]
def polys(a):
 try:
  g=wkb.loads(fac.create_multipolygon(a),hex=True)
  return [[xy_ring(pol.exterior),*[xy_ring(r) for r in pol.interiors]] for pol in g.geoms]
 except (RuntimeError,ValueError):return []
def within(pts):return any(shp.contains_xy(pad,*p) for p in (pts[0],pts[-1],pts[len(pts)//2]))
def wanted(ts,keys):return {k:ts[k] for k in keys if k in ts}
def ok(loc):
 return loc.valid() and -74.065<loc.lon<-73.886 and 40.675<loc.lat<40.903
streetkeys='highway footway access bicycle layer lanes bridge junction tunnel oneway name width level indoor location area cycleway cycleway:left cycleway:right cycleway:both cycleway:lanes sidewalk service'.split()
areakeys='building office tourism amenity shop building:material building:levels building:colour min_height height name name:zh leisure landuse natural man_made highway area building:min_level water location layer level'.split()
addresses='shop amenity tourism name'.split()
output=defaultdict(list)
note('extracting')
# Tag filters are applied after pyosmium has assembled areas.
fp=osm.FileProcessor(fname).with_locations('flex_mem').with_areas().with_filter(osm.filter.KeyFilter('building','leisure','landuse','highway','natural','man_made','shop','amenity','tourism','cycleway','water'))
for e in fp:
 if e.is_area():
  if e.tags.get('building') and e.tags.get('building')!='no': k='buildings'
  elif 'natural' in e.tags or 'landuse' in e.tags or 'leisure' in e.tags or e.tags.get('man_made')=='pier' or e.tags.get('area')=='yes' and 'highway' in e.tags:k='terrain'
  else:continue
  first=next(iter(e.outer_rings()),None)
  if not first or not ok(first[0].location):continue
  x,z=pos(first[0].lon,first[0].lat)
  if k=='buildings' and not shp.contains_xy(pad,x,z):
   if not shp.contains_xy(buffer,x,z):continue
   k='banks'
  if k=='terrain' and not shp.contains_xy(buffer,x,z) and e.tags.get('natural')!='water': continue
  for ri,g in enumerate(polys(e)):
   if len(g[0])>=4:
    output[k].append((e.id,wanted(e.tags,areakeys),g))
 elif e.is_way() and 'highway' in e.tags:
  if len(e.nodes)<2 or not ok(e.nodes[0].location):continue
  pts=waypts(e)
  if len(pts)>=2 and (within(pts) or ('bridge' in e.tags and shp.contains_xy(buffer,*pts[0]))):
   output['streets'].append((e.id,wanted(e.tags,streetkeys),pts))
 elif e.is_node() and ok(e.location):
  xy=pos(e.location.lon,e.location.lat)
  if not shp.contains_xy(pad,*xy):continue
  if e.tags.get('natural')=='tree':output['trees'].append(xy)
  if 'shop' in e.tags or 'amenity' in e.tags or 'tourism' in e.tags:
   output['shops'].append((e.id,wanted(e.tags,addresses),xy))
for k,v in output.items():
 save(k+'.json',v)
 note(k,len(v))
note('done',fp.header.get('osmosis_replication_timestamp'))
