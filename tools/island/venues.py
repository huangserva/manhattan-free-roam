"""Choose fictional playable businesses, one per suitable ground floor.
    python tools/island/venues.py WORK
Projection, street tags and footprints © OpenStreetMap contributors, ODbL.
No business names, exact real-world tenants or private addresses are imported.
"""
from compile import (json, math, re, root, target, inp, emit, tick, Counter, poly,
                     pairs, sh, Polygon, STRtree, cKDTree, np, defaultdict, orient)
import zlib
from itertools import product

TYPES='cafe florist bakery toys records pharmacy books photo garage bikes gallery theatre diner music'.split()
HINTS=dict(cafe='cafe', restaurant='diner', fast_food='diner', pharmacy='pharmacy',
           florist='florist', bakery='bakery', toys='toys', music='records', chemist='pharmacy',
           books='books', library='books', photo='photo', car_repair='garage', bicycle='bikes',
           gallery='gallery', theatre='theatre', musical_instrument='music')

def compile_venues():
 base=json.loads((root/'public/city.json').read_text())
 extra=json.loads((target/'island.json').read_text())
 iconids=set(map(int,re.findall(r"'\s*,\s*(\d{6,})\s*,",(root/'src/island/icons-sites.js').read_text())))
 assert len(iconids)>=12
 sides=[]
 for r in base['roads']+extra['roads']:
  if r['k']!=0 or r.get('y') or r['c'] not in (1,2) or not r.get('n'):continue
  pts=pairs(r['p'])
  for (x,z),(X,Z) in zip(pts,pts[1:]):
   n=max(1,math.ceil(math.hypot(X-x,Z-z)/3))
   sides.extend((x+(X-x)*(i+.5)/n,z+(Z-z)*(i+.5)/n,r['w']/2,r['n']) for i in range(n))
 roads=cKDTree([(x,z) for x,z,_,_ in sides])
 stores=[]
 for i,t,p in inp('shops'):
  k=HINTS.get(t.get('shop') or t.get('amenity') or t.get('tourism'))
  if k:stores.append((p,k))
 tenants=cKDTree([p for p,k in stores])
 bs=base['buildings']+extra['buildings']
 footprints=[poly(b) for b in bs]
 index=STRtree([p if b.get('m',0)<4.28 else None for p,b in zip(footprints,bs)])
 shore=Polygon(inp('shore'));sh.prepare(shore)
 edges=[]
 for i,b in enumerate(bs):
  if (b.get('m',0)>0 or b['h']-b.get('r',0)<5.4 or b.get('civic') or
      b.get('lm') is not None or b.get('ts') or b.get('nr') or b.get('osm') in iconids):continue
  g=footprints[i]
  if not g.is_valid or g.area<56:continue
  p=list(orient(g,sign=1).exterior.coords)
  for (x,z),(X,Z) in zip(p,p[1:]):
   dx=X-x;dz=Z-z;l=math.hypot(dx,dz)
   if l<7.74:continue
   cx,cz=(x+X)/2,(z+Z)/2
   if abs((cx-465)*.8746+(cz+239.5)*.4848)<245 and abs((cx-465)*.4848-(cz+239.5)*.8746)<130:continue
   edges.append((i,cx,cz,dz/l,-dx/l,l))
 mids=np.array([(x,z) for _,x,z,*_ in edges])
 ds,ns=roads.query(mids);dt,nt=tenants.query(mids)
 candidates=[]
 for j,(i,x,z,nx,nz,l) in enumerate(edges):
  a,b,w,street=sides[ns[j]]
  gap=ds[j]-w
  if not 3.4<gap<16.5 or (a-x)*nx+(b-z)*nz<.89*ds[j]:continue
  if not sh.contains_xy(shore,x,z):continue
  # Keep clearance for walls, furniture, and an unobstructed pavement to
  # the street including a 2.4 m wide corridor in front of the door.
  def at(u,d):return (x+u*nz+d*nx,z-u*nx+d*nz)
  def panel(r,start,end):return Polygon([at(-r,start),at(r,start),at(r,end),at(-r,end)])
  inside=panel(3.67,-6.14,-.01)
  if not footprints[i].contains(inside):continue
  approach=panel(1.26,-.2,gap+1.75)
  if any(k!=i for k in index.query(approach,predicate='intersects')):continue
  full=panel(3.68,-6.15,1.14)
  if any(k!=i for k in index.query(full,predicate='intersects')):continue
  seed=zlib.crc32(('%.2f/%.2f'%(x,z)).encode())
  kind=stores[nt[j]][1] if dt[j]<8 and seed%5<2 else TYPES[seed%len(TYPES)]
  priority=min(25.,dt[j])+.65*abs(gap-6)+seed/2**31
  candidates.append((priority,[i,round(x,3),round(z,3),round(nx,7),round(nz,7),kind,seed,street]))
 grid=defaultdict(list);selected=set();out=[];seeds=set()
 # Prefer shop-lined streets, but serve quiet neighbourhoods too.
 for score,row in sorted(candidates):
  i,x,z,nx,nz,kind,seed,street=row
  if i in selected or seed in seeds:continue
  a=math.floor(x/130);b=math.floor(z/130)
  radius=70 if score<10 else 88
  if any(math.hypot(x-other[1],z-other[2])<radius for u,v in product(range(a-1,a+2),range(b-1,b+2)) for other in grid[u,v]):continue
  selected.add(i);seeds.add(seed)
  grid[a,b].append(row);out.append(row)
 tick('Suitable',len(candidates),'selected',len(out),'old Midtown',sum(r[0]<len(base['buildings']) for r in out))
 tick('Kinds',Counter(v[5] for v in out))
 tick('Extent',min(r[2] for r in out),max(r[2] for r in out))
 assert len(out)>700 and len(set(v[5] for v in out))==len(TYPES)
 emit(target/'shops.json',sorted(out))

if __name__=='__main__':compile_venues()
