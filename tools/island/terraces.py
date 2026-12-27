"""Supplement the island shard with measured OSM building:part setbacks.
Run after compile.py, with its same extract:
    python tools/island/terraces.py NewYork.osm.pbf
The published shelf coordinates are local decimetres. No runtime GIS.
© OpenStreetMap contributors (ODbL 1.0).
"""
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

import osmium
from shapely import Polygon, STRtree, union_all, set_precision, get_parts


ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'src/island/terrace-data.js'
# Never compete with the separate mesh and colliders at these four sites.
BESPOKE = {555809436, 555781008, 556067200, 556067174}
FIELDS = ['building:part', 'height', 'min_height', 'building:material',
          'building:colour', 'building:min_level', 'layer', 'location']


def metres(s):
    m = re.fullmatch(r"([\d]+(?:\.\d+)?)\s*(m|ft|')?", str(s))
    if not m:
        return 0
    return round(float(m[1]) * (.3048 if m[2] in ("ft", "'") else 1), 1)


def measured(source, meta):
    stream = (osmium.FileProcessor(str(source)).with_locations('flex_mem')
              .with_filter(osmium.filter.KeyFilter('building:part')))
    for w in stream:
        if not w.is_way() or not w.is_closed() or len(w.nodes) < 4:
            continue
        if any(not n.location.valid() for n in w.nodes):
            continue
        nodes = [(round((n.lon - meta['lon0']) * meta['mx'], 2),
                  round((meta['lat0'] - n.lat) * meta['mz'], 2)) for n in w.nodes][:-1]
        x, z = nodes[0]
        if -3275 < x < 6485 and -13700 < z < 6590:
            yield w.id, {k: w.tags[k] for k in FIELDS if k in w.tags}, nodes


def polygon(b):
    def points(a):
        return list(zip(a[::2], a[1::2]))
    return Polygon(points(b['p']), [points(o) for o in b.get('o', [])]).buffer(0)


def connect(buildings, hosts, parts):
    # A named building is often cut into a street shell, a tower with no
    # height on its parent, and a last mechanical storey. It may also have
    # one footprint for every wing of a courtyard house. Only accept a
    # closed, explicitly measured part within one unambiguous host.
    tree = STRtree(hosts)
    towers = defaultdict(list)
    for wid, tags, ring in parts:
        if (tags['building:part'] not in ('yes', 'apartments', 'office', 'residential', 'commercial')
                or tags.get('location') == 'underground' or tags.get('layer', '').startswith('-')):
            continue
        h = metres(tags.get('height'))
        if h < 6 or h > 570:
            continue
        part = Polygon(ring).buffer(0)
        if part.area < 12 or part.is_empty:
            continue
        options = []
        for j in tree.query(part, predicate='intersects'):
            b = buildings[j]
            if b.get('m') or b.get('osm') == wid*2:
                continue
            share = hosts[j].intersection(part).area / part.area
            if share >= .963:
                options.append((round(share, 2), -hosts[j].area, int(j)))
        if not options:
            continue
        j = max(options)[2]
        low = metres(tags.get('min_height', 0)) or metres(tags.get('building:min_level', 0))*3.2
        if h > low:
            towers[j].append((h, low, wid, part, tags))
    return towers, tree


def stamp(b):
    # Re-exported parent rings should not sprout stale wings if the ground
    # plan, any hole, or the original roof height has since changed.
    value = 17
    for ring in [b['p'], *b.get('o', [])]:
        for n in [len(ring), *ring]:
            value = (31 * value + round(100 * n)) & 0xffffffff
    return value


PAINT = {'black': 0x413f3d, 'darkgray': 0x616565, 'gray': 0x8c8b88,
         'lightgray': 0xc7c7bf, 'white': 0xe7e4da, 'beige': 0xd2c6ae,
         'brown': 0x936d56, 'red': 0xab6750, 'tan': 0xc39e77}


def finish(tags, height, b):
    key = tags.get('building:colour', '').lower().replace('grey', 'gray')
    colour = int(key[1:], 16) if re.match('^#[a-f0-9]{6}$', key) else PAINT.get(key)
    kind = tags.get('building:material')
    st = {'glass': 3, 'brick': 1, 'metal': 5, 'concrete': 4, 'stone': 0,
          'copper': 5, 'marble': 2}.get(kind, 2 if height > 85 else b['st'])
    if not colour and st == b['st']:
        return st, b['c']
    ref = [0xb7a591, 0x99634d, 0xbfa98b, 0x597482, 0xaba7a5, 0x615951][st]
    colour = colour or ref
    # Mapping colours describe the sunlit material, but the shader adds
    # lighting again. Retain their hue and keep glass relatively dark.
    w = .29 if st == 3 else .78
    rgb = sum(round((w * ((colour >> k) & 255) + (1-w) * ((ref >> k) & 255)) * .93) << k
              for k in (16, 8, 0))
    return st, rgb


def components(geometry):
    for p in get_parts(geometry):
        if p.geom_type == 'Polygon' and p.area >= 10 and not p.buffer(-.85).is_empty:
            yield p


def encode(geom, origin):
    def encode_ring(r):
        return [round(v*10) - round(origin[axis]*10)
                for pt in list(r.coords)[:-1] for axis, v in enumerate(pt)]
    return [encode_ring(geom.exterior), *[encode_ring(r) for r in geom.interiors]]


def shelves(b, mask, pieces):
    base = b['h']
    # Assemble low to high. Never bridge an unsupported overhang, or leave
    # the roof of a lower wing hanging in open space. The resulting rings
    # are planar unions, not a stack of coincident columns.
    candidates = sorted((p for p in pieces if p[0] > base + .7), key=lambda p: (p[1], p[2]))
    linked = []
    for top, low, wid, shape, tags in candidates:
        if low <= base + .8 or any(h >= low - .8 and g.intersection(shape).area > shape.area * .32
                                 for h, _, _, g, _ in linked):
            linked.append((top, low, wid, shape, tags))
    if not linked:
        return []
    # Rank important changes before minor rooftop equipment. Avoid a
    # separate wall ring for every decimetre of a sloping ornamental roof.
    area = mask.area
    weights = Counter()
    for h, _, _, g, _ in linked:
        if g.area >= max(16, area*.014):
            weights[h] += g.area
    if not weights or max(weights) < base + 5:
        return []
    levels = [max(weights)]
    for h in sorted(weights, key=lambda a: (-weights[a], -a)):
        if h >= base + 1.8 and min(abs(h - u) for u in levels) >= 2.5:
            levels.append(h)
            if len(levels) >= 10:
                break
    rows = []
    limit = set_precision(mask.buffer(-.20, join_style='mitre', mitre_limit=2), .1)
    for hi in sorted(levels):
        active = [v for v in linked if v[0] >= hi]
        union = union_all([v[3] for v in active]).simplify(.23)
        area_above = limit.intersection(set_precision(union, .1))
        slabs = list(components(area_above))
        if not slabs:
            break
        for poly in sorted(slabs, key=lambda v: (-v.area, v.bounds)):
            match = max(active, key=lambda v: (v[3].intersection(poly).area, -v[2]))
            st, paint = finish(match[4], hi, b)
            rows.append([round(base*10), round(hi*10), st, paint, *encode(poly, b['p'])])
        base = hi
        # A second snap-round on an oblique wall can put the upper
        # footprint millimetres outside its support. Leave a slim coping
        # course rather than letting thin slivers float past the edge.
        support = set_precision(union_all(slabs), 0)
        limit = set_precision(support.buffer(-.14, join_style='mitre', mitre_limit=2), .1)
    return rows if rows and rows[-1][1] >= b['h'] * 10 + 50 else []


def bake(buildings, parts):
    hosts = list(map(polygon, buildings))
    towers, tree = connect(buildings, hosts, parts)
    result = []
    for j in sorted(towers):
        b, mask = buildings[j], hosts[j]
        if (b.get('m') or b.get('r') or b['h'] < 6 or b['osm'] in BESPOKE
                or b.get('nr') or b.get('ts') or 'lm' in b or not mask.is_valid):
            continue
        if not any(h >= b['h']+5 and shape.area >= max(20, mask.area*.055)
                   for h, _, _, shape, _ in towers[j]):
            continue
        # Do not fill a neighbouring tower, including multi-part areas
        # with more than one exterior in the output of compile.py.
        for k in tree.query(mask, predicate='intersects'):
            if k != j and buildings[k]['h'] > b['h'] and hosts[k].intersection(mask).area > .1:
                mask = mask.difference(hosts[k])
        rows = shelves(b, mask, towers[j])
        if rows:
            result.append([b['osm'], stamp(b), b['h'], rows])
    return result


def emit(path, result):
    with path.open('w') as f:
        f.write('// © OpenStreetMap contributors (ODbL). Generated by tools/island/terraces.py.\n'
                '// Area, footprint check, street height, [bottom dm, top dm, style, RGB, shell, ...holes].\n'
                'export default [\n')
        for line in result:
            f.write('  ' + json.dumps(line, separators=(',', ':')) + ',\n')
        f.write('];\n')


if __name__ == '__main__':
    frame = json.loads((ROOT/'public/city.json').read_text())['meta']
    island = json.loads((ROOT/'public/island/island.json').read_text())
    data = bake(island['buildings'], measured(sys.argv[1], frame))
    emit(OUTPUT, data)
    print(len(data), 'buildings', sum(len(r[-1]) for r in data), 'terraces')
