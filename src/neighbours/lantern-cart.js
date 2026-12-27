// The lantern, shutter, feed and take-up spools, flywheel and stand are
// built by parts. Coordinates are metres. +X is the operator's side.
import {frame} from '../midtown/batch.js';
import {gold,ink,wood,loose,shade,tau,pulse} from './props.js';

const enamel=0x0d4946,edge=0xeec77c,brass=0xbf782f,leather=0x581f17;
const shaft=1.206,arm=.137,offset=.169;
export const operator=.797;

function ring(b,x,y,z,r,t,c,n=24){
  for(let i=0;i<n;i++){
    const a=i*tau/n,e=(i+1)*tau/n;
    b.tube(x,y+Math.cos(a)*r,z+Math.sin(a)*r,x,y+Math.cos(e)*r,z+Math.sin(e)*r,t,c,.032,.43,5);
  }
}
function drum(b,x,y,z,r,half,c,k=.27){
  b.tube(x-half,y,z,x+half,y,z,r,c,.045,k,24);
}
function flywheel(b,r){
  drum(b,0,0,0,r*.832,.048,ink);
  drum(b,0,0,0,.041,.089,leather);
  for(const side of [-1,1]){
    const x=side*.064;
    ring(b,x,0,0,r,.014,edge);
    ring(b,x,0,0,r*.77,.012,brass);
    for(let j=0;j<5;j++){
      const a=j*tau/5;
      b.tube(x,0,0,x,Math.cos(a)*r,Math.sin(a)*r,.017,gold,.11,.42,7);
    }
  }
}
function chassis(b){
  for(const s of [-1,1]){
    // Two lacquered wheels, two fixed feet.
    const x=s*.315,z=.335,r=.226;
    drum(b,x,r,z,r,.027,ink);
    ring(b,x+s*.028,r,z,.193,.017,brass);
    for(let j=0;j<8;j++){
      const a=j*tau/8;
      b.tube(x+s*.03,r,z,x+s*.03,r+.181*Math.cos(a),z+.181*Math.sin(a),.013,wood,.05,.28);
    }
    drum(b,x,r,z,.052,.053,edge);
    b.tube(.198*s,.037,-.297,.198*s,.561,-.297,.029,wood,.07,.04);
    b.box(.198*s,.034,-.297,.087,.068,.08,brass,.023,.4);
  }
  b.tube(-.349,.224,.335,.349,.224,.335,.025,ink);
  b.box(0,.566,0,.566,.639,.881,enamel,.082,.069);
  for(const s of [-1,1]){
    for(const u of [-1,1])b.box(s*.257,.58,u*.42,.054,.581,.058,brass,.088,.34);
    for(const y of [.278,.751,.821])b.box(s*.289,y,0,.015,.017,.819,gold,.147,.28);
    for(let j=0;j<9;j++)b.box(s*.288,.521,(j-4)*.074,.019,.347,.049,0x0e323a,.04,.058);
    for(let j=-2;j<=2;j++){
      b.box(j*.077,.501,s*.448,.055,.277,.016,leather,.062);
      b.box(j*.077,.545,s*.461,.018,.128,.015,edge,.14,.22);
    }
  }
  b.box(0,.916,0,.676,.083,1.042,wood,.095);
  b.box(0,.948,0,.68,.019,1.055,edge,.08,.36);
  b.box(0,1.012,0,.448,.13,.637,ink);
  b.box(0,1.262,.018,.413,.474,.61,enamel,.12,.227);
  for(const side of [-1,1]){
    for(const y of [1.116,1.436])b.box(.211*side,y,.018,.026,.018,.613,gold,.112,.53);
    for(let j=0;j<6;j++)b.box(.213*side,1.259,-.025-j*.038,.022,.18,.014,ink);
    b.box(.152*side,1.282,.331,.018,.324,.017,gold,.147,.41);
  }
  for(const y of [1.114,1.445])b.box(0,y,.331,.328,.018,.017,gold,.147,.38);
  for(let i=0;i<7;i++)b.box(0,1.169+i*.036,.335,.23,.009,.018,0xffbf57,1.44);
  // The optical assembly rises towards the centre of the frieze.
  for(const [d,a,r,c] of [[.19,.56,.108,ink],[.323,.372,.126,edge],[.491,.583,.151,brass],[.578,.619,.163,edge],[.62,.626,.147,0xffd897]]){
    b.tube(0,1.3+.409*d,-d,0,1.3+.409*a,-a,r,c,a>.623?1.54:.08,.31,24);
  }
  for(const z of [-.174,.342]){
    b.tube(0,1.401,z*.39,0,1.772,z,.037,brass,.07,.37,10);
    drum(b,0,1.772,z,.033,.141,edge);
  }
  drum(b,.261,shaft,offset,.062,.107,edge);
}
export function projector(root){
  const mount=frame(root,0,0,0);
  shade(mount,0,0,.721,.919);
  loose(mount,'The Wall Street lantern',chassis);
  const reels=[-.174,.342].map((z,i)=>{
    const disk=loose(mount,i?'Supply reel':'Take-up reel',b=>flywheel(b,.233));
    disk.position.set(0,1.772,z);return disk;
  });
  const crank=loose(mount,'Hand crank',b=>{
    b.tube(0,0,0,0,arm,0,.018,edge,.12,.54,10);
    b.tube(-.01,arm,0,.154,arm,0,.022,leather,.093,.17,12);
    b.tube(.152,arm,0,.171,arm,0,.029,edge,.076,.58,12);
  });
  crank.position.set(.329,shaft,offset);
  return (phase)=>{
    reels[0].rotation.x=phase*.247;reels[1].rotation.x=phase*.177;
    crank.rotation.x=phase;
  };
}
export function winding(t,phase,age,playing,look){
  const wave=playing?pulse(age-.018,.39,1.62,.424):0;
  const bow=playing?pulse(age-.093,.27,.41,.58):0;
  // Relative to an operator looking toward local -X. The palm grips the
  // axle's cylindrical handle, not the changing tip of the crank.
  return {
    left:[offset+arm*Math.sin(phase),shaft+arm*Math.cos(phase),operator-.422,.17,-.37,.82],
    right:[-.29-.119*wave+.087*wave*Math.sin(age*14),.873+.83*wave,.174+.088*wave,-.019,1.64*wave-.789,.218],
    turn:.088+.061*wave,nod:.094+.194*bow,tilt:.063+.027*Math.sin(phase),lean:.018*Math.cos(t),
    gaze:.778*look-.284+.126*wave
  };
}
