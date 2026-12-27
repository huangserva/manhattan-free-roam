// One mask for sun and colour. Both designs are symmetric top to
// bottom because the shadow and surface passes read opposite UV origins.
export const filigree=`
  float casting(vec2 uv,float k){
    vec2 r=abs(uv-.5);
    if(k==241.){
      // Slats and a cross tie. A folded rim remains at both ends.
      float cut=abs(fract(uv.x*5.)-.5)-.318;
      return -max(cut,max(.041-r.y,r.y-.447));
    }
    if(k==239.){
      // Small wrought rings carried in a pair of gallery struts.
      vec2 p=vec2(fract(uv.x*6.)-.5,r.y);
      return min(abs(length(p)-.418)-.067,.429-r.y);
    }
    // A central oval and a facing pair of scrolls ending in round collars.
    float oval=abs(length(vec2(r.x,r.y*3.36))-.437)-.047;
    float loop=abs(length(vec2(r.x-.211,(r.y-.245)*2.49))-.178)-.043;
    float point=abs(.319-r.x-.53*r.y)-.035;
    float bar=min(point,r.x-.033);
    float head=length(vec2(r.x,(r.y-.407)*2.43))-.108;
    return min(min(oval,loop),min(max(bar,.123-r.y),head));
  }`;
