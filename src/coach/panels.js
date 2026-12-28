import {BufferGeometry,BufferAttribute} from 'three';

// One indexed surface batch for a complete vehicle. Each patch is smooth
// up to its own boundary, including the rolled corners of the bumpers.
// Parts 1/2 are shared with the city's registration and livery atlas.
export const PART={
  enamel:0,pad:1,plate:2,ebony:3,alloy:4,nickel:5,liner:6,
  moulding:7,side:8,wind:9,back:10,mirror:11,head:12,tail:13,
  reflector:14,signal:15,intake:16,stop:17,sign:18,profile:19,
  tyre:20,hub:21,siding:22,cab:23,flare:24,seat:25
};
export const lerp=(a,b,t)=>a+(b-a)*t;
export const sat=n=>Math.min(1,Math.max(0,n));
export function ease(t){t=sat(t);return t*t*(3-2*t);}
export const interval=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n));
export const along=(a,b,t)=>a.map((v,j)=>lerp(v,b[j],t));
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l);};
export const leftRight=[-1,1];
export function press(coarse=false){
  const pos=[],uv=[],part=[],indices=[];
  const put=(k,p,u,v)=>{pos.push(...p);uv.push(u,v);return part.push(k)-1;};
  function patch(k,dir,U,V,fn){
    const stop=coarse?6:Infinity;
    const xs=typeof U==='number'?interval(0,1,Math.min(U,stop)):U;
    const ys=typeof V==='number'?interval(0,1,Math.min(V,stop)):V;
    const w=xs.length, h=ys.length, start=part.length;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=xs[i],v=ys[j],[x,y,z,s=u,t=v]=fn(u,v,i,j);
      put(k,[x,y,z],s,t);
    }
    let sign;
    for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
      const a=start+j*w+i,b=a+1,c=a+w+1,d=a+w;
      if(sign==null){
        const row=n=>pos.slice(3*n,3*n+3);
        const p=row(a),q=row(b),r=row(c),s=row(d);
        const n=cross(delta(r,p),delta(s,q));
        sign=dot(n,typeof dir==='function'?dir(i,j):dir)>0;
      }
      if(sign)indices.push(a,b,d,b,c,d);
      else indices.push(a,d,b,b,d,c);
    }
  }
  // Chamfered rods, with a parallel section at sharp changes of direction.
  // The reference axis remains perpendicular to the length of the trim.
  function rail(k,line,r,axis,n=5){
    if(coarse)return;
    const tangents=line.map((p,i)=>unit(delta(line[Math.min(i+1,line.length-1)],line[Math.max(i-1,0)])));
    const frames=tangents.map(t=>{const a=unit(cross(t,axis));return [a,cross(a,t)];});
    patch(k,frames[0][0],line.map((_,i)=>i),n,(i,v)=>{
      const a=v*Math.PI*2,c=Math.cos(a)*r,s=Math.sin(a)*r;
      return line[i].map((x,j)=>x+c*frames[i][0][j]+s*frames[i][1][j]);
    });
  }
  function box(k,centre,dim){
    for(let a=0;a<3;a++)for(const d of leftRight){
      const dir=[0,0,0];dir[a]=d;
      patch(k,dir,1,1,(u,v)=>{
        const p=[...centre];p[a]+=d*dim[a]/2;
        const b=(a+1)%3,c=(a+2)%3;
        p[b]+=dim[b]*(u-.5);p[c]+=dim[c]*(v-.5);
        return p;
      });
    }
  }
  function finish(name){
    const g=new BufferGeometry();
    g.name=name;
    g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
    g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
    g.setAttribute('component',new BufferAttribute(new Uint8Array(part),1));
    g.setAttribute('aPanel',new BufferAttribute(Uint8Array.from(part,i=>i===1||i===2?i:0),1));
    g.setIndex(indices);
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  return {patch,rail,box,finish,coarse};
}
