// Warm and cool outerwear for the six local Tripo characters. The first
// entry keeps the source cloth. No random calls during drawing or loading.
export const swatches=[
  null, [.131,.503,.489], [.667,.226,.177], [.393,.211,.479],
  [.811,.508,.169], [.293,.453,.254], [.238,.362,.613], [.57,.34,.231]
];
export const cut={hoodie:1,jogger:2,suit:3,elder:4,coat:5};
export function balconyCast(seed){
  // A different silhouette from the bubble artist at the foot of Perry St.
  const kit=['elder','jogger','suit','hoodie'][(seed>>>8)%4];
  return {kit,shade:1+(seed>>>11)%(swatches.length-1)};
}

// Choose once, before the person joins the simulation. Prefer a different
// silhouette from the closest walkers. If all are present vary the jacket.
// The phase is random at spawn, but advances on foot, so keep the swatch.
export function dressWalker(person,others,count){
  const first=person.kind;
  let nearby=0;
  if(count<=30)for(const other of others){
    const dx=other.x-person.x,dz=other.z-person.z;
    if(dx*dx+dz*dz<10**2&&Math.abs(other.y-person.y)<1.6)nearby|=1<<other.kind;
  }
  for(let k=0;k<count&&k<30;k++){
    const next=(first+k)%count;
    if(!(nearby & (1<<next))){person.kind=next;break;}
  }
  let index=Math.floor(person.phase*swatches.length/(2*Math.PI))%swatches.length;
  if(nearby & (1<<person.kind)){
    let worn=0;
    for(const other of others)if(other.kind===person.kind&&Math.abs(other.y-person.y)<1.6&&
      (other.x-person.x)**2+(other.z-person.z)**2<10**2){
      const i=swatches.indexOf(other.jacket||null);
      if(i>=0)worn|=1<<i;
    }
    for(let k=0;k<swatches.length && (worn & (1<<index));k++)index=(index+1)%swatches.length;
  }
  person.jacket=swatches[index];
}

// These six bind poses are one unit high, with arms outstretched. Use
// *signed* X, not abs(X) at vertices: a triangle can span the centreline.
// Interpolate the coordinates first, then fit the hem per garment in the
// fragment shader. A long triangle on a coat must not smear into a leg.
export function panelPositions(position,uv=new Uint8Array(position.count*3),offset=0){
  const pack=v=>Math.round(255*Math.max(0,Math.min(1,v)));
  for(let i=0;i<position.count;i++){
    uv[3*(offset+i)]=pack(position.getX(i)+.5);
    uv[3*(offset+i)+1]=pack(position.getY(i));
    uv[3*(offset+i)+2]=pack(position.getZ(i)+.5);
  }
  return uv;
}

export const tailoring=/* glsl */ `
  vec3 dyedJacket(vec3 cloth,vec3 dye,float style,vec3 seam){
    float x=abs(seam.x-.5), y=seam.y;
    float mask=0., lightness=1.;
    float peak=max(cloth.r,max(cloth.g,cloth.b));
    float hem=.453, cuff=.374;
    float front=smoothstep(.496,.52,seam.z);
    float collar=mix(.829,.876,smoothstep(.036,.076,x));
    // Preserve the print on the hoodie, the runner's bare arms, the
    // white shirt and the bright safety vest. Keep folds in the tint.
    if(style==1.){
      mask=smoothstep(.009,.066,cloth.r-1.41*max(cloth.g,cloth.b));
      lightness=1.22;
      collar=mix(.846,.885,smoothstep(.032,.067,x));
    }else if(style==2.){
      mask=smoothstep(.019,.104,cloth.b-1.123*max(cloth.r,cloth.g));
      lightness=1.18;
      hem=.537;
    }else if(style==3.){
      mask=.87*(1.-smoothstep(.27,.57,peak));
      lightness=1.65;
      cuff=.383;
      // The two fronts cut away above the belt. Keep the trousers dark.
      hem+=.108*front*(1.-smoothstep(.028,.08,x));
    }else if(style==4.){
      mask=.84*(1.-smoothstep(.375,.536,peak))*
        smoothstep(.0,.045,cloth.r-min(cloth.g,cloth.b));
      hem=.493;
      lightness=1.4;
    }else if(style==5.){
      mask=.93*smoothstep(.115,.273,peak);
      lightness=1.09;
      hem=.322;
      cuff=.352;
    }
    mask*=smoothstep(hem-.009,hem+.009,y)*(1.-smoothstep(collar-.007,collar+.006,y));
    mask*=1.-smoothstep(cuff-.008,cuff+.01,x);
    return mix(cloth,dye*(peak*lightness+.006),mask);
  }
`;
