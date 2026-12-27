// A single plan for the drawn stone, the kerbside display and ground
// contact. All distances in metres, axes in the game's (east, south).
// The two long edges of the island footprint determine the angle. The
// rectangular fit used for a conventional tower loses the entire corner.
export const move=([x,z],[u,v],r)=>[x+u*r,z+v*r];
const sub=([x,z],[u,v])=>[x-u,z-v];
const cross=([x,z],[u,v])=>x*v-z*u;
const unit=([x,z])=>{const h=Math.hypot(x,z);return [x/h,z/h];};
export const normal=([x,z])=>[-z,x];
const perp=([x,z])=>[z,-x];
export function edge(a,b){
  const delta=sub(b,a),w=Math.hypot(...delta),u=unit(delta),n=normal(u);
  const mid=move(a,u,w/2);
  // Align the kit's +Z with the outward normal. +X runs along the wall.
  return {a,b,u,n,w,mid,angle:Math.atan2(n[0],n[1])};
}

export function wedge(footprint){
  if(footprint.length!==8)return null;
  const list=[];
  for(let i=0;i<footprint.length;i+=2)list.push(footprint.slice(i,i+2));
  // Rotate and wind the contour so that the narrow flat end comes first.
  if(list.reduce((s,p,i)=>s+cross(p,list[(i+1)%4]),0)>0)list.reverse();
  const lens=list.map((p,i)=>Math.hypot(...sub(p,list[(i+1)%4])));
  const first=lens.indexOf(Math.min(...lens));
  const [e,w,L,R]=list.slice(first).concat(list.slice(0,first));
  const left=unit(sub(L,w)),right=unit(sub(R,e)),delta=cross(left,right);
  const axis=unit(move(left,right,1));
  const half=Math.hypot(...sub(left,right))*.5;
  if(Math.min(...lens)>4||Math.abs(delta)<.15||half>.33)return null;
  const apex=move(w,left,cross(sub(e,w),right)/delta);
  const radius=1.88,cap=Math.acos(half);
  const origin=move(apex,axis,radius/half);
  const forward=axis.map(x=>-x);
  const dir=t=>move(forward.map(x=>x*Math.cos(t)),normal(forward),Math.sin(t));
  const corner=(rad,t)=>move(origin,dir(t),rad);
  const arc=(r,span=cap,n=21,centre=origin)=>
    Array.from({length:n+1},(_,i)=>move(centre,dir(span*(1-2*i/n)),r));
  const A=corner(radius,-cap),B=corner(radius,cap);
  const sides=[edge(A,L),edge(L,R),edge(R,B)];
  if(sides.some(s=>s.w<13||s.w>53))return null;
  // Miter the two square corners. Preserve the tangent to the drum
  // however far each ledge projects beyond the plane of the stone.
  const join=(x,y)=>{
    const v=move(x.n,y.n,1);
    return v.map(a=>a/(v[0]*x.n[0]+v[1]*x.n[1]));
  };
  const aa=join(sides[0],sides[1]),bb=join(sides[1],sides[2]);
  const shell=d=>[...arc(radius+d),move(L,aa,d),move(R,bb,d)];
  const span=9.18,nose=.98,centre=move(origin,forward,span);
  const theta=Math.acos((radius-nose)/span);
  const display=d=>[...arc(nose+d,theta,15,centre),
    corner(radius+d,-theta),corner(radius+d,theta)];
  const window=display(0);
  const panes=[edge(window.at(-1),window[0]),edge(window.at(-3),window.at(-2))];
  const booth={centre,span,nose,theta,display,panes};
  const prow={centre:origin,normal:forward,tangent:perp(forward),cap,radius};
  return {sides,prow,booth,dir,arc,shell,corner};
}
