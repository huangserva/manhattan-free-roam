"""Distant scenery and aerial city map from the SAME OSM extract as island.json.
© OpenStreetMap contributors, ODbL 1.0. Inputs/outputs are documented in ISLAND.md.
No downloads, web services or renderer required. The working file goes outside public/.
"""
import argparse
from collections import Counter
import gzip
import json
import math
from pathlib import Path
import re
import struct
import time

import numpy as np
import osmium as osm
from PIL import Image, ImageDraw
import shapely as sh
from shapely.geometry import Polygon
from scipy.ndimage import distance_transform_edt

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'public'
W, H, PITCH = 2048, 4096, 6.5
C, S = math.cos(math.radians(29)), math.sin(math.radians(29))
# Axis X across the island, axis Y downtown. Centre of the map is 3776 m uptown.
CU, CV = W * .5, H * .5 + 3776 / PITCH
START = time.monotonic()

def note(*args):
    print('%5.1fs' % (time.monotonic()-START), *args, flush=True)

def read(source):
    return json.loads(source.read_bytes())

def uv(x, z):
    return CU+(C*x+S*z)/PITCH, CV+(C*z-S*x)/PITCH

def number(s):
    m = re.match(r'\s*([\d.]+)', s or '')
    return float(m[1]) if m and m[1].count('.') <= 1 and m[1] != '.' else 0.

def building_height(tags, kind, token):
    v = tags.get('height', '')
    h = number(v)*(.3048 if re.search("ft|feet|'",v,re.I) else 1)
    if not h:
        levels = number(tags.get('building:levels'))
        if levels: h = levels*3.17+1.3
    if not h:
        base = 6 if kind in ('house','detached','terrace','garages','garage') else 10
        if kind in ('apartments','commercial','hotel','office'): base=16
        h = base*(.77+.067*(token%11))
    return min(524, round(h,1))

ROADS = dict(motorway=245, trunk=233, primary=220, secondary=181, tertiary=155,
             residential=92, unclassified=86, living_street=74)
GREEN = {'park','pitch','grass','garden','sports_centre','golf_course','wood',
         'cemetery','forest','meadow','playground','recreation_ground','scrub'}

def extract(pbf, cache, meta, shore):
    # The base layer already supplies Manhattan. Retain the surrounding
    # geography, including New Jersey, Brooklyn, Queens and the Bronx.
    protected = shore.buffer(8)
    sh.prepare(protected)
    mx, mz = meta['mx'], meta['mz']
    lon, lat = meta['lon0'], meta['lat0']
    fp = (osm.FileProcessor(str(pbf)).with_locations('flex_mem').with_areas()
          .with_filter(osm.filter.KeyFilter('building','highway','leisure','landuse','natural')))
    counters=Counter()
    with gzip.open(cache.with_suffix('.part'),'wt',compresslevel=2) as out:
        def put(key,spec,coords):
            flat = []
            for n in coords:
                t = n.location
                if t.valid():
                    flat += [round((t.lon-lon)*mx,1),round((lat-t.lat)*mz,1)]
            if len(flat)<(4 if key=='r' else 8): return
            if key!='r': flat=flat[:-2]
            out.write(json.dumps([key,spec,flat],separators=(',',':'))+'\n')
            counters[key]+=1
        for e in fp:
            if e.is_area():
                coords=next(iter(e.outer_rings()),None)
                if not coords: continue
            elif e.is_way() and 'highway' in e.tags:
                coords=e.nodes
            else: continue
            if len(coords)<2:continue
            loc=coords[0].location
            if not loc.valid():continue
            x,z=(loc.lon-lon)*mx,(lat-loc.lat)*mz
            u,v=uv(x,z)
            if not (-96<u<W+96 and -96<v<H+96):continue
            t=e.tags
            if e.is_way():
                road=t.get('highway','').replace('_link','')
                if road not in ROADS or t.get('tunnel') in ('yes','building_passage') or t.get('area')=='yes':continue
                if sh.contains_xy(protected,x,z) and t.get('bridge')!='yes':continue
                put('r',ROADS[road],coords)
                continue
            if sh.contains_xy(protected,x,z): continue
            kind=t.get('building')
            if kind:
                if kind in ('no','roof','construction','shed','greenhouse','bridge','carport','garages','garage','ruins','tent','hut','outbuilding'):continue
                if t.get('location')=='underground' or t.get('layer','').startswith('-'):continue
                if number(t.get('min_height'))>3:continue
                key='b'
                val=building_height(t,kind,e.id)
            elif t.get('leisure') in GREEN or t.get('natural') in GREEN or t.get('landuse') in GREEN:
                key='g'
                val=255
            else:continue
            for poly in e.outer_rings():
                put(key,val,poly)
        note('OSM',counters,fp.header.get('osmosis_replication_timestamp'))
    cache.with_suffix('.part').replace(cache)


def points(p):
    return [uv(x,z) for x,z in zip(p[::2],p[1::2])]

def fill(draw, obj, val, hole=0):
    draw.polygon(points(obj['p']),fill=val)
    for ring in obj.get('o',[]): draw.polygon(points(ring),fill=hole)

def fit_shell(p):
    """An oriented, area-limited footprint for a far building. +Z is south."""
    a = list(zip(p[::2],p[1::2]))
    length, area, heading = 0.,0.,0.
    x,z = a[-1]
    for X,Z in a:
        dx,dz = X-x,Z-z
        d2 = dx*dx+dz*dz
        if d2>length:
            length = d2
            heading = math.atan2(dz,dx)
        area+=x*Z-X*z
        x,z=X,Z
    area=abs(area)*.5
    if area<32:return
    code = round(heading*256/math.pi)%256
    c,s=math.cos(code*math.pi/256),math.sin(code*math.pi/256)
    U = [x*c+z*s for x,z in a]
    V = [z*c-x*s for x,z in a]
    u,v = (max(U)+min(U))*.5, (max(V)+min(V))*.5
    w,d = max(U)-min(U), max(V)-min(V)
    x,z=u*c-v*s,u*s+v*c
    if min(w,d)<3 or max(w,d)>380: return
    scale = min(1.,math.sqrt(area/(w*d)))*.966
    return x,z,w*scale,d*scale,code,area

def waterways(pbf, work, meta, island, out):
    """Carry the Hudson past the OSM tidal limit and the port past the
    original map edge. Keep the exact old mask anywhere a player can land.
    This extra pass draws distant water only; it doesn't extend the roads."""
    from shapely.affinity import affine_transform
    from shapely.ops import polygonize
    import shapely.wkb

    coast = read(work / 'coasts.json')
    clip = sh.box(-17500, -27600, 22000, 20600)
    network = sh.unary_union([clip.boundary] + [sh.LineString(p).intersection(clip) for p in coast])
    sea = next(g for g in polygonize(network) if g.contains(sh.Point(-2700, 0)))
    home = Polygon(np.array(island['shore']).reshape(-1, 2))
    if sea.intersects(home.buffer(-5)):
        raise ValueError("The coastline did not close")
    base = sh.box(-8800, -17777, 10700, 11555)  # compile.make_water
    old = sh.unary_union([Polygon(np.reshape(a['p'], (-1, 2)),
                   [np.reshape(o, (-1, 2)) for o in a.get('o', [])]).buffer(0)
                   for a in island['areas'] if a.get('coast')])
    rivers = [sea.difference(base)]
    mx, mz = meta['mx'], meta['mz']
    frame = [mx, 0, 0, -mz, -mx*meta['lon0'], mz*meta['lat0']]
    factory = osm.geom.WKBFactory()
    wings = {}
    areas = (osm.FileProcessor(str(pbf)).with_locations('flex_mem').with_areas()
             .with_filter(osm.filter.KeyFilter('natural', 'water', 'waterway','building:part')))
    for feature in areas:
        if not feature.is_area():
            continue
        # Three nested OSM areas at the landing of the Manhattan Bridge.
        # A parent height on its own turns the whole block into a 258 m box.
        if feature.id in (44363483, 1222493474, 1282208716):
            area = shapely.wkb.loads(factory.create_multipolygon(feature), hex=True)
            wings[feature.id] = (number(feature.tags.get('height')), affine_transform(area, frame))
        if feature.tags.get('natural') != 'water' and feature.tags.get('waterway') != 'riverbank':
            continue
        try:
            shape = shapely.wkb.loads(factory.create_multipolygon(feature), hex=True)
        except (RuntimeError, ValueError):
            continue
        if shape.area * mx * mz < 130000:
            continue
        shape = affine_transform(shape, frame).buffer(0).intersection(clip)
        if shape.area < 130000 or shape.intersection(old).area > shape.area * .94:
            continue
        rivers.append(shape)
    tower_parts(island, wings, out)
    result = sh.unary_union(rivers).difference(old).difference(home.buffer(50)).buffer(0)
    result = result.simplify(5, preserve_topology=True)
    def rim(ring):
        return [round(a) for v in list(ring.coords)[:-1] for a in v]
    parts = []
    for poly in sh.get_parts(sh.set_precision(result, 1)):
        if not isinstance(poly, Polygon) or poly.area < 10000:
            continue
        obj = dict(k='water', coast=1, p=rim(poly.exterior))
        holes = [rim(r) for r in poly.interiors if Polygon(r).area > 750]
        if holes:
            obj['o'] = holes
        parts.append(obj)
    (out/'estuary.js').write_text('// tools/island/horizon.py • © OpenStreetMap contributors, ODbL 1.0\nexport const waterways=[\n' +
        ',\n'.join('  '+json.dumps(p, separators=(',', ':')) for p in parts) + '\n];\n')
    note('outer waterways', len(parts))
    return parts


def tower_parts(island, wings, out):
    """Use the game's original street footprint for shops. Change only
    height above that footprint, and use this split in the light map too."""
    host = next((v for v in island['buildings'] if v.get('osm') == 34493235), None)
    rows = []
    if host and host['h'] == 258 and len(wings) == 3 and wings[44363483][0] == 9:
        mask = Polygon(np.reshape(host['p'], (-1, 2)),
                       [np.reshape(o, (-1, 2)) for o in host.get('o', [])]).buffer(-.17)
        for number in (1282208716, 1222493474):
            height, part = wings[number]
            piece = mask.intersection(part).simplify(.15)
            if piece.geom_type != 'Polygon' or piece.area < part.area*.94 or height <= 9:
                break
            rows.append(dict(h=height, p=[round(k, 1) for xy in list(piece.exterior.coords)[:-1] for k in xy]))
    if len(rows) == 2 and rows[-1]['h'] == 258:
        host['h'] = 9
        island['buildings'].extend(rows)
    else:
        rows = []
    (out/'square.js').write_text('// One Manhattan Square. tools/island/horizon.py • © OpenStreetMap contributors, ODbL 1.0\n'
                                  'export const wings=' + json.dumps(rows, separators=(',', ':')) + ';\n')
    note('bridge landing tower wings', len(rows))


def clear_crossings(rows, city, island):
    """Do this after quantising. A diagonal box fitted to an L-shaped
    footprint can land in a bridge approach despite its centre being safe.
    Keep every drive/path, the island and tidal channels clear."""
    streets=city['roads']+island['roads']
    reserved=[sh.LineString(np.reshape(r['p'],(-1,2))).buffer(.5*r['w']+1.25,quad_segs=2)
              for r in streets if len(r['p'])>=4]
    reserved.append(Polygon(np.reshape(island['shore'],(-1,2))).buffer(3))
    index=sh.STRtree(reserved)
    tidal=sh.STRtree([Polygon(np.reshape(a['p'],(-1,2)),
         [np.reshape(o,(-1,2)) for o in a.get('o',[])]).buffer(0)
         for a in island['areas'] if a.get('coast')])
    shapes=[]
    for x,z,w,d,code,h in rows:
        X,Z=round(x*2)*.5,round(z*2)*.5
        c,s=math.cos(code*math.pi/256),math.sin(code*math.pi/256)
        W,D=min(255,round(w))*.5,min(255,round(d))*.5
        shapes.append(Polygon([(X+a*c-b*s,Z+a*s+b*c) for a,b in
                               ((-W,-D),(W,-D),(W,D),(-W,D))]))
    shapes=np.asarray(shapes)
    mask=np.zeros(len(rows),dtype=bool)
    mask[index.query(shapes,predicate='intersects')[0]]=True
    # Most boxes are kilometres from water. Restrict expensive detailed
    # intersection tests to those whose envelopes overlap the tidal tiles.
    mask[tidal.query(shapes,predicate='intersects')[0]]=True
    note('shells removed at streets, piers or water',mask.sum())
    return [row for i,row in enumerate(rows) if not mask[i]]

def compile_maps(city, island, banks, cache, out):
    # The water and mainland share an exact, single mask. Do not draw a
    # second coastline on top of the playable piers or change the land test.
    land=Image.new('L',(W,H),255)
    ld=ImageDraw.Draw(land)
    for obj in island['areas']:
        if obj.get('coast'): fill(ld,obj,0,255)
    home=Image.new('L',(W,H))
    ImageDraw.Draw(home).polygon(points(island['shore']),255)
    # Height in red, road class in green, shoreline and parks in blue.
    garden=Image.new('L',(W,H))
    green=ImageDraw.Draw(garden)
    for obj in city['areas']+island['areas']:
        if obj['k'] in GREEN or obj['k']=='play':fill(green,obj,255)
    reserved=Image.new('L',(W,H))
    old=ImageDraw.Draw(reserved)
    buildings=city['buildings']+island['buildings']+banks
    for b in buildings: fill(old,b,255)
    old=np.asarray(reserved)
    wet=np.asarray(land)==0
    coast=np.asarray(home)>0
    dist=distance_transform_edt(~coast)*PITCH
    roads = []
    # OSM class in city.json uses a smaller number for a bigger road.
    for road in city['roads']+island['roads']:
        if road['k']!=0:continue
        v=round(min(253,max(70,road['w']*12+9*(road.get('l',1)-1))))
        roads.append((v,road['p']))
    mass=Image.new('L',(W,H))
    md=ImageDraw.Draw(mass)
    tiers,landmarks={},[]
    total=0
    with gzip.open(cache,'rt') as data:
        for row in data:
            key,val,p=json.loads(row)
            if key=='g':
                green.polygon(points(p),255)
                continue
            if key=='r':
                roads.append((val,p))
                continue
            fit=fit_shell(p)
            if not fit:continue
            x,z,w,d,code,area=fit
            i,j=map(math.floor,uv(x,z))
            if not(0<=i<W and 0<=j<H) or wet[j,i] or coast[j,i]:continue
            md.polygon(points(p),fill=round(11*math.sqrt(val)))
            total+=1
            reach=dist[j,i]
            if old[j,i] or reach<26:continue
            if max(w,d)>30 or val>23:
                c,s=math.cos(code*math.pi/256),math.sin(code*math.pi/256)
                def safe(a,b):
                    k,l=map(math.floor,uv(x+a*c-b*s,z+a*s+b*c))
                    return 0<=k<W and 0<=l<H and not wet[l,k] and not coast[l,k]
                if not all(safe(u*w,v*d) for u in [-.43,.43] for v in [-.43,.43]):continue
            row=(x,z,w,d,code,val)
            if val>=42 or area>=1900:
                landmarks.append(row)
            elif reach<5200:
                # One actual footprint per cell. Let a warehouse, school
                # or apartment house win over its neighbour's garden shed.
                grid=15 if reach<1600 else 23 if reach<2600 else 36 if reach<3900 else 58
                k=grid,int(x//grid),int(z//grid)
                rank=area**.69*val
                if k not in tiers or rank>tiers[k][0]:tiers[k]=(rank,row)
    note('outer footprints',total,'priority',len(landmarks),'grouped',len(tiers))
    for b in sorted(buildings,key=lambda b:b['h']):
        fill(md,b,min(255,round(11*math.sqrt(b['h']))))
    # The trade quarter replaces the map solids. Use the occupied mass of
    # One World Trade, without the mast, for a low resolution reflection.
    u,v=uv(-2461.37,4810.07)
    rad=24/PITCH
    md.rectangle((u-rad,v-rad,u+rad,v+rad),fill=round(11*math.sqrt(417)))
    light=Image.new('L',(W,H))
    draw=ImageDraw.Draw(light)
    for level,p in sorted(roads,key=lambda a:a[0]):
        width=1+(level>=112)+(level>=187)
        draw.line(points(p),fill=level,width=width)
    note('roads',len(roads))
    # Distance field is a band near shores. Leave the open channel solid,
    # so the file remains small and water motion comes from the renderer.
    water = np.clip(14-np.floor(distance_transform_edt(wet)),0,13).astype('uint8')*7
    base = np.where(wet,water,np.where(np.asarray(garden)>0,255,np.where(coast,172,136)))
    packed=Image.merge('RGB',(mass,light,Image.fromarray(base.astype('uint8'))))
    packed.save(out/'harbor.webp',lossless=True,method=5)
    note('map size',(out/'harbor.webp').stat().st_size)
    rows=clear_crossings(landmarks+[r for _,r in tiers.values()],city,island)
    rows.sort(key=lambda row:(int(row[0]//1350),int(row[1]//1350),round(row[0]),round(row[1])))
    # 8 bytes each, no floating point JSON decode on the start path.
    def side(n):return min(255,max(1,round(n)))
    with (out/'banks.bin').open('wb') as f:
        f.write(struct.pack('<4sI',b'NYH1',len(rows)))
        for x,z,w,d,code,h in rows:
            f.write(struct.pack('<hh4B',round(x*2),round((z+3600)*2),side(w),side(d),code,side(math.sqrt(h)*11)))
    note('published footprints',len(rows))
    note('far shore size',(out/'banks.bin').stat().st_size)

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('pbf',type=Path)
    cli.add_argument('work',type=Path)
    cli.add_argument('--cached',action='store_true',help='reuse the working file for this extract')
    cli.add_argument('--out',type=Path,default=ROOT/'src/island/horizon')
    args=cli.parse_args()
    args.work.mkdir(parents=True,exist_ok=True)
    args.out.mkdir(parents=True,exist_ok=True)
    temp=args.work/'fringe.json.gz'
    base,extended,banks=[read(PUBLIC/(k+'.json')) for k in ('city','island/island','island/banks')]
    if not args.cached:
        extract(args.pbf,temp,base['meta'],Polygon(np.array(extended['shore']).reshape(-1,2)))
    extended['areas'].extend(waterways(args.pbf,args.work,base['meta'],extended,args.out))
    compile_maps(base,extended,banks,temp,args.out)
