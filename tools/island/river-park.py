"""Brooklyn waterfront seen from the East River. Project mapped trees,
footways, athletic fields and pier decks from the same BBBike extract.
© OpenStreetMap contributors, ODbL 1.0. Run after compile.py.
"""
from pathlib import Path
import json
import sys

import numpy as np
import osmium as osm
import shapely as sh

root = Path(__file__).resolve().parents[2]
meta = json.loads((root/'public/city.json').read_bytes())['meta']
data = json.loads((root/'public/island/island.json').read_bytes())
banks = json.loads((root/'public/island/banks.json').read_bytes())
area = sh.box(-1670, 5150, 130, 6870)
def polygon(a):
    return sh.Polygon(np.reshape(a['p'], (-1, 2)),
                      [np.reshape(p, (-1, 2)) for p in a.get('o', [])]).buffer(0)
sea = sh.unary_union([polygon(a) for a in data['areas'] if a.get('coast')]).intersection(area.buffer(360))
shore = area.difference(sh.Polygon(np.reshape(data['shore'], (-1, 2))).buffer(130))
band = shore.intersection(sea.buffer(208)).difference(sea.buffer(1))
street = [sh.LineString(np.reshape(r['p'],(-1,2))).buffer(r['w']*.5+2)
          for r in data['roads'] if area.intersects(sh.Point(*r['p'][:2]))]
street += [polygon(b).buffer(1.4) for b in banks if area.intersects(sh.Point(*b['p'][:2]))]
good = band.difference(sh.unary_union(street))
sh.prepare(good)
sh.prepare(area)
mapped = []
edges,paths,lawns,courts=[],[],[],[]
def xy(n):
    return ((n.lon-meta['lon0'])*meta['mx'],(meta['lat0']-n.lat)*meta['mz'])

stream=(osm.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_areas()
        .with_filter(osm.filter.KeyFilter('natural','leisure','landuse','man_made','highway')))
for item in stream:
    tags=item.tags
    if item.is_node():
        if tags.get('natural')=='tree':
            x,z=xy(item)
            if sh.contains_xy(good,x,z):
                mapped.extend([round(x,1),round(z,1),round(.74+(item.id%37)*.011,2)])
        continue
    if item.is_area():
        points=next(iter(item.outer_rings()),None)
    elif item.is_way() and tags.get('highway') in ('path','footway','pedestrian','cycleway'):
        if tags.get('tunnel') or tags.get('bridge') or tags.get('indoor'):continue
        points=item.nodes
    else:continue
    if not points or not points[0].location.valid() or not sh.contains_xy(area,*xy(points[0])): continue
    coords=[xy(n) for n in points if n.location.valid()]
    if item.is_way():
        if len(coords)>1:
            line=sh.LineString(coords).simplify(.46)
            if line.intersects(band):
                paths.append(line.buffer(1.53 if tags.get('highway')=='cycleway' else 1.17,quad_segs=1))
    elif len(coords)>=4:
        patch=sh.Polygon(coords).buffer(0)
        if tags.get('man_made')=='pier':edges.append(patch.intersection(shore))
        elif tags.get('leisure')=='pitch':courts.append(patch)
        elif tags.get('landuse')=='grass' or tags.get('leisure')=='garden':lawns.append(patch)

def rim(r):return [round(v,1) for pt in list(r.coords)[:-1] for v in pt]
features=[]
deck=sh.unary_union(edges)
for style,patches in [('pier',edges),('garden',lawns),('pitch',courts),('walk',paths)]:
    ground=sh.unary_union(patches)
    if style!='pier':ground=ground.intersection(band.union(deck))
    for poly in sh.get_parts(sh.set_precision(ground.simplify(.61),.1)):
        if not isinstance(poly,sh.Polygon) or poly.area<16: continue
        item=dict(k=style,p=rim(poly.exterior))
        holes=[rim(r) for r in poly.interiors if sh.Polygon(r).area>5]
        if holes:item['o']=holes
        features.append(item)
result = root/'src/island/horizon/river-park.js'
result.write_text('// tools/island/river-park.py • © OpenStreetMap contributors, ODbL 1.0\n'
                  'export const grove='+json.dumps(mapped,separators=(',',':'))+';\n'
                  'export const promenade=[\n'+',\n'.join('  '+json.dumps(g,separators=(',',':')) for g in features)+'\n];\n')
print(len(mapped)//3, 'trees',len(features),'plots',result.stat().st_size,'bytes')
