import {axles} from '../midtown/coachwork.js';
import {lerp,ease,sat} from './panels.js';
import {range} from './range.js';

export function pattern(type,dims){
  const [cowl,heel,front,back,roll,belt,cap,split,post,plate,tag]=range[type];
  const [nose,tail,r,track]=axles[type];
  const tall=type==='suv',lorry=type==='pickup',van=type==='van',cab=type==='taxi';
  const utility=tall||lorry||van;
  const w=dims.w/2, end=dims.len/2-.028;
  const h=dims.h-(tall?.057:cab?.102:van?.052:0);
  const floor=lorry?.237:tall?.204:van?.224:.153;
  const half=w-(van?.053:lorry?.029:.033);
  const a=half*(utility?.773:.702), b=half-a, run=van?.204:utility?.264:.306;
  const curve=end-run;
  // Distance along the side in vehicle coordinates. The rounded corner
  // continues the side around to the number plate on the centreline.
  const arc=run*Math.PI/2, rim=curve+arc, mid=rim+a;
  const waist=z=>{
    const frontDrop=ease((-z-1.25)/(end-1.25));
    return belt+(.032+.011*z)*(lorry?.65:1)+.028*ease((z-.28)/1.73)
      -(lorry?.038:van?.175:utility?.091:.132)*frontDrop
      -(lorry?.052:van?.017:.026)*ease((z-1.77)/(end-1.77));
  };
  const outside=q=>{
    const d=Math.abs(q),t=sat((d-curve)/arc)*Math.PI/2;
    const c=Math.cos(t),s=Math.sin(t);
    return [a+b*c-Math.max(0,d-rim),Math.sign(q)*(Math.min(curve,d)+run*s),c,s*Math.sign(q)];
  };
  const crown=q=>waist(outside(q)[1]);
  function panel(q,y,push=0){
    const [w,z,nx,nz]=outside(q);
    const k=waist(z)-y,f=y-floor;
    // Finger ridge, kick and crown are continuations of the same pressing
    // around both bumpers. Leave the centre panel broad enough for the grille.
    const arch=Math.min(Math.abs(z-nose),Math.abs(z-tail));
    const swell=(1-ease((arch-.154)/.524))*(.013+.012*ease((y-.29)/.39));
    const ridge=.016*(1-ease(Math.abs(k-.126)/.066));
    const sculpt=-.019*ease((k-.16)/.177)+.004*Math.cos((y-.36)*10.32);
    // A pair of returns on the belt and rear bumper catch reflected
    // street light, while the number plate sits deeper in the tailgate.
    const ramp=y-(lorry?.353:van?.514:tall?.463:.438);
    const shoulder=q>0?.019*ease((ramp+.073)/.046)*(1-ease((ramp+.017)/.094)):.012;
    const rollOut=1-ease((k-.031)/.038);
    const kick=(1-ease((f-.044)/.154))*.038;
    const waistline=(1-ease(k/.094))*.031+rollOut*.012;
    const belly=.018*(1-ease((f-.18)/.278));
    const tuck=lorry||van?.027:.053;
    const drift=(swell+ridge+sculpt-belly)*(nx*nx)-kick-waistline+push+
      (shoulder-.017-tuck*(1-Math.abs(nx))*.075)*(1-nx*nx);
    return [Math.abs(q)>=mid-1e-9?0:w+nx*drift,y,z+nz*drift];
  }
  function top(q,f){
    const [w,y,z]=panel(q,crown(q));
    // Avoid a ridge on the rear side of the bonnet and the deck lid.
    return [f*w,y+.037*(1-f*f)*(1-ease((Math.abs(q)-curve)/arc)),z];
  }
  const stalk=cowl+.195;
  const mirror={stalk,centre:crown(stalk)+.11,x:w+.012};
  return {type,mirror,nose,tail,r,track,w,floor,h,end,half,curve,rim,mid,arc,a,
    cowl,heel,front,back,roll,belt,cap,split,post,plate,tag,
    tall,lorry,van,cab,utility,waist,crown,panel,top,outside};
}
