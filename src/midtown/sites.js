// Addresses, not a fake street in a separate scene. Match the original
// OSM footprint, including the two small kinks flanking the Channel Gardens.
export function address(seed,x0,z0,x1,z1){
  const x=.5*(x0+x1)-465,z=.5*(z0+z1)+239.5,e=x*.8746+z*.4848,n=x*.4848-z*.8746;
  const along=(x1-x0)*.8746+(z1-z0)*.4848,across=(x1-x0)*.4848-(z1-z0)*.8746;
  if(Math.abs(e-84.86)<.42&&Math.abs(along)<.27&&Math.abs(Math.abs(across)-3.43)<.05&&(seed===637||seed===920))return 'return';
  if(Math.abs(along)<.35&&Math.abs(e-84.88)<.41&&Math.abs(across)>14){
    if(seed===637&&Math.abs(n-20.1)<.32)return 'post';
    if(seed===920&&Math.abs(n+19)<.32)return 'gate';
  }
  if(seed===904&&Math.abs(n-30.46)<.21&&Math.abs(e+183.06)<.33)return 'sixth';
  if(Math.abs(across)>.7 || Math.abs(along)<4)return '';
  if(Math.abs(n-48.8)<.23 && e>-193 && e<-27 && (seed===959||seed===884||seed===108))return 'west';
  if(seed===282&&n>28.6&&n<29.45&&e<-32&&e>-173)return 'south';
  if(seed===118&&n>49.95&&n<50.6&&e>25&&e<86)return 'court';
  if(seed===637&&n>30.15&&n<31.25&&e>25&&e<85)return 'terrace';
  return '';
}
export const east=(x,z)=>(x-465)*.8746+(z+239.5)*.4848;
export const north=(x,z)=>(x-465)*.4848-(z+239.5)*.8746;
export const avenueYaw=-Math.atan2(.4848,.8746);
