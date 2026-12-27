// Local section vocabulary shared by the tracks, station and viaduct.
export const patina=0x416966,sea=0x527874,facing=0x678984,edge=0x759991;
export const iron=0x293f40,shade=0x233337,rust=0x655448,bolt=0x919d8a;
export const granite=0x988c7b,cap=0xbfb49f,cream=0xd7cdb8,amber=0xffbf6d;
export const sides=[-1,1];
export const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// A straight rolled section between arbitrary 3D endpoints. Flanges
// remain horizontal across the width on a grade or an arch panel.
export function beam(k,a,b,w,h,colour=patina,flanged=false,metal=.085){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
  const flat=Math.hypot(dx,dz),length=Math.hypot(flat,dy);
  if(length<1e-5)return;
  if(flat<1e-5){
    k.box(x,y+dy/2,z,w,length,h,colour,0,metal);return;
  }
  const u=dx/flat,v=dz/flat,s=dy/length,c=flat/length;
  const p=(o,i,j)=>[o[0]+i*v-j*u*s,o[1]+j*c,o[2]-i*u-j*v*s];
  function section(half,lo,hi,color){
    const l=p(a,-half,lo),r=p(a,half,lo),t=p(a,half,hi),b0=p(a,-half,hi);
    const L=p(b,-half,lo),R=p(b,half,lo),T=p(b,half,hi),B=p(b,-half,hi);
    k.panel([l,r,R,L],shade,0,metal);
    k.panel([b0,t,T,B],color,0,metal);
    k.panel([r,t,T,R],color,0,metal);
    k.panel([l,b0,B,L],color,0,metal);
    k.panel([l,r,t,b0],color,0,metal);
    k.panel([L,R,T,B],color,0,metal);
  }
  if(!flanged){section(w*.5,-h*.5,h*.5,colour);return;}
  const t=Math.min(.076,h*.15);
  section(.143*w,-h*.5+t,h*.5-t,colour);
  section(w*.5,-h*.5,-h*.5+t,iron);
  section(w*.5,h*.5-t,h*.5,facing);
}

// Project the longitudinal members to short overhead boxes, rather than
// closing the entire span to road users. The end profile matters on foot.
export function archSolid(k,a,b,width,height){
  const n=Math.max(1,Math.ceil(Math.abs(a[1]-b[1])/.34));
  for(let i=0;i<n;i++){
    const [x,y,z]=lerp(a,b,(i+.5)/n);
    const h=height+Math.abs(a[1]-b[1])/n;
    k.solid(x,y-h/2,z,Math.abs(a[0]-b[0])/n+.13,h,width+Math.abs(a[2]-b[2])/n);
  }
}
