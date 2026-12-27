import {beam,archSolid,patina,sea,facing,edge,iron,shade,rust,bolt,granite,cap,sides,lerp} from './steel.js';
import {chord,panels,bents,head,halfSpan} from './alignment.js';

// A broad bearing pin on a cast shoe at the spring of each rib.
function shoe(k,x,z){
  k.block(x,0,z,1.63,.34,1.36,granite,0,4);
  k.block(x,.34,z,1.46,.155,1.15,cap,0,4);
  k.block(x,.495,z,1.18,.172,1.006,iron);
  for(const s of sides){
    k.box(x,.811,z+s*.376,.962,.423,.138,sea);
    k.pipe([x,1.064,z+s*.27],[x,1.064,z+s*.497],.304,facing,0,.09,16);
    k.pipe([x,1.064,z+s*.49],[x,1.064,z+s*.556],.111,rust,0,.15,8);
    k.close(()=>{
      for(const u of sides)k.round(x+.478*u,.665,z+s*.248,.053,.078,bolt,0,.16,6);
    });
  }
  k.solid(x,.667,z,.925,.7,.995);
}

function rivets(k,a,b){
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const steps=Math.ceil(d/.245);
  k.close(()=>{
    for(let j=0;j<steps;j++){
      const [x,y,z]=lerp(a,b,(j+.5)/steps);
      for(const side of sides)k.box(x,y,z+side*.064,.049,.054,.035,edge,0,.13);
    }
  });
}
export function bow(k){
  const point=(i,j,u=0)=>chord(i,j*2/panels-1,u);
  for(const i of [-1,0,1]){
    for(const s of sides){
      const [x,,z]=chord(i,s);
      shoe(k,x,z);
    }
    for(let j=0;j<panels;j++){
      const a=point(i,j),b=point(i,j+1),c=point(i,j,1),d=point(i,j+1,1);
      beam(k,a,b,.43,.391,sea,true);beam(k,c,d,.41,.315,patina,true);
      archSolid(k,a,b,.484,.41);archSolid(k,c,d,.458,.357);
      if(i)rivets(k,a,b);
      const m=lerp(c,d,.5);
      beam(k,a,m,.132,.153,patina);beam(k,m,b,.132,.153,sea);
      if(i===1)continue;
      const l=point(i+1,j),r=point(i+1,j+1);
      beam(k,a,l,.147,.185,iron);
      beam(k,a,r,.089,.094,sea);
      beam(k,b,l,.089,.094,sea);
      const mid=lerp(a,l,.5);
      k.solid(mid[0],mid[1]-.096,mid[2],.158,.192,l[2]-a[2]);
    }
  }
  // Gusset plates and webs transfer the load from the station to the
  // arch. The oblique cross street is clear all the way up to the crown.
  for(let j=0;j<=panels;j++){
    const p=point(0,j),x=p[0];
    const r=Math.abs(x)>21?7.93:5.42;
    beam(k,[x,14.78,-r],[x,14.78,r],.39,.81,sea,true);
    k.solid(x,14.376,0,.395,.816,r*2);
    for(const i of [-1,0,1]){
      const a=point(i,j),b=point(i,j,1),y=b[1],z=a[2];
      k.box(x,(a[1]+y)*.5,z,.151,y-a[1]+.181,.19,facing);
      k.box(x,(y+14.48)/2,z,.373,14.48-y,.41,patina);
      if(y<14)k.solid(x,y,z,.373,14.48-y,.41);
      k.box(x,y,z,.554,.41,.39,iron);
      k.box(x,14.094,z,.821,.213,.675,sea);
      if(i<1&&y<13){
        const h=point(i+1,j)[2];
        beam(k,[x,y,z],[x,14.22,h],.084,.128,iron);
        beam(k,[x,14.22,z],[x,y,h],.084,.128,patina);
      }
    }
    for(const side of sides){
      const z=point(side,j,1)[2];
      if(p[1]<9.8)beam(k,[x,Math.max(5.74,p[1]+1.47),z],[x,14.49,side*5.486],.27,.29,sea,true);
      if(j<panels)beam(k,[x,14.951,side*4.96],[x+2*halfSpan/panels,14.951,0],.125,.135,iron);
    }
  }
}

function pier(k,x,mid,r){
  const y=head(x)-2.062;
  for(const side of sides){
    const z=mid+r*side;
    k.block(x,0,z,1.37,.345,1.205,granite,0,4);
    k.block(x,.345,z,1.19,.173,1.07,cap,0,4);
    k.block(x,.518,z,.88,.275,.885,iron);
    k.block(x,.793,z,.451,y-.793,.54,sea,0,.114);
    for(const u of sides)k.box(x+.227*u,(y+.64)/2,z,.08,y-.54,.68,patina);
    for(const v of [.865,3.42,y-.85,y-.18])k.box(x,v,z,.689,.152,.73,facing);
    // Diagonal stays start above the high vehicle envelope.
    beam(k,[x,Math.max(5.08,y-4.81),z],[x,y-.15,side*5.13],.305,.329,patina,true);
    if(Math.abs(x)<105&&x*side<0)beam(k,[x,8.62,z],[x,y-.305,side*7.79],.23,.314,sea,true);
  }
  const x0=mid-r,x1=mid+r;
  const n=y>12?3:2;
  for(let j=0;j<n;j++){
    const t=.83+j*(y-.83)/n,u=.83+(j+1)*(y-.83)/n;
    if(j>0)k.box(x,t,mid,.336,.278,2*r,iron);
    beam(k,[x-.075,t,x0],[x-.075,u,x1],.118,.188,sea);
    beam(k,[x+.075,t,x1],[x+.075,u,x0],.118,.188,sea);
    k.box(x,(t+u)*.5,mid,.24,.454,.478,patina);
  }
  k.solid(x,.716,mid,.331,y-.53,2*r);
  const l=x>0&&x<105?7.94:5.226,end=x<0&&x>-105?7.94:5.226;
  beam(k,[x,y,-l],[x,y,end],.66,1,patina,true);
  k.solid(x,y-.5,(end-l)*.5,.66,1,end+l);
}

export function trestle(k,from,to){
  for(const [x,mid,r] of bents)if(x>=from&&x<to)rightOfWay(k,x,mid,r);
}
function rightOfWay(k,x,mid,r){
  pier(k,x,mid,r);
  // Both tracks bear on the same crosshead. Blocks bridge the short
  // variation in girder depth on the sloping approaches.
  for(const z of [-4.135,-2.43,-.846,.846,2.43,4.135])
    k.box(x,head(x)-1.431,z,.56,.386,.56,shade);
}
