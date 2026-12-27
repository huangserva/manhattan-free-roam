export const AXLE=.555;

// Both participants in a crossing reserve the same physical space: 34 cm
// for a walker, 35 for the rider and 31 at either wheel. Negative values
// mean the two bodies intersect. Compare squared distances in metres so
// a tiny frame can still make measurable progress away from an overlap.
export function walkingGap(x,z,s,c){
  const r2=x*x+z*z;
  const nearestWheel=r2+AXLE*AXLE-2*AXLE*Math.abs(x*s-z*c);
  return Math.min(r2-.69**2,nearestWheel-.65**2);
}
