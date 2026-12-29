// Collision for street furniture and Meshy scenery. Keep it separate from the
// building footprints: a Christmas display is not a roof for the delivery game.
import { Matrix4 } from 'three';

const TILE = 12, EPS = .00001;
const cell = (x,z) => Math.floor(x / TILE) + Math.floor(z / TILE) * 65536;
const cache = new WeakMap();
const clamp = (v, n) => v < 0 ? 0 : v >= n ? n - 1 : Math.floor(v);

// Slice in local space across the widest axis. Each occupied cell of the
// elevation holds its actual depth interval. Thus the arch stays open, the
// train is long and thin and the upper branches overhang the trunk. Reuse
// across instances. No renderer readback or per-triangle tests during play.
export function profile(geo) {
  if (cache.has(geo)) return cache.get(geo);
  if (!geo.boundingBox) geo.computeBoundingBox();
  const {min:a,max:b} = geo.boundingBox, swap = b.z-a.z > b.x-a.x;
  const left = swap ? a.z : a.x, right = swap ? b.z : b.x;
  const n = Math.max(12,Math.min(108,Math.ceil((right-left)/.115)));
  const m = Math.max(12,Math.min(100,Math.ceil((b.y-a.y)/.115)));
  const dx = (right-left)/n, dy = (b.y-a.y)/m;
  const lo = new Float32Array(n*m).fill(Infinity), hi = new Float32Array(n*m).fill(-Infinity);
  const attr = geo.attributes.position, idx = geo.index?.array;
  const x = new Float32Array(attr.count), y = new Float32Array(attr.count), z = new Float32Array(attr.count);
  function mark(u,v,d) {
    const at=clamp(v,m)*n+clamp(u,n);
    if (d < lo[at]) lo[at]=d;
    if (d > hi[at]) hi[at]=d;
  }
  for (let i=0;i<attr.count;i++) {
    x[i]=((swap?attr.getZ(i):attr.getX(i))-left)/dx;
    y[i]=(attr.getY(i)-a.y)/dy;
    z[i]=swap?attr.getX(i):attr.getZ(i);
    mark(x[i],y[i],z[i]);
  }
  // Sample the interiors of long triangles as well as vertices. Thin posts
  // and sparsely triangulated glass panels must not vanish between cells.
  for(let k=0;k<(idx?.length??x.length);k+=3){
    const i=idx?idx[k]:k,j=idx?idx[k+1]:k+1,h=idx?idx[k+2]:k+2;
    const ax=x[j]-x[i],bx=x[h]-x[i],ay=y[j]-y[i],by=y[h]-y[i];
    const span=Math.max(Math.abs(ax),Math.abs(bx),Math.abs(ay),Math.abs(by),Math.abs(ax-bx),Math.abs(ay-by));
    if(span<.64)continue;
    const den=Math.ceil(span*1.45);
    for(let l=0;l<=den;l++)for(let t=0;t<=den-l;t++){
      const u=l/den,v=t/den;
      mark(x[i]+u*ax+v*bx,y[i]+u*ay+v*by,z[i]+u*(z[j]-z[i])+v*(z[h]-z[i]));
    }
  }
  const radius=Math.hypot(Math.max(Math.abs(a.x),Math.abs(b.x)),Math.max(Math.abs(a.z),Math.abs(b.z)));
  const data={lo,hi,n,m,dx,dy,left,bottom:a.y,top:b.y,swap,radius};
  cache.set(geo,data);
  return data;
}
const outside=(v,lo,hi)=>v<lo?lo-v:v>hi?v-hi:0;
// Returns the first matching body, or a support height. Strict inequalities
// let a character stand on a surface without colliding with it sideways.
function sample(o,x,z,y0,y1,r,mode) {
  if(o.y1<=y0+EPS||o.y0>=y1-EPS||o.owner?.visible===false)return null;
  const dx=x-o.x,dz=z-o.z;
  if(dx*dx+dz*dz>(r+o.radius)**2)return null;
  const u=dx*o.c-dz*o.s, v=dz*o.c+dx*o.s;
  const q=o.profile;
  if(!q){
    if(!o.round&&Math.max(0,Math.abs(u)-o.hw)**2+Math.max(0,Math.abs(v)-o.hd)**2>r*r)return null;
    return mode===0?o:mode>0?o.y1:o.y0;
  }
  const X=(q.swap?v:u)/o.k,Z=(q.swap?u:v)/o.k,R=r/o.k;
  const i0=clamp((X-R-q.left)/q.dx,q.n), i1=clamp((X+R-q.left)/q.dx,q.n);
  const j0=clamp((y0-o.y0)/(q.dy*o.k),q.m), j1=clamp((y1-o.y0-EPS)/(q.dy*o.k),q.m);
  for(let j=mode>0?j1:j0;j>=j0&&j<=j1;j+=mode>0?-1:1){
    const row=j*q.n;
    for(let i=i0;i<=i1;i++){
      const at=row+i;
      if(q.lo[at]>q.hi[at])continue;
      const l=q.left+q.dx*i;
      if(outside(X,l,l+q.dx)**2+outside(Z,q.lo[at]-.012,q.hi[at]+.012)**2>R*R)continue;
      if(!mode)return o;
      const h=o.y0+(mode>0?j+1:j)*q.dy*o.k;
      if(mode>0 && h>y1+EPS)return null;
      return h;
    }
  }
  return null;
}

export class SolidField {
  constructor(){
    this.grid=new Map();
    this.pavement=new WeakMap();
    this.models=[];
    this.floating=[];
    this.chimneys=[];
    this.floatBase=Infinity;
    this.stackBase=Infinity;
    this.counts=Object.create(null);
    this.temp=new Matrix4();
    this.enabled=true;
  }
  // Static shapes occupy all cells reachable by the widest one-cell query.
  // Registration and eviction share exactly the same footprint, including
  // the negative side of the grid and the 4 m margin on either side.
  _cells(o, visit) {
    const r = o.radius + 4;
    for (let i = Math.floor((o.x-r)/TILE); i <= Math.floor((o.x+r)/TILE); i++)
      for (let j = Math.floor((o.z-r)/TILE); j <= Math.floor((o.z+r)/TILE); j++)
        visit(i + j * 65536);
  }
  _add(o) {
    this.counts[o.name] = (this.counts[o.name] || 0) + 1;
    this._cells(o, id => {
      // Most cells hold just a tree or a rooftop unit. An empty array
      // grown with push reserves many unused slots for each such cell.
      const list = this.grid.get(id);
      if (!list) { this.grid.set(id, [o]); return; }
      this.pavement.delete(list);
      if (list.length < 5) this.grid.set(id, list.concat(o));
      else list.push(o);
    });
    return o;
  }
  moveShape(o,x,z){
    if(!this.remove(o))return false;
    o.x=x;o.z=z;this._add(o);
    return true;
  }
  remove(o) {
    if (!o) return false;
    let removed = false;
    function drop(list) {
      const index = list.indexOf(o);
      if (index === -1) return false;
      list.splice(index, 1);
      return true;
    }
    if (o.profile) {
      const moving = drop(this.floating) || drop(this.chimneys);
      if (moving) {
        drop(this.models);
        return true;
      }
    }
    this._cells(o, id => {
      const list = this.grid.get(id);
      if (!list || !drop(list)) return;
      this.pavement.delete(list);
      removed = true;
      if (!list.length) this.grid.delete(id);
    });
    if (removed) {
      if (o.profile) drop(this.models);
      if (--this.counts[o.name] === 0) delete this.counts[o.name];
    }
    return removed;
  }
  box(name,x,y,z,w,h,d,yaw=0,owner=null){
    return this._add({name,x,z,y0:y,y1:y+h,hw:w/2,hd:d/2,radius:Math.hypot(w,d)/2,c:Math.cos(yaw),s:Math.sin(yaw),owner});
  }
  post(name,x,y,z,r,h,owner=null){
    // The circle's core is a point. Supplying zero half-extents lets the
    // walking solver use the radial normal instead of sliding on world axes.
    // sample() still tests the full pole radius plus the body radius.
    return this._add({name,x,z,y0:y,y1:y+h,radius:r,round:true,hw:0,hd:0,c:1,s:0,owner});
  }
  _pose(o){
    const a=o.node;
    a.updateWorldMatrix(true,false);
    if(o.id<0)this.temp.copy(a.matrixWorld);
    else {a.getMatrixAt(o.id,this.temp);this.temp.premultiply(a.matrixWorld);}
    const m=this.temp.elements;
    o.k=Math.hypot(m[0],m[2]);o.c=m[0]/o.k;o.s=-m[2]/o.k;
    o.x=m[12];o.z=m[14];o.y0=m[13]+o.k*o.profile.bottom;o.y1=m[13]+o.k*o.profile.top;
    o.radius=o.k*o.profile.radius;
    return o;
  }
  install(objects,targets) {
    for(const {node,model,role} of objects){
      if(role==='rig')continue; // the user's own sleigh
      const p=model.profile || profile(model.geo);
      for(let i=node.isInstancedMesh?0:-1;i<(node.isInstancedMesh?node.count:0);i++){
        const o=this._pose({node,profile:p,id:i,name:model.file,owner:node,role:role||'prop'});
        this.models.push(o);
        if(role==='balloon'){
          this.floating.push(o);
          this.floatBase=Math.min(this.floatBase,o.y0);
        }
        else this._add(o);
      }
    }
    for(const t of targets){
      this.chimneys.push({name:'xmas_chimney_roof.glb',profile:profile(t.body.geometry),node:t.body,id:-1,owner:t.group});
    }
    this.reseat();
  }
  reseat(){
    this.stackBase=Infinity;
    for(const t of this.chimneys){
      if(t.owner.visible)this._pose(t);
      if(t.y0!=null)this.stackBase=Math.min(this.stackBase,t.y0);
    }
  }
  move(){
    this.floatBase=Infinity;
    for(const o of this.floating)this.floatBase=Math.min(this.floatBase,this._pose(o).y0);
  }
  // A row of stoops can put hundreds of stair treads and posts in one
  // cell. Cache a conservative short list for the smaller swept probes.
  // All exact tests, vertical limits, owner visibility and insertion order
  // remain in sample(). Moving displays never enter this cache.
  _pavement(list,x,z,X,Z){
    let parts=this.pavement.get(list);
    if(!parts)this.pavement.set(list,parts=new Array(16));
    const stride=TILE/4;
    const u=Math.floor(x/stride),v=Math.floor(z/stride);
    const key=(u-4*X)+4*(v-4*Z);
    if(parts[key])return parts[key];
    const a=stride*(u+.5),b=stride*(v+.5),reach=stride*.5+.5+EPS;
    const local=[];
    for(const o of list){
      const knot=reach+o.radius;
      if(Math.abs(a-o.x)<=knot&&Math.abs(b-o.z)<=knot)local.push(o);
    }
    parts[key]=local;
    return local;
  }
  query(x,z,y0,y1,r,mode=0,footStep=0){
    if(!this.enabled)return null;
    let answer=null;
    const reach=Math.max(0,r-4),x0=Math.floor((x-reach)/TILE),z0=Math.floor((z-reach)/TILE);
    const nx=Math.floor((x+reach)/TILE)-x0+1,nz=Math.floor((z+reach)/TILE)-z0+1;
    // Dynamic objects remain in order and use their current vertical
    // extents. Never query the entire rooftop game for a far lower step.
    const start=y1>this.floatBase?-2:y1>this.stackBase?-1:0;
    for(let i=start;i<nx*nz;i++){
      let list=i===-2?this.floating:i===-1?this.chimneys:this.grid.get(x0+i%nx+(z0+Math.floor(i/nx))*65536);
      if(!list)continue;
      if(i>=0&&r<=.5&&list.length>8)list=this._pavement(list,x,z,x0,z0);
      for(const o of list){
        // Mesh contours are not stairs. Stepping across a narrow boot or
        // gift ribbon must never lift the player inside the next layer.
        if(footStep && !o.profile && o.y1<=y0+footStep+EPS)continue;
        const v=sample(o,x,z,y0,y1,r,mode);
        if(v===null)continue;
        if(!mode)return v;
        if(answer===null || mode*(v-answer)>0)answer=v;
      }
    }
    return answer;
  }
  hit(x,z,y0,y1,r=.32){
    return !!this.query(x,z,y0,y1,r);
  }
  floor(x,z,oldFeet,step,r=.32){
    const level=this.query(x,z,oldFeet-6,oldFeet+step,r,1);
    return level===null||level>oldFeet+step+EPS?-Infinity:level;
  }
  head(x,z,from,to,r=.32){
    const level=this.query(x,z,from,to,r,-1);
    return level===null?Infinity:Math.max(from,level);
  }
  // A fine probe from inside the free player capsule to the chase camera.
  camera(x,y,z,X,Y,Z,r=.15){
    const n=Math.ceil(Math.hypot(X-x,Y-y,Z-z)/.11);
    for(let i=1;i<=n;i++){
      const t=i/n,py=y+t*(Y-y);
      if(this.hit(x+t*(X-x),z+t*(Z-z),py-r,py+r,r))return (i-1)/n;
    }
    return 1;
  }
}
