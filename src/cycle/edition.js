import {BufferGeometry,Float32BufferAttribute} from 'three';

// The right-hand page wraps around the bundle. Keep the fore-edge above
// the rider's thumb, and use the unprinted margin to tint the elastic,
// individual folded edges and the inside of the hollow. Metres.
export function foldedEdition(){
  const xyz=[],rgb=[],uv=[],idx=[];
  const count=44,radius=.048;
  function strip(x0,r0,x1,r1,tone,red=1,print=false){
    const base=xyz.length/3;
    for(let i=0;i<=count;i++){
      const u=i/count,a=u*2*Math.PI-1.47;
      const z=Math.cos(a),y=-Math.sin(a);
      const light=tone*(.61+.32*y+.108*z);
      const tuck=red<1?.0034*y+.001*z:0;
      for(let j=0;j<2;j++){
        const r=j?r1:r0;
        xyz.push((j?x1:x0)+tuck,r*y,r*z);
        rgb.push(light,light*red,light*red*.95);
        if(print)uv.push(.502+j*.495,1-u);
        else uv.push(.007,.94);
      }
      if(i===count)break;
      const k=base+2*i;
      idx.push(k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  strip(-.17,radius,.17,radius,1,1,true);
  strip(.17,.019,-.17,.019,.087);
  for(const side of [-1,1]){
    const edge=(a,r,b,q,k)=>side>0?strip(a,r,b,q,k):strip(-b,q,-a,r,k);
    for(let i=0;i<8;i++){
      const r=radius-i*(radius-.019)/8;
      edge(.17,r,.1707,r-.00275,.92-i*.046);
      edge(.1707,r-.00275,.17,r-(radius-.019)/8,.24-i*.018);
    }
    // Twin elastics cast a thin contact shadow on the printed page.
    const x=side*.144;
    strip(x-.004,.04812,x+.004,.04812,.31,.966);
    strip(x-.0031,.04812,x-.0025,.049,.62,.107);
    strip(x-.0025,.049,x+.0025,.049,1.03,.069);
    strip(x+.0025,.049,x+.0031,.04812,.41,.116);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(xyz,3));
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3));
  geometry.setIndex(idx);
  return geometry;
}
