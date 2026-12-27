import {mixSeed} from './stonework.js';

// The large and paired planters share a mesh-derived collision volume
// in street.js. Fit the trim and cutout leaf fans entirely inside it.
export function boxwood(g,{piece,x,z,ux,uz}){
  const paired=piece==='pairedPlanter',k=paired ? .545 : 1;
  const key=mixSeed(Math.round(x*73)^Math.imul(Math.round(z*41),89));
  const {x:X,z:Z,a,b}=g;
  for(const u of paired?[-.324,.324]:[0]){
    const tx=x+u*ux,tz=z+u*uz;
    const iron=key&4?0x283634:0x343338,metal=key&4?0x897355:0x656057;
    for(let i=0;i<4;i++){
      const ax=[ux,uz,-ux,-uz][i],az=[uz,-ux,-uz,ux][i];
      g.frame(tx,tz,ax,az);
      g.face(0,.289*k,.536*k,1.067*k,.428*k,iron,15);
      for(const y of [.104,.466])g.box(0,y*k,.549*k,1.084*k,.031*k,.016*k,metal,1);
      for(const s of [-1,1]){
        g.box(.498*s*k,.284*k,.548*k,.034*k,.339*k,.012*k,metal,1);
        for(const y of [.141,.426])g.face(.498*s*k,y*k,.55*k,.018*k,.018*k,0xd3b26c,1);
      }
      for(let j=-4;j<=4;j++)g.box(.103*j*k,.284*k,.542*k,.02*k,.342*k,.007*k,0x45524c,15);
    }
    // A low ring of wintergreen and a few red or cream blossoms soften
    // the edge of the soil. Sink the lower pair of vertices into the bed.
    for(let i=0;i<18;i++){
      const seed=mixSeed(key+i*13),a=i*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
      const width=(.224+(seed%61)*.001)*k,height=(.124+((seed>>>11)%77)*.001)*k;
      const r=(.316+((seed>>>8)%27)*.001)*k;
      g.frame(tx-r*s,tz+r*c,c,s);
      g.quad(-width*.5,.572*k,0,width,0,0,0,height,.099*k,
        [0x78994a,0x415535,0x466b43,0x597948][seed&3],14);
      g.quad(width*.52,.577*k,-.049*k,-width,0,0,0,height,-.083*k,0x638144,14);
      if((key>>>11)%3&&i%2)g.face(0,height+.58*k,.089*k,.106*k,.094*k,key&65536,14);
    }
    // Four spirals following the tapered crown. Vary the slant, height,
    // azimuth and leaf arrangement on each tier. No camera-facing planes.
    const offset=(key%63)*.1+u;
    for(let j=0;j<4;j++)for(let i=0;i<9;i++){
      const t=mixSeed(key+i*571+j*129);
      const phi=offset+j*2.394+i*Math.PI*2/9,s=Math.sin(phi),c=Math.cos(phi);
      const r=([.284,.328,.285,.157][j]+(t%15-7)*.004)*k;
      const y=([.869,1.129,1.373,1.584][j]+((t>>>14)%7-3)*.008)*k;
      const w=(.374+((t>>>6)%7)*.014)*k,h=(j===3 ? .363 : .45)*k;
      const lean=(.044-j*.054)*k;
      const tint=(((t>>>6)%156)+65)<<8;
      g.frame(tx-r*s,tz+r*c,c,s);
      g.quad(-w*.5,y-h*.5,-lean*.5,w,0,0,0,h,lean,tint,108+t%4);
    }
  }
  g.frame(X,Z,a,b);
}
