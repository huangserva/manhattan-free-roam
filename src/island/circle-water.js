// A fictional nautical monument on the five nested map footprints.
// The bronze compass and sails are mechanical sculpture, not a street
// address. The public path runs between this base and three low copings.
import {ORIGIN,radial,points,facade,polarAngle,polarRadius} from './circle-plan.js';
import {outlets,streams} from './circle-jets.js';

const stone=0xc4b59e,warm=0xd1c1af,tan=0x877761,iron=0x333f45,gold=0xdbb267,
  bronze=0x846642,ivory=0xebdbc3;
function compass(k){
  k.at(...ORIGIN,.51,()=>{
    k.round(0,6.2,0,1.487,.36,bronze,.32,.36,24);
    k.round(0,6.51,0,1.212,.84,stone,.24,.21,24,.85);
    k.round(0,7.24,0,1.04,11.05,0x9e8173,.45,.079,32,.846);
    for(let j=0;j<=12;j++){
      const y=7.29+j*.906;
      k.round(0,y,0,1.083-.0137*j,.043,j%4===0?gold:tan,.38,.23,28);
    }
    k.round(0,18.23,0,.914,.47,gold,.481,.37,24,1.5);
    k.round(0,18.64,0,1.42,.24,stone,.48,.315,24);
    k.round(0,18.87,0,1.55,.21,bronze,.29,.53,24);
    k.sphere(0,19.87,0,.986,.986,.986,gold,.658,.59,16);
    for(let j=0;j<2;j++)k.at(0,0,j*Math.PI/2,()=>{
      for(let i=0;i<28;i++){
        const pt=i=>[1.33*Math.sin(i*Math.PI/14),19.95+1.33*Math.cos(i*Math.PI/14),0];
        k.pipe(pt(i),pt(i+1),.041,iron,.36,.49,6);
      }
    });
    k.round(0,20,0,.056,3.39,gold,.49,.43,7);
    k.at(0,0,.558,()=>{
      k.panel([[-1.49,21.13,0],[1.36,21.13,0],[1.97,21.615,0],[-2.05,21.684,0]],bronze,.31,.37);
      for(const s of [-1,1]){
        const h=s<0?23.21:22.93;
        k.panel([[s*.09,21.69,0],[s*.12,h,0],[s*.976,22.03,.337],[s*1.78,21.69,.012]],gold,.78,.616);
        k.pipe([s*.12,h,0],[s*1.78,21.69,.012],.034,ivory,.78,.36,5);
      }
    });
    k.four(j=>{
      const front=['WEST','NORTH','EAST','SOUTH'][j];
      k.box(0,3.69,2.189,1.861,1.73,.191,bronze,.18,.48);
      k.box(0,3.66,2.302,1.645,1.48,.047,iron,.12,.26);
      k.box(0,3.924,2.333,.097,.654,.054,gold,.68,.39);
      k.box(0,3.924,2.333,.606,.059,.06,gold,.68,.31);
      k.label(0,3.325,2.355,1.27,.241,front,'#edcf8f','#293334');
      k.box(0,5.702,1.378,1.976,.77,.126,bronze,.13,.28);
      for(let i=-3;i<=3;i++)k.box(i*.248,5.706,1.458,.104,.55,.074,ivory,.58,.31);
      k.box(0,6.211,1.382,2.21,.18,.131,gold,.43,.35);
      k.round(0,2.222,3.161,.396,.38,tan,.093,.061,12);
      k.round(0,2.433,3.161,.277,.29,ivory,1.29,.05,12);
    });
    for(let j=0;j<12;j++)k.at(0,0,j*Math.PI/6,()=>{
      k.pipe([0,7.288,1.035],[0,18.33,.872],.027,tan,.167,.12,5);
    });
  });
}
function pool(k,bank,id,heads,lid){
  const {a,b,outline}=bank;
  // A bright backing on the water side of each coping, and a timber lip
  // where the concourse is wide enough to sit. Keep all radial exits clear.
  for(const [j,p] of outline.entries()){
    const s=facade(p,outline[(j+1)%outline.length]);
    if(s.w<.05)continue;
    const pt=s.at(s.w/2);
    k.at(...pt,s.angle,()=>{
      const ledge=polarRadius(...pt)<16;
      k.box(0,.235,0,s.w+.025,.47,.344,iron,.061,.482);
      k.box(0,.471,0,s.w+.094,.091,.443,ledge?0x896944:tan,.12,.15);
      k.box(0,.399,0,s.w+.013,.043,.395,0xffdb9c,.807,.16);
      if(ledge)k.close(()=>{
        for(let i=-2;i<=2;i++)
          k.box(0,.531,i*.088,s.w-.019,.043,.079,0xb38a55,.067,.126);
      });
    });
  }
  const arc=Array.from({length:17},(_,j)=>a+(b-a)*(.06+.88*j/16));
  for(const [j,t] of arc.entries()){
    if(!j)continue;
    const q=arc[j-1],S=facade(radial(q,12.69),radial(t,12.69));
    k.at(...S.at(S.w/2),S.angle,()=>{
      k.box(0,.016,0,S.w-.046,.014,.088,0xb3844c,.619,.27);
      if(j%2===0)k.box(0,.017,-.2,.141,.016,.17,tan,.314,.197);
    });
  }
  for(const h of heads){
    if(h.id!==id)continue;
    const [x,z]=radial(h.bearing,h.radius);
    k.round(x,.216,z,.104,.126,bronze,.21,.51,6);
    k.round(x,.344,z,.091,.023,0xcbeaf6,1.53,.08,6);
  }
  // The water plane is exactly the map shoreline, including the rounded ends.
  lid(k,outline,.236,0x689a9b,13);
}
export function fountainCourt(k,plan,wave,keel,lid){
  const jets=outlets(plan.pools),ribbon=streams(jets,wave,keel);
  for(const [j,b] of plan.centre.entries()){
    const r=points(b.p),height=plan.changes.get(b).h;
    const y=j?plan.changes.get(plan.centre[j-1]).h:0;
    lid(k,r,height,j%2?stone:warm);
    for(const [i,p] of r.entries()){
      const s=facade(p,r[(i+1)%r.length]);
      k.at(...s.at(s.w*.5),s.angle,()=>{
        k.box(0,(y+height)/2,0,s.w+.085,height-y,.103,j===3?tan:stone,.167,12);
        k.box(0,height-.076,.041,s.w+.146,.152,.172,j%2?ivory:warm,.21,.031);
        k.box(0,height-.199,.038,s.w+.081,.081,.081,bronze,.34,.36);
      });
    }
  }
  compass(k);
  k.close(()=>{
    // Eight long rays and twenty-four short rays in the paving stones.
    k.round(ORIGIN[0],.002,ORIGIN[1],14.006,.006,0xc6b9a8,.123,.049,80);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,long=i%4===0,b=long?.049:.034;
      const A=radial(a-b,7.56),B=radial(a+b,7.56),C=radial(a,long?9.16:8.14);
      k.panel([A,B,C].map(([x,z])=>[x,.014,z]),long?bronze:tan,.33,.24);
      k.at(...radial(a,9.811),a,()=>k.box(0,.013,0,.035,.002,8.08,tan,.13,.16));
    }
    for(const [idx,bank] of plan.pools.entries())pool(k,bank,idx,jets,lid);
  });
  let burst=-8,sec=0;
  return {
    add(near){near.add(ribbon);},heads:jets,
    flourish(){burst=sec;},
    move(t,eye){
      const r=polarRadius(eye.x,eye.z);
      const power=Math.min(1,Math.max(0,(25-r)/11))*Math.min(1,Math.max(0,(7-eye.y)/3));
      const d=t-burst;
      sec=t;
      const fade=Math.min(1,Math.max(0,d*3),Math.max(0,(5-d)/2));
      wave.set(t,polarAngle(eye.x,eye.z),power,fade);
      ribbon.visible=r<212;
    }
  };
}
