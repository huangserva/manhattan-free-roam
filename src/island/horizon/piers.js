// Pier 40. Projected axis and the field opening from OSM area 6714853.
// Keep the river walk open. Columns, rails and slab share a metric frame.
// Bay spacing, roof finishes and marking details are an interpretation.
import {structureBoxes} from '../../bridges.js';

export function addPierCourt(scene,contacts,lamps){
  const kit=structureBoxes('Pier 40',false);
  const angle=.10465,tx=Math.cos(angle),tz=Math.sin(angle);
  const at=(u,v,y=0)=>({x:-2421.08+tx*u-tz*v,z:2982.74+tz*u+tx*v,y,tx,tz});
  const gray=0x78726b,fascia=0xaba797,dark=0x46494a;
  function slab(u,v,y,w,d,h,color,collide=false){
    const p=at(u,v);
    kit.tower(p,y,y+h,w,d,color);
    if(collide)contacts.box('Pier 40',p.x,y,p.z,w,h,d,-angle);
  }
  // The detached local garage at the landward gate is already solid.
  // Stop the east stands before it. Streets underneath the deck stay open.
  for(const sign of [-1,1]){
    const base=sign*84;
    for(let i=0;i<9;i++){
      const u=(i-4)*25.6;
      slab(u,base,10.8,25.6,58.6,1.65,gray,true);
      slab(u,base,5.2,25.6,58.6,.73,dark,true);
      for(const edge of [-1,1]){
        const v=base+edge*28.7;
        slab(u,v,4.88,25.6,1.34,1.26,fascia,true);
        slab(u,v,10.51,25.6,1.34,2.23,fascia,true);
        for(const d of [-9.6,-3.2,3.2,9.6])slab(u+d,v,0,.79,1.22,10.85,gray,true);
        const p=at(u,v+edge,9.88);
        lamps.push(p.x,p.y,p.z);
      }
      for(let j=-2;j<=2;j++){
        slab(u,base+j*10,12.46,24.91,9.14,.085,0x5b6062);
        slab(u,base+j*10,12.56,.271,8.65,.043,0xb2b1a5);
      }
    }
    const u=sign<0?-89:75,w=sign<0?47:18;
    for(let i=-3;i<=3;i++){
      const v=i*15.6;
      slab(u,v,5.2,w,15.6,.73,dark,true);
      slab(u,v,10.8,w,15.6,1.65,gray,true);
      for(const edge of [-1,1]){
        const x=u+edge*(w*.5-.7);
        for(const k of [-4,4])slab(x,v+k,0,1.21,.72,10.85,gray,true);
        slab(x,v,4.88,1.34,15.6,1.26,fascia,true);
        slab(x,v,10.52,1.34,15.6,2.23,fascia,true);
        const p=at(x+edge,v,9.88);
        lamps.push(p.x,p.y,p.z);
      }
      if(sign<0){
        slab(u-7,v,12.45,15,14.88,.15,dark);
        slab(u+7,v,12.45,10,14.88,.15,0x464d54);
      }
    }
    // A second, smaller court on the roof and a walkway around it.
    slab(36,sign*86,12.66,68,34,.03,0x336858);
    for(const j of [-1,1]){
      slab(36+j*31,sign*86,12.694,.36,30,.024,0xd7d8c2);
      slab(36,sign*86+j*15,12.694,62,.36,.024,0xd7d8c2);
    }
    slab(36,sign*86,12.694,.24,30,.024,0xd7d8c2);
  }
  return kit.flush(scene);
}

// Pier 34. The existing 39.3 m solid is the Holland Tunnel ventilation
// shaft (OSM area 499329600), not an apartment tower out in the Hudson.
export const isVent=b=>b.h===39.3&&b.p[0]===-2620.1&&b.p[1]===3327.2;
export function ventHouse(scene,contacts,lamps){
  const kit=structureBoxes('Pier 34',false);
  const angle=Math.atan2(2.3,15.2),tx=Math.cos(angle),tz=Math.sin(angle);
  const at=(u,v)=>({x:-2610.05+tx*u-tz*v,z:3312.1+tz*u+tx*v,tx,tz});
  const brick=0x764a37,rock=0xb29c84,iron=0x403b37;
  const box=(u,v,y,w,d,h,c)=>kit.tower(at(u,v),y,y+h,w,d,c);
  box(0,0,0,15.33,32.78,39.12,brick);
  for(const [h,H,c] of [[0,2.57,0x635950],[2.57,.41,rock],[9,.35,rock],
                          [28,.75,rock],[35.1,.49,iron],[37.7,1.4,rock]]){
    box(0,0,h,15.56,33,H,c);
  }
  box(0,0,39.12,14.87,32.2,.18,iron);
  for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
      const v=i*3.51;
      box(sign*7.68,v,9.53,.15,2.73,18.18,0x312d2b);
      box(sign*7.68,v,29.12,.17,2.62,5.88,iron);
      for(let j=0;j<19;j++)
        box(sign*7.72,v,9.83+.93*j,.23,2.72,.29,0x6a635b);
      for(const x of [-1.57,1.57])box(sign*7.72,v+x,8.6,.31,.31,27.52,0x996349);
      box(sign*4.44,v,39.3,4.59,2.79,.052,0x1d2123);
    }
    for(let k=-1;k<=1;k++){
      box(k*4.13,sign*16.42,10,3.07,.172,17.46,0x463a31);
      for(let j=0;j<19;j++)box(k*4.13,sign*16.46,10.2+.9*j,3.1,.23,.26,0x68645c);
    }
    for(const x of [-6.2,6.2]){
      const pt=at(x,sign*16.92);lamps.push(pt.x,9.17,pt.z);
    }
  }
  // Two narrow legs of the original pier. Railing bases follow its
  // polygon edges and leave the mapped footway between them clear.
  for(const [x,z,X,Z] of [[-2588,3289.5,-2328,3322.9],[-2587,3294.5,-2328,3327.6],
                         [-2592.1,3333.6,-2390,3360.8],[-2592.6,3339.1,-2390,3365.72]]){
    const dx=X-x,dz=Z-z,l=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    const p={x:(x+X)*.5,z:(z+Z)*.5,tx:dx/l,tz:dz/l};
    kit.tower(p,0,.31,l,.32,0x696868);
    kit.tower(p,.95,1.07,l,.18,0x42423b);
    contacts.box('Pier 34 balustrade',p.x,0,p.z,l,1.07,.27,-angle);
    const steps=Math.ceil(l/4);
    for(let j=0;j<=steps;j++){
      const q={...p,x:x+dx*j/steps,z:z+dz*j/steps};
      kit.tower(q,0,1.13,.13,.13,iron);
      if(j%7===0)lamps.push(q.x,1.24,q.z);
    }
  }
  return kit.flush(scene);
}
