// Source-map walls cover most of each imported landmark. Keep them, then
// trace the parts of its actual low silhouette which stick out onto the
// pavement. A convex hull closes the gaps between colonnade piers. The roof
// field would also close paths underneath suspended parts of the model.
const GRID=.14, R=.104;
const sections=[.71,1.51];

// Coordinates in a placed landmark's geometry are world metres, even when
// the visible mesh is temporarily swapped for a distant LOD. Scan once on
// load. Only ordinary short-range SolidField probes run during play.
export function pierSamples(shape,walls){
  const p=shape.getAttribute('position'),indices=shape.index?.array;
  const taken=new Map(),count=indices?.length??p.count;
  const store=(x,z,mask)=>{
    const u=Math.round(x/GRID),v=Math.round(z/GRID),key=65536*u+v;
    const seen=taken.get(key);
    if(seen){seen.mask|=mask;return;}
    // Retain points on the real contour, not the centre of the bin.
    taken.set(key,{x,z,mask});
  };
  function segment(a,b,c,ay,by,cy,y,mask){
    const t=(y-ay)/(by-ay),s=(y-ay)/(cy-ay);
    const ax=p.getX(a),az=p.getZ(a),x=ax+(p.getX(b)-ax)*t,z=az+(p.getZ(b)-az)*t;
    const dx=ax+(p.getX(c)-ax)*s-x,dz=az+(p.getZ(c)-az)*s-z;
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/GRID));
    for(let k=0;k<=n;k++)store(x+dx*k/n,z+dz*k/n,mask);
  }
  for(let i=0;i<count;i+=3){
    const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2;
    const ay=p.getY(a),by=p.getY(b),cy=p.getY(c);
    if(Math.min(ay,by,cy)>=sections[1]||Math.max(ay,by,cy)<sections[0])continue;
    for(let plane=0;plane<2;plane++){
      const y=sections[plane],lowA=ay<y,lowB=by<y,lowC=cy<y,mask=1<<plane;
      if(lowA===lowB&&lowA===lowC)continue;
      if(lowB===lowC)segment(a,b,c,ay,by,cy,y,mask);
      else if(lowA===lowC)segment(b,c,a,by,cy,ay,y,mask);
      else segment(c,a,b,cy,ay,by,y,mask);
    }
  }
  const samples=new Float64Array(taken.size*3);
  let k=0;
  for(const {x,z,mask} of taken.values()){
    // The build can discard points already blocked by the exact
    // island walls; do it after deduplication, just as at runtime.
    if(walls?.hitPoint(x,z,.24,1.79))continue;
    samples[k++]=x;samples[k++]=z;samples[k++]=mask;
  }
  return samples.subarray(0,k);
}

export function outsidePiers(shape,walls,field,name){
  const samples=shape.contacts?.piers ?? pierSamples(shape);
  let added=0;
  for(let j=0;j<samples.length;j+=3){
    const x=samples[j],z=samples[j+1],mask=samples[j+2];
    // A low curb and a projecting balcony must not become full-height
    // walls. Nothing here supplies a new roof or changes door handling.
    const base=mask&1?0:1.04,cap=mask&2?2.27:1.03;
    if(walls.hitPoint(x,z,.24,1.79))continue;
    field.post(name,x,base,z,R,cap-base);
    added++;
  }
  return added;
}

export function guardLandmarks(city,placed,walls){
  if(!city.island)return 0;
  let added=0,i=0;
  for(const index of placed){
    const shape=placed.shapes[i++],id=city.landmarks[index].id;
    added+=outsidePiers(shape,walls,walls.contacts,'street pier '+id);
  }
  return added;
}
