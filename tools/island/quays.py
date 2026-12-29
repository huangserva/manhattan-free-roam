"""Build the optional cross-river architectural layer beside banks.bin.

Input is the same OpenStreetMap extract as horizon.py. Metres, +Z south.
Surveyed building:part outlines and roof heights take precedence. When
missing, setbacks, plant, materials and planting are procedural art.
No edit to street, address or mission indices. See ISLAND.md for the command.
"""
import argparse
from collections import Counter,defaultdict
import gzip
import json
import math
from pathlib import Path
import random
import numpy as np
import shapely as sh
from shapely.geometry import Polygon,Point,LineString
import osmium as osm
from horizon import PUBLIC,ROOT,number,read

def extract(path,cache,meta,home):
    mx,mz,lon,lat=[meta[k] for k in ('mx','mz','lon0','lat0')]
    fp=(osm.FileProcessor(str(path)).with_locations('flex_mem').with_areas()
        .with_filter(osm.filter.KeyFilter('building:part','building')))
    with cache.open('w') as out:
        for o in fp:
            if not o.is_area():continue
            t=o.tags
            if t.get('building:part','no')!='no':kind='part'
            elif t.get('building')=='train_station' and o.orig_id()==26808027:kind='whole'
            else:continue
            ring=next(iter(o.outer_rings()),None)
            if not ring or len(ring)<4:continue
            loc=ring[0].location
            if not loc.valid():continue
            x,z=(loc.lon-lon)*mx,(lat-loc.lat)*mz
            if x< -5570 or x>7600 or z< -14250 or z>8440 or sh.contains_xy(home,x,z):continue
            pts=[[round((v.lon-lon)*mx,2),round((lat-v.lat)*mz,2)] for v in ring]
            tags={k:v for k,v in t if k in ('height','building:levels','building:part','building:material','layer')}
            out.write(json.dumps([o.orig_id(),kind,tags,pts])+'\n')

def footprint(item):
    return Polygon(np.reshape(item['p'],(-1,2)),[np.reshape(o,(-1,2)) for o in item.get('o',[])]).buffer(0)

def railways(path,cache,meta):
    mx,mz,lon,lat=[meta[k] for k in ('mx','mz','lon0','lat0')]
    zone=sh.box(-5820,2250,-3721,2830)
    fp=(osm.FileProcessor(str(path)).with_locations('flex_mem')
        .with_filter(osm.filter.EntityFilter(osm.osm.WAY))
        .with_filter(osm.filter.KeyFilter('railway')))
    tracks=[]
    for e in fp:
        if e.tags.get('railway')!='rail' or 'tunnel' in e.tags or len(e.nodes)<2:continue
        loc=e.nodes[0].location
        if not loc.valid() or abs((loc.lon-lon)*mx+4550)>5000 or abs((lat-loc.lat)*mz-2460)>2500:continue
        path=LineString([((v.lon-lon)*mx,(lat-v.lat)*mz) for v in e.nodes if v.location.valid()])
        if not path.intersects(zone):continue
        for track in sh.get_parts(path.intersection(zone)):
            if track.length<6:continue
            tracks.append([round(x*10) for pt in track.simplify(.47).coords for x in pt])
    cache.write_text(json.dumps(tracks))

def rectangles(path):
    data=path.read_bytes()
    assert data[:4]==b'NYH1'
    records=np.frombuffer(data[8:],dtype=[('x','<i2'),('z','<i2'),('w','u1'),('d','u1'),('a','u1'),('h','u1')])
    x,z=records['x']*.5,records['z']*.5-3600
    angle=records['a']*(math.pi/256)
    c,s=np.cos(angle),np.sin(angle)
    pts=[]
    for a,b in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)):
        u,v=records['w']*a,records['d']*b
        pts.append(np.stack((x+c*u-s*v,z+c*v+s*u),axis=1))
    return sh.polygons(np.stack(pts,axis=1)),(records['h']/11)**2

def shapes(geometry):
    if geometry.is_empty:return
    if geometry.geom_type=='Polygon':
        if geometry.area>=3:yield geometry
    elif hasattr(geometry,'geoms'):
        for sub in geometry.geoms:yield from shapes(sub)

def outline(ring):
    xy=np.rint(np.asarray(ring.coords)[:-1]*10).astype(int)
    xy[1:]=np.diff(xy,axis=0)
    return xy.ravel().tolist()

# Material codes: red loft, ashlar, silver, blue, green, limestone,
# warehouse, plant, copper, crown, concourse, clock, train shed.
def style(seed,h,plan):
    x,z=plan.centroid.coords[0]
    if h>=71:
        if (x< -3500 and z>2600) or (x>1100 and z>0):return [2,3,3,4,2,4,1][seed%7]
        return [5,3,4,5,2,1,3][seed%7]
    if h>=35:return [0,1,1,2,2,3,4,5,0][seed%9]
    if plan.area>2500 and h<29:return 6
    return [0,0,0,1,1,6,5,0][seed%8]

def retreat(shape,amount):
    g=shape.buffer(-amount,join_style='mitre',mitre_limit=2)
    if g.is_empty or g.area<shape.area*.31:return shape
    return g

def crown(plan,base,top,style,seed,stage):
    # Group the final roof into a setback, screens and an elevator
    # penthouse. Keep the surveyed height and the roof access contained.
    h=top-base
    if h<11 or top<69 or plan.area<188:
        stage(plan,base,top,style)
        return
    upper=top-min(h*.36,3.2+seed%6*.83)
    stage(plan,base,upper,style)
    hood=retreat(plan,1.2+.52*(seed%4))
    if seed%4==1:
        stage(hood,upper,top,9)
    else:
        step=upper+(top-upper)*.55
        stage(hood,upper,step,9 if style!=5 else 5)
        stage(retreat(hood,2.2+seed%4),step,top,7 if seed%2 else 9)

def house(plan,height,seed,parts,terminal=False):
    floors=[]
    def stage(poly,y0,y1,kind):
        if y1-y0<.24:return
        for p in shapes(poly.simplify(.34)):
            try:geometry=sh.set_precision(p,.1)
            except sh.errors.GEOSException:continue
            for q in shapes(geometry):
                floors.append([kind,round(y0*10),round(y1*10),outline(q.exterior),
                              *[outline(r) for r in q.interiors if Polygon(r).area>1]])
    if terminal:
        # Interpret the river concourse and rail sheds within the OSM hull.
        west=plan.intersection(sh.box(-4100,2200,-3713,2550))
        east=plan.intersection(sh.box(-3713,2200,-3410,2550))
        stage(west,0,10,12)
        for z in range(2341,2438,13):
            wing=west.intersection(sh.box(-3891,z,-3718,z+8))
            stage(wing,10,12.8,8)
            stage(retreat(wing,1.6),12.8,14,9)
        stage(east,0,17.6,10)
        stage(retreat(east,2),17.6,20,8)
        # The two mapped roof parts sit over the waiting hall.
        def tower(side):
            return sh.box(-3675-side*.5,2382-side*.5,-3675+side*.5,2382+side*.5)
        for a,b,width,k in [(20,25,23,5),(25,44,9,10),(44,46,12,9),
                            (46,55,10.9,11),(55,58,12,8),(58,64,7,8),(64,68,4,8),(68,72,2,9)]:
            stage(tower(width),a,b,k)
        return floors
    kind=style(seed,height,plan)
    x,z=plan.centroid.coords[0]
    if -4360<x<-4250 and 4400<z<4495 and 155<height<172:kind=5  # 101 Hudson
    if -4290<x<-4160 and 4740<z<4840 and height>106:kind=3
    if -4310<x<-4170 and 3950<z<4040 and height>183:kind=0
    if parts:
        # Form horizontal sections of the union at each roof elevation,
        # avoiding overlapping wall faces and a full-height bounding box.
        levels=defaultdict(list)
        for h,p in parts:
            levels[round(h,1)].append(p)
        summit=max(levels)
        podium=min(summit, max(6.4,min(18.4,summit*.22)))
        levels[round(podium,1)].append(plan)
        outline_now=None
        ordered=sorted(levels,reverse=True)
        for idx,(top,base) in enumerate(zip(ordered,ordered[1:]+[0])):
            outlines=levels[top]+([] if outline_now is None else [outline_now])
            outline_now=sh.union_all(outlines,grid_size=.1)
            if top-base<.24:continue
            if idx==0:
                crown(outline_now,base,top,kind,seed,stage)
            else:
                stage(outline_now,base,top,kind if top>podium+.5 else (1 if kind==5 else kind))
        return floors
    # Unmapped roof plans: all subdivisions stay inside the parent outline.
    # The tallest point of a procedural building keeps its source elevation.
    h=height
    if h<12 or plan.area<119:
        stage(plan,0,h,kind)
        return floors
    width=2*plan.area/max(1,plan.length)
    top=plan
    prev=0
    if h>=45 and width>5.4:
        mid=round(min(23,h*(.14+.039*(seed%4))),1)
        stage(top,0,mid,1 if kind in (2,3,4) and seed%3==0 else kind)
        prev=mid
        top=retreat(top,min(width*.19,1.0+.8*(seed%5)))
        if kind in (1,5) or seed%4==0:
            for level in [.71,.86]:
                limit=round(level*h,1)
                stage(top,prev,limit,kind)
                prev=limit
                top=retreat(top,1.3+seed%3*.62)
    if h>=62:
        crown(top,prev,h,kind,seed,stage)
    else:
        # Roof access and the mechanical penthouse line up with the long
        # wall. A deeply concave or narrow roof gets only a parapet.
        deck=max(shapes(top),key=lambda p:p.area,default=None)
        hood=None
        if deck is not None and width>5 and seed%5:
            box=deck.minimum_rotated_rectangle
            x,z=deck.representative_point().coords[0]
            q,r=list(box.exterior.coords)[:2]
            theta=math.atan2(q[1]-r[1],q[0]-r[0])
            c,s=math.cos(theta),math.sin(theta)
            w=min(8,width*.41)
            hood=Polygon([(x+w*(a*c-b*s),z+w*(a*s+b*c)) for a,b in ((-.65,-.42),(.65,-.42),(.65,.42),(-.65,.42))])
            if not deck.contains(hood):hood=None
        rim=h if hood is None else h-(1.6+seed%4*.35)
        stage(top,prev,rim,kind)
        if hood is not None:stage(hood,rim,h,7)
    return floors


def surface(work,water,home,occupied):
    # Fine street lines are useful along the opposite bank only. The
    # authored atlas remains behind them and covers the inland horizon.
    area=water.buffer(1190,quad_segs=3).difference(water.buffer(1))
    area=area.difference(home.buffer(25)).intersection(sh.box(-5940,-12500,6810,7560))
    sh.prepare(area)
    roads=[];parks=[];trees=[]
    rng=random.Random(849)
    with gzip.open(work/'fringe.json.gz','rt') as f:
        for line in f:
            if not line.startswith(('["r"','["g"')):continue
            key,value,p=json.loads(line)
            coords=np.reshape(p,(-1,2))
            if key=='r':
                road=LineString(coords)
                if road.length<23 or not area.intersects(road):continue
                if not area.contains(road):road=road.intersection(area)
                for part in sh.get_parts(road):
                    if part.geom_type!='LineString' or part.length<21:continue
                    q=np.rint(np.asarray(part.simplify(1.4).coords)*2).astype(int)
                    q[1:]=np.diff(q,axis=0)
                    roads.append([value,*q.ravel().tolist()])
            elif len(p)>=6:
                lawn=Polygon(coords).buffer(0)
                if lawn.area<950 or not area.intersects(lawn):continue
                for patch in shapes(lawn.intersection(area)):
                    if patch.area<940:continue
                    for poly in shapes(sh.set_precision(patch.simplify(3.5),.5)):
                        if poly.area<920:continue
                        parks.append([outline(poly.exterior),*[outline(o) for o in poly.interiors]])
                        if poly.area>350000 or len(trees)>=4700:continue
                        inner=poly.buffer(-6)
                        if inner.is_empty:continue
                        edge=inner.boundary
                        for j in range(0,round(edge.length),25):
                            x,z=edge.interpolate(j).coords[0]
                            if rng.random()<.41 or occupied.query(Point(x,z),predicate='dwithin',distance=4.6).size:continue
                            trees.append([round(x*2),round(z*2)])
    roads.sort(key=lambda s:s[0])
    return roads,parks,trees

def promenade(water,home,clear,green,wet):
    # Trace only the actual remote bank of a tidal polygon. Reject seams
    # between polygons, out-of-map cutoffs and the side facing Manhattan.
    rng=random.Random(734)
    runs,lamps,groves=[],[],[]
    points=[]
    treeCells=set()
    for coast in water:
        for ring in [coast.exterior,*coast.interiors]:
            line=LineString(ring.coords).simplify(1.)
            coords=list(line.coords)
            for (x,z),(X,Z) in zip(coords,coords[1:]):
                length=math.hypot(X-x,Z-z)
                if length<3 or length>600:continue
                a,b=(x+X)*.5,(z+Z)*.5
                dist=home.distance(Point(a,b))
                if not 18<dist<2380 or b>7370 or b< -13400:continue
                nx,nz=(Z-z)/length,(x-X)/length
                if sh.contains_xy(wet,a+nx,b+nz):nx,nz=-nx,-nz
                if sh.contains_xy(wet,a+nx,b+nz) or not sh.contains_xy(wet,a-nx,b-nz):continue
                # Absence of a footprint here is not a licence to plant
                # trees mid-fairway or across a bridge.
                if not sh.contains_xy(wet,a-nx*6,b-nz*6):continue
                shade=bool(sh.contains_xy(green,a+nx*12,b+nz*12))
                if length>=6:
                    runs.append([round(v*10) for v in (x,z,X,Z)]+[1 if shade else 0])
                unit=28 if not shade else 44
                for j in range(0,round(length/unit)):
                    t=(j+.5)/round(length/unit)
                    px,pz=x+(X-x)*t+nx*2,z+(Z-z)*t+nz*2
                    if not sh.contains_xy(wet,px,pz) and not clear.query(Point(px,pz),predicate='intersects').size:
                        lamps.extend([round(px*4),round(pz*4)])
                if not shade and rng.random()<.29:continue
                count=round(length/(7.5 if shade else 10))
                for j in range(count):
                    t=(j+.3+.4*rng.random())/count
                    for row in range(3 if shade else 1):
                        width=5.2+row*9.8+rng.random()*4
                        px,pz=x+(X-x)*t+nx*width,z+(Z-z)*t+nz*width
                        cell=(int(px//6),int(pz//6))
                        if cell in treeCells or sh.contains_xy(wet,px,pz):continue
                        points.append((px,pz,cell))
    if points:
        px,pz,cells=zip(*points)
        blocked=set(clear.query(sh.points(px,pz),predicate='dwithin',distance=3.1)[0])
        for j,(x,z,cell) in enumerate(points):
            if j not in blocked and cell not in treeCells:
                groves.extend([round(2*x),round(2*z)])
                treeCells.add(cell)
    return runs,lamps,groves

def build(cache,public,output,rects,heights,home,city,island):
    sites=read(public/'island/banks.json')
    bases=[footprint(b) for b in sites]
    water=[footprint(a) for a in island['areas'] if a.get('coast')]
    wet=sh.union_all(water)
    sh.prepare(wet)
    roads=[LineString(np.reshape(r['p'],(-1,2))).buffer(.5*r['w']+1.55,quad_segs=2)
           for r in city['roads']+island['roads'] if len(r['p'])>=4]
    road_test=sh.STRtree(roads)
    index=sh.STRtree(bases)
    near=sh.STRtree(rects)
    grouped=defaultdict(list)
    erase=set()
    orphan=[]
    seen=0
    terminal=None
    for line in cache.open():
        uid,key,t,ring=json.loads(line)
        if key=='whole' and uid==26808027:
            terminal=Polygon(ring).buffer(0)
        if key!='part' or t.get('building:part') in ('roof','bridge','no') or t.get('layer','').startswith('-'):continue
        v=t.get('height','')
        h=number(v)*(.3048 if 'ft' in v or "'" in v or 'feet' in v else 1)
        if not h:h=3.2*number(t.get('building:levels'))+1.3
        if h<4 or h>462:continue
        plan=Polygon(ring).buffer(0)
        if plan.area<12 or plan.area>65000 or plan.intersects(home):continue
        if road_test.query(plan,predicate='intersects').size:continue
        if plan.intersection(wet).area>.04*plan.area:continue
        hits=[(plan.intersection(bases[i]).area,int(i)) for i in index.query(plan)]
        score,i=max(hits,default=(0,None))
        host=score>min(.48*plan.area, .66*bases[i].area) if i is not None else False
        if not host and h<21:continue
        if host:
            grouped[i].append((h,plan))
        else:
            orphan.append((h,plan,uid))
        seen+=1
        for m in near.query(plan):
            if plan.intersection(rects[m]).area>rects[m].area*.32:erase.add(int(m))
    rows=[]
    count=Counter()
    def add(name,seed,slices):
        if not slices:return
        count['groups']+=1
        count['slices']+=len(slices)
        rows.append([name,seed,slices])
    for i,b in enumerate(sites):
        entries=grouped.get(i,[])
        # Small rooftop plant alone cannot replace the full height of a tower.
        if entries and (max(h for h,p in entries)<b['h']*.65 or
                        sh.union_all([p for h,p in entries]).area<.08*bases[i].area):
            entries=[]
        if entries:count['withParts']+=1
        add(i,b['s'],house(bases[i],max([b['h']]+[h for h,_ in entries]),b['s'],entries))
    # Cluster adjoining parts with no parent in the first coastal band.
    if orphan:
        idx=sh.STRtree([p for _,p,_ in orphan])
        used=set()
        for j,(h,p,uid) in enumerate(orphan):
            if j in used:continue
            cluster={j};stack=[j];used.add(j)
            while stack:
                u=stack.pop()
                for v in idx.query(orphan[u][1],predicate='intersects'):
                    if v not in used:cluster.add(v);used.add(v);stack.append(v)
            group=[orphan[v][:2] for v in sorted(cluster)]
            hull=sh.union_all([p for h,p in group])
            if hull.area<35:continue
            add(-1,uid%1000,house(hull,max(h for h,p in group),uid%1000,group))
            count['extra']+=1
    if terminal is not None:
        for m in near.query(terminal,predicate='intersects'):erase.add(int(m))
        add(-2,538,house(terminal,72,538,[],terminal=True))
    # Selected inland silhouettes: retain each original bearing and height.
    for m in np.flatnonzero(heights>46):
        if m in erase:continue
        seed=(int(m)*307)%1000
        add(-3,seed,house(rects[m],heights[m],seed,[]))
        erase.add(int(m))
        count['inland']+=1
    green=sh.union_all([footprint(a) for a in island['areas'] if a['k'] in ('park','garden','wood','grass')])
    sh.prepare(green)
    clear=sh.STRtree(roads+bases+list(rects)+[p for _,p,_ in orphan]+[p for v in grouped.values() for h,p in v]+([terminal] if terminal is not None else []))
    runs,lamps,groves=promenade([g for a in water for g in shapes(a)],home,clear,green,wet)
    roads,parks,rowsOfTrees=surface(cache.parent,wet,home,clear)
    cells=set((x//12,z//12) for x,z in zip(groves[::2],groves[1::2]))
    for x,z in rowsOfTrees:
        key=(x//12,z//12)
        if key in cells:continue
        cells.add(key)
        groves.extend([x,z])
    count.update({'streetWays':len(roads),'lawns':len(parks),'parts':seen,'shells':len(rects),'plots':len(sites),'walls':len(runs),
                  'lights':len(lamps)//2,'trees':len(groves)//2})
    tracks=read(cache.parent/'tracks.json')
    count['rails']=len(tracks)
    payload=dict(version=1,streets=roads,parks=parks,tracks=tracks,stats=count,retire=sorted(erase),rows=rows,walls=runs,lights=lamps,trees=groves)
    data=gzip.compress(json.dumps(payload,separators=(',',':'),allow_nan=False).encode(),compresslevel=9,mtime=0)
    output.write_bytes(data)
    print(dict(count),'compressed bytes',len(data))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--osm',type=Path,required=True)
    parser.add_argument('--work',type=Path,required=True)
    parser.add_argument('--out',type=Path,default=ROOT/'src/island/horizon')
    parser.add_argument('--cached',action='store_true')
    args=parser.parse_args()
    args.work.mkdir(parents=True,exist_ok=True)
    cache=args.work/'parts.jsonl'
    city=read(PUBLIC/'city.json')
    island=read(PUBLIC/'island/island.json')
    home=Polygon(np.reshape(island['shore'],(-1,2))).buffer(18)
    sh.prepare(home)
    if not args.cached or not cache.exists():extract(args.osm,cache,city['meta'],home)
    tracks=args.work/'tracks.json'
    if not args.cached or not tracks.exists():railways(args.osm,tracks,city['meta'])
    rects,heights=rectangles(args.out/'banks.bin')
    build(cache,PUBLIC,args.out/'quays.bin',rects,heights,home,city,island)
