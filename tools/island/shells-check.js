// Evaluate in a loaded browser, e.g. with page.evaluate(). Measure two
// horizontal sections of each full-resolution model against both collision
// fields. 'no' counts individual .34 m samples without a response. Larger
// offsets are separate point tests, not a search for the nearest wall.
// Neither a face count nor a guarantee that the player can reach that face.
()=>{
 const {landmarks:placed,city,player}=window.__game, c=player.colliders;
 const work=[];
 if(placed.shapes.length!==placed.size)throw Error('Shape count changed');
 const keys=Array.from(placed);
 for(let k=0;k<keys.length;k++){
  const index=keys[k], landmark=city.landmarks[index], g=placed.shapes[k], P=g.attributes.position,I=g.index;
  const row={index,id:landmark.id,origin:[landmark.x,landmark.z],low:g.boundingBox.min.y,top:g.boundingBox.max.y,slices:[]};
  for(const y of [.71,1.51]){
   const hits=new Map(),step=.42;
   let length=0;
   for(let a=0;a<(I?.count??P.count);a+=3){
    const i=I?I.getX(a):a,j=I?I.getX(a+1):a+1,l=I?I.getX(a+2):a+2;
    const A=P.getY(i),B=P.getY(j),C=P.getY(l);
    if((A<y)===(B<y)&&(B<y)===(C<y))continue;
    const pts=[];
    const cut=(m,n,u,v)=>{
     if((u<y)===(v<y))return;
     const t=(y-u)/(v-u);
     pts.push([P.getX(m)*(1-t)+P.getX(n)*t,P.getZ(m)*(1-t)+P.getZ(n)*t]);
    };
    cut(i,j,A,B);cut(j,l,B,C);cut(l,i,C,A);
    const [[x,z],[u,v]]=pts;
    const dist=Math.hypot(x-u,z-v);length+=dist;
    const count=Math.max(1,Math.ceil(dist/step));
    for(let t=0;t<=count;t++){
     const X=x+(u-x)*t/count,Z=z+(v-z)*t/count;
     hits.set(Math.floor(X/step)*65536+Math.floor(Z/step),[X,Z]);
    }
   }
   const at=q=>Math.round(q*100)/100;
   let walls=0,piers=0,other=0,no=0,broad=0,far=0;
   const bad=[];
   for(const [x,z] of hits.values()){
    if(c.hit(x,z,.24,1.79,.34)){walls++;continue;}
    const o=c.contacts.query(x,z,.24,1.79,.34);
    if(o){
     if(o.name?.startsWith('street pier '))piers++;else other++;
     continue;
    }
    no++;
    if(c.hit(x,z,.24,1.79,1.25)||c.contacts.hit(x,z,.24,1.79,1.25))continue;
    broad++;
    if(c.hit(x,z,.24,1.79,2.6)||c.contacts.hit(x,z,.24,1.79,2.6))continue;
    far++;
    bad.push([at(x),at(z)]);
   }
   row.slices.push({y,length:at(length),bins:hits.size,walls,piers,other,no,broad,far,bad});
  }
  work.push(row);
 }
 return work;
}
