// Original 10-sided silhouette supplies the far LOD and the collision
// envelope. Keep the opening visible even before fine street detail loads.
const tau=2*Math.PI;
export function basketRim(part){
  const ink=[25,54,45],green=[48,86,65];
  part.tube(0,0,0,.66,.222,.268,[24,37,32],10);
  for(let i=0;i<10;i++){
    const u=tau*i/10,v=tau*(i+1)/10,c=Math.cos(u),s=Math.sin(u),C=Math.cos(v),S=Math.sin(v);
    const a=(r,h)=>[r*c,h,r*s],b=(r,h)=>[r*C,h,r*S];
    const d=(u+v)*.5;
    part.quad(a(.27,0),b(.27,0),b(.33,.852),a(.33,.852),ink,[Math.cos(d),0,Math.sin(d)]);
    part.quad(a(.296,.87),b(.296,.87),b(.252,.654),a(.252,.654),[15,31,27],[-Math.cos(d),0,-Math.sin(d)]);
    part.quad(a(.33,.852),b(.33,.852),b(.35,.9),a(.35,.9),green,[Math.cos(d),0,Math.sin(d)]);
    part.quad(a(.35,.9),b(.35,.9),b(.296,.9),a(.296,.9),green,[0,1,0]);
    part.quad(a(.296,.9),b(.296,.9),b(.296,.87),a(.296,.87),ink,[-Math.cos(d),0,-Math.sin(d)]);
  }
  return part;
}

export function wireBin(g,{x,z,ux,uz}){
  const {x:X,z:Z,a,b}=g;
  g.frame(x,z,ux,uz);
  const dark=0x17281e,paint=0x375b45;
  // Match the old decagon, including its azimuth at the kerb.
  for(let i=0;i<10;i++){
    const theta=tau*(i+.5)/10,ct=Math.cos(theta),st=Math.sin(theta);
    const c=ux*st+uz*ct,s=uz*st-ux*ct;
    g.frame(x,z,c,s);
    const h=Math.cos(Math.PI/10),w=Math.sin(Math.PI/10);
    const bottom=.277,top=.337;
    g.quad(-w*bottom,.033,bottom*h,2*w*bottom,0,0,-w*(top-bottom),.799,(top-bottom)*h,paint,242);
    const j=(g.count-2)*3;
    g.p[j]+=c*2*w*(top-bottom);
    g.p[j+2]+=s*2*w*(top-bottom);
    for(const [d,y,H] of [[.281,.041,.06],[.314,.502,.024],[.341,.829,.048]])
      g.box(0,y,d*h,2*w*d,H,.019,paint,1,true);
    if(i%2){
      const x0=-w*bottom;
      g.quad(x0,.026,bottom*h+.005,.015,0,0,-w*(top-bottom),.804,(top-bottom)*h,0x67826a,1);
      g.face(0,.828,.326,.019,.019,0xbbaf83,1);
    }
    if(i===2||i===7){
      g.box(0,.623,.316,.157,.14,.029,dark,0,true);
      g.face(0,.623,.319,.141,.123,0xb9aa82);
      g.face(0,.623,.321,.122,.104,paint);
      for(let row=0;row<3;row++)g.face(0,.643-row*.019,.324,row===2?.044:.086,.008,0xe4dcbc);
    }
  }
  g.frame(X,Z,a,b);
}
