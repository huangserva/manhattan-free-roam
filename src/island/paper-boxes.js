// A four-title bank, built in the same local frame and collider envelope
// as the old cabinets. +z faces the walking line. The backs face traffic.
const colours=[[156,47,41],[35,82,130],[210,152,35],[42,95,75]];
const zinc=[163,159,140],iron=[60,67,68],dark=[30,35,36];
const center=i=>(i-1.5)*.52;
// The building footprint check doesn't include freestanding park walls.
// Sweep a strip across the full bank, including its two outer corners.
export function fitsNewsBoxes(field,x,z,ux,uz){
  if(!field?.query)return true;
  for(let j=-4;j<=4;j++){
    const u=j*.24;
    if(field.query(x+ux*u-uz*.01,z+uz*u+ux*.01,.013,1.04,.249))return false;
  }
  return true;
}

export function newsBoxes(parts){
  for(const [i,c] of colours.entries()){
    const x=center(i);
    const b=(u,y,z,w,h,d,col)=>parts.box(x+u,y,z,w,h,d,col,0,true);
    // Both the foot and the seam underneath the delivery door are visible
    // to a cyclist. The top lip and the handle set the two depth limits.
    b(0,0,0,.22,.166,.234,iron);
    b(0,.166,0,.129,.269,.133,c);
    b(0,.396,0,.199,.054,.23,dark);
    b(0,.42,0,.454,.587,.343,c);
    b(0,1.007,-.005,.46,.033,.39,c);
    b(0,1.001,-.004,.456,.006,.383,c.map(v=>v*.55));
    b(0,.452,.178,.441,.542,.024,iron);
    b(0,.47,.184,.428,.51,.025,c);
    b(0,.497,.197,.363,.452,.012,dark);
    b(0,.501,-.172,.354,.444,.017,iron);
    b(0,.938,-.182,.369,.021,.032,zinc);
    b(0,.493,-.18,.363,.015,.023,dark);
    for(const u of [-.187,.187])b(u,.509,-.174,.012,.429,.021,c.map(v=>v*.68));
    b(0,.944,.195,.246,.029,.05,zinc);
    b(.164,.959,.184,.073,.038,.039,zinc);
    b(.164,.97,.204,.046,.012,.003,dark);
    b(0,.479,.191,.278,.012,.019,zinc);
  }
  return parts;
}

// A separate sheet for each side. Reverse local X on the street side to
// keep headlines legible. The frames retain a narrow shadow on all sides.
export function pages(){
  const positions=[],uv=[],indices=[];
  for(const side of [1,-1])for(let i=0;i<4;i++){
    const k=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(center(i)+side*(u-.5)*.323,.517+v*.41,side===1?.208:-.186);
      uv.push((i+.009+u*.982)*.25,.009+v*.982);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  return {positions,uv,indices};
}

// Use the viewing angle, not the steering angle. Both the rider on the
// pavement and someone looking across from the kerb can read the cover.
export function atPaperBox(player,cycle,casework,visible){
  if(!player.cycling||Math.abs(cycle.speed)>.32||player.pos.y>2.65)return false;
  const a=player.yaw+cycle.orbit,dx=Math.sin(a),dz=-Math.cos(a);
  for(const o of casework){
    const u=o.x-player.pos.x,v=o.z-player.pos.z,r2=u*u+v*v;
    if(r2>3.75**2||u*dx+v*dz<.7*Math.sqrt(r2))continue;
    // Looking along the edge of the box, rather than at the paper.
    if(Math.abs(v*o.ux-u*o.uz)>.42*Math.sqrt(r2)&&visible(o,player))return true;
  }
  return false;
}
