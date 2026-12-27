// A compact routing graph for the *playable* city, independent of car AI.
// Shared decimetre nodes are exact, including the seams on both sides of
// Midtown. Only intersecting lines that share a point meet. Raised roads
// carry a height key, so underpasses do not become turns.
const TILE=64;
const cell=(x,z)=>x*4096+z;
const nodeKey=(x,z,y)=> (Math.round(x*10)*400009+Math.round(z*10))*1024+Math.round(y);
const sq=(x,z)=>x*x+z*z;
const limit=(t,l,h)=>Math.min(h,Math.max(l,t));

class Queue {
  constructor(){this.indices=[];this.keys=[];}
  reset(){this.indices.length=this.keys.length=0;}
  push(id,distance){
    const a=this.indices,k=this.keys;
    let i=a.length;
    while(i){
      const parent=(i-1)>>1;
      if(k[parent]<=distance)break;
      a[i]=a[parent];k[i]=k[parent];i=parent;
    }
    a[i]=id;k[i]=distance;
  }
  take(){
    const a=this.indices,k=this.keys;
    const result=a[0],item=a.pop(),value=k.pop();
    if(a.length){
      let i=0;
      while(i*2+1<a.length){
        let j=i*2+1;
        if(j+1<a.length&&k[j+1]<k[j])j++;
        if(k[j]>=value)break;
        a[i]=a[j];k[i]=k[j];i=j;
      }
      a[i]=item;k[i]=value;
    }
    return result;
  }
}

// Road segments are stored once. At most two directed links point to each.
// No adjacency objects are kept for individual sidewalk vertices.
export class Streets{
  constructor(roads,driving=false){
    this.roads=roads;this.driving=driving;
    const keep=r=>driving ? r.k===0&&r.c<=2 : r.k!==0||r.c!==0;
    let cap=0;
    for(const r of roads)if(keep(r))cap+=r.p.length/2;
    const xs=this.x=new Float32Array(cap),zs=this.z=new Float32Array(cap);
    const ys=this.y=new Float32Array(cap),head=this.head=new Int32Array(cap).fill(-1);
    const to=this.to=new Int32Array(cap*2),next=this.next=new Int32Array(cap*2);
    const ways=this.ways=new Int32Array(cap),length=this.length=new Float32Array(cap);
    const grid=this.grid=new Map(),ids=new Map();
    const node=(x,z,y)=>{
      const key=nodeKey(x,z,y);
      let id=ids.get(key);
      if(id===undefined){
        id=ids.size;
        ids.set(key,id);
        xs[id]=x;zs[id]=z;ys[id]=y;
      }
      return id;
    };
    const groups=new Int32Array(cap).fill(-1);
    function find(x){
      while(groups[x]>=0)x=groups[x];
      return x;
    }
    let m=0;
    for(let i=0;i<roads.length;i++){
      const r=roads[i];
      if(!keep(r)||r.p.length<4)continue;
      let a=node(r.p[0],r.p[1],r.y?.[0]||0);
      for(let j=2;j<r.p.length;j+=2){
        const b=node(r.p[j],r.p[j+1],r.y?.[j>>1]||0);
        if(a===b||sq(xs[a]-xs[b],zs[a]-zs[b])<.0000001)continue;
        let A=find(a),B=find(b);
        if(A!==B){
          if(groups[A]>groups[B]){const t=A;A=B;B=t;}
          groups[A]+=groups[B];groups[B]=A;
        }
        const id=m*2;
        to[id]=b;to[id+1]=a;
        next[id]=head[a];head[a]=id;
        if(!driving||!r.o){next[id+1]=head[b];head[b]=id+1;}
        ways[m]=i;
        length[m]=Math.sqrt(sq(xs[a]-xs[b],zs[a]-zs[b]));
        const x0=Math.floor(Math.min(xs[a],xs[b])/TILE),x1=Math.floor(Math.max(xs[a],xs[b])/TILE);
        const z0=Math.floor(Math.min(zs[a],zs[b])/TILE),z1=Math.floor(Math.max(zs[a],zs[b])/TILE);
        for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
          const key=cell(x,z);
          let list=grid.get(key);
          if(!list)grid.set(key,list=[]);
          list.push(m);
        }
        a=b;m++;
      }
    }
    this.nodes=ids.size;this.segments=m;
    let root=0;
    for(let i=1;i<this.nodes;i++)if(groups[i]<groups[root])root=i;
    this.connected=new Uint8Array(this.nodes);
    this.size=-groups[root];
    for(let i=0;i<this.nodes;i++)if(find(i)===root)this.connected[i]=1;
    if(driving){
      // A connected vehicle lane may still dead-end into a one-way ramp.
      // Use only nodes with both a way into and a way out of Midtown.
      let anchor=-1,best=Infinity;
      const back=new Int32Array(ids.size).fill(-1),prior=new Int32Array(m*2);
      for(let i=0;i<ids.size;i++)if(this.connected[i]){
        const d=sq(xs[i],zs[i]);
        if(d<best){best=d;anchor=i;}
        for(let q=head[i];q>=0;q=next[q]){
          prior[q]=back[to[q]];back[to[q]]=q;
        }
      }
      const reach=(h,n,flip)=>{
        const stack=[anchor],seen=new Uint8Array(ids.size);
        while(stack.length){
          const v=stack.pop();if(seen[v])continue;
          seen[v]=1;
          for(let q=h[v];q>=0;q=n[q])if(!seen[to[q^flip]])stack.push(to[q^flip]);
        }
        return seen;
      };
      const f=reach(head,next,0),b=reach(back,prior,1);
      const good=f.reduce((sum,k,i)=>sum+(k&b[i]),0);
      if(good>this.size/2){
        for(let i=0;i<this.nodes;i++)this.connected[i]=f[i]&b[i];
        this.size=good;
      }
    }
    this.distance=new Float64Array(this.nodes);
    this.prev=new Int32Array(this.nodes);
    this.closed=new Uint8Array(this.nodes);
    this.queue=new Queue();
  }
  // Return the point on a line, not a street intersection a block away.
  // Optional condition is used for safe map starts, not for path cost.
  snap(p,{r=48,filter,ground=false,prefer='',any=false,height}={}){
    const {grid,x,z,y,to,ways,roads,connected,length}=this;
    let best=Infinity,index=-1,t=0;
    const x0=Math.floor((p.x-r)/TILE),x1=Math.floor((p.x+r)/TILE);
    const z0=Math.floor((p.z-r)/TILE),z1=Math.floor((p.z+r)/TILE);
    for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
      const list=grid.get(cell(i,j));
      if(!list)continue;
      for(const e of list){
        const a=to[e*2+1],b=to[e*2],road=roads[ways[e]];
        if(!any&&(!connected[a]||!connected[b]))continue;
        const dx=x[b]-x[a],dz=z[b]-z[a];
        const f=limit(((p.x-x[a])*dx+(p.z-z[a])*dz)/(length[e]*length[e]),0,1);
        // A ramp can end on the ground. Testing its higher endpoint
        // rejects even a street-level arrival below the bridge.
        if(ground&&y[a]+(y[b]-y[a])*f>.26)continue;
        const X=x[a]+dx*f,Z=z[a]+dz*f;
        const d=sq(p.x-X,p.z-Z);
        if(d>r*r)continue;
        const dh=height==null?0:height-(y[a]+(y[b]-y[a])*f);
        const score=d+16*dh*dh+(prefer==='street'&&!road.n?484:0)+(prefer==='bike'&&!road.bk?49:0)+
          (road.k===0?0:road.bk?0:prefer==='ride'?100:9);
        if(score>=best||filter&&!filter(X,Z,road,dx,dz))continue;
        t=f;index=e;best=score;
      }
    }
    if(index<0)return null;
    const a=to[index*2+1],b=to[index*2];
    const X=x[a]+(x[b]-x[a])*t,Z=z[a]+(z[b]-z[a])*t;
    return {x:X,z:Z,y:y[a]+(y[b]-y[a])*t,a,b,t,edge:index,
      yaw:Math.atan2(x[b]-x[a],z[a]-z[b]),road:roads[ways[index]],gap:Math.hypot(p.x-X,p.z-Z)};
  }
  closest(p,opts={}){
    return this.snap(p,{r:45,...opts})||this.snap(p,{...opts,r:180})||this.snap(p,{...opts,r:480});
  }
  // A* on centre lines, with separate preferences for riding and walking.
  // Link costs always exceed Euclidean distance. Start and end can both
  // be mid-link, including on the same one-way street.
  route(from,target,ride=false){
    const {x,z,length,to,ways,roads,prev,distance,closed,queue,head,next,driving}=this;
    // Riding up a ramp the centreline can be well above ground. Match the
    // tyre's level to the deck, including above/below another path. The
    // destination is independent of the player's current elevation.
    const deck=ride&&!driving&&from.y>=1.7?from.y-1.7:undefined;
    const prefer=ride?'ride':'';
    const s=this.closest(from,{prefer,height:deck,ground:!driving&&(deck==null?from.y<4:deck<.18)});
    const t=this.closest(target,{prefer,ground:!driving&&!target.altitude});
    if(!s||!t)return null;
    const weight=e=>{
      const r=roads[ways[e]];
      if(driving)return 1;
      if(ride){
        if(r.bk)return 1;
        if(r.k===2)return 1.18;
        if(r.k===1)return 2.38;
        return r.c===2?1.25:r.c===3?1.55:1.48;
      }
      return r.k===0?1.07:1;
    };
    const bi=road=>!driving||!road.o;
    const straight=s.edge===t.edge&&(s.t<=t.t||bi(s.road));
    let end=-1,score=straight?Math.abs(t.t-s.t)*length[s.edge]*weight(s.edge):Infinity;
    if(!straight){
      queue.reset();distance.fill(Infinity);closed.fill(0);
      const add=(i,d,via)=>{
        if(d>=distance[i])return;
        distance[i]=d;prev[i]=via;
        queue.push(i,d+Math.sqrt(sq(x[i]-t.x,z[i]-t.z)));
      };
      if(bi(s.road)||s.t<1e-5)add(s.a,s.t*length[s.edge]*weight(s.edge),-1);
      add(s.b,(1-s.t)*length[s.edge]*weight(s.edge),-1);
      while(queue.indices.length){
        if(queue.keys[0]>=score)break;
        const u=queue.take();
        if(closed[u])continue;
        closed[u]=1;
        const base=distance[u];
        if(u===t.a||u===t.b&&(bi(t.road)||t.t>.99999)){
          const d=base+length[t.edge]*(u===t.a?t.t:1-t.t)*weight(t.edge);
          if(d<score){end=u;score=d;}
        }
        for(let link=head[u];link!==-1;link=next[link]){
          const v=to[link];
          if(!closed[v])add(v,base+length[link>>1]*weight(link>>1),link);
        }
      }
      if(end===-1)return null;
    }
    const path=[];
    for(let v=end;v>=0;){
      const link=prev[v];
      path.push([v,link<0?s.edge:link>>1]);
      if(link<0)break;
      v=to[link^1];
    }
    const pts=[from.x,from.z],legs=[];
    let total=0,height=s.y;
    function point(X,Z,e,H=height){
      const len=Math.hypot(X-pts[pts.length-2],Z-pts[pts.length-1]);
      if(len<.025)return;
      const road=e===undefined?null:roads[ways[e]];
      legs.push({at:total,road,y:height,dy:H-height});height=H;
      total+=len;pts.push(X,Z);
    }
    point(s.x,s.z);
    for(let i=path.length-1;i>=0;i--){
      const [v,e]=path[i];point(x[v],z[v],e,this.y[v]);
    }
    point(t.x,t.z,t.edge,t.y);
    point(target.x,target.z);
    return {pts,length:total,legs};
  }
}
