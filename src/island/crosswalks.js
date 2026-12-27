// A zebra need not coincide with a road-graph junction. Treat every
// painted segment as a strip in the parking pass. The segment is clipped
// against each candidate's oriented footprint expanded by half the stripe.
const cell=v=>Math.floor(v/24);
export function crossingTest(roads,views=[]) {
  const cells=new Map();
  function add(p,radius,y){
    for(let j=2;j<p.length;j+=2){
      if(y?.[j/2]>1.7&&y?.[j/2-1]>1.7)continue;
      const ax=p[j-2],az=p[j-1],bx=p[j],bz=p[j+1];
      const leg={ax,az,bx,bz,radius},range=radius+4;
      const r=cell(Math.max(ax,bx)+range),b=cell(Math.max(az,bz)+range);
      for(let x=cell(Math.min(ax,bx)-range);x<=r;x++)
        for(let z=cell(Math.min(az,bz)-range);z<=b;z++){
          const key=x*4096+z;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(leg);
        }
    }
  }
  for(const {p,radius} of views)add(p,radius);
  for(const {k,p,w,y,bk} of roads){
    if(k!==2&&!(k===1&&bk))continue;
    // A separated cycle path can overlap the edge of a parallel street
    // even when the street itself has no painted cycleway tag.
    const radius=k===2?Math.max(1.4,Math.min(4.5,w*.5||1.8))+.5:
      Math.max(.77,Math.min(w*.5,2.85))+.27;
    add(p,radius,y);
  }
  return (car,body)=>{
    const work=cells.get(cell(car.x)*4096+cell(car.z));if(!work)return false;
    const s=Math.sin(car.h),c=Math.cos(car.h);
    for(const {ax,az,bx,bz,radius} of work){
      const W=body.w*.5+radius,H=body.len*.5+radius;
      const x=(ax-car.x)*c+(az-car.z)*s,z=(ax-car.x)*s-(az-car.z)*c;
      const X=(bx-car.x)*c+(bz-car.z)*s,Z=(bx-car.x)*s-(bz-car.z)*c;
      if(Math.min(x,X)>W||Math.max(x,X)<-W||Math.min(z,Z)>H||Math.max(z,Z)<-H)continue;
      if(Math.abs(x*Z-X*z)<=Math.abs(X-x)*H+Math.abs(Z-z)*W+1e-6)return true;
    }
    return false;
  };
}
