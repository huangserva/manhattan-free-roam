// Addresses, not a fake street in a separate scene. Match the original
// OSM footprint, including the two small kinks flanking the Channel Gardens.
// Adjacent OSM volumes are separate prisms even where they share a
// ground-floor shop. Select just those shared edges by block, midpoint and
// run. They carry neither a second shop nor an awning inside a real room.
const joins={
  118:[[55.359,52.867,60.597]],
  637:[[30.072,27.016,9.081],[44.165,27.168,19.105],[69.219,27.450,31.003]],
  884:[[-47.235,53.965,26.759]],
  108:[[-166.414,53.529,12.801],[-178.701,53.522,11.772]],
  602:[[-119.949,53.446,70.437]]
};
// A second set of paired walls runs perpendicular to West 50th. Trim
// just these four deep seams, two in each compound building footprint.
const returns={
  884:[[-60.577,56.687,5.644],[-33.862,56.861,5.595]],
  108:[[-160.016,56.219,5.371],[-184.589,56.203,5.371]]
};
export function address(seed,x0,z0,x1,z1){
  const x=.5*(x0+x1)-465,z=.5*(z0+z1)+239.5,e=x*.8746+z*.4848,n=x*.4848-z*.8746;
  const along=(x1-x0)*.8746+(z1-z0)*.4848,across=(x1-x0)*.4848-(z1-z0)*.8746;
  if(Math.abs(e-84.86)<.42&&Math.abs(along)<.27&&Math.abs(Math.abs(across)-3.43)<.05&&(seed===637||seed===920))return 'return';
  if(Math.abs(along)<.35&&Math.abs(e-84.88)<.41&&Math.abs(across)>14){
    if(seed===637&&Math.abs(n-20.1)<.32)return 'post';
    if(seed===920&&Math.abs(n+19)<.32)return 'gate';
  }
  if(seed===904&&Math.abs(n-30.46)<.21&&Math.abs(e+183.06)<.33)return 'sixth';
  if(Math.abs(along)<.2&&returns[seed]?.some(([u,v,d])=>Math.abs(e-u)<.071&&Math.abs(n-v)<.071&&Math.abs(Math.abs(across)-d)<.071))return 'partition';
  if(Math.abs(across)>.7 || Math.abs(along)<4)return '';
  if(joins[seed]?.some(([u,v,w])=>Math.abs(e-u)<.071&&Math.abs(n-v)<.071&&Math.abs(Math.abs(along)-w)<.071))return 'partition';
  if(Math.abs(n-48.8)<.23 && e>-193 && e<-27 && (seed===959||seed===884||seed===108))return 'west';
  // If the landmark mesh is unavailable, retain its south-side proxy wall.
  // It has no tenants. Reopening it used to duplicate seven shops opposite.
  if(seed===118&&n>49.95&&n<50.6&&e>25&&e<86)return 'court';
  if(seed===637&&n>30.15&&n<31.25&&e>25&&e<85)return 'terrace';
  return '';
}
export const east=(x,z)=>(x-465)*.8746+(z+239.5)*.4848;
export const north=(x,z)=>(x-465)*.4848-(z+239.5)*.8746;
export const avenueYaw=-Math.atan2(.4848,.8746);
