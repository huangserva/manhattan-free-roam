// All facade layers use the same origin, including across geometry tiles.
// These are references to the existing ambientCG wall scans, not duplicates.
// Keep this module free of browser and image imports for the map generator.
import {agedPaint} from './weathering.js';
export const stoneUniforms={
  uBrickScan:{value:null},uBrickNormal:{value:null},
  uStoneScan:{value:null},uStoneNormal:{value:null},uWallDetail:{value:0}
};
export function useWallScans({brick,brickN,stone,stoneN}){
  const u=stoneUniforms;
  u.uBrickScan.value=brick.value;u.uBrickNormal.value=brickN.value;
  u.uStoneScan.value=stone.value;u.uStoneNormal.value=stoneN.value;
  u.uWallDetail.value=1;
}

export const streetMasonry=/* glsl */`
uniform sampler2D uBrickScan,uBrickNormal,uStoneScan,uStoneNormal;
uniform float uWallDetail;
${agedPaint}
// Project onto the actual wall plane. A vertical joint is only meaningful
// on cut stone; the brick scan already includes its own bed and head joints.
vec3 agedSurface(vec3 base,vec3 at,vec3 outward,float range,bool brickwork,bool blocks,float course){
  float coverage=uWallDetail*(1.-smoothstep(28.,84.,range));
  if(coverage<=.0)return base;
  vec3 right=vec3(outward.z,0.,-outward.x);
  vec2 wall=vec2(dot(at,right),at.y);
  vec2 uv=wall/(brickwork?vec2(2.84,3.28):vec2(3.65));
  vec3 scan=brickwork?texture2D(uBrickScan,uv).rgb:texture2D(uStoneScan,uv).rgb;
  vec2 normal=(brickwork?texture2D(uBrickNormal,uv):texture2D(uStoneNormal,uv)).rg*2.-1.;
  vec2 sun=vec2(dot(uSunDir,right),uSunDir.y);
  float relief=clamp(.61*dot(sun,normal),-.29,.18)-.45*dot(normal,normal);
  float dirt=vnoise(wall*vec2(.8,1.2))-.5;
  vec3 coat;
  if(brickwork){
    // Separate pale mortar from the fired clay by saturation. The variation
    // in the red channel belongs to individual bricks, not random pixels.
    float grout=1.-smoothstep(.034,.128,scan.r-scan.g);
    vec3 variation=clamp((scan-vec3(.50,.40,.35))*1.97,vec3(-.47),vec3(.36));
    if(course==3.){
      // A thin lime coat keeps the pits and bed joints of the old brick
      // but has a much smaller colour difference between brick and grout.
      float washcoat=.812+.383*dot(scan,vec3(.39,.42,.19));
      coat=base*(washcoat-.094*grout);
      relief*=.81;
    }else{
      coat=mix(base*(1.+variation),mix(base,vec3(.68,.622,.548),.71),grout*.86);
    }
  }else{
    coat=base*(.28+scan*1.47);
    if(course==2.){
      // Sawn brownstone. Wide recessed beds and hairline upright joints,
      // lit along the projecting upper bevel in the same wall coordinates
      // as the door surrounds. Normal and colour share one measured scan.
      vec2 size=vec2(1.618,.498);
      vec2 ij=wall/size;
      ij.x+=.5*mod(floor(ij.y),2.);
      vec2 hash=floor(ij);
      vec2 f=fract(ij)*size,seam=min(f,size-f);
      vec2 pix=clamp(.72*fwidth(wall),vec2(.001),vec2(.063));
      vec2 recess=1.-smoothstep(vec2(.001,.005),vec2(.005,.014)+pix,seam);
      float key=max(.422*recess.x,recess.y);
      float lip=1.-smoothstep(.002,.007+pix.y,abs(size.y-f.y-.023));
      float shade=1.-smoothstep(.007,.022+pix.y,abs(f.y-.018));
      vec2 visibility=1.-smoothstep(vec2(.016),vec2(.061),pix);
      float grain=.5*dot(scan,vec3(.32,.54,.14))+.757;
      coat=base*(.956+.091*hash21(hash))*grain;
      coat*=1.+(.156*lip-.146*shade-(.446+.133*sun.y)*key)*visibility.y;
      relief*=.58;
    }else if(blocks){
      const vec2 size=vec2(1.08,.383);
      vec2 ij=wall/size;
      ij.x+=.5*mod(floor(ij.y),2.);
      vec2 f=fract(ij);
      vec2 seam=min(f,1.-f)*size;
      vec2 edge=clamp(fwidth(wall)*.72,vec2(.001),vec2(.04));
      float joint=max((1.-smoothstep(.001,.009+edge.x,seam.x))*.89,1.-smoothstep(.001,.008+edge.y,seam.y));
      float bevel=1.-smoothstep(.001,.003+edge.y,abs(f.y*size.y-.012));
      coat*=.946+.105*hash21(floor(ij))-.28*joint+.13*bevel;
    }
  }
  // Moisture on the lower courses and shallow pitting on exposed limestone.
  float foot=1.-smoothstep(.035,.53+.53*dirt,at.y);
  float age=wash(wall)*(1.-.75*uSnow);
  coat*=max(.38,1.+.166*dirt+relief-.226*foot+age*(brickwork?.615:.805));
  return mix(base,coat,coverage);
}
vec3 wornWall(vec3 base,vec3 at,vec3 outward,float range,bool brickwork,bool blocks){
  return agedSurface(base,at,outward,range,brickwork,blocks,0.);
}
vec3 wornHouse(vec3 base,vec3 at,vec3 outward,float range,float course){
  return agedSurface(base,at,outward,range,course==0.||course==3.,course==1.,course);
}
`;
