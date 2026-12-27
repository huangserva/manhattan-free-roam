"""Package OSM island ground, street network and buildings adjoining public/city.json.
Coordinates in local metres, X east, Z south. Run after extract.py.
  python tools/island/compile.py WORK
This is a game, not a transport or safety map. © OpenStreetMap contributors.
"""
import json, math, re, sys, random, heapq, gzip
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np
from scipy.spatial import cKDTree
import shapely as sh
from shapely.geometry import box, Point, Polygon, LineString, MultiLineString
from shapely.ops import polygonize
from shapely.strtree import STRtree
from shapely.geometry.polygon import orient
root=Path(__file__).resolve().parents[2]
target=root/'public/island'
D=Path(sys.argv[1])
def inp(name):
 return json.loads((D/(name+'.json')).read_text())
def emit(path,data):
 s=json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
 if not path.is_file() or path.read_bytes()!=s:path.write_bytes(s)
 print(path.name,len(s),'gzip',len(gzip.compress(s,compresslevel=5)))
def tick(s,*args):print(s,*args,flush=True)
def num(t,default=0):
 m=re.match(r"^(-?[0-9]+[.]?[0-9]*)",str(t).strip())
 return float(m[1]) if m else default
def width_metres(value):
 # In the island extract a number without a unit is metres, but a
 # surveyor's 25'6" on Pine Street is 7.77 m, not a six-lane boulevard.
 text=str(value).strip().lower().replace('′',"'").replace('″','"')
 m=re.fullmatch(r"(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|')\s*(?:(\d+(?:\.\d+)?)\s*(?:\"|in|inches)?)?",text)
 if m:
  inches=float(m[2] or 0)
  if inches>=12:return 0
  return (12*float(m[1])+inches)*.0254
 if re.fullmatch(r"\d+(?:\.\d+)?\s*(?:m|metres?|meters?)?",text):
  return num(text)
 return 0
def underground(i,kind,t):
 # The December extract dropped location/layer from areas. Four entire
 # subway complexes then got a synthetic height instead of a street above.
 if t.get('location')=='underground':return True
 if kind!='train_station':return False
 if t.get('location') in ('surface','overground','aboveground','elevated'):return False
 if num(t.get('height'))>0 or num(t.get('building:levels'))>0:return False
 if num(t.get('layer'))<0 or num(t.get('level'))<0:return True
 return i in (1625328218,1625382142,1625855778,1625918324)

def rounded(x):
 v=round(float(x),1)
 return int(v) if v==int(v) else v
def pairs(l):return list(zip(l[::2],l[1::2]))
def flat(points,ring=True):
 out=[]
 for x,z in points:
  x,z=rounded(x),rounded(z)
  if not out or out[-2:]!=[x,z]:out.extend([x,z])
 if ring and out[:2]==out[-2:]:out=out[:-2]
 return out
def shape(p):
 b=dict(p=flat(p.exterior.coords))
 holes=[flat(h.coords) for h in p.interiors]
 if holes:b['o']=[h for h in holes if len(h)>=6]
 return b
def poly(b):return Polygon(pairs(b['p']),[pairs(h) for h in b.get('o',[])])
def components(g):
 if g.is_empty:return
 if g.geom_type=='Polygon':
  yield g
 elif hasattr(g,'geoms'):
  for part in g.geoms:yield from components(part)
def writeShape(g,tol=.2):
 if not g.is_valid:g=g.buffer(0)
 if tol:g=g.simplify(tol,preserve_topology=True)
 for geom in components(g):
  if geom.area<1: continue
  b=shape(orient(geom,sign=1))
  if len(b['p'])>=6: yield b
def inside(v,x,z):return sh.contains_xy(v,x,z)
def comid(x,z):
 return str(int(round(x*10)))+'/'+str(int(round(z*10)))
def rings(g):return Polygon(g[0],g[1:])
def in_core(x,z,pad=0):return abs(x)<2445.41+pad and abs(z)<2045.61+pad
def make_water(shore):
 extent=box(-8800,-17777,10700,11555)
 coast=sh.unary_union([extent.boundary]+[LineString(p).intersection(extent) for p in inp('coasts')])
 sea=next(g for g in polygonize(coast) if g.contains(Point(-2700,0)))
 assert sea.area>63e6 and not sea.intersects(shore.buffer(-1))
 # Split the enormous tidal polygon before earcut to avoid floating point cracks and slow ear clipping.
 sea=sea.simplify(.25)
 tiles=[]
 for x in range(-9500,11500,3500):
  for z in range(-18000,12500,3500):
   cell=sea.intersection(box(x,z,x+3500,z+3500))
   for obj in writeShape(cell,0): tiles.append(dict(k='water',coast=1,**obj))
 return tiles
def terrain(land,out):
 a=out['areas']
 sea=make_water(land)
 a+=sea
 parks=[]
 areaFilter=box(-2445.4,-2045.6,2445.4,2045.6)
 for source,t,g in inp('terrain'):
  nat=t.get('natural'); use=t.get('landuse'); l=t.get('leisure')
  if nat=='water': k='water'
  elif l in ('park','garden','pitch'):k=l
  elif l in ('playground','dog_park'):k='play'
  elif nat=='wood' or use=='forest':k='wood'
  elif nat=='scrub' or use in ('grass','meadow','recreation_ground','village_green'):k='grass'
  elif t.get('man_made')=='pier':k='pier'
  elif 'highway' in t and t.get('area')=='yes':k='plaza'
  else: continue
  p=rings(g)
  if not p.is_valid:p=p.buffer(0)
  if p.area<2:continue
  if k=='water' and p.area>500000:continue
  if k=='water' and p.area>50000 and not land.intersects(p): continue
  if k=='water' and p.area>50000 and p.intersection(land).area<p.area*.15:continue
  x,z=p.centroid.coords[0]
  if not land.intersects(p) and not (k=='pier' and p.distance(land)<70):continue
  if in_core(x,z) and areaFilter.contains(p):continue
  if k=='park' and t.get('name'):
   pt=p.representative_point()
   out['places'].append(dict(n=t['name'],x=rounded(pt.x),z=rounded(pt.y),h=0))
  if k in ('park','wood','grass','garden') and p.area>1600:parks.append(p)
  for b in writeShape(p,.34 if p.area>10000 else .14):a.append(dict(k=k,**b))
 tick('areas',len(a),'parks',len(parks))
 return parks
def building_data(land,out,base):
 palette=[[0xbfafa0,0xc7bdad,0xb7a591,0xb69d87,0xbcb1a2,0xb19988],
  [0xa0715c,0x966756,0x834f40,0x99634d,0x875145,0xaa8272,0x957266],
  [0xab9272,0xbfa98b,0xcaba9f,0x968779,0xc4b29a,0xbbb2a5],
  [0x527087,0x677c8b,0x637780,0x5a7582,0x596875,0x4f616d,0x678697],
  [0xa7a49c,0xc0bcb0,0xaba7a5,0x95918d,0xb4aea0],
  [0x655f57,0x686669,0x4b585e,0x717476,0x6c6f73]]
 old=[poly(b).buffer(0) for b in base['buildings'] if b.get('m',0)<3]
 index=STRtree(old)
 pad=land.buffer(23)
 sh.prepare(pad)
 B=out['buildings'];banks=[];skipped=0
 def record(b,i,t,h,kind):
  seed=(i*2654435761) % 2**32
  tex=t.get('building:material')
  if tex in ('mirror','glass','metal'): style=3
  elif tex=='brick':style=1
  elif h>92: style=[2,3,3,4,5][seed%5]
  elif h>40: style=[0,1,2,3,4,5][seed%6]
  elif kind in ('museum','library','university','church','public'):style=0
  else:style=[0,1,1,1,0,4][seed%6]
  cr=palette[style][(seed//137)%len(palette[style])]
  color=t.get('building:colour','')
  if re.fullmatch('#[a-fA-F0-9]{6}',color):
   cr=sum(min(210,max(58,int(color[1+u:3+u],16)))<<(16-u*4) for u in (0,2,4))
  b.update(h=rounded(h),s=seed%1000,st=style,c=cr)
  if style in [3,5]:b['g']=1
  return b
 for foreign in [False,True]:
  for i,t,g in inp('banks' if foreign else 'buildings'):
   kind=t['building']
   if underground(i,kind,t):continue
   if kind in ('roof','bridge','construction','greenhouse','carport','tent'):continue
   a=rings(g);x,z=a.centroid.coords[0]
   if x<-5050 or z>8000 or z < -14400 or x>8000:continue
   if foreign:
    if in_core(x,z,92):continue
   elif not inside(pad,x,z):continue
   h=num(t.get('height'))*(.3048 if re.search(r"ft|'",t.get('height','')) else 1)
   if h<.3:h=num(t.get('building:levels'))*3.2+1.3
   if h<2:h=9.5+i%19
   h=min(600,h)
   if a.area<(45 if foreign else 3.5) or h<1.7:continue
   if foreign:
    if h<15 or (h<39 and i%5!=3) or (h<35 and a.area<155):continue
    if not a.is_valid:a=a.buffer(0)
    for b in writeShape(a,1.85):banks.append(record(b,i,t,h,kind))
    continue
   if in_core(x,z,125):
    if not a.is_valid:a=a.buffer(0)
    if a.is_empty:continue
    candidates=index.query(a,predicate='intersects')
    if len(candidates) and any(old[j].intersection(a).area > min(20,a.area*.24) for j in candidates):
     skipped+=1;continue
    if in_core(x,z,-2):continue
   for b in writeShape(a,.11):
    b=record(b,i,t,h,kind)
    b['osm']=i
    if kind in ('house','terrace','residential','apartments','detached','semidetached_house','townhouse','brownstone','row_house'):b['home']=1
    elif kind=='yes' and b['st']<2 and h<=26:b['home']=2
    lo=max(0,num(t.get('min_height'),num(t.get('building:min_level'))*3.2))
    if lo>0 and lo<h-1:b['m']=rounded(lo)
    if kind in ('university','public','church','hospital','school','civic','mosque','synagogue','cathedral','train_station','museum','fire_station','college','government'):b['civic']=1
    B.append(b)
   if 'name' in t and len(t['name'])<105 and t['name'].strip():
    spot=dict(n=t['name'].strip(),x=rounded(x),z=rounded(z),h=rounded(h))
    if 'name:zh' in t:spot['zh']=t['name:zh']
    out['places'].append(spot)
 tick('buildings',len(B),'adjacent skyline',len(banks),'old',skipped)
 return banks
VEH=dict(motorway=11,motorway_link=6.5,trunk=11,trunk_link=6.5,primary=10,primary_link=6.5,secondary=10,
 secondary_link=6.5,tertiary=9,tertiary_link=6,residential=8.5,unclassified=8.5,living_street=6,service=4.5,busway=7)
FOOT=dict(footway=2.4,pedestrian=5,path=1.8,cycleway=2.4,steps=2.1)
def mark_lane(t):
 path=t.get('highway')=='cycleway'
 if path:return 'path'
 def lane(side):return t.get('cycleway:'+side) in ('lane','track','opposite_track')
 if lane('both') or lane('left') and lane('right'):return 'both'
 if lane('left'): return 'left'
 if lane('right'):return 'right'
 if t.get('cycleway') in ('track','lane','opposite_track'):return 'right' if t.get('oneway') in ('1','yes') else 'both'
def roads(out,base,land):
 R=out['roads'];extra={};shared={};edges=set()
 def edge(a,b):return (a,b) if a<b else (b,a)
 for i,b in enumerate(base['roads']):
  p=pairs(b['p'])
  for x,y in zip(p,p[1:]):shared[edge(x,y)]=i
 # Preserve exact hundred-metre network nodes on both sides of the old map seam.
 # Consecutive points shared with an old OSM way reuse the old index.
 walkway=land.buffer(42);sh.prepare(walkway)
 for i,t,g in inp('streets'):
  hw=t.get('highway');vehicle=hw in VEH
  if not vehicle and hw not in FOOT:continue
  if t.get('tunnel','no') not in ('no','building_passage') or t.get('area')=='yes':continue
  if t.get('indoor')=='yes' or t.get('location')=='underground' or num(t.get('level'))<0 or num(t.get('layer'))<0:continue
  if t.get('access') in ('private','no') and hw in ('steps','service','path','footway'):continue
  ck=0 if vehicle else 2 if t.get('footway')=='crossing' else 1
  cls=0 if hw.startswith(('motorway','trunk')) else 1 if hw.startswith(('primary','secondary')) else 3 if hw in ('service','busway') else 2
  one=t.get('oneway') in ('yes','true','1','-1','reverse') or t.get('oneway')!='no' and (hw in ('motorway','motorway_link') or t.get('junction')=='roundabout')
  w=width_metres(t.get('width'));n=num(t.get('lanes'))
  guess=max(VEH[hw],n*3.3+2) if vehicle else 3.6 if ck==2 or t.get('footway')=='sidewalk' else FOOT[hw]
  width=max(guess*.7,w) if vehicle and 2<w<40 else w if not vehicle and .8<w<30 else guess
  attrs={'k':ck,'w':rounded(min(44,width))}
  if vehicle:
   lanes=min(8,max(1,round(n))) if n>0 else (3 if one else 4) if cls<2 else (1 if one or cls==3 else 2)
   attrs.update(c=cls,l=lanes)
   if one:attrs.update(o=1)
  if t.get('name'):attrs.update(n=t['name'])
  if t.get('oneway') in ('-1','reverse'):g=g[::-1]
  lane=mark_lane(t)
  if lane:attrs['bk']=lane
  br=t.get('bridge','no')!='no'
  if br: attrs['bridge']=min(5,max(1,num(t.get('layer'))))
  path=pairs(flat(g,False));run=[]
  def finish():
   if len(run)>1:R.append(dict(**attrs,p=[v for pt in run for v in pt]))
  for u,v in zip(path,path[1:]):
   key=edge(u,v)
   j=shared.get(key)
   if lane and j!=None:extra[j]=lane
   if j!=None or key in edges or (in_core(*u,-5) and in_core(*v,-5)) or (not br and not (inside(walkway,*u) or inside(walkway,*v))) or br and max(abs(u[0]),abs(v[0]))>7900:
    finish();run=[];continue
   if not run:run=[u]
   run.append(v);edges.add(key)
  finish()
 # Cap elevated road heights by both their layer and distance from a ramp foot.
 nodes=set();net=defaultdict(list);cap={}
 for r in R+base['roads']:
  pts=pairs(r['p'])
  if 'bridge' not in r:
   if r.get('y'):continue
   if r['k']==0:nodes.update(pts)
  else:
   for a,b in zip(pts,pts[1:]):
    d=math.dist(a,b)
    net[a].append((b,d));net[b].append((a,d))
    for x in (a,b):cap[x]=min(cap.get(x,100),9*r['bridge'])
 heap=[(0,q) for q in nodes if q in net];heapq.heapify(heap)
 dist={}
 while heap:
  d,k=heapq.heappop(heap)
  if k in dist:continue
  dist[k]=d
  for pt,l in net[k]:
   if pt not in dist:heapq.heappush(heap,(d+l,pt))
 for r in R:
  if r.pop('bridge',0):
   pts=pairs(r['p'])
   if r['k']!=0 and math.dist(pts[0],pts[-1])<75:continue
   r['y']=[rounded(min(cap[x],.057*dist.get(x,320) if r['k']==0 else 6)) for x in pts]
 out['lanes']=[[i,k] for i,k in sorted(extra.items())]
 tick('streets',len(R),'bike',sum(1 for b in R if 'bk' in b)+len(extra))
def plant(land,out,base,parks):
 # Retain the Midtown trees. Add mapped trunks, avenue rows and groves,
 # rejecting overlaps with streets and ground-floor footprints.
 rng=random.Random(4917);allpts=[];features=[]
 for b in out['buildings']+base['buildings']:
  if b.get('m',0)<2.5:features.append(poly(b).buffer(.45))
 street=[]
 for r in out['roads']:
  if r.get('k')==2:continue
  l=LineString(pairs(r['p']))
  # Sidewalk ribbons often extend from the kerb to the facade, leaving
  # no space for a tree. Preserve a clear central path and the full width
  # of cycle paths and carriageways, with another half-metre for mirrors.
  radius=1.04 if r['k']==1 and not r.get('bk') and r['w']>=3 else r['w']/2+.54
  street.append(l.buffer(radius,quad_segs=2))
  if r['k']==0 and r['c'] in (1,2) and not r.get('y'):
   for edge in (1,-1):
    x=rng.uniform(4,19)
    while x<l.length-4:
     a=l.interpolate(x-.5);b=l.interpolate(x+.5);mid=l.interpolate(x)
     mult=edge*(r['w']*.5+1.18)
     allpts.append((mid.x-(b.y-a.y)*mult,mid.y+(b.x-a.x)*mult))
     x+=rng.uniform(10,19)
 targets=[]
 for x,z in inp('trees'):
  if not in_core(x,z,60):targets.append((x,z))
 for p in parks:
  if not p.is_valid:p=p.buffer(0)
  if p.area<1700:continue
  x,z,X,Z=p.bounds
  n=min(64000,int((X-x)*(Z-z)/123))
  xs=np.array([rng.uniform(x,X) for _ in range(n)]);zs=np.array([rng.uniform(z,Z) for _ in range(n)])
  mask=sh.contains_xy(p,xs,zs)
  allpts.extend(zip(xs[mask],zs[mask]))
 features+=street+[poly(b).buffer(.57) for b in out['areas'] if b['k'] in ('water','pitch','play','pier')]
 obstacles=STRtree(features)
 bins=set()
 dst=out['trees']
 pts=targets+allpts
 cand=np.array([(x,z) for x,z in pts if not in_core(x,z,40)])
 take=sh.contains_xy(land,cand[:,0],cand[:,1])
 take[obstacles.query(sh.points(cand),predicate='intersects')[0]]=False
 for i in np.flatnonzero(take):
  x,z=cand[i];cx,cz=math.floor(x/3),math.floor(z/3)
  if (cx,cz) in bins:continue
  if i>=len(targets) and any((cx+dx,cz+dz) in bins for dx,dz in [(-1,0),(0,-1),(0,1),(1,0)]):continue
  bins.add((cx,cz))
  dst.extend([rounded(x),rounded(z),round(rng.uniform(.67,1.26),2)])
 tick('trees',len(dst)//3)
def main():
 target.mkdir(parents=True,exist_ok=True)
 land=Polygon(inp('shore'));sh.prepare(land)
 base=json.loads((root/'public/city.json').read_text())
 out=dict(bounds=dict(x0=-3275,x1=6485,z0=-13700,z1=6590),buildings=[],roads=[],areas=[],trees=[],places=[],shore=flat(land.simplify(.26).exterior.coords))
 banks=building_data(land,out,base)
 roads(out,base,land)
 parks=terrain(land,out)
 plant(land,out,base,parks)
 emit(target/'island.json',out)
 emit(target/'banks.json',banks)
if __name__=='__main__':main()
