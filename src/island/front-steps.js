// Keep the reader, coffee and paper inside the two rail posts and beyond
// the full 1.75 m kerb clearance of the original stoop. Seat positions use
// the very same basis as the drawn treads, not a second map.
export function frontSeat(g,door,run,n,width,seed,street){
  if(n<3||((seed^(seed>>>17))>>>0)%20!==3)return;
  const side=(seed>>>7)&1?1:-1;
  const offset=width*.5-.605;
  const free=width*.5-.121+offset-.438;
  if(free<.737)return;
  const u=door+side*offset,d=run-.63;
  return {seed,street,free,x:g.x+g.a*u-g.b*d,z:g.z+g.b*u+g.a*d,
    angle:-Math.atan2(g.b,g.a)};
}
