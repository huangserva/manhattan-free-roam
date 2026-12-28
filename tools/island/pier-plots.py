"""Terrain not clipped to the main island. After extract.py, run with its working directory.
© OpenStreetMap contributors, ODbL 1.0, same BBBike NewYork extract as the main island.
"""
import json
from pathlib import Path
import sys
import shapely as sh
from shapely.geometry import Polygon

root=Path(__file__).resolve().parents[2]
work=Path(sys.argv[1])
def pairs(p): return list(zip(p[::2],p[1::2]))
def shape(a):return Polygon(pairs(a['p']),[pairs(o) for o in a.get('o',[])]).buffer(0)
def rim(r):return [round(v,1) for pt in list(r.coords)[:-1] for v in pt]

piers=[]
for name in ['city','island/island']:
    base=json.loads((root/'public'/(name+'.json')).read_bytes())
    piers.extend(shape(a) for a in base['areas'] if a['k']=='pier')
land=sh.unary_union(piers).buffer(-.65)
sh.prepare(land)
parts=[]
for osm,t,p in json.loads((work/'terrain.json').read_bytes()):
    kind=t.get('leisure',t.get('landuse',t.get('natural')))
    if kind not in ('park','pitch','grass','garden','flowerbed','miniature_golf','playground','recreation_ground','meadow'): continue
    # These two belong to the elevated deck, not the field in the courtyard.
    if osm in (1152333018,): continue
    obj=Polygon(p[0],p[1:]).buffer(0)
    if not sh.intersects(land,obj): continue
    for g in sh.get_parts(land.intersection(obj).simplify(.58)):
        if g.area<54 or g.geom_type!='Polygon':continue
        a={'k':kind,'p':rim(g.exterior)}
        if len(g.interiors):a['o']=[rim(h) for h in g.interiors]
        parts.append((g.area,a))
out=[a for _,a in sorted(parts,key=lambda pair:-pair[0])]
print(len(out),'landscaped plots on existing piers')
file=root/'src/island/horizon/plots.js'
file.write_text('// tools/island/pier-plots.py • © OpenStreetMap contributors, ODbL 1.0\nexport const plots=[\n'+
    ',\n'.join('  '+json.dumps(a,separators=(',',':')) for a in out)+'\n];\n')
