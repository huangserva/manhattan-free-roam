// A canted oriel set into one column of the original window grid. Its
// projecting head, cills, panelled spandrels and corbels share a plumb line.
// Leave fire stairs, the balcony opening and the footpath alone.
import {friezeClearance} from './row-levels.js';
import {muted,mixSeed,housePaint} from './stonework.js';
import {orielDepth,orielStep,orielInset,tagOriel} from './bay-glass.js';

const metal=[0x45645d,0x454341,0x40544c,0x524a3e,0x405e60];
const pair=[-1,1];
// Prefer a clear opening a few steps along the same wall over pruning a
// crown or driving the sill into the tree. A one-bay shift preserves the
// existing apartment, floor and building outlines.
export function openColumn(B,seed,from,to,bay,offset){
  const g=B.g,n=to-from;
  const start=(seed>>>14)%n;
  for(let k=0;k<n;k++){
    const i=from+((start+k)%n),u=(i+.5)*bay-offset;
    let blocked=false;
    for(const [x,z] of B.streetTrees||[]){
      const d=(z-g.z)*g.a-(x-g.x)*g.b;
      if(d<-.68||d>2.92)continue;
      const spread=d<1.86?4.85:2.37;
      if(Math.abs((x-g.x)*g.a+(z-g.z)*g.b-u)<bay*.5+spread){blocked=true;break;}
    }
    if(!blocked)return i;
  }
  return -1;
}

export function oriel(B,b,x,w,bay,gf,fh,sill,lintel,top,n,seed,unit=0){
  const wide=Math.min(bay-.46,w+.486);
  if(wide<w+.155||wide<1.42)return 0;
  const depthIndex=(seed>>>6)%4,depth=orielDepth+depthIndex*orielStep;
  const side=wide*.5,front=side-Math.min(.433,wide*.209);
  const base=gf+.094;
  const tiers=n>1&&((seed>>>4)%3!==1)&&top>gf+fh*(1+lintel)+.33+friezeClearance?2:1;
  const head=gf+fh*(tiers-1+lintel),crown=head+.33;
  if(crown>top-friezeClearance)return 0;
  // Check the full width, both returns and the outer lip against the
  // adjacent building footprint before putting any geometry in the batch.
  for(let j=-2;j<=2;j++){
    const u=x+j*(side+.07)*.5;
    for(const d of [.006,depth*.47,depth+.127]){
      if(!B.clear(u,d,.182,base-.011,crown))return 0;
      if(!(j%2)&&B.street){
        const {x:X,z:Z,a,b}=B.g;
        if(B.street(X+a*u-b*d,Z+b*u+a*d)?.gap<.52)return 0;
      }
    }
  }

  const g=B.g,[,trim,stone,,sash,iron]=housePaint(b,unit);
  const alloy=metal[seed%metal.length];
  const casing=seed&4?alloy:trim;
  const recess=muted(casing,.63),edge=muted(casing,1.084);
  const frame=seed&2?sash:iron;
  const a=[[-side,orielInset],[-front,depth],[front,depth],[side,orielInset]];
  const glass=[];
  for(let i=0;i<tiers;i++){
    const t=mixSeed(seed+7853*i);
    // One apartment across all three panes, not three random lamps.
    glass.push((t&0xffff00)|(i===0?154+t%91:22+((t>>>8)%222)));
  }

  for(let j=0;j<3;j++){
    const [u,z]=a[j],[U,Z]=a[j+1],du=U-u,dz=Z-z;
    // A ledge has a soffit and a top, visible from the bike and the air.
    const face=(y,h,d,c,id=0,margin=0)=>{
      g.quad(x+u+du*margin,y,z+d+dz*margin,du*(1-2*margin),0,dz*(1-2*margin),0,h,0,c,id);
    };
    const ledge=(y,h,d,c)=>{
      face(y,h,d,c,15);
      g.quad(x+u,y,z,du,0,dz,0,0,d,muted(c,.61));
      g.quad(x+u,y+h,z+d,du,0,dz,0,0,-d,c);
    };
    for(let k=0;k<tiers;k++){
      const lo=gf+(k+sill)*fh,hi=gf+(k+lintel)*fh;
      const bottom=k?gf+(k-1+lintel)*fh:base+.119;
      const band=lo-bottom;
      face(bottom,band,0,casing,15);
      if(band>.275)face(bottom+.131,band-.251,.012,recess,15,.085);
      if(band>.39)face(bottom+.171,band-.335,.023,casing,15,.136);
      if(k)ledge(bottom,.105,.07,recess);
      ledge(lo-.082,.084,.098,edge);
      face(lo,hi-lo,0,glass[k],11);
      tagOriel(g,wide,hi-lo,j,depthIndex);
      face(lo,.051,.031,frame);
      face(hi-.061,.061,.031,frame);
      face(lo+(hi-lo)*.516-.035,.07,.048,frame);
      if(j===1&&seed%4===3)face(hi-.41,.042,.033,frame);
    }
    face(head,.33,0,casing,15);
    ledge(base+.076,.115,.064,stone);
    ledge(head+.074,.144,.048,casing);
    ledge(head+.213,.069,.103,edge);
    ledge(head+.28,.05,.126,alloy);
  }
  // The underside faces down. Swap the two widths when winding it.
  g.taperedTop(x,base+.076,orielInset,depth,side,front,muted(stone,.72));
  g.taperedTop(x,crown,depth,orielInset,front,side,alloy);
  for(const [u,d] of a){
    g.box(x+u,(head+base+.174)*.5,d+.076,.079,head-base-.174,.084,frame,0,true);
    g.box(x+u,head+.076,d+.091,.106,.152,.097,edge,0,true);
  }
  for(const s of pair){
    const X=x+s*front*.784;
    g.box(X,base+.033,depth+.028,.149,.086,depth+.019,stone,15);
    if(seed%4===3)g.box(x+s*front*.344,head-.205,depth+.054,.032,.375,.052,frame,0,true);
    for(let j=0;j<3;j++)g.box(x+s*(j+.5)*front/3,head+.164,depth+.077,.067,.098,.054,edge,15);
  }
  B.solid('oriel window',x,base-.011,(depth+.133)/2,wide+.108,crown-base+.012,depth+.121);
  B.stats.oriels=(B.stats.oriels||0)+1;
  return tiers;
}
