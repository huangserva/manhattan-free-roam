// A cyclist can hit a passing mirror, just as a passing mirror can hit
// a stopped cyclist. Use the same X/Z footprint in both directions.
// side is an absolute distance, along is signed (nose at negative Z).
export function touchesBody(t,side,along,low,high,support=false){
  const dx=Math.max(side-t.w/2,0),dz=Math.max(Math.abs(along)-t.len/2,0);
  if(dx*dx+dz*dz<=.34*.34)return true;
  // Test only at the local mirror pods. Enlarging the entire car would
  // close narrow cycle gaps. Mirrors cannot support a standing player.
  const pod=t.mirror;
  if(support||!pod||high<pod.centre-.104||low>pod.centre+.104)return false;
  const x=Math.max(0,side-pod.x-.119),z=Math.max(0,Math.abs(along-pod.stalk+.037)-.082);
  return x*x+z*z<=.34*.34;
}
